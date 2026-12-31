import { describe, expect, it, vi } from 'vitest';
import { readPrivateConfig, settingsForUser } from '../src/lib/privateConfig.js';

const config = {
  spreadsheetId: 'A', spreadsheetId2: 'B', spreadsheetId3: 'C', tradesSpreadsheetId: 'T',
  profilePrimaryLabel: 'One', profileSecondaryLabel: 'Two', profileTertiaryLabel: 'Three',
  mortgageMonthlyPayment: 100, goals: { liquidTarget: 5 },
};
const access = new Map([
  ['one@x.com', new Set(['A', 'B', 'C', 'T'])],
  ['three@x.com', new Set(['C'])],
]);
const settings = (email, own) => settingsForUser({ email, settings: own }, { config, access });

describe('private config', () => {
  it('reads JSON or base64 and ignores broken values', () => {
    const json = JSON.stringify(config);
    expect(readPrivateConfig(json)).toEqual(config);
    expect(readPrivateConfig(Buffer.from(json).toString('base64'))).toEqual(config);
    expect(readPrivateConfig('')).toBeNull();
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(readPrivateConfig('{nope')).toBeNull();
    log.mockRestore();
  });

  it('gives nothing private to someone who is not listed', () => {
    for (const email of ['stranger@x.com', '', undefined]) {
      const text = JSON.stringify(settings(email));
      expect(settings(email).spreadsheetId).toBeNull();
      expect(text).not.toMatch(/One|Two|Three|goals|100/);
    }
  });

  it('gives a full member everything', () => {
    expect(settings('ONE@x.com')).toMatchObject(config);
  });

  it('gives the third profile only its own sheet and name', () => {
    const result = settings('three@x.com');
    expect(result).toMatchObject({ spreadsheetId: null, spreadsheetId2: null, spreadsheetId3: 'C', profileTertiaryLabel: 'Three' });
    expect(result.goals).toBeUndefined();
    expect(result.tradesSpreadsheetId).toBeUndefined();
    expect(result.mortgageMonthlyPayment).toBeNull();
    expect(result.profilePrimaryLabel).toBeNull();
  });

  it('keeps what the user saved over the server value', () => {
    expect(settings('one@x.com', { spreadsheetId: 'mine' }).spreadsheetId).toBe('mine');
  });
});
