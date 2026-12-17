import { Field, InputType, Int } from '@nestjs/graphql';
import { MoneyScalar } from '../../common/money.scalar.js';
import { Prisma } from '../../generated/prisma/client.js';

@InputType()
export class DepositInput {
  @Field(() => Int)
  accountId!: number;

  @Field(() => MoneyScalar)
  amount!: Prisma.Decimal;

  @Field(() => String)
  idempotencyKey!: string;
}

@InputType()
export class WithdrawalInput {
  @Field(() => Int)
  accountId!: number;

  @Field(() => MoneyScalar)
  amount!: Prisma.Decimal;

  @Field(() => String)
  idempotencyKey!: string;
}

@InputType()
export class TransferInput {
  @Field(() => Int)
  fromAccountId!: number;

  @Field(() => Int)
  toAccountId!: number;

  @Field(() => MoneyScalar)
  amount!: Prisma.Decimal;

  @Field(() => String)
  idempotencyKey!: string;
}
