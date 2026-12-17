import { execSync } from 'node:child_process';
import globalTeardown from './global-teardown.mjs';
import { TEST_DATABASE, adminUrl, runAsAdmin, testUrl } from './test-database.mjs';

export default async function globalSetup() {
  process.env.ADMIN_DATABASE_URL = adminUrl();
  await globalTeardown();
  await runAsAdmin(`CREATE DATABASE ${TEST_DATABASE}`);
  execSync('npx prisma migrate deploy', {
    env: { ...process.env, DATABASE_URL: testUrl() },
    stdio: 'ignore',
  });
}
