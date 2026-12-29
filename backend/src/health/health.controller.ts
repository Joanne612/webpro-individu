import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async check() {
    try {
      await this.prisma.db.orm.public.User.first();
      return {
        statusCode: 200,
        message: 'OK',
        isError: false,
        data: {
          status: 'ok',
          database: 'connected',
          timestamp: new Date().toISOString(),
        },
      };
    } catch {
      throw new ServiceUnavailableException({
        statusCode: 503,
        message: ['Koneksi database belum siap.'],
        isError: true,
        data: {
          status: 'error',
          database: 'disconnected',
          timestamp: new Date().toISOString(),
        },
      });
    }
  }
}
