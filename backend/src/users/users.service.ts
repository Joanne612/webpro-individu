import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  // CREATE
  async create(data: {
    email: string;
    username?: string | null;
    name?: string | null;
  }) {
    return this.prisma.db.orm.public.User.create(data);
  }

  // READ ALL
  async findAll() {
    return this.prisma.db.orm.public.User.all();
  }

  // READ ONE
  async findOne(id: number) {
    const user = await this.prisma.db.orm.public.User
      .whereUnique({ id })
      .first();

    if (!user) {
      throw new NotFoundException(`User dengan ID ${id} tidak ditemukan`);
    }

    return user;
  }

  // UPDATE
  async update(
    id: number,
    data: {
      email?: string;
      username?: string | null;
      name?: string | null;
    },
  ) {
    const user = await this.prisma.db.orm.public.User
      .whereUnique({ id })
      .update(data);

    if (!user) {
      throw new NotFoundException(`User dengan ID ${id} tidak ditemukan`);
    }

    return user;
  }

  // DELETE
  async remove(id: number) {
    const user = await this.prisma.db.orm.public.User
      .whereUnique({ id })
      .delete();

    if (!user) {
      throw new NotFoundException(`User dengan ID ${id} tidak ditemukan`);
    }

    return {
      message: 'User berhasil dihapus',
      data: user,
    };
  }
}
