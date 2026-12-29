import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { verifyAuthToken } from './token.util.js';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
  };
}

/**
 * Guard autentikasi Bearer JWT untuk melindungi endpoint sensitif.
 * Memverifikasi signature HMAC-SHA256 serta masa berlaku token pada header Authorization.
 */
@Injectable()
export class BearerAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authHeader = request.headers['authorization'];

    if (!authHeader || typeof authHeader !== 'string') {
      throw new UnauthorizedException({
        statusCode: 401,
        message: ['Token autentikasi tidak ditemukan. Silakan login terlebih dahulu.'],
        isError: true,
        data: null,
      });
    }

    const [scheme, token] = authHeader.trim().split(/\s+/);
    if (scheme?.toLowerCase() !== 'bearer' || !token) {
      throw new UnauthorizedException({
        statusCode: 401,
        message: ['Format Bearer token tidak valid.'],
        isError: true,
        data: null,
      });
    }

    const payload = verifyAuthToken(token, 'access');
    if (!payload) {
      throw new UnauthorizedException({
        statusCode: 401,
        message: ['Token autentikasi tidak valid atau telah kedaluwarsa.'],
        isError: true,
        data: null,
      });
    }

    request.user = {
      id: payload.sub,
      email: payload.email,
    };
    return true;
  }
}
