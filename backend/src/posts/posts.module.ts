import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { PostsController } from './posts.controller.js';
import { PostsService } from './posts.service.js';
import { RecommendationsController } from './recommendations.controller.js';

@Module({
  imports: [AuthModule],
  controllers: [PostsController, RecommendationsController],
  providers: [PostsService],
})
export class PostsModule {}
