import { describe, expect, it } from 'vitest';
import { parseAmount } from './parseAmount.js';

describe('parseAmount', () => {
  it('reads dot or comma decimals and Spanish thousands', () => {
    expect(parseAmount('1234.5')).toBe(1234.5);
    expect(parseAmount('1234,5')).toBe(1234.5);
    expect(parseAmount('1.234,56')).toBe(1234.56);
    expect(parseAmount(' 2.000 € ')).toBe(2000);
    expect(parseAmount('-150')).toBe(-150);
  });
  it('rejects empty or invalid input', () => {
    expect(parseAmount('')).toBeNaN();
    expect(parseAmount('abc')).toBeNaN();
    expect(parseAmount('1,2,3')).toBeNaN();
  });
});
