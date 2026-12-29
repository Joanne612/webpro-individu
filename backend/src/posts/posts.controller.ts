import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  BearerAuthGuard,
  type AuthenticatedRequest,
} from '../auth/bearer-auth.guard.js';
import { PostsService } from './posts.service.js';

@Controller('articles')
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  @Get('feed')
  getFeed() {
    return this.postsService.getFeed();
  }

  @Get('me')
  @UseGuards(BearerAuthGuard)
  getMyArticles(@Req() req: AuthenticatedRequest) {
    return this.postsService.getMyArticles(req.user!.id);
  }

  @Post()
  @HttpCode(201)
  @UseGuards(BearerAuthGuard)
  createDraft(
    @Req() req: AuthenticatedRequest,
    @Body() body: Record<string, unknown>,
  ) {
    return this.postsService.createDraft(req.user!.id, body ?? {});
  }

  @Get(':id')
  getById(@Param('id') id: string) {
    return this.postsService.getById(id);
  }

  @Patch(':id')
  @UseGuards(BearerAuthGuard)
  updateArticle(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
    @Body() body: Record<string, unknown>,
  ) {
    return this.postsService.updateArticle(id, req.user!.id, body ?? {});
  }

  @Post(':id/publish')
  @HttpCode(200)
  @UseGuards(BearerAuthGuard)
  publishArticle(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    return this.postsService.publishArticle(id, req.user!.id);
  }

  @Post(':id/unpublish')
  @HttpCode(200)
  @UseGuards(BearerAuthGuard)
  unpublishArticle(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    return this.postsService.unpublishArticle(id, req.user!.id);
  }

  @Delete(':id')
  @UseGuards(BearerAuthGuard)
  removeArticle(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    return this.postsService.removeArticle(id, req.user!.id);
  }
}
