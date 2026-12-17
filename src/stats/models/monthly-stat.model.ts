import { Field, Int, ObjectType } from '@nestjs/graphql';
import { MoneyScalar } from '../../common/money.scalar.js';
import { Prisma } from '../../generated/prisma/client.js';

@ObjectType()
export class MonthlyStat {
  @Field(() => String)
  month!: string;

  @Field(() => String)
  currency!: string;

  @Field(() => MoneyScalar)
  income!: Prisma.Decimal;

  @Field(() => MoneyScalar)
  expense!: Prisma.Decimal;

  @Field(() => Int)
  count!: number;
}
