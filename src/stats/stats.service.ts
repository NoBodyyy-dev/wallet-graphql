import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { MonthlyStat } from './models/monthly-stat.model.js';

@Injectable()
export class StatsService {
  constructor(private readonly prisma: PrismaService) {}

  findMonthlyByUserId(userId: number): Promise<MonthlyStat[]> {
    return this.prisma.$queryRaw<MonthlyStat[]>(Prisma.sql`
      WITH own AS (
        SELECT id, currency FROM accounts WHERE user_id = ${userId}
      ),
      moves AS (
        SELECT t.created_at, o.currency, t.amount AS income, 0::numeric AS expense
        FROM transactions t
        JOIN own o ON o.id = t.account_to
        WHERE t.status = 'COMPLETED'
          AND (t.account_from IS NULL OR t.account_from NOT IN (SELECT id FROM own))
        UNION ALL
        SELECT t.created_at, o.currency, 0::numeric, t.amount
        FROM transactions t
        JOIN own o ON o.id = t.account_from
        WHERE t.status = 'COMPLETED'
          AND (t.account_to IS NULL OR t.account_to NOT IN (SELECT id FROM own))
      )
      SELECT
        to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM') AS month,
        currency,
        SUM(income) AS income,
        SUM(expense) AS expense,
        COUNT(*)::int AS count
      FROM moves
      GROUP BY 1, 2
      ORDER BY month DESC, currency
    `);
  }
}
