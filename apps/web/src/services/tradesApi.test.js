import { describe, it, expect, vi, afterEach } from 'vitest';
import { addTrade, deleteTrade } from './tradesApi.js';

afterEach(() => vi.unstubAllGlobals());

const stubFetch = () => {
  const fetchMock = vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ ok: true }) }));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
};

describe('tradesApi', () => {
  it('sends DELETE without a JSON content-type (the API rejects an empty JSON body)', async () => {
    const fetchMock = stubFetch();
    await deleteTrade('jwt', 'sheet1', 't-1', '/api');
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/trades/sheet1/t-1');
    expect(init.method).toBe('DELETE');
    expect(init.body).toBeUndefined();
    expect(init.headers['Content-Type']).toBeUndefined();
    expect(init.headers.Authorization).toBe('Bearer jwt');
  });

  it('sends POST with a JSON body and content-type', async () => {
    const fetchMock = stubFetch();
    await addTrade('jwt', 'sheet1', { id: 'x' }, '/api');
    const [, init] = fetchMock.mock.calls[0];
    expect(init.headers['Content-Type']).toBe('application/json');
    expect(JSON.parse(init.body)).toEqual({ trade: { id: 'x' } });
  });
});
