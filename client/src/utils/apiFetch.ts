import { API_BASE } from './config';

let refreshing: Promise<Response> | undefined;
const noRefresh = /\/auth\/(login|signup|refresh|logout|forgot-password|reset-password)(?:\?|$)/;

/** Refresh once for concurrent requests; retry only an authentication rejection. */
export async function apiFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set('X-Requested-With', 'XMLHttpRequest');
  const options = { ...init, headers, credentials: 'include' as const };
  const response = await fetch(input, options);
  if (response.status !== 401 || noRefresh.test(input)) return response;
  if (!refreshing) {
    refreshing = fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST', credentials: 'include', headers: { 'X-Requested-With': 'XMLHttpRequest' },
    }).finally(() => { refreshing = undefined; });
  }
  const refreshed = await refreshing;
  if (!refreshed.ok) {
    if (refreshed.status === 401) window.dispatchEvent(new Event('auth:expired'));
    return response;
  }
  const retried = await fetch(input, options);
  if (retried.status === 401) window.dispatchEvent(new Event('auth:expired'));
  return retried;
}
