import { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { AppModule } from '../src/app.module.js';

const TEMPLATE_DATABASE = 'wallet_test';

async function createDatabaseFromTemplate(): Promise<string> {
  const adminUrl = process.env.ADMIN_DATABASE_URL;
  if (!adminUrl) {
    throw new Error(
      'ADMIN_DATABASE_URL is not set, run through npm run test:int',
    );
  }
  const name = `${TEMPLATE_DATABASE}_${randomUUID().replaceAll('-', '')}`;
  const client = new pg.Client({ connectionString: adminUrl });
  await client.connect();
  try {
    await client.query(`CREATE DATABASE ${name} TEMPLATE ${TEMPLATE_DATABASE}`);
  } finally {
    await client.end();
  }
  const url = new URL(adminUrl);
  url.pathname = `/${name}`;
  return url.toString();
}

export type GqlError = { message: string; extensions?: { code?: string } };
export type GqlResponse<T> = { data: T | null; errors?: GqlError[] };

export type AccountView = {
  currency: string;
  balance: string;
  available: string;
};

export type Receipt = {
  id: number;
  fromAccountId: number | null;
  toAccountId: number | null;
  amount: string;
  status: string;
};

export type TestApp = {
  app: INestApplication;
  gql: <T>(
    query: string,
    variables?: Record<string, unknown>,
  ) => Promise<GqlResponse<T>>;
};

export async function startApp(): Promise<TestApp> {
  process.env.DATABASE_URL = await createDatabaseFromTemplate();
  const app = await NestFactory.create(AppModule, { logger: false });
  await app.listen(0, '127.0.0.1');
  const url = `${await app.getUrl()}/graphql`;

  const gql = async <T>(
    query: string,
    variables?: Record<string, unknown>,
  ): Promise<GqlResponse<T>> => {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ query, variables }),
    });
    return (await response.json()) as GqlResponse<T>;
  };

  return { app, gql };
}

export function errorCode<T>(response: GqlResponse<T>): string {
  return response.errors?.[0]?.extensions?.code ?? 'OK';
}

export function newKey(): string {
  return randomUUID();
}

const RECEIPT_FIELDS = 'id fromAccountId toAccountId amount status';

export function deposit(
  { gql }: TestApp,
  accountId: number,
  amount: string,
  idempotencyKey = newKey(),
): Promise<GqlResponse<{ deposit: Receipt }>> {
  return gql(
    `mutation($input: DepositInput!) { deposit(input: $input) { ${RECEIPT_FIELDS} } }`,
    { input: { accountId, amount, idempotencyKey } },
  );
}

export function withdraw(
  { gql }: TestApp,
  accountId: number,
  amount: string,
  idempotencyKey = newKey(),
): Promise<GqlResponse<{ withdrawal: Receipt }>> {
  return gql(
    `mutation($input: WithdrawalInput!) { withdrawal(input: $input) { ${RECEIPT_FIELDS} } }`,
    { input: { accountId, amount, idempotencyKey } },
  );
}

export function transfer(
  { gql }: TestApp,
  fromAccountId: number,
  toAccountId: number,
  amount: string,
  idempotencyKey = newKey(),
): Promise<GqlResponse<{ transfer: Receipt }>> {
  return gql(
    `mutation($input: TransferInput!) { transfer(input: $input) { ${RECEIPT_FIELDS} } }`,
    { input: { fromAccountId, toAccountId, amount, idempotencyKey } },
  );
}

export async function accountsOf(
  { gql }: TestApp,
  name: string,
): Promise<AccountView[]> {
  const response = await gql<{ user: { accounts: AccountView[] } }>(
    `query($name: String!) { user(name: $name) { accounts { currency balance available } } }`,
    { name },
  );
  if (!response.data) {
    throw new Error(JSON.stringify(response.errors));
  }
  return response.data.user.accounts;
}
