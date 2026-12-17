import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import { Prisma } from '../src/generated/prisma/client.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import {
  GqlResponse,
  TestApp,
  accountsOf,
  deposit,
  errorCode,
  newKey,
  startApp,
  transfer,
  withdraw,
} from './test-app.js';

function countCodes(codes: string[]): Record<string, number> {
  return codes.reduce<Record<string, number>>((acc, code) => {
    acc[code] = (acc[code] ?? 0) + 1;
    return acc;
  }, {});
}

describe('deposit, withdrawal and transfer', () => {
  let testApp: TestApp;
  let prisma: PrismaService;

  beforeAll(async () => {
    testApp = await startApp();
    prisma = new PrismaService();
  });

  afterAll(async () => {
    await prisma.$disconnect();
    await testApp.app.close();
  });

  describe('a single request', () => {
    it('adds a deposit to the balance', async () => {
      const response = await deposit(testApp, 104, '25.50');
      expect(response.data?.deposit).toMatchObject({
        fromAccountId: null,
        toAccountId: 104,
        amount: '25.50',
        status: 'COMPLETED',
      });
      expect((await accountsOf(testApp, 'Alice'))[3]).toEqual({
        currency: 'GBP',
        balance: '25.50',
        available: '25.50',
      });
    });

    it('moves money between two accounts in the same currency', async () => {
      const response = await transfer(testApp, 202, 203, '9.40');
      expect(errorCode(response)).toBe('OK');
      const [, from, to] = await accountsOf(testApp, 'Bob');
      expect(from.balance).toBe('300.00');
      expect(to.balance).toBe('159.40');
    });

    it('lets a withdrawal take exactly what is available but not a cent more, keeping holds aside', async () => {
      expect(errorCode(await withdraw(testApp, 101, '5423.69'))).toBe(
        'INSUFFICIENT_FUNDS',
      );
      expect(errorCode(await withdraw(testApp, 101, '5423.68'))).toBe('OK');
      expect((await accountsOf(testApp, 'Alice'))[0]).toEqual({
        currency: 'USD',
        balance: '300.00',
        available: '0.00',
      });
      expect(errorCode(await withdraw(testApp, 101, '0.01'))).toBe(
        'INSUFFICIENT_FUNDS',
      );
    });

    it.each<[string, () => Promise<GqlResponse<unknown>>]>([
      ['CURRENCY_MISMATCH', () => transfer(testApp, 102, 103, '1.00')],
      ['SAME_ACCOUNT', () => transfer(testApp, 102, 102, '1.00')],
      ['ACCOUNT_NOT_FOUND', () => deposit(testApp, 999999, '1.00')],
      ['INVALID_AMOUNT', () => deposit(testApp, 102, '0.00')],
      ['BAD_USER_INPUT', () => deposit(testApp, 102, '-1')],
      ['INVALID_IDEMPOTENCY_KEY', () => deposit(testApp, 102, '1.00', 'abc')],
    ])('answers %s', async (code, send) => {
      expect(errorCode(await send())).toBe(code);
    });
  });

  describe('idempotency', () => {
    it('returns the same transaction for a repeated key and does not move money twice', async () => {
      const key = newKey();
      const first = await deposit(testApp, 302, '10.00', key);
      const second = await deposit(testApp, 302, '10.00', key);
      expect(second.data?.deposit.id).toBe(first.data?.deposit.id);
      expect((await accountsOf(testApp, 'Charlie'))[1].balance).toBe('10.00');
    });

    it('refuses a used key with other parameters', async () => {
      const key = newKey();
      await deposit(testApp, 302, '1.00', key);
      expect(errorCode(await deposit(testApp, 302, '2.00', key))).toBe(
        'IDEMPOTENCY_CONFLICT',
      );
      expect(errorCode(await withdraw(testApp, 302, '1.00', key))).toBe(
        'IDEMPOTENCY_CONFLICT',
      );
    });
  });

  describe('concurrent requests', () => {
    it('never lets parallel withdrawals spend more than is available', async () => {
      const responses = await Promise.all(
        Array.from({ length: 20 }, () => withdraw(testApp, 102, '100.00')),
      );
      expect(countCodes(responses.map(errorCode))).toEqual({
        OK: 3,
        INSUFFICIENT_FUNDS: 17,
      });
      expect((await accountsOf(testApp, 'Alice'))[1]).toEqual({
        currency: 'USD',
        balance: '201.23',
        available: '1.23',
      });
    });

    it('creates one transaction when the same key arrives in parallel', async () => {
      const key = newKey();
      const responses = await Promise.all(
        Array.from({ length: 10 }, () => deposit(testApp, 301, '7.00', key)),
      );
      const ids = new Set(responses.map((r) => r.data?.deposit.id));
      expect(ids.size).toBe(1);
      expect((await accountsOf(testApp, 'Charlie'))[0].balance).toBe('1054.23');
    });

    it('finishes opposite transfers between two accounts without a deadlock', async () => {
      await deposit(testApp, 801, '100.00');
      const responses = await Promise.all(
        Array.from({ length: 40 }, (_, i) =>
          i % 2 === 0
            ? transfer(testApp, 201, 801, '1.00')
            : transfer(testApp, 801, 201, '1.00'),
        ),
      );
      expect(countCodes(responses.map(errorCode))).toEqual({ OK: 40 });
      expect((await accountsOf(testApp, 'Bob'))[0].balance).toBe('620.57');
    });
  });

  describe('balance snapshots', () => {
    it('writes a snapshot after 100 transactions and keeps the balance the same', async () => {
      const before = (await accountsOf(testApp, 'Alice Jr'))[0].balance;
      for (let i = 0; i < 120; i++) {
        await deposit(testApp, 1001, '1.25');
      }

      const snapshots = await prisma.balanceSnapshot.findMany({
        where: { accountId: 1001 },
      });
      expect(snapshots).toHaveLength(1);

      const [snapshot] = snapshots;
      const upToSnapshot = await prisma.transaction.findMany({
        where: {
          status: 'COMPLETED',
          id: { lte: snapshot.lastTransactionId },
          OR: [{ accountFromId: 1001 }, { accountToId: 1001 }],
        },
      });
      const direct = upToSnapshot.reduce(
        (sum, t) =>
          t.accountToId === 1001 ? sum.plus(t.amount) : sum.minus(t.amount),
        new Prisma.Decimal(0),
      );
      expect(snapshot.balance.toFixed(2)).toBe(direct.toFixed(2));

      const after = (await accountsOf(testApp, 'Alice Jr'))[0].balance;
      expect(Number(after) - Number(before)).toBeCloseTo(150, 2);
    });
  });
});
