import { describe, expect, it } from '@jest/globals';
import { parseValue } from 'graphql';
import { Prisma } from '../generated/prisma/client.js';
import { MoneyScalar } from './money.scalar.js';

describe('Money scalar', () => {
  describe('sending an amount to the client (serialize)', () => {
    it('writes it as a string with exactly two decimals', () => {
      expect(MoneyScalar.serialize(new Prisma.Decimal('5723.68'))).toBe(
        '5723.68',
      );
      expect(MoneyScalar.serialize(new Prisma.Decimal('150'))).toBe('150.00');
      expect(MoneyScalar.serialize(new Prisma.Decimal('0.1'))).toBe('0.10');
    });

    it('fails on a plain number, a string or null, so a lost Decimal shows up at once', () => {
      expect(() => MoneyScalar.serialize(5723.68)).toThrow();
      expect(() => MoneyScalar.serialize('5723.68')).toThrow();
      expect(() => MoneyScalar.serialize(null)).toThrow();
    });
  });

  describe('reading an amount from query variables (parseValue)', () => {
    it('gives back an exact Decimal, up to the largest amount the column holds', () => {
      const amount = MoneyScalar.parseValue('10.5');

      expect(Prisma.Decimal.isDecimal(amount)).toBe(true);
      expect(amount.equals(new Prisma.Decimal('10.50'))).toBe(true);
      expect(MoneyScalar.parseValue('9999999999.99').toFixed(2)).toBe(
        '9999999999.99',
      );
    });

    it.each([
      ['three decimals', '10.555'],
      ['a minus sign', '-1'],
      ['exponent notation like 1e3', '1e3'],
      ['an empty string', ''],
      ['a leading space', ' 1'],
      ['eleven digits before the point', '12345678901'],
      ['a dot with nothing after it', '10.'],
      ['a JSON number instead of a string', 10.5],
      ['null', null],
    ])('refuses %s', (_case, input) => {
      expect(() => MoneyScalar.parseValue(input)).toThrow();
    });
  });

  describe('reading an amount written in the query text (parseLiteral)', () => {
    it('accepts it in quotes', () => {
      expect(MoneyScalar.parseLiteral(parseValue('"0.10"')).toFixed(2)).toBe(
        '0.10',
      );
    });

    it('refuses it without quotes or with three decimals', () => {
      expect(() => MoneyScalar.parseLiteral(parseValue('10.5'))).toThrow();
      expect(() => MoneyScalar.parseLiteral(parseValue('"10.555"'))).toThrow();
    });
  });
});
