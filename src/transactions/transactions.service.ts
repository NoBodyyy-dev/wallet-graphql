import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { Transaction } from './models/transaction.model.js';

export type AccountTransaction = Transaction & { accountId: number };

@Injectable()
export class TransactionsService {
  constructor(private readonly prisma: PrismaService) {}

  findLatestByAccountIds(
    accountIds: number[],
    limit: number,
  ): Promise<AccountTransaction[]> {
    return this.prisma.$queryRaw<AccountTransaction[]>(Prisma.sql`
      SELECT acc.id AS "accountId", x.*
      FROM unnest(${accountIds}::int[]) AS acc(id)
      CROSS JOIN LATERAL (
        (
          SELECT t.id, t.amount, t.status, t.created_at AS "createdAt", 'IN' AS direction
          FROM transactions t
          WHERE t.account_to = acc.id
          ORDER BY t.created_at DESC, t.id DESC
          LIMIT ${limit}
        )
        UNION ALL
        (
          SELECT t.id, t.amount, t.status, t.created_at AS "createdAt", 'OUT' AS direction
          FROM transactions t
          WHERE t.account_from = acc.id
          ORDER BY t.created_at DESC, t.id DESC
          LIMIT ${limit}
        )
        ORDER BY "createdAt" DESC, id DESC
        LIMIT ${limit}
      ) x
    `);
  }
}
