import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Controller()
export class RecommendationsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('topics/recommendations')
  getTopics() {
    return {
      statusCode: 200,
      message: 'OK',
      isError: false,
      data: [
        { id: '1', name: 'Rekayasa Perangkat Lunak', slug: 'rpl' },
        { id: '2', name: 'Kecerdasan Buatan', slug: 'ai' },
        { id: '3', name: 'Cloud & DevOps', slug: 'cloud-devops' },
      ],
    };
  }

  @Get('profiles/recommendations')
  async getWriters() {
    const users = await this.prisma.db.orm.public.User.all();
    const writers = users.slice(0, 5).map((u) => ({
      id: String(u.id),
      name: u.name || u.username || u.email.split('@')[0],
      avatarUrl: null,
      avatarColor: '#B42318',
      isFollowing: false,
    }));

    return {
      statusCode: 200,
      message: 'OK',
      isError: false,
      data: writers,
    };
  }

  @Get('communities/recommendations')
  getCommunities() {
    return {
      statusCode: 200,
      message: 'OK',
      isError: false,
      data: [
        {
          id: '1',
          title: 'Software Engineering Tel-U',
          description: 'Diskusi arsitektur web, REST API, dan praktik deployment cloud.',
          activeMemberCount: 120,
          isFollowing: false,
          href: '/discover-forums',
        },
      ],
    };
  }
}
