import { GraphQLError, GraphQLScalarType, Kind, type ValueNode } from 'graphql';
import { Prisma } from '../generated/prisma/client.js';

const MONEY_PATTERN = /^\d{1,10}(\.\d{1,2})?$/;

function parseMoney(value: unknown): Prisma.Decimal {
  if (typeof value !== 'string' || !MONEY_PATTERN.test(value)) {
    throw new GraphQLError(
      'Money must be a string with up to 10 integer digits and up to 2 decimals, e.g. "10.50"',
    );
  }
  return new Prisma.Decimal(value);
}

export const MoneyScalar = new GraphQLScalarType<Prisma.Decimal, string>({
  name: 'Money',
  description:
    'Exact decimal amount sent as a string with two decimals, e.g. "10.50"',
  serialize(value: unknown): string {
    if (!Prisma.Decimal.isDecimal(value)) {
      throw new GraphQLError('Money can only serialize a Decimal value');
    }
    return value.toFixed(2);
  },
  parseValue(value: unknown): Prisma.Decimal {
    return parseMoney(value);
  },
  parseLiteral(ast: ValueNode): Prisma.Decimal {
    if (ast.kind !== Kind.STRING) {
      throw new GraphQLError('Money must be written as a string, e.g. "10.50"');
    }
    return parseMoney(ast.value);
  },
});
