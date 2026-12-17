import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { Transaction } from './models/transaction.model.js';
import { TransactionsService } from './transactions.service.js';

@Injectable({ scope: Scope.REQUEST })
export class TransactionsLoader {
  private readonly loaders = new Map<
    number,
    DataLoader<number, Transaction[]>
  >();

  constructor(private readonly transactionsService: TransactionsService) {}

  load(accountId: number, limit: number): Promise<Transaction[]> {
    let loader = this.loaders.get(limit);
    if (!loader) {
      loader = new DataLoader((accountIds) => this.batch(accountIds, limit));
      this.loaders.set(limit, loader);
    }
    return loader.load(accountId);
  }

  private async batch(
    accountIds: readonly number[],
    limit: number,
  ): Promise<Transaction[][]> {
    const rows = await this.transactionsService.findLatestByAccountIds(
      [...accountIds],
      limit,
    );

    const byAccount = new Map<number, Transaction[]>(
      accountIds.map((id) => [id, []]),
    );
    for (const { accountId, ...transaction } of rows) {
      byAccount.get(accountId)?.push(transaction);
    }

    return accountIds.map((id) => byAccount.get(id) ?? []);
  }
}
