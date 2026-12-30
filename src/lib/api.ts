// User access tokens remain in memory; only the revocable refresh token is persisted.
let userToken: string | null = null;
let adminToken: string | null = null;

const API_BASE_URL = 'http://noi6.visihost.in:25662';
const PREVIEW_MODE = import.meta.env.VITE_PREVIEW_MODE === 'true';

const DEVICE_ID_KEY = 'om_dev_install_id';
const USER_REFRESH_TOKEN_KEY = 'om_user_refresh_token';

export function getDeviceId(): string {
  try {
    let existing = window.localStorage.getItem(DEVICE_ID_KEY);
    if (!existing || existing.length < 12) {
      const arr = new Uint8Array(12);
      window.crypto.getRandomValues(arr);
      existing = 'dev_' + Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
      window.localStorage.setItem(DEVICE_ID_KEY, existing);
    }
    return existing;
  } catch {
    return 'dev_session_fallback_0001';
  }
}

export function setUserToken(token: string | null): void {
  userToken = token;
}

export function getUserToken(): string | null {
  return userToken;
}

export function saveUserRefreshToken(token: string): boolean {
  try {
    window.localStorage.setItem(USER_REFRESH_TOKEN_KEY, token);
    return window.localStorage.getItem(USER_REFRESH_TOKEN_KEY) === token;
  } catch {
    return false;
  }
}

export function getSavedUserRefreshToken(): string | null {
  try { return window.localStorage.getItem(USER_REFRESH_TOKEN_KEY); } catch { return null; }
}

export function clearSavedUserRefreshToken(): void {
  try { window.localStorage.removeItem(USER_REFRESH_TOKEN_KEY); } catch { /* storage unavailable */ }
}

export function setAdminToken(token: string | null): void {
  adminToken = token;
}

export function getAdminToken(): string | null {
  return adminToken;
}

export interface ApiResult<T> {
  ok: boolean;
  error?: string;
  status?: number;
  data: T;
}

export async function apiRequest<T = Record<string, unknown>>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    body?: unknown;
    auth?: 'user' | 'admin' | 'none';
  } = {}
): Promise<ApiResult<T>> {
  const { method = 'GET', body, auth = 'none' } = options;

  const isAuthenticationRequest = path.startsWith('/api/auth/');
  if (PREVIEW_MODE && method !== 'GET' && !isAuthenticationRequest) {
    return {
      ok: false,
      error: 'Preview mode: changes and payments are disabled in this testing APK.',
      data: {} as T,
    };
  }

  const headers: Record<string, string> = { 'X-Device-Id': getDeviceId() };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth === 'user' && userToken) headers.Authorization = `Bearer ${userToken}`;
  if (auth === 'admin' && adminToken) headers.Authorization = `Bearer ${adminToken}`;

  try {
    const apiPath = path.startsWith('/') ? path : `/${path}`;
    const res = await fetch(`${API_BASE_URL}${apiPath}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const responseText = await res.text();
    let json: ({ ok?: boolean; error?: string } & T);
    try {
      json = JSON.parse(responseText) as { ok?: boolean; error?: string } & T;
    } catch {
      return { ok: false, status: res.status, error: `Server returned an invalid response (HTTP ${res.status}). Please check the API server.`, data: {} as T };
    }
    if (!res.ok || json.ok === false) {
      return { ok: false, status: res.status, error: json.error || `Request failed (HTTP ${res.status})`, data: json as T };
    }
    return { ok: true, data: json as T };
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'Unknown connection error';
    return { ok: false, error: `Connection failed: ${detail}`, data: {} as T };
  }
}
