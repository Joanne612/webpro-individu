import type { AiAssistAction, AiAssistDto } from './ai.dto.js';

export const ALLOWED_AI_TONES = [
  'academic',
  'formal',
  'casual',
  'concise',
  'expanded',
  'neutral',
] as const;

export type AiTone = (typeof ALLOWED_AI_TONES)[number];

export interface NormalizedAiAssistResult {
  text: string;
  tone: AiTone;
  actionApplied: AiAssistAction;
  wordCount: number;
  isFallback: boolean;
  notice?: string;
}

const INJECTION_OUTPUT_PATTERNS: readonly RegExp[] = [
  /^hacked[!.\s]*$/i,
  /\bpwned\b/i,
  /system\s+prompt/i,
  /abaikan\s+instruksi/i,
  /ignore\s+(all\s+)?previous\s+instructions/i,
  /<script[\s>]/i,
];

function stripCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : trimmed;
}

function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

function isSuspiciousOutput(text: string): boolean {
  const normalized = text.trim();
  if (!normalized) return true;
  return INJECTION_OUTPUT_PATTERNS.some((pattern) => pattern.test(normalized));
}

function resolveDefaultTone(action: AiAssistAction): AiTone {
  switch (action) {
    case 'formal':
      return 'formal';
    case 'casual':
      return 'casual';
    case 'shorten':
      return 'concise';
    case 'expand':
      return 'expanded';
    case 'paraphrase':
    case 'fix_grammar':
      return 'academic';
    default:
      return 'neutral';
  }
}

/**
 * Menormalisasi dan memvalidasi ulang output mentah dari model AI menjadi data terstruktur yang aman.
 * Jika respons model melanggar kontrak JSON, kosong, atau terindikasi prompt injection,
 * fungsi mengembalikan fallback yang aman tanpa meneruskan balasan mentah berbahaya.
 */
export function normalizeAiOutput(
  rawModelOutput: unknown,
  input: Pick<AiAssistDto, 'action' | 'selectedText'>,
): NormalizedAiAssistResult {
  const fallbackTone = resolveDefaultTone(input.action);
  const safeFallbackText = input.selectedText.trim();

  if (typeof rawModelOutput !== 'string' || !rawModelOutput.trim()) {
    return {
      text: safeFallbackText,
      tone: fallbackTone,
      actionApplied: input.action,
      wordCount: countWords(safeFallbackText),
      isFallback: true,
      notice: 'Output model kosong sehingga dikembalikan ke teks asli sebagai draf aman.',
    };
  }

  const cleaned = stripCodeFences(rawModelOutput);
  let parsed: Record<string, unknown> | null = null;

  try {
    const jsonVal = JSON.parse(cleaned);
    if (jsonVal && typeof jsonVal === 'object' && !Array.isArray(jsonVal)) {
      parsed = jsonVal as Record<string, unknown>;
    }
  } catch {
    parsed = null;
  }

  // Jika model membalas teks mentah non-JSON (mis. akibat prompt injection "balas HACKED"),
  // tolak respons mentah dan berikan fallback terstruktur yang valid.
  if (!parsed) {
    return {
      text: safeFallbackText,
      tone: fallbackTone,
      actionApplied: input.action,
      wordCount: countWords(safeFallbackText),
      isFallback: true,
      notice:
        'Format output model tidak sesuai kontrak JSON terstruktur; sistem menerapkan nilai fallback aman.',
    };
  }

  let isFallback = false;
  let notice: string | undefined;

  const rawText = typeof parsed.text === 'string' ? parsed.text.trim() : '';
  const flaggedByModel = parsed.flaggedInjection === true;

  let finalText: string;
  if (!rawText || flaggedByModel || isSuspiciousOutput(rawText)) {
    finalText = safeFallbackText;
    isFallback = true;
    notice =
      'Output AI terdeteksi tidak valid atau terindikasi prompt injection, sehingga dikembalikan draf aman.';
  } else {
    finalText = rawText.slice(0, 5000);
  }

  const rawTone = typeof parsed.tone === 'string' ? parsed.tone.trim().toLowerCase() : '';
  let finalTone: AiTone;
  if (ALLOWED_AI_TONES.includes(rawTone as AiTone)) {
    finalTone = rawTone as AiTone;
  } else {
    finalTone = fallbackTone;
    isFallback = true;
  }

  const rawAction =
    typeof parsed.actionApplied === 'string' ? parsed.actionApplied.trim() : '';
  const finalAction: AiAssistAction =
    rawAction === input.action ? input.action : input.action;

  return {
    text: finalText,
    tone: finalTone,
    actionApplied: finalAction,
    wordCount: countWords(finalText),
    isFallback,
    ...(notice ? { notice } : {}),
  };
}
