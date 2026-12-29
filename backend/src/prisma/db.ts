import 'dotenv/config';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import type { Contract } from './contract.d.js';
import contractJson from './contract.json' with { type: 'json' };

export const contract = contractFromJson<Contract>(contractJson);

const databaseUrl = process.env['DATABASE_URL']?.trim();
if (!databaseUrl) {
  throw new Error(
    '[DATABASE ERROR] Environment variable DATABASE_URL wajib diatur sebelum menjalankan backend.',
  );
}

export const db = postgres({
  contract,
  url: databaseUrl,
});
