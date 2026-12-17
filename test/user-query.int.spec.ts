import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import { TestApp, accountsOf, errorCode, startApp } from './test-app.js';

type Stat = {
  month: string;
  currency: string;
  income: string;
  expense: string;
  count: number;
};

type TransactionView = {
  amount: string;
  direction: string;
  status: string;
  createdAt: string;
};

describe('user query on the seed data', () => {
  let testApp: TestApp;

  beforeAll(async () => {
    testApp = await startApp();
  });

  afterAll(async () => {
    await testApp.app.close();
  });

  async function statsOf(name: string): Promise<Stat[]> {
    const response = await testApp.gql<{ user: { monthlyStats: Stat[] } }>(
      `query($name: String!) { user(name: $name) { monthlyStats { month currency income expense count } } }`,
      { name },
    );
    return response.data?.user.monthlyStats ?? [];
  }

  async function transactionsOf(
    name: string,
    limit: number,
  ): Promise<TransactionView[][]> {
    const response = await testApp.gql<{
      user: { accounts: { transactions: TransactionView[] }[] };
    }>(
      `query($name: String!, $limit: Int!) { user(name: $name) { accounts { transactions(limit: $limit) { amount direction status createdAt } } } }`,
      { name, limit },
    );
    return response.data?.user.accounts.map((a) => a.transactions) ?? [];
  }

  it('returns null for a user that does not exist', async () => {
    const response = await testApp.gql<{ user: null }>(
      '{ user(name: "Nobody") { name } }',
    );
    expect(response.data).toEqual({ user: null });
  });

  it('computes balance and available, with active holds taken out of available', async () => {
    expect(await accountsOf(testApp, 'Alice')).toEqual([
      { currency: 'USD', balance: '5723.68', available: '5423.68' },
      { currency: 'USD', balance: '501.23', available: '301.23' },
      { currency: 'EUR', balance: '972.62', available: '972.62' },
      { currency: 'GBP', balance: '0.00', available: '0.00' },
    ]);
    expect(await accountsOf(testApp, 'Bob')).toEqual([
      { currency: 'USD', balance: '620.57', available: '560.57' },
      { currency: 'EUR', balance: '309.40', available: '309.40' },
      { currency: 'EUR', balance: '150.00', available: '116.67' },
    ]);
    expect(await accountsOf(testApp, 'Charlie')).toEqual([
      { currency: 'USD', balance: '1047.23', available: '1047.23' },
      { currency: 'GBP', balance: '0.00', available: '0.00' },
    ]);
  });

  it('lists the newest transactions first and stops at the limit', async () => {
    const [first, second] = await transactionsOf('Alice', 20);
    expect(first).toHaveLength(20);
    const times = first.map((t) => t.createdAt);
    expect([...times].sort().reverse()).toEqual(times);
    expect(second[0]).toEqual({
      amount: '200.00',
      direction: 'OUT',
      status: 'HELD',
      createdAt: '2026-04-01T12:00:00.000Z',
    });
  });

  it('shows a transfer between two own accounts on both of them', async () => {
    const [first, second] = await transactionsOf('Alice', 100);
    const at = '2026-03-20T12:00:00.000Z';
    expect(first).toContainEqual({
      amount: '500.00',
      direction: 'IN',
      status: 'COMPLETED',
      createdAt: at,
    });
    expect(second).toContainEqual({
      amount: '500.00',
      direction: 'OUT',
      status: 'COMPLETED',
      createdAt: at,
    });
  });

  it.each([0, 101])('refuses a limit of %i', async (limit) => {
    const response = await testApp.gql(
      `{ user(name: "Alice") { accounts { transactions(limit: ${limit}) { amount } } } }`,
    );
    expect(errorCode(response)).toBe('BAD_USER_INPUT');
  });

  it('groups monthly stats by month and currency and leaves out transfers between own accounts', async () => {
    expect(await statsOf('Alice')).toContainEqual({
      month: '2026-03',
      currency: 'USD',
      income: '2500.10',
      expense: '64.50',
      count: 2,
    });
  });

  it('puts a transaction at 07:59:59.999 UTC on March 1st into March, not February', async () => {
    const bob = await statsOf('Bob');
    expect(bob).toContainEqual({
      month: '2026-03',
      currency: 'USD',
      income: '10.00',
      expense: '489.18',
      count: 6,
    });
    expect(bob).toContainEqual({
      month: '2026-02',
      currency: 'USD',
      income: '125.00',
      expense: '575.25',
      count: 3,
    });
  });
});
