import { Field, Int, ObjectType } from '@nestjs/graphql';
import { MoneyScalar } from '../../common/money.scalar.js';
import { Prisma, TransactionStatus } from '../../generated/prisma/client.js';
import '../../transactions/models/transaction.model.js';

@ObjectType()
export class TransactionReceipt {
  @Field(() => Int)
  id!: number;

  @Field(() => Int, { nullable: true })
  fromAccountId!: number | null;

  @Field(() => Int, { nullable: true })
  toAccountId!: number | null;

  @Field(() => MoneyScalar)
  amount!: Prisma.Decimal;

  @Field(() => TransactionStatus)
  status!: TransactionStatus;

  @Field(() => Date)
  createdAt!: Date;
}
