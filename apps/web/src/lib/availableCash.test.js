import { describe, it, expect } from 'vitest';
import { availableCash } from './availableCash.js';

describe('available cash', () => {
  it('adds the remunerated account and cash and compares with last month', () => {
    const evolution = [
      { 'Compte remunerat': 7000, 'Efectiu': 3000, 'Fons indexat': 9000 },
      { 'Compte remunerat': 8049, 'Efectiu': 2850, 'Fons indexat': 9268, 'Pla de pensions': 4727 },
    ];
    expect(availableCash(evolution)).toMatchObject({ current: 10899, change: 899 });
  });

  it('returns null without data', () => {
    expect(availableCash([])).toBeNull();
  });
});
