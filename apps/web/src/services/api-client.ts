import { ApiResponse, AuthTokens } from '@ticket-booking/shared';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

let isRefreshing = false;
let refreshSubscribers: ((token: string | null) => void)[] = [];

function onTokenRefreshed(token: string | null) {
  refreshSubscribers.forEach((callback) => callback(token));
  refreshSubscribers = [];
}

function addRefreshSubscriber(callback: (token: string | null) => void) {
  refreshSubscribers.push(callback);
}

export function getStoredTokens(): AuthTokens | null {
  const access = localStorage.getItem('tv_access_token');
  const refresh = localStorage.getItem('tv_refresh_token');
  if (!access || !refresh) return null;
  return { accessToken: access, refreshToken: refresh };
}

export function setStoredTokens(tokens: AuthTokens | null) {
  if (tokens) {
    localStorage.setItem('tv_access_token', tokens.accessToken);
    localStorage.setItem('tv_refresh_token', tokens.refreshToken);
  } else {
    localStorage.removeItem('tv_access_token');
    localStorage.removeItem('tv_refresh_token');
  }
}

export function warmupBackend() {
  const url = `${API_BASE_URL}/api/health`;
  fetch(url).catch(() => {});
}

export async function apiClient<T>(
  endpoint: string,
  options: RequestInit = {},
  retries = options.method && options.method !== 'GET' ? 0 : 2
): Promise<ApiResponse<T>> {
  const url = `${API_BASE_URL}${endpoint}`;
  const tokens = getStoredTokens();

  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  if (tokens?.accessToken) {
    headers.set('Authorization', `Bearer ${tokens.accessToken}`);
  }

  try {
    let response = await fetch(url, { ...options, headers });

    if (response.status === 401 && endpoint !== '/api/auth/refresh') {
      if (tokens?.refreshToken) {
        if (!isRefreshing) {
          isRefreshing = true;
          try {
            const refreshRes = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ refreshToken: tokens.refreshToken })
            });

            const refreshData: ApiResponse<AuthTokens> = await refreshRes.json();
            if (refreshData.success && refreshData.data) {
              setStoredTokens(refreshData.data);
              isRefreshing = false;
              onTokenRefreshed(refreshData.data.accessToken);

              headers.set('Authorization', `Bearer ${refreshData.data.accessToken}`);
              response = await fetch(url, { ...options, headers });
            } else {
              setStoredTokens(null);
              isRefreshing = false;
              onTokenRefreshed(null);
              window.dispatchEvent(new Event('auth:unauthorized'));

              headers.delete('Authorization');
              response = await fetch(url, { ...options, headers });
            }
          } catch {
            setStoredTokens(null);
            isRefreshing = false;
            onTokenRefreshed(null);
            window.dispatchEvent(new Event('auth:unauthorized'));

            headers.delete('Authorization');
            response = await fetch(url, { ...options, headers });
          }
        } else {
          const retryPromise = new Promise<Response>((resolve) => {
            addRefreshSubscriber(async (newToken: string | null) => {
              if (newToken) {
                headers.set('Authorization', `Bearer ${newToken}`);
              } else {
                headers.delete('Authorization');
              }
              const res = await fetch(url, { ...options, headers });
              resolve(res);
            });
          });
          response = await retryPromise;
        }
      }
    }

    if (!response.ok && retries > 0 && (!options.method || options.method === 'GET')) {
      await new Promise((r) => setTimeout(r, 1200));
      return apiClient<T>(endpoint, options, retries - 1);
    }

    const data: ApiResponse<T> = await response.json();
    return data;
  } catch (error) {
    if (retries > 0 && (!options.method || options.method === 'GET')) {
      await new Promise((r) => setTimeout(r, 1500));
      return apiClient<T>(endpoint, options, retries - 1);
    }

    return {
      success: false,
      data: null,
      error: {
        message: error instanceof Error ? error.message : 'Network request failed'
      }
    };
  }
}

