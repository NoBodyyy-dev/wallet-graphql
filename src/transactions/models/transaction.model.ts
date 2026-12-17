import { Field, ObjectType, registerEnumType } from '@nestjs/graphql';
import { MoneyScalar } from '../../common/money.scalar.js';
import { Prisma, TransactionStatus } from '../../generated/prisma/client.js';

export enum TransactionDirection {
  IN = 'IN',
  OUT = 'OUT',
}

registerEnumType(TransactionDirection, { name: 'TransactionDirection' });
registerEnumType(TransactionStatus, { name: 'TransactionStatus' });

@ObjectType()
export class Transaction {
  id!: number;

  @Field(() => MoneyScalar)
  amount!: Prisma.Decimal;

  @Field(() => TransactionDirection)
  direction!: TransactionDirection;

  @Field(() => TransactionStatus)
  status!: TransactionStatus;

  @Field(() => Date)
  createdAt!: Date;
}
