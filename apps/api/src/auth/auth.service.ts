
import {
    Injectable,
    UnauthorizedException,
    InternalServerErrorException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaClient } from '@mebus/database';
import { createHash, randomUUID } from 'node:crypto';
import * as argon2 from 'argon2';
import { LoginDto } from './dto/login.dto.js';

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;
const REFRESH_TOKEN_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

@Injectable()
export class AuthService {
    constructor(
        private readonly prisma: PrismaClient,
        private readonly jwtService: JwtService,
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
            const failedAttempts = user.failedLoginAttempts + 1;

            await this.prisma.user.update({
                where: { id: user.id },
                data: {
                    failedLoginAttempts: failedAttempts,
                    lockedUntil:
                        failedAttempts >= MAX_FAILED_ATTEMPTS
                            ? new Date(Date.now() + LOCK_DURATION_MS)
                            : null,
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
                refreshTokenHash: this.hashToken(refreshToken),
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
            throw new UnauthorizedException('Refresh token has already been used');
        }

        return {
            accessToken,
            refreshToken: newRefreshToken,
            tokenType: 'Bearer',
            expiresIn: 900,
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
