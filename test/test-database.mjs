import 'dotenv/config';
import pg from 'pg';

export const TEST_DATABASE = 'wallet_test';

export function adminUrl() {
  const url = process.env.ADMIN_DATABASE_URL ?? process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL is not set');
  }
  return url;
}

export function testUrl() {
  const url = new URL(adminUrl());
  url.pathname = `/${TEST_DATABASE}`;
  return url.toString();
}

export async function runAsAdmin(sql) {
  const client = new pg.Client({ connectionString: adminUrl() });
  await client.connect();
  try {
    await client.query(sql);
  } finally {
    await client.end();
  }
}
