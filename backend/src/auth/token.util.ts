import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { getEnvConfig } from '../config/env.config.js';

export interface AuthTokenPayload {
  sub: string;
  email: string;
  type: 'access' | 'refresh';
  iat: number;
  exp: number;
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
  return Buffer.from(padded, 'base64').toString('utf8');
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = scryptSync(password, salt, 64);
  const expected = Buffer.from(keyHex, 'hex');
  if (derived.length !== expected.length) return false;
  return timingSafeEqual(derived, expected);
}

export function signAuthToken(
  user: { id: string; email: string },
  type: 'access' | 'refresh',
  ttlSeconds: number,
): string {
  const { authSecret } = getEnvConfig();
  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = base64UrlEncode(
    JSON.stringify({
      sub: user.id,
      email: user.email,
      type,
      iat: now,
      exp: now + ttlSeconds,
    } satisfies AuthTokenPayload),
  );
  const signingInput = `${header}.${payload}`;
  const signature = base64UrlEncode(
    createHmac('sha256', authSecret).update(signingInput).digest(),
  );
  return `${signingInput}.${signature}`;
}

export function verifyAuthToken(
  token: string,
  expectedType: 'access' | 'refresh' = 'access',
): AuthTokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [header, payload, signature] = parts;
  const { authSecret } = getEnvConfig();
  const expectedSig = base64UrlEncode(
    createHmac('sha256', authSecret).update(`${header}.${payload}`).digest(),
  );

  const sigBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(base64UrlDecode(payload)) as AuthTokenPayload;
    const now = Math.floor(Date.now() / 1000);
    if (!parsed.sub || !parsed.email || parsed.type !== expectedType || parsed.exp <= now) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
