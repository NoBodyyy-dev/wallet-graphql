import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AccountBalance, selectBalances } from './balances.sql.js';
import { Account } from './models/account.model.js';

@Injectable()
export class AccountsService {
  constructor(private readonly prisma: PrismaService) {}

  findByUserId(userId: number): Promise<Account[]> {
    return this.prisma.$queryRaw<AccountBalance[]>(
      selectBalances(Prisma.sql`a.user_id = ${userId}`),
    );
  }
}
