import { BadRequestException } from '@nestjs/common';
import { validateAiAssistDto } from './ai.dto.js';

describe('validateAiAssistDto', () => {
  it('menerima payload valid dan men-trim spasi tepi (happy path)', () => {
    const result = validateAiAssistDto({
      action: 'paraphrase',
      selectedText: '  Microservices membagi aplikasi besar menjadi layanan kecil.  ',
    });

    expect(result).toEqual({
      action: 'paraphrase',
      selectedText: 'Microservices membagi aplikasi besar menjadi layanan kecil.',
    });
  });

  it('menolak aksi custom tanpa instruksi dengan BadRequestException (invalid input)', () => {
    expect(() =>
      validateAiAssistDto({
        action: 'custom',
        selectedText: 'Contoh paragraf artikel.',
        instruction: '   ',
      }),
    ).toThrow(BadRequestException);
  });

  it('menolak action tidak dikenal atau selectedText kosong (edge case)', () => {
    expect(() =>
      validateAiAssistDto({
        action: 'delete_all',
        selectedText: '',
      }),
    ).toThrow(BadRequestException);
  });
});
