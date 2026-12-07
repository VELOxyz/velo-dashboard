export const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';
export const NETWORK = process.env.NEXT_PUBLIC_STELLAR_NETWORK ?? 'testnet';
export const txUrl = (hash: string, network = NETWORK) =>
  `https://stellar.expert/explorer/${network === 'mainnet' ? 'public' : 'testnet'}/tx/${hash}`;

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

/** Cookie auth: the API sets an httpOnly session cookie; we only ever send it back. */
export async function api<T = any>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, ...rest } = init;
  const res = await fetch(API + path, {
    ...rest,
    credentials: 'include',
    headers: json !== undefined ? { 'content-type': 'application/json', ...rest.headers } : rest.headers,
    body: json !== undefined ? JSON.stringify(json) : rest.body,
  });
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const m = Array.isArray(body.message) ? body.message.join('; ') : body.message;
    throw new ApiError(res.status, m || `Request failed (${res.status})`);
  }
  return body as T;
}

export const errMsg = (e: unknown) => (e instanceof Error ? e.message : String(e));
