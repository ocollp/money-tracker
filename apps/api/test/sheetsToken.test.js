import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/lib/googleTokens.js', () => ({ getValidAccessToken: vi.fn().mockResolvedValue('user-token') }));
vi.mock('google-auth-library', () => ({
  JWT: vi.fn().mockImplementation(() => ({ getAccessToken: vi.fn().mockResolvedValue({ token: 'service-token' }) })),
}));

const { getSheetsAccessToken } = await import('../src/lib/sheetsToken.js');
const { readServiceAccountKey, sheetAccessMap } = await import('../src/lib/googleServiceAccount.js');

const KEY = JSON.stringify({ client_email: 'app@project.iam.gserviceaccount.com', private_key: 'test-key' });

describe('getSheetsAccessToken', () => {
  afterEach(() => vi.unstubAllEnvs());

  it("uses the person's own token when no service account is set", async () => {
    vi.stubEnv('GOOGLE_SERVICE_ACCOUNT_JSON', '');
    await expect(getSheetsAccessToken({ email: 'a@example.com' }, {})).resolves.toBe('user-token');
  });

  it('uses the service account for a sheet that the email may use', async () => {
    vi.stubEnv('GOOGLE_SERVICE_ACCOUNT_JSON', KEY);
    vi.stubEnv('SHEETS_ACCESS', 'Owner@Example.com=S1,S2; parent@example.com=S3');
    await expect(getSheetsAccessToken({ email: 'owner@example.com' }, {}, 'S2')).resolves.toBe('service-token');
    await expect(getSheetsAccessToken({ email: 'parent@example.com' }, {}, 'S3')).resolves.toBe('service-token');
  });

  it("refuses another person's sheet", async () => {
    vi.stubEnv('GOOGLE_SERVICE_ACCOUNT_JSON', KEY);
    vi.stubEnv('SHEETS_ACCESS', 'owner@example.com=S1; parent@example.com=S3');
    await expect(getSheetsAccessToken({ email: 'parent@example.com' }, {}, 'S1')).rejects.toMatchObject({ code: 'sheets_forbidden' });
  });

  it('refuses an email that is not listed, and everyone when the list is empty', async () => {
    vi.stubEnv('GOOGLE_SERVICE_ACCOUNT_JSON', KEY);
    vi.stubEnv('SHEETS_ACCESS', 'owner@example.com=S1');
    await expect(getSheetsAccessToken({ email: 'stranger@example.com' }, {}, 'S1')).rejects.toMatchObject({ code: 'sheets_forbidden' });
    vi.stubEnv('SHEETS_ACCESS', '');
    await expect(getSheetsAccessToken({ email: 'owner@example.com' }, {}, 'S1')).rejects.toMatchObject({ code: 'sheets_forbidden' });
  });
});

describe('readServiceAccountKey', () => {
  it('reads the key as JSON or as base64', () => {
    expect(readServiceAccountKey(KEY).client_email).toBe('app@project.iam.gserviceaccount.com');
    expect(readServiceAccountKey(Buffer.from(KEY).toString('base64')).private_key).toBe('test-key');
    expect(readServiceAccountKey('')).toBeNull();
  });

  it('reads the sheets of each email', () => {
    const map = sheetAccessMap('A@x.com=S1, S2; b@x.com=S3;');
    expect([...map.get('a@x.com')]).toEqual(['S1', 'S2']);
    expect([...map.get('b@x.com')]).toEqual(['S3']);
  });
});
