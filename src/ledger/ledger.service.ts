import { Injectable } from '@nestjs/common';
import { AccountBalance, selectBalances } from '../accounts/balances.sql.js';
import { businessError } from '../common/business-error.js';
import {
  Prisma,
  Transaction as TransactionRow,
} from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  DepositInput,
  TransferInput,
  WithdrawalInput,
} from './dto/ledger.inputs.js';
import { TransactionReceipt } from './models/transaction-receipt.model.js';

export const SNAPSHOT_EVERY = 100;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Movement = {
  fromId: number | null;
  toId: number | null;
  amount: Prisma.Decimal;
  idempotencyKey: string;
};

@Injectable()
export class LedgerService {
  constructor(private readonly prisma: PrismaService) {}

  deposit(input: DepositInput): Promise<TransactionReceipt> {
    return this.execute({
      fromId: null,
      toId: input.accountId,
      amount: input.amount,
      idempotencyKey: input.idempotencyKey,
    });
  }

  withdraw(input: WithdrawalInput): Promise<TransactionReceipt> {
    return this.execute({
      fromId: input.accountId,
      toId: null,
      amount: input.amount,
      idempotencyKey: input.idempotencyKey,
    });
  }

  transfer(input: TransferInput): Promise<TransactionReceipt> {
    if (input.fromAccountId === input.toAccountId) {
      throw businessError(
        'SAME_ACCOUNT',
        'Cannot transfer to the same account',
      );
    }
    return this.execute({
      fromId: input.fromAccountId,
      toId: input.toAccountId,
      amount: input.amount,
      idempotencyKey: input.idempotencyKey,
    });
  }

  private async execute(movement: Movement): Promise<TransactionReceipt> {
    if (movement.amount.lessThanOrEqualTo(0)) {
      throw businessError('INVALID_AMOUNT', 'Amount must be greater than 0');
    }
    if (!UUID_PATTERN.test(movement.idempotencyKey)) {
      throw businessError(
        'INVALID_IDEMPOTENCY_KEY',
        'idempotencyKey must be a UUID',
      );
    }

    try {
      return await this.prisma.$transaction((tx) => this.apply(tx, movement));
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const existing = await this.prisma.transaction.findUnique({
          where: { idempotencyKey: movement.idempotencyKey },
        });
        if (existing) {
          return this.replay(existing, movement);
        }
      }
      throw error;
    }
  }

  private async apply(
    tx: Prisma.TransactionClient,
    movement: Movement,
  ): Promise<TransactionReceipt> {
    const ids = [movement.fromId, movement.toId]
      .filter((id): id is number => id !== null)
      .sort((a, b) => a - b);

    const locked = await tx.$queryRaw<{ id: number; currency: string }[]>`
      SELECT id, currency
      FROM accounts
      WHERE id = ANY(${ids}::int[])
      ORDER BY id
      FOR UPDATE
    `;
    if (locked.length !== ids.length) {
      throw businessError('ACCOUNT_NOT_FOUND', 'Account not found');
    }

    const existing = await tx.transaction.findUnique({
      where: { idempotencyKey: movement.idempotencyKey },
    });
    if (existing) {
      return this.replay(existing, movement);
    }

    if (new Set(locked.map((account) => account.currency)).size > 1) {
      throw businessError(
        'CURRENCY_MISMATCH',
        'Accounts have different currencies',
      );
    }

    const balances = await tx.$queryRaw<AccountBalance[]>(
      selectBalances(Prisma.sql`a.id = ANY(${ids}::int[])`),
    );

    const source = balances.find((account) => account.id === movement.fromId);
    if (source && source.available.lessThan(movement.amount)) {
      throw businessError('INSUFFICIENT_FUNDS', 'Insufficient funds');
    }

    const created = await tx.transaction.create({
      data: {
        accountFromId: movement.fromId,
        accountToId: movement.toId,
        amount: movement.amount,
        status: 'COMPLETED',
        idempotencyKey: movement.idempotencyKey,
      },
    });

    for (const account of balances) {
      if (account.sinceSnapshot + 1 < SNAPSHOT_EVERY) {
        continue;
      }
      await tx.balanceSnapshot.create({
        data: {
          accountId: account.id,
          lastTransactionId: created.id,
          balance:
            account.id === movement.toId
              ? account.balance.plus(movement.amount)
              : account.balance.minus(movement.amount),
        },
      });
    }

    return this.toReceipt(created);
  }

  private replay(
    existing: TransactionRow,
    movement: Movement,
  ): TransactionReceipt {
    const sameRequest =
      existing.accountFromId === movement.fromId &&
      existing.accountToId === movement.toId &&
      existing.amount.equals(movement.amount);
    if (!sameRequest) {
      throw businessError(
        'IDEMPOTENCY_CONFLICT',
        'idempotencyKey was already used for a different operation',
      );
    }
    return this.toReceipt(existing);
  }

  private toReceipt(row: TransactionRow): TransactionReceipt {
    return {
      id: row.id,
      fromAccountId: row.accountFromId,
      toAccountId: row.accountToId,
      amount: row.amount,
      status: row.status,
      createdAt: row.createdAt,
    };
  }
}
