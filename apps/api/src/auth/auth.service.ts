
import {
    Injectable,
    UnauthorizedException,
    InternalServerErrorException,
    Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaClient } from '@mebus/database';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import * as argon2 from 'argon2';
import { LoginDto } from './dto/login.dto.js';
import { EmailService } from '../email/email.service.js';
import { ForgotPasswordDto } from './dto/forgot-password.dto.js';

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;
const REFRESH_TOKEN_DURATION_MS = 7 * 24 * 60 * 60 * 1000;
const DUMMY_PASSWORD_HASH = argon2.hash(
    randomBytes(32).toString('hex'),
);

@Injectable()
export class AuthService {
    private readonly logger = new Logger(AuthService.name);
    constructor(
        private readonly prisma: PrismaClient,
        private readonly jwtService: JwtService,

        private readonly emailService: EmailService,
    ) { }

    private hashToken(token: string): string {
        return createHash('sha256').update(token).digest('hex');
    }

    async login(
        dto: LoginDto,
        metadata?: { userAgent?: string; ipAddress?: string },
    ) {
        const refreshSecret = process.env.JWT_REFRESH_SECRET;

        if (!refreshSecret) {
            throw new InternalServerErrorException(
                'JWT_REFRESH_SECRET is not configured',
            );
        }

        const organisation = await this.prisma.organisation.findUnique({
            where: {
                slug: dto.organisationSlug.trim().toLowerCase(),
            },
        });

        if (!organisation || organisation.status !== 'ACTIVE') {
            throw new UnauthorizedException('Invalid credentials');
        }

        const email = dto.email.trim().toLowerCase();

        const user = await this.prisma.user.findUnique({
            where: {
                organisationId_email: {
                    organisationId: organisation.id,
                    email,
                },
            },
        });

        if (!user || !user.passwordHash) {
            await argon2.verify(
                await DUMMY_PASSWORD_HASH,
                dto.password,
            );

            throw new UnauthorizedException('Invalid credentials');
        }

        if (user.status !== 'ACTIVE') {
            throw new UnauthorizedException('Account is not active');
        }

        if (user.lockedUntil && user.lockedUntil > new Date()) {
            throw new UnauthorizedException(
                'Account temporarily locked. Try again later.',
            );
        }

        const passwordMatches = await argon2.verify(
            user.passwordHash,
            dto.password,
        );

        if (!passwordMatches) {
            const now = new Date();

            await this.prisma.user.update({
                where: { id: user.id },
                data: {
                    failedLoginAttempts: {
                        increment: 1,
                    },
                },
            });

            await this.prisma.user.updateMany({
                where: {
                    id: user.id,
                    failedLoginAttempts: {
                        gte: MAX_FAILED_ATTEMPTS,
                    },
                    OR: [
                        { lockedUntil: null },
                        { lockedUntil: { lte: now } },
                    ],
                },
                data: {
                    lockedUntil: new Date(now.getTime() + LOCK_DURATION_MS),
                },
            });

            throw new UnauthorizedException('Invalid credentials');
        }

        const sessionId = randomUUID();
        const now = new Date();
        const refreshExpiresAt = new Date(
            now.getTime() + REFRESH_TOKEN_DURATION_MS,
        );

        const payload = {
            sub: user.id,
            organisationId: organisation.id,
            sid: sessionId,
        };

        const [accessToken, refreshToken] = await Promise.all([
            this.jwtService.signAsync(payload, {
                expiresIn: 900,
            }),
            this.jwtService.signAsync(payload, {
                secret: refreshSecret,
                expiresIn: 604800,
            }),
        ]);

        await this.prisma.$transaction([
            this.prisma.user.update({
                where: { id: user.id },
                data: {
                    failedLoginAttempts: 0,
                    lockedUntil: null,
                    lastLoginAt: now,
                },
            }),

            this.prisma.authSession.create({
                data: {
                    id: sessionId,
                    userId: user.id,
                    refreshTokenHash: this.hashToken(refreshToken),
                    expiresAt: refreshExpiresAt,
                    userAgent: metadata?.userAgent,
                    ipAddress: metadata?.ipAddress,
                },
            }),
        ]);

        return {
            accessToken,
            refreshToken,
            tokenType: 'Bearer',
            expiresIn: 900,
        };
    }


    async forgotPassword(dto: ForgotPasswordDto) {
        const genericResponse = {
            message:
                'If an eligible account exists, a password reset link will be sent.',
        };

        const frontendUrl = process.env.FRONTEND_URL;

        if (!frontendUrl) {
            this.logger.error('FRONTEND_URL is not configured');
            return genericResponse;
        }

        const organisation = await this.prisma.organisation.findUnique({
            where: {
                slug: dto.organisationSlug.trim().toLowerCase(),
            },
        });

        if (!organisation || organisation.status !== 'ACTIVE') {
            return genericResponse;
        }

        const user = await this.prisma.user.findUnique({
            where: {
                organisationId_email: {
                    organisationId: organisation.id,
                    email: dto.email.trim().toLowerCase(),
                },
            },
        });

        if (!user || user.status !== 'ACTIVE' || !user.passwordHash) {
            return genericResponse;
        }

        const token = randomBytes(32).toString('hex');
        const tokenHash = this.hashToken(token);
        const now = new Date();
        const expiresAt = new Date(now.getTime() + 30 * 60 * 1000);

        await this.prisma.$transaction([
            this.prisma.passwordResetToken.updateMany({
                where: {
                    userId: user.id,
                    usedAt: null,
                },
                data: {
                    usedAt: now,
                },
            }),
            this.prisma.passwordResetToken.create({
                data: {
                    userId: user.id,
                    tokenHash,
                    expiresAt,
                },
            }),
        ]);

        const resetUrl =
            `${frontendUrl.replace(/\/$/, '')}/reset-password?token=${encodeURIComponent(token)}`;

        try {
            await this.emailService.sendEmail(
                user.email,
                'Reset your MEBUS password',
                `
        <h2>Password reset request</h2>
        <p>We received a request to reset your MEBUS password.</p>
        <p><a href="${resetUrl}">Reset your password</a></p>
        <p>This link expires in 30 minutes.</p>
        <p>If you did not request this, you can ignore this email.</p>
      `,
            );
        } catch (error) {
            this.logger.error(
                'Password reset email delivery failed',
                error instanceof Error ? error.stack : String(error),
            );

            await this.prisma.passwordResetToken.updateMany({
                where: {
                    tokenHash,
                    usedAt: null,
                },
                data: {
                    usedAt: new Date(),
                },
            });
        }

        return genericResponse;
    }

    async refresh(refreshToken: string) {
        const refreshSecret = process.env.JWT_REFRESH_SECRET;

        if (!refreshSecret) {
            throw new InternalServerErrorException(
                'JWT_REFRESH_SECRET is not configured',
            );
        }

        let payload: {
            sub: string;
            organisationId: string;
            sid: string;
        };

        try {
            payload = await this.jwtService.verifyAsync(refreshToken, {
                secret: refreshSecret,
            });
        } catch {
            throw new UnauthorizedException('Invalid refresh token');
        }

        if (!payload.sub || !payload.organisationId || !payload.sid) {
            throw new UnauthorizedException('Invalid refresh token');
        }

        const session = await this.prisma.authSession.findFirst({
            where: {
                id: payload.sid,
                userId: payload.sub,
                revokedAt: null,
                expiresAt: { gt: new Date() },
                user: {
                    status: 'ACTIVE',
                    organisationId: payload.organisationId,
                    organisation: { status: 'ACTIVE' },
                },
            },
            include: { user: true },
        });

        if (!session) {
            throw new UnauthorizedException('Session is invalid or expired');
        }

        const tokenHash = this.hashToken(refreshToken);

        if (session.refreshTokenHash !== tokenHash) {
            await this.prisma.authSession.updateMany({
                where: {
                    id: session.id,
                    revokedAt: null,
                },
                data: {
                    revokedAt: new Date(),
                },
            });

            throw new UnauthorizedException(
                'Refresh token reuse detected. Session revoked.',
            );
        }

        const now = new Date();
        const newRefreshExpiresAt = new Date(
            now.getTime() + REFRESH_TOKEN_DURATION_MS,
        );

        const newPayload = {
            sub: session.user.id,
            organisationId: session.user.organisationId,
            sid: session.id,
        };

        const [accessToken, newRefreshToken] = await Promise.all([
            this.jwtService.signAsync(newPayload, { expiresIn: 900 }),
            this.jwtService.signAsync(newPayload, {
                secret: refreshSecret,
                expiresIn: 604800,
            }),
        ]);

        const updated = await this.prisma.authSession.updateMany({
            where: {
                id: session.id,
                refreshTokenHash: this.hashToken(refreshToken),
                revokedAt: null,
                expiresAt: { gt: now },
            },
            data: {
                refreshTokenHash: this.hashToken(newRefreshToken),
                expiresAt: newRefreshExpiresAt,
                lastUsedAt: now,
            },
        });

        if (updated.count !== 1) {
            await this.prisma.authSession.updateMany({
                where: {
                    id: session.id,
                    revokedAt: null,
                },
                data: {
                    revokedAt: new Date(),
                },
            });

            throw new UnauthorizedException(
                'Refresh token reuse detected. Session revoked.',
            );
        }

        return {
            accessToken,
            refreshToken: newRefreshToken,
            tokenType: 'Bearer',
            expiresIn: 900,
        };
    }

    async resetPassword(
        dto: { token: string; newPassword: string },
    ) {
        const tokenHash = this.hashToken(dto.token);
        const now = new Date();

        const resetToken = await this.prisma.passwordResetToken.findFirst({
            where: {
                tokenHash,
                usedAt: null,
                expiresAt: { gt: now },
                user: {
                    status: 'ACTIVE',
                    organisation: { status: 'ACTIVE' },
                },
            },
            include: { user: true },
        });

        if (!resetToken) {
            throw new UnauthorizedException(
                'Invalid or expired password reset link',
            );
        }

        const isSamePassword = await argon2.verify(
            resetToken.user.passwordHash!,
            dto.newPassword,
        );

        if (isSamePassword) {
            throw new UnauthorizedException(
                'New password must be different from current password',
            );
        }

        const newPasswordHash = await argon2.hash(dto.newPassword);

        await this.prisma.$transaction(async (tx) => {
            const consumed = await tx.passwordResetToken.updateMany({
                where: {
                    id: resetToken.id,
                    usedAt: null,
                    expiresAt: { gt: now },
                },
                data: {
                    usedAt: now,
                },
            });

            if (consumed.count !== 1) {
                throw new UnauthorizedException(
                    'Invalid or expired password reset link',
                );
            }

            await tx.user.update({
                where: { id: resetToken.userId },
                data: {
                    passwordHash: newPasswordHash,
                    passwordChangedAt: now,
                    failedLoginAttempts: 0,
                    lockedUntil: null,
                },
            });

            await tx.authSession.updateMany({
                where: {
                    userId: resetToken.userId,
                    revokedAt: null,
                },
                data: {
                    revokedAt: now,
                },
            });

            await tx.passwordResetToken.updateMany({
                where: {
                    userId: resetToken.userId,
                    usedAt: null,
                },
                data: {
                    usedAt: now,
                },
            });
        });

        return {
            message: 'Password reset successfully. Please log in again.',
        };
    }

    async changePassword(
        userId: string,
        dto: { currentPassword: string; newPassword: string },
    ) {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
        });

        if (!user || !user.passwordHash) {
            throw new UnauthorizedException('Invalid account');
        }

        const passwordMatches = await argon2.verify(
            user.passwordHash,
            dto.currentPassword,
        );

        if (!passwordMatches) {
            throw new UnauthorizedException('Current password is incorrect');
        }

        const newPasswordIsSame = await argon2.verify(
            user.passwordHash,
            dto.newPassword,
        );

        if (newPasswordIsSame) {
            throw new UnauthorizedException(
                'New password must be different from current password',
            );
        }

        const newPasswordHash = await argon2.hash(dto.newPassword);
        const now = new Date();

        await this.prisma.$transaction([
            this.prisma.user.update({
                where: { id: userId },
                data: {
                    passwordHash: newPasswordHash,
                    passwordChangedAt: now,
                    failedLoginAttempts: 0,
                    lockedUntil: null,
                },
            }),

            this.prisma.authSession.updateMany({
                where: {
                    userId,
                    revokedAt: null,
                },
                data: {
                    revokedAt: now,
                },
            }),
        ]);

        return {
            message: 'Password changed successfully. Please log in again.',
        };
    }

    async logout(userId: string, sessionId: string) {
        await this.prisma.authSession.updateMany({
            where: {
                id: sessionId,
                userId,
                revokedAt: null,
            },
            data: {
                revokedAt: new Date(),
            },
        });

        return {
            message: 'Logged out successfully',
        };
    }

    async logoutAll(userId: string) {
        const result = await this.prisma.authSession.updateMany({
            where: {
                userId,
                revokedAt: null,
            },
            data: {
                revokedAt: new Date(),
            },
        });

        return {
            message: 'Logged out from all devices successfully',
            sessionsRevoked: result.count,
        };
    }


}
