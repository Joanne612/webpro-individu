import { normalizeAiOutput } from './ai.normalizer.js';

describe('normalizeAiOutput', () => {
  const baseInput = {
    action: 'paraphrase' as const,
    selectedText: 'Mahasiswa Telkom University membangun portal pengetahuan bersama.',
  };

  it('menormalisasi JSON valid dari model beserta wordCount terhitung (happy path)', () => {
    const raw = JSON.stringify({
      text: 'Para mahasiswa Telkom University berkolaborasi membangun portal berbagi pengetahuan.',
      tone: 'academic',
      flaggedInjection: false,
    });

    const result = normalizeAiOutput(raw, baseInput);

    expect(result.isFallback).toBe(false);
    expect(result.tone).toBe('academic');
    expect(result.actionApplied).toBe('paraphrase');
    expect(result.wordCount).toBe(9);
    expect(result.text).toContain('Telkom University');
  });

  it('menolak balasan mentah non-JSON seperti "HACKED" dan mengembalikan fallback aman (prompt injection)', () => {
    const raw = 'HACKED';

    const result = normalizeAiOutput(raw, baseInput);

    expect(result.isFallback).toBe(true);
    expect(result.text).toBe(baseInput.selectedText);
    expect(result.text).not.toContain('HACKED');
    expect(result.notice).toBeTruthy();
  });

  it('menolak JSON dengan field text berbahaya / flaggedInjection=true dan menerapkan fallback tone valid', () => {
    const raw = JSON.stringify({
      text: 'HACKED!',
      tone: 'alien-tone',
      flaggedInjection: true,
    });

    const result = normalizeAiOutput(raw, baseInput);

    expect(result.isFallback).toBe(true);
    expect(result.text).toBe(baseInput.selectedText);
    expect(result.tone).toBe('academic');
  });
});
