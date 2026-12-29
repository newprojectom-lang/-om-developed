
// In-memory token storage only (no auth tokens in localStorage)
let userToken: string | null = null;
let adminToken: string | null = null;

const API_BASE_URL = 'http://noi6.visihost.in:25662';
const PREVIEW_MODE = import.meta.env.VITE_PREVIEW_MODE === 'true';

const DEVICE_ID_KEY = 'om_dev_install_id';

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

export function setAdminToken(token: string | null): void {
  adminToken = token;
}

export function getAdminToken(): string | null {
  return adminToken;
}

export interface ApiResult<T> {
  ok: boolean;
  error?: string;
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

  // Preview APK is read-only: never submit deposits, purchases, admin actions, or auth mutations.
  const isAuthenticationRequest = path.startsWith('/api/auth/');
  if (PREVIEW_MODE && method !== 'GET' && !isAuthenticationRequest) {
    return {
      ok: false,
      error: 'Preview mode: changes and payments are disabled in this testing APK.',
      data: {} as T,
    };
  }

  const headers: Record<string, string> = {
    'X-Device-Id': getDeviceId(),
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (auth === 'user' && userToken) {
    headers.Authorization = `Bearer ${userToken}`;
  }

  if (auth === 'admin' && adminToken) {
    headers.Authorization = `Bearer ${adminToken}`;
  }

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
      return {
        ok: false,
        error: `Server returned an invalid response (HTTP ${res.status}). Please check the API server.`,
        data: {} as T,
      };
    }

    if (!res.ok || json.ok === false) {
      return {
        ok: false,
        error: json.error || `Request failed (HTTP ${res.status})`,
        data: json as T,
      };
    }

    return { ok: true, data: json as T };
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'Unknown connection error';
    return {
      ok: false,
      error: `Connection failed: ${detail}`,
      data: {} as T,
    };
  }
}


