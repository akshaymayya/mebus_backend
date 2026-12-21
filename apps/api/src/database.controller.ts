
import { Controller, Get } from '@nestjs/common';
import { PrismaClient } from '@mebus/database';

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
}
