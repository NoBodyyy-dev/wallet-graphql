import { Module } from '@nestjs/common';
import { TransactionsLoader } from './transactions.loader.js';
import { TransactionsService } from './transactions.service.js';

@Module({
  providers: [TransactionsService, TransactionsLoader],
  exports: [TransactionsLoader],
})
export class TransactionsModule {}
