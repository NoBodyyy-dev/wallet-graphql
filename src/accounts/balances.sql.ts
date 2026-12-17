import { Prisma } from '../generated/prisma/client.js';

export type AccountBalance = {
  id: number;
  currency: string;
  balance: Prisma.Decimal;
  available: Prisma.Decimal;
  sinceSnapshot: number;
};

export function selectBalances(where: Prisma.Sql): Prisma.Sql {
  return Prisma.sql`
    SELECT
      a.id,
      a.currency,
      COALESCE(snap.balance, 0) + i.total - o.total AS balance,
      COALESCE(snap.balance, 0) + i.total - o.total - h.held AS available,
      i.count + o.count AS "sinceSnapshot"
    FROM accounts a
    LEFT JOIN LATERAL (
      SELECT s.balance, s.last_transaction_id
      FROM balance_snapshots s
      WHERE s.account_id = a.id
      ORDER BY s.last_transaction_id DESC
      LIMIT 1
    ) snap ON true
    CROSS JOIN LATERAL (
      SELECT COALESCE(SUM(t.amount), 0) AS total, COUNT(*)::int AS count
      FROM transactions t
      WHERE t.account_to = a.id
        AND t.status = 'COMPLETED'
        AND t.id > COALESCE(snap.last_transaction_id, 0)
    ) i
    CROSS JOIN LATERAL (
      SELECT COALESCE(SUM(t.amount), 0) AS total, COUNT(*)::int AS count
      FROM transactions t
      WHERE t.account_from = a.id
        AND t.status = 'COMPLETED'
        AND t.id > COALESCE(snap.last_transaction_id, 0)
    ) o
    CROSS JOIN LATERAL (
      SELECT COALESCE(SUM(t.amount), 0) AS held
      FROM transactions t
      WHERE t.account_from = a.id
        AND t.status = 'HELD'
        AND NOT EXISTS (
          SELECT 1 FROM transactions c WHERE c.parent_id = t.id
        )
    ) h
    WHERE ${where}
    ORDER BY a.id
  `;
}
