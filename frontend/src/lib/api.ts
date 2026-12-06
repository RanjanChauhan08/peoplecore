const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:4000/api/v1';

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem('pc_access_token');
}

export function setSession(accessToken: string, refreshToken: string) {
  window.localStorage.setItem('pc_access_token', accessToken);
  window.localStorage.setItem('pc_refresh_token', refreshToken);
}

export function clearSession() {
  window.localStorage.removeItem('pc_access_token');
  window.localStorage.removeItem('pc_refresh_token');
}

export async function apiFetch(path: string, options: RequestInit = {}) {
  const token = getToken();
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  return res;
}

export async function login(email: string, password: string) {
  const res = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body?.error?.message || 'Login failed');
  setSession(body.accessToken, body.refreshToken);
  return body.user;
}
