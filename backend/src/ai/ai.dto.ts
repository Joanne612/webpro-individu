import { BadRequestException } from '@nestjs/common';

export const AI_ASSIST_ACTIONS = [
  'paraphrase',
  'shorten',
  'expand',
  'fix_grammar',
  'formal',
  'casual',
  'custom',
] as const;

export type AiAssistAction = (typeof AI_ASSIST_ACTIONS)[number];

export interface AiAssistDto {
  action: AiAssistAction;
  selectedText: string;
  instruction?: string;
  contextBefore?: string;
  contextAfter?: string;
}

/**
 * Memvalidasi body permintaan bantuan penulisan AI sebelum dikirim ke model LLM.
 * Menolak input tidak lengkap, tipe tidak sesuai, atau panjang teks di luar batas.
 */
export function validateAiAssistDto(body: unknown): AiAssistDto {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new BadRequestException({
      statusCode: 400,
      message: ['Body request harus berupa objek JSON yang valid.'],
      isError: true,
      data: null,
    });
  }

  const raw = body as Record<string, unknown>;
  const errors: string[] = [];

  if (
    typeof raw.action !== 'string' ||
    !AI_ASSIST_ACTIONS.includes(raw.action as AiAssistAction)
  ) {
    errors.push(
      `Jenis aksi tidak valid. Pilihan yang didukung: ${AI_ASSIST_ACTIONS.join(', ')}.`,
    );
  }

  const selectedText =
    typeof raw.selectedText === 'string' ? raw.selectedText.trim() : '';
  if (!selectedText) {
    errors.push('Teks terpilih (selectedText) wajib diisi.');
  } else if (selectedText.length > 4000) {
    errors.push('Teks terpilih maksimal 4000 karakter.');
  }

  let instruction: string | undefined;
  if (raw.instruction !== undefined) {
    if (typeof raw.instruction !== 'string') {
      errors.push('Instruksi harus berupa teks.');
    } else {
      const trimmed = raw.instruction.trim();
      if (trimmed.length > 500) {
        errors.push('Instruksi maksimal 500 karakter.');
      } else if (trimmed.length > 0) {
        instruction = trimmed;
      }
    }
  }

  if (raw.action === 'custom' && !instruction) {
    errors.push('Instruksi wajib diisi untuk aksi kustom.');
  }

  let contextBefore: string | undefined;
  if (raw.contextBefore !== undefined) {
    if (typeof raw.contextBefore !== 'string') {
      errors.push('Konteks sebelum harus berupa teks.');
    } else if (raw.contextBefore.length > 1000) {
      errors.push('Konteks sebelum maksimal 1000 karakter.');
    } else {
      contextBefore = raw.contextBefore;
    }
  }

  let contextAfter: string | undefined;
  if (raw.contextAfter !== undefined) {
    if (typeof raw.contextAfter !== 'string') {
      errors.push('Konteks sesudah harus berupa teks.');
    } else if (raw.contextAfter.length > 1000) {
      errors.push('Konteks sesudah maksimal 1000 karakter.');
    } else {
      contextAfter = raw.contextAfter;
    }
  }

  if (errors.length > 0) {
    throw new BadRequestException({
      statusCode: 400,
      message: errors,
      isError: true,
      data: null,
    });
  }

  return {
    action: raw.action as AiAssistAction,
    selectedText,
    ...(instruction ? { instruction } : {}),
    ...(contextBefore ? { contextBefore } : {}),
    ...(contextAfter ? { contextAfter } : {}),
  };
}
