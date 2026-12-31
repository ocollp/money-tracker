import { describe, it, expect } from 'vitest';
import { availableCash } from './availableCash.js';

describe('available cash', () => {
  it('adds the remunerated account and cash and compares with last month', () => {
    const evolution = [
      { 'Compte remunerat': 7000, 'Efectiu': 3000, 'Fons indexat': 9000 },
      { 'Compte remunerat': 8000, 'Efectiu': 2900, 'Fons indexat': 9000, 'Pla de pensions': 4000 },
    ];
    expect(availableCash(evolution)).toMatchObject({ current: 10900, change: 900 });
  });

  it('returns null without data', () => {
    expect(availableCash([])).toBeNull();
  });
});
