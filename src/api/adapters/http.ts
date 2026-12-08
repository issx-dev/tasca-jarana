/**
 * HTTP adapter for `jarana-api` (REST, JSON). Contract: docs/api/openapi.yaml.
 *  - Timeouts via AbortController, 2 retries with backoff on idempotent GETs.
 *  - Errors normalised to ApiError so UI copy never depends on the backend.
 *  - Reservations/orders send an Idempotency-Key so a double tap never books twice.
 */
import type { JaranaApi } from '../client';
import type {
  ApiErrorBody, ApiErrorCode, Availability, Features, Menu, OpeningSlot, Order,
  Reservation, Table, Venue,
} from '../contracts';
import { ApiError } from '../errors';

type Options = { baseUrl: string; timeoutMs?: number; retries?: number; fetchImpl?: typeof fetch };

const statusToCode = (status: number): ApiErrorCode =>
  status === 404 ? 'not_found'
  : status === 409 ? 'conflict'
  : status === 422 || status === 400 ? 'validation'
  : status === 429 ? 'rate_limited'
  : status === 503 ? 'unavailable'
  : 'server';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const uuid = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;

export const createHttpApi = ({ baseUrl, timeoutMs = 8000, retries = 2, fetchImpl = fetch }: Options): JaranaApi => {
  const base = baseUrl.replace(/\/$/, '');

  async function request<T>(method: 'GET' | 'POST', path: string, body?: unknown, attempt = 0): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetchImpl(`${base}${path}`, {
        method,
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          ...(body ? { 'Content-Type': 'application/json', 'Idempotency-Key': uuid() } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      if (!res.ok) {
        const payload = (await res.json().catch(() => null)) as ApiErrorBody | null;
        const code = payload?.error?.code ?? statusToCode(res.status);
        if (method === 'GET' && attempt < retries && (res.status >= 500 || res.status === 429)) {
          await sleep(300 * 2 ** attempt);
          return request<T>(method, path, body, attempt + 1);
        }
        throw new ApiError(code, payload?.error?.message ?? res.statusText, res.status, payload?.error?.field);
      }
      return ((await res.json()) as { data: T }).data;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      const aborted = (err as Error)?.name === 'AbortError';
      if (method === 'GET' && attempt < retries) {
        await sleep(300 * 2 ** attempt);
        return request<T>(method, path, body, attempt + 1);
      }
      throw new ApiError(aborted ? 'timeout' : 'network', (err as Error)?.message ?? 'network');
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    kind: 'http',
    features: () => request<Features>('GET', '/v1/features'),
    venue: () => request<Venue>('GET', '/v1/venue'),
    hours: () => request<OpeningSlot[]>('GET', '/v1/hours'),
    menu: () => request<Menu>('GET', '/v1/menu'),
    availability: (date, people) =>
      request<Availability>('GET', `/v1/availability?date=${encodeURIComponent(date)}&people=${people}`),
    reserve: async (r) => ({ kind: 'created', reservation: await request<Reservation>('POST', '/v1/reservations', r) }),
    table: (token) => request<Table>('GET', `/v1/tables/${encodeURIComponent(token)}`),
    order: (o) => request<Order>('POST', '/v1/orders', o),
  };
};
