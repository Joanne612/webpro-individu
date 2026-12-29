export interface AppEnvConfig {
  nodeEnv: string;
  port: number;
  databaseUrl: string;
  directUrl: string;
  corsOrigins: string[];
  authSecret: string;
  aiProvider: 'groq' | 'gemini' | 'openrouter';
  aiModel: string;
  aiApiKey: string;
  aiTimeoutMs: number;
  groqApiUrl: string;
  geminiApiUrl: string;
  openrouterApiUrl: string;
}

const DEFAULT_DEV_AUTH_SECRET = 'dev-only-insecure-secret-change-in-production-32chars';

/**
 * Mem-parsing daftar origin CORS yang dipisahkan koma dari `CORS_ORIGIN`.
 * Menolak wildcard `*` untuk mencegah kebocoran data lintas asal sembarangan.
 */
export function parseCorsOrigins(rawOrigin?: string): string[] {
  if (!rawOrigin || !rawOrigin.trim()) {
    return [];
  }

  return rawOrigin
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter((origin) => origin.length > 0 && origin !== '*');
}

/**
 * Mengambil seluruh konfigurasi runtime aplikasi dari environment variables.
 */
export function getEnvConfig(): AppEnvConfig {
  const nodeEnv = (process.env.NODE_ENV ?? 'development').trim();
  const parsedPort = Number(process.env.PORT ?? 8000);
  const port = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 8000;

  const rawProvider = (process.env.AI_PROVIDER ?? 'groq').trim().toLowerCase();
  const aiProvider =
    rawProvider === 'gemini' || rawProvider === 'openrouter' || rawProvider === 'groq'
      ? rawProvider
      : 'groq';

  const parsedTimeout = Number(process.env.AI_TIMEOUT_MS ?? 15000);
  const aiTimeoutMs =
    Number.isFinite(parsedTimeout) && parsedTimeout >= 1000 ? parsedTimeout : 15000;

  const corsOrigins = parseCorsOrigins(process.env.CORS_ORIGIN);

  const aiApiKey =
    process.env.AI_API_KEY?.trim() ||
    (aiProvider === 'groq' ? process.env.GROQ_API_KEY?.trim() : undefined) ||
    (aiProvider === 'gemini' ? process.env.GEMINI_API_KEY?.trim() : undefined) ||
    (aiProvider === 'openrouter' ? process.env.OPENROUTER_API_KEY?.trim() : undefined) ||
    '';

  const defaultModel =
    aiProvider === 'gemini'
      ? 'gemini-2.0-flash'
      : aiProvider === 'openrouter'
        ? 'meta-llama/llama-3.1-8b-instruct:free'
        : 'openai/gpt-oss-20b';

  return {
    nodeEnv,
    port,
    databaseUrl: process.env.DATABASE_URL?.trim() ?? '',
    directUrl: process.env.DIRECT_URL?.trim() || process.env.DATABASE_URL?.trim() || '',
    corsOrigins: corsOrigins.length > 0 ? corsOrigins : ['http://localhost:3000'],
    authSecret: process.env.AUTH_SECRET?.trim() || DEFAULT_DEV_AUTH_SECRET,
    aiProvider,
    aiModel: process.env.AI_MODEL?.trim() || defaultModel,
    aiApiKey,
    aiTimeoutMs,
    groqApiUrl:
      process.env.GROQ_API_URL?.trim() ||
      'https://api.groq.com/openai/v1/chat/completions',
    geminiApiUrl:
      process.env.GEMINI_API_URL?.trim() ||
      'https://generativelanguage.googleapis.com/v1beta/models',
    openrouterApiUrl:
      process.env.OPENROUTER_API_URL?.trim() ||
      'https://openrouter.ai/api/v1/chat/completions',
  };
}

/**
 * Validasi fail-fast saat proses boot di lingkungan production.
 * Menghentikan startup dengan pesan jelas bila konfigurasi wajib belum diatur.
 */
export function validateProductionEnv(): void {
  const isProd = (process.env.NODE_ENV ?? '').trim() === 'production';
  if (!isProd) {
    return;
  }

  const missing: string[] = [];
  if (!process.env.DATABASE_URL?.trim()) missing.push('DATABASE_URL');
  if (parseCorsOrigins(process.env.CORS_ORIGIN).length === 0) {
    missing.push('CORS_ORIGIN (origin spesifik tanpa *)');
  }
  const authSecret = process.env.AUTH_SECRET?.trim() ?? '';
  if (authSecret.length < 32 || authSecret === DEFAULT_DEV_AUTH_SECRET) {
    missing.push('AUTH_SECRET (minimal 32 karakter acak)');
  }
  if (!getEnvConfig().aiApiKey) {
    missing.push('AI_API_KEY');
  }

  if (missing.length > 0) {
    throw new Error(
      `[CONFIG ERROR] Environment variable wajib production belum valid: ${missing.join(', ')}`,
    );
  }
}
