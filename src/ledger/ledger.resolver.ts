import { Args, Mutation, Resolver } from '@nestjs/graphql';
import {
  DepositInput,
  TransferInput,
  WithdrawalInput,
} from './dto/ledger.inputs.js';
import { LedgerService } from './ledger.service.js';
import { TransactionReceipt } from './models/transaction-receipt.model.js';

@Resolver()
export class LedgerResolver {
  constructor(private readonly ledgerService: LedgerService) {}

  @Mutation(() => TransactionReceipt)
  deposit(
    @Args('input', { type: () => DepositInput }) input: DepositInput,
  ): Promise<TransactionReceipt> {
    return this.ledgerService.deposit(input);
  }

  @Mutation(() => TransactionReceipt)
  withdrawal(
    @Args('input', { type: () => WithdrawalInput }) input: WithdrawalInput,
  ): Promise<TransactionReceipt> {
    return this.ledgerService.withdraw(input);
  }

  @Mutation(() => TransactionReceipt)
  transfer(
    @Args('input', { type: () => TransferInput }) input: TransferInput,
  ): Promise<TransactionReceipt> {
    return this.ledgerService.transfer(input);
  }
}
