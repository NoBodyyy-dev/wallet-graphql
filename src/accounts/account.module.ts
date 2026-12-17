import { Module } from '@nestjs/common';
import { TransactionsModule } from '../transactions/transactions.module.js';
import { AccountsResolver } from './account.resolver.js';
import { AccountsService } from './account.service.js';

@Module({
  imports: [TransactionsModule],
  providers: [AccountsService, AccountsResolver],
  exports: [AccountsService],
})
export class AccountsModule {}
