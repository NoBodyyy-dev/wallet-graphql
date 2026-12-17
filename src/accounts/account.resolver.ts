import { Args, Int, Parent, ResolveField, Resolver } from '@nestjs/graphql';
import { GraphQLError } from 'graphql';
import { Transaction } from '../transactions/models/transaction.model.js';
import { TransactionsLoader } from '../transactions/transactions.loader.js';
import { Account } from './models/account.model.js';

export const DEFAULT_TRANSACTIONS_LIMIT = 20;
export const MAX_TRANSACTIONS_LIMIT = 100;

@Resolver(() => Account)
export class AccountsResolver {
  constructor(private readonly transactionsLoader: TransactionsLoader) {}

  @ResolveField(() => [Transaction])
  transactions(
    @Parent() account: Account,
    @Args('limit', {
      type: () => Int,
      defaultValue: DEFAULT_TRANSACTIONS_LIMIT,
    })
    limit: number,
  ): Promise<Transaction[]> {
    if (limit < 1 || limit > MAX_TRANSACTIONS_LIMIT) {
      throw new GraphQLError(
        `limit must be between 1 and ${MAX_TRANSACTIONS_LIMIT}`,
        { extensions: { code: 'BAD_USER_INPUT' } },
      );
    }
    return this.transactionsLoader.load(account.id, limit);
  }
}
