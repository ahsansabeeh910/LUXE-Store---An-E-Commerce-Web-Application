const API_BASE = import.meta.env.VITE_API_URL || '/api';

const CART_SESSION_KEY = 'luxe_cart_session_id';

export function getOrCreateCartSession(): string {
  let id = localStorage.getItem(CART_SESSION_KEY);
  if (!id) {
    id = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    localStorage.setItem(CART_SESSION_KEY, id);
  }
  return id;
}

let inMemoryToken: string | null = null;

export function setApiAccessToken(token: string | null) {
  inMemoryToken = token;
}

export function getApiAccessToken(): string | null {
  return inMemoryToken;
}

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, message: string, code = 'API_ERROR', details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function rawRequest<T>(path: string, init: RequestInit = {}, retryOn401 = true): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body && typeof init.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }
  if (inMemoryToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  }
  headers.set('X-Cart-Session', getOrCreateCartSession());

  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
    credentials: 'include'
  });

  if (response.status === 401 && retryOn401 && !path.startsWith('/auth/')) {
    const refreshRes = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      credentials: 'include'
    });
    if (refreshRes.ok) {
      const refreshed = await refreshRes.json();
      if (refreshed?.data?.accessToken) {
        setApiAccessToken(refreshed.data.accessToken);
        return rawRequest<T>(path, init, false);
      }
    }
  }

  const json = await response.json().catch(() => null);

  if (!response.ok) {
    const fallbackMessage =
      response.status === 405
        ? 'API backend is not reachable at this URL. Start the Express server locally or set DATABASE_URL / VITE_API_URL in your hosting environment.'
        : `Request failed with status ${response.status}`;

    throw new ApiError(
      response.status,
      json?.error?.message || fallbackMessage,
      json?.error?.code || 'REQUEST_FAILED',
      json?.error?.details
    );
  }

  return json?.data as T;
}

export const api = {
  get: <T>(path: string) => rawRequest<T>(path, { method: 'GET' }),
  post: <T>(path: string, body?: unknown) =>
    rawRequest<T>(path, { method: 'POST', body: body !== undefined ? JSON.stringify(body) : undefined }),
  put: <T>(path: string, body?: unknown) =>
    rawRequest<T>(path, { method: 'PUT', body: body !== undefined ? JSON.stringify(body) : undefined }),
  patch: <T>(path: string, body?: unknown) =>
    rawRequest<T>(path, { method: 'PATCH', body: body !== undefined ? JSON.stringify(body) : undefined }),
  delete: <T>(path: string) => rawRequest<T>(path, { method: 'DELETE' })
};
