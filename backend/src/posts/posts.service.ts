import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

function extractTextFromTiptap(content: unknown): string {
  if (typeof content === 'string') {
    return content;
  }
  if (!content || typeof content !== 'object') {
    return '';
  }

  const chunks: string[] = [];
  const walk = (node: unknown) => {
    if (!node || typeof node !== 'object') return;
    const obj = node as Record<string, unknown>;
    if (typeof obj.text === 'string') {
      chunks.push(obj.text);
    }
    if (Array.isArray(obj.content)) {
      for (const child of obj.content) {
        walk(child);
      }
    }
  };
  walk(content);
  return chunks.join(' ').trim();
}

function serializeContent(raw: unknown): string {
  if (typeof raw === 'string') return raw;
  if (raw && typeof raw === 'object') return JSON.stringify(raw);
  return JSON.stringify({ type: 'doc', content: [{ type: 'paragraph' }] });
}

function parseContent(raw: string | null): unknown {
  if (!raw) return { type: 'doc', content: [{ type: 'paragraph' }] };
  try {
    return JSON.parse(raw);
  } catch {
    return {
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: raw }] }],
    };
  }
}

@Injectable()
export class PostsService {
  constructor(private readonly prisma: PrismaService) {}

  private toArticleDto(
    post: {
      id: number;
      title: string;
      subtitle: string | null;
      content: string | null;
      excerpt: string | null;
      status: string;
      publishedAt: Date | null;
      authorId: number;
      createdAt: Date;
      updatedAt: Date;
    },
    author?: { id: number; name: string | null; username: string | null; email: string } | null,
  ) {
    const plain = extractTextFromTiptap(parseContent(post.content));
    const words = plain ? plain.split(/\s+/).length : 0;
    const readingTimeMinutes = Math.max(1, Math.ceil(words / 200));

    return {
      id: String(post.id),
      title: post.title,
      subtitle: post.subtitle,
      content: parseContent(post.content),
      excerpt: post.excerpt || plain.slice(0, 160) || null,
      coverImageUrl: null,
      readingTimeMinutes,
      status: post.status.toLowerCase() === 'published' ? 'published' : 'draft',
      slug: `article-${post.id}`,
      publishedAt: post.publishedAt ? post.publishedAt.toISOString() : null,
      createdAt: post.createdAt.toISOString(),
      updatedAt: post.updatedAt.toISOString(),
      topic: 'Rekayasa Perangkat Lunak',
      author: {
        id: String(author?.id ?? post.authorId),
        displayName:
          author?.name || author?.username || author?.email?.split('@')[0] || 'Civitas Tel-U',
        avatarUrl: null,
        username: author?.username || null,
      },
      stats: {
        likesCount: 0,
        commentsCount: 0,
        repostsCount: 0,
      },
      isLiked: false,
      isBookmarked: false,
      isReposted: false,
    };
  }

  async getFeed() {
    const posts = await this.prisma.db.orm.public.Post.all();
    const users = await this.prisma.db.orm.public.User.all();
    const userMap = new Map(users.map((u) => [u.id, u]));

    const published = posts
      .filter((p) => p.status.toUpperCase() === 'PUBLISHED')
      .sort(
        (a, b) =>
          (b.publishedAt?.getTime() ?? b.createdAt.getTime()) -
          (a.publishedAt?.getTime() ?? a.createdAt.getTime()),
      );

    return {
      statusCode: 200,
      message: 'OK',
      isError: false,
      data: published.map((p) => this.toArticleDto(p, userMap.get(p.authorId))),
    };
  }

  async getMyArticles(authorIdStr: string) {
    const authorId = Number(authorIdStr);
    const posts = await this.prisma.db.orm.public.Post.all();
    const author = await this.prisma.db.orm.public.User
      .whereUnique({ id: authorId })
      .first();

    const mine = posts
      .filter((p) => p.authorId === authorId)
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());

    return {
      statusCode: 200,
      message: 'OK',
      isError: false,
      data: {
        items: mine.map((p) => this.toArticleDto(p, author)),
        nextCursor: null,
      },
    };
  }

  async createDraft(authorIdStr: string, body: Record<string, unknown>) {
    const authorId = Number(authorIdStr);
    const title =
      typeof body?.title === 'string' && body.title.trim()
        ? body.title.trim()
        : 'Draf Tanpa Judul';
    const subtitle =
      typeof body?.subtitle === 'string' ? body.subtitle.trim() || null : null;
    const content = serializeContent(body?.content);
    const plain = extractTextFromTiptap(body?.content);

    const created = await this.prisma.db.orm.public.Post.create({
      title,
      subtitle,
      content,
      excerpt: plain.slice(0, 160) || null,
      status: 'DRAFT',
      authorId,
    });

    const author = await this.prisma.db.orm.public.User
      .whereUnique({ id: authorId })
      .first();

    return {
      statusCode: 201,
      message: 'Draft berhasil dibuat',
      isError: false,
      data: this.toArticleDto(created, author),
    };
  }

  async getById(idStr: string) {
    const id = Number(idStr);
    if (!Number.isFinite(id)) {
      throw new NotFoundException({
        statusCode: 404,
        message: ['Artikel tidak ditemukan.'],
        isError: true,
        data: null,
      });
    }

    const post = await this.prisma.db.orm.public.Post
      .whereUnique({ id })
      .first();

    if (!post) {
      throw new NotFoundException({
        statusCode: 404,
        message: ['Artikel tidak ditemukan.'],
        isError: true,
        data: null,
      });
    }

    const author = await this.prisma.db.orm.public.User
      .whereUnique({ id: post.authorId })
      .first();

    return {
      statusCode: 200,
      message: 'OK',
      isError: false,
      data: this.toArticleDto(post, author),
    };
  }

  async updateArticle(
    idStr: string,
    authorIdStr: string,
    body: Record<string, unknown>,
  ) {
    const id = Number(idStr);
    const authorId = Number(authorIdStr);
    const existing = Number.isFinite(id)
      ? await this.prisma.db.orm.public.Post.whereUnique({ id }).first()
      : null;

    if (!existing) {
      throw new NotFoundException({
        statusCode: 404,
        message: ['Artikel tidak ditemukan.'],
        isError: true,
        data: null,
      });
    }
    if (existing.authorId !== authorId) {
      throw new ForbiddenException({
        statusCode: 403,
        message: ['Anda tidak memiliki izin mengubah artikel ini.'],
        isError: true,
        data: null,
      });
    }

    const nextContent =
      body?.content !== undefined ? serializeContent(body.content) : existing.content;
    const plain = extractTextFromTiptap(parseContent(nextContent));

    const updated = await this.prisma.db.orm.public.Post
      .whereUnique({ id })
      .update({
        ...(typeof body?.title === 'string' && body.title.trim()
          ? { title: body.title.trim() }
          : {}),
        ...(body?.subtitle !== undefined
          ? {
              subtitle:
                typeof body.subtitle === 'string'
                  ? body.subtitle.trim() || null
                  : null,
            }
          : {}),
        content: nextContent,
        excerpt: plain.slice(0, 160) || null,
      });

    const author = await this.prisma.db.orm.public.User
      .whereUnique({ id: authorId })
      .first();

    return {
      statusCode: 200,
      message: 'Artikel diperbarui',
      isError: false,
      data: this.toArticleDto(updated!, author),
    };
  }

  async publishArticle(idStr: string, authorIdStr: string) {
    const id = Number(idStr);
    const authorId = Number(authorIdStr);
    const existing = Number.isFinite(id)
      ? await this.prisma.db.orm.public.Post.whereUnique({ id }).first()
      : null;

    if (!existing) {
      throw new NotFoundException({
        statusCode: 404,
        message: ['Artikel tidak ditemukan.'],
        isError: true,
        data: null,
      });
    }
    if (existing.authorId !== authorId) {
      throw new ForbiddenException({
        statusCode: 403,
        message: ['Anda tidak memiliki izin mempublikasikan artikel ini.'],
        isError: true,
        data: null,
      });
    }

    const updated = await this.prisma.db.orm.public.Post
      .whereUnique({ id })
      .update({
        status: 'PUBLISHED',
        publishedAt: existing.publishedAt ?? new Date(),
      });

    const author = await this.prisma.db.orm.public.User
      .whereUnique({ id: authorId })
      .first();

    return {
      statusCode: 200,
      message: 'Artikel berhasil dipublikasikan',
      isError: false,
      data: this.toArticleDto(updated!, author),
    };
  }

  async unpublishArticle(idStr: string, authorIdStr: string) {
    const id = Number(idStr);
    const authorId = Number(authorIdStr);
    const existing = Number.isFinite(id)
      ? await this.prisma.db.orm.public.Post.whereUnique({ id }).first()
      : null;

    if (!existing) {
      throw new NotFoundException({
        statusCode: 404,
        message: ['Artikel tidak ditemukan.'],
        isError: true,
        data: null,
      });
    }
    if (existing.authorId !== authorId) {
      throw new ForbiddenException({
        statusCode: 403,
        message: ['Anda tidak memiliki izin mengubah status artikel ini.'],
        isError: true,
        data: null,
      });
    }

    const updated = await this.prisma.db.orm.public.Post
      .whereUnique({ id })
      .update({ status: 'DRAFT' });

    const author = await this.prisma.db.orm.public.User
      .whereUnique({ id: authorId })
      .first();

    return {
      statusCode: 200,
      message: 'Publikasi artikel dibatalkan',
      isError: false,
      data: this.toArticleDto(updated!, author),
    };
  }

  async removeArticle(idStr: string, authorIdStr: string) {
    const id = Number(idStr);
    const authorId = Number(authorIdStr);
    const existing = Number.isFinite(id)
      ? await this.prisma.db.orm.public.Post.whereUnique({ id }).first()
      : null;

    if (!existing) {
      throw new NotFoundException({
        statusCode: 404,
        message: ['Artikel tidak ditemukan.'],
        isError: true,
        data: null,
      });
    }
    if (existing.authorId !== authorId) {
      throw new ForbiddenException({
        statusCode: 403,
        message: ['Anda tidak memiliki izin menghapus artikel ini.'],
        isError: true,
        data: null,
      });
    }

    await this.prisma.db.orm.public.Post.whereUnique({ id }).delete();

    return {
      statusCode: 200,
      message: 'Artikel berhasil dihapus',
      isError: false,
      data: null,
    };
  }
}
