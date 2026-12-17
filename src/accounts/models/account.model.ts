import { Field, ObjectType } from '@nestjs/graphql';
import { MoneyScalar } from '../../common/money.scalar.js';
import { Prisma } from '../../generated/prisma/client.js';

@ObjectType()
export class Account {
  id!: number;

  @Field(() => String)
  currency!: string;

  @Field(() => MoneyScalar)
  balance!: Prisma.Decimal;

  @Field(() => MoneyScalar)
  available!: Prisma.Decimal;
}
