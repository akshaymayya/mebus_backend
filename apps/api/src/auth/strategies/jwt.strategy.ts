
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaClient } from '@mebus/database';

interface JwtPayload {
  sub: string;
  organisationId: string;
  sid: string;
  iat?: number;
  exp?: number;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly prisma: PrismaClient) {
    const secret = process.env.JWT_ACCESS_SECRET;

    if (!secret) {
      throw new Error('JWT_ACCESS_SECRET is not configured');
    }

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: secret,
    });
  }

  async validate(payload: JwtPayload) {
    if (!payload.sub || !payload.organisationId || !payload.sid) {
      throw new UnauthorizedException('Invalid access token');
    }

    const session = await this.prisma.authSession.findFirst({
      where: {
        id: payload.sid,
        userId: payload.sub,
        revokedAt: null,
        expiresAt: {
          gt: new Date(),
        },
        user: {
          status: 'ACTIVE',
          organisationId: payload.organisationId,
          organisation: {
            status: 'ACTIVE',
          },
        },
      },
      include: {
        user: {
          select: {
            id: true,
            organisationId: true,
            name: true,
            email: true,
            status: true,
          },
        },
      },
    });

    if (!session) {
      throw new UnauthorizedException('Session is invalid or expired');
    }

    return {
      id: session.user.id,
      organisationId: session.user.organisationId,
      name: session.user.name,
      email: session.user.email,
      sessionId: session.id,
    };
  }
}
