
import {
  Controller,
  Get,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { PrismaClient } from '@mebus/database';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard.js';

interface AuthenticatedRequest extends Request {
  user: {
    id: string;
    organisationId: string;
    name: string;
    email: string;
    sessionId: string;
  };
}

@Controller('health')
export class DatabaseController {
  constructor(private readonly prisma: PrismaClient) {}

  @Get('db')
  async checkDatabase() {
    const result = await this.prisma.$queryRaw<
      { database: string; server_time: Date }[]
    >`
      SELECT current_database() AS database,
             NOW() AS server_time
    `;

    return {
      status: 'connected',
      database: result[0].database,
      serverTime: result[0].server_time,
    };
  }

  @UseGuards(JwtAuthGuard)
  @Get('protected')
  checkProtectedRoute(@Req() request: AuthenticatedRequest) {
    return {
      message: 'Authentication successful',
      user: request.user,
    };
  }
}
