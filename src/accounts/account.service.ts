import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { Account } from './models/account.model.js';

@Injectable()
export class AccountsService {
  constructor(private readonly prisma: PrismaService) {}

  async findByUserId(userId: number): Promise<Account[]> {
    const rows = await this.prisma.account.findMany({
      where: { userId },
      orderBy: { id: 'asc' },
    });

    return rows.map((row) => ({
      ...row,
      balance: new Prisma.Decimal(0),
      available: new Prisma.Decimal(0),
    }));
  }
}
