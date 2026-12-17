import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { Account } from './models/account.model.js';

@Injectable()
export class AccountsService {
  constructor(private readonly prisma: PrismaService) {}

  findByUserId(userId: number): Promise<Account[]> {
    return this.prisma.$queryRaw<Account[]>(Prisma.sql`
      SELECT
        a.id,
        a.currency,
        COALESCE(snap.balance, 0) + i.total - o.total AS balance,
        COALESCE(snap.balance, 0) + i.total - o.total - h.held AS available
      FROM accounts a
      LEFT JOIN LATERAL (
        SELECT s.balance, s.last_transaction_id
        FROM balance_snapshots s
        WHERE s.account_id = a.id
        ORDER BY s.last_transaction_id DESC
        LIMIT 1
      ) snap ON true
      CROSS JOIN LATERAL (
        SELECT COALESCE(SUM(t.amount), 0) AS total
        FROM transactions t
        WHERE t.account_to = a.id
          AND t.status = 'COMPLETED'
          AND t.id > COALESCE(snap.last_transaction_id, 0)
      ) i
      CROSS JOIN LATERAL (
        SELECT COALESCE(SUM(t.amount), 0) AS total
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
      WHERE a.user_id = ${userId}
      ORDER BY a.id
    `);
  }
}
