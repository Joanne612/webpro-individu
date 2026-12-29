import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { BearerAuthGuard } from '../auth/bearer-auth.guard.js';
import { validateAiAssistDto } from './ai.dto.js';
import { AiService } from './ai.service.js';

/**
 * Controller endpoint AI backend yang hanya dapat diakses pengguna terautentikasi.
 */
@Controller('ai')
@UseGuards(BearerAuthGuard)
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('assist')
  @HttpCode(200)
  async assist(@Body() body: unknown) {
    const dto = validateAiAssistDto(body);
    const result = await this.aiService.assistWriting(dto);

    return {
      statusCode: 200,
      message: 'Bantuan AI berhasil diproses',
      isError: false,
      data: result,
    };
  }
}
