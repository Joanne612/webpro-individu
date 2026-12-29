import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { BearerAuthGuard } from './bearer-auth.guard.js';

@Module({
  controllers: [AuthController],
  providers: [AuthService, BearerAuthGuard],
  exports: [BearerAuthGuard],
})
export class AuthModule {}
