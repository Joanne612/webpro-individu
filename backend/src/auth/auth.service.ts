import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  hashPassword,
  signAuthToken,
  verifyAuthToken,
  verifyPassword,
} from './token.util.js';

const ALLOWED_EMAIL_DOMAIN = '@student.telkomuniversity.ac.id';
const ACCESS_TTL_SECONDS = 3600;
const REFRESH_TTL_SECONDS = 60 * 60 * 24 * 30;

export interface PublicAuthUser {
  id: string;
  email: string;
  created_at: string;
}

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  private toAuthUser(user: {
    id: number;
    email: string;
    createdAt: Date;
  }): PublicAuthUser {
    return {
      id: String(user.id),
      email: user.email,
      created_at: user.createdAt.toISOString(),
    };
  }

  private validateCredentialsInput(body: unknown): {
    email: string;
    password: string;
  } {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw new BadRequestException({
        statusCode: 400,
        message: ['Payload harus berupa objek JSON.'],
        isError: true,
        data: null,
      });
    }

    const raw = body as Record<string, unknown>;
    const email =
      typeof raw.email === 'string' ? raw.email.trim().toLowerCase() : '';
    const password = typeof raw.password === 'string' ? raw.password : '';

    const errors: string[] = [];
    if (!email || !email.includes('@')) {
      errors.push('Format email tidak valid.');
    } else if (!email.endsWith(ALLOWED_EMAIL_DOMAIN)) {
      errors.push(`Email harus menggunakan domain ${ALLOWED_EMAIL_DOMAIN}.`);
    }

    if (!password || password.length < 8) {
      errors.push('Password minimal 8 karakter.');
    }

    if (errors.length > 0) {
      throw new BadRequestException({
        statusCode: 400,
        message: errors,
        isError: true,
        data: null,
      });
    }

    return { email, password };
  }

  async register(body: unknown) {
    const { email, password } = this.validateCredentialsInput(body);

    const existing = await this.prisma.db.orm.public.User
      .where({ email })
      .first();

    if (existing) {
      throw new ConflictException({
        statusCode: 409,
        message: ['Email sudah terdaftar. Silakan login.'],
        isError: true,
        data: null,
      });
    }

    const username = email.split('@')[0];
    const created = await this.prisma.db.orm.public.User.create({
      email,
      username,
      name: username,
      passwordHash: hashPassword(password),
    });

    return {
      statusCode: 201,
      message: 'Registrasi berhasil. Akun siap digunakan untuk login.',
      isError: false,
      data: {
        user: this.toAuthUser(created),
      },
    };
  }

  async login(body: unknown) {
    const { email, password } = this.validateCredentialsInput(body);

    const user = await this.prisma.db.orm.public.User
      .where({ email })
      .first();

    if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
      throw new UnauthorizedException({
        statusCode: 401,
        message: ['Email atau password tidak sesuai.'],
        isError: true,
        data: null,
      });
    }

    const authUser = this.toAuthUser(user);
    const accessToken = signAuthToken(
      { id: authUser.id, email: authUser.email },
      'access',
      ACCESS_TTL_SECONDS,
    );
    const refreshToken = signAuthToken(
      { id: authUser.id, email: authUser.email },
      'refresh',
      REFRESH_TTL_SECONDS,
    );

    return {
      statusCode: 200,
      message: 'Login berhasil',
      isError: false,
      data: {
        user: authUser,
        access_token: accessToken,
        refresh_token: refreshToken,
        expires_in: ACCESS_TTL_SECONDS,
      },
    };
  }

  async refresh(body: unknown) {
    const raw =
      body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
    const refreshToken =
      typeof raw.refresh_token === 'string' ? raw.refresh_token.trim() : '';

    const payload = refreshToken
      ? verifyAuthToken(refreshToken, 'refresh')
      : null;

    if (!payload) {
      throw new UnauthorizedException({
        statusCode: 401,
        message: ['Refresh token tidak valid atau kedaluwarsa.'],
        isError: true,
        data: null,
      });
    }

    const userId = Number(payload.sub);
    const user = Number.isFinite(userId)
      ? await this.prisma.db.orm.public.User.whereUnique({ id: userId }).first()
      : null;

    if (!user) {
      throw new UnauthorizedException({
        statusCode: 401,
        message: ['Pengguna tidak ditemukan.'],
        isError: true,
        data: null,
      });
    }

    const authUser = this.toAuthUser(user);
    return {
      statusCode: 200,
      message: 'Token berhasil diperbarui',
      isError: false,
      data: {
        user: authUser,
        access_token: signAuthToken(
          { id: authUser.id, email: authUser.email },
          'access',
          ACCESS_TTL_SECONDS,
        ),
        refresh_token: signAuthToken(
          { id: authUser.id, email: authUser.email },
          'refresh',
          REFRESH_TTL_SECONDS,
        ),
        expires_in: ACCESS_TTL_SECONDS,
      },
    };
  }

  async getMe(userIdStr: string) {
    const userId = Number(userIdStr);
    const user = Number.isFinite(userId)
      ? await this.prisma.db.orm.public.User.whereUnique({ id: userId }).first()
      : null;

    if (!user) {
      throw new UnauthorizedException({
        statusCode: 401,
        message: ['Sesi pengguna tidak valid.'],
        isError: true,
        data: null,
      });
    }

    return {
      statusCode: 200,
      message: 'OK',
      isError: false,
      data: {
        user: this.toAuthUser(user),
      },
    };
  }
}
