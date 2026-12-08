export interface SafeApiResult<T = unknown> {
  ok: boolean;
  status: number;
  data: T | null;
  networkOrHtmlError: boolean;
  error?: string;
}

const AUTH_TOKEN_KEY = 'buildsmart_auth_token_v1';

export function getAuthToken(): string | null {
  try {
    return window.localStorage.getItem(AUTH_TOKEN_KEY) || null;
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null): void {
  try {
    if (token) {
      window.localStorage.setItem(AUTH_TOKEN_KEY, token);
    } else {
      window.localStorage.removeItem(AUTH_TOKEN_KEY);
    }
  } catch {
    // ignore storage limits
  }
}

/**
 * Safely calls JSON API endpoints with an AbortController timeout,
 * auth Bearer forwarding for same-origin /api/* calls, and
 * strict Content-Type verification so HTML 404/502/504 gateway responses or
 * static/offline hosts never throw SyntaxError inside response.json().
 */
export async function safeFetchJson<T = unknown>(
  url: string,
  options: RequestInit & { timeoutMs?: number } = {}
): Promise<SafeApiResult<T>> {
  const { timeoutMs = 15000, headers, credentials, ...rest } = options;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  const isLocalApi = url.startsWith('/api/');
  const token = isLocalApi ? getAuthToken() : null;

  try {
    const response = await fetch(url, {
      ...rest,
      credentials: credentials ?? (isLocalApi ? 'include' : undefined),
      headers: {
        Accept: 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      signal: controller.signal,
    });

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.toLowerCase().includes('application/json')) {
      return {
        ok: false,
        status: response.status,
        data: null,
        networkOrHtmlError: true,
        error: `Backend endpoint unavailable on this host (HTTP ${response.status}).`,
      };
    }

    const parsed = (await response.json()) as T & { error?: string };
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        data: parsed,
        networkOrHtmlError: response.status >= 502,
        error:
          (parsed && typeof parsed === 'object' && 'error' in parsed && typeof parsed.error === 'string'
            ? parsed.error
            : undefined) || `Request failed (HTTP ${response.status}).`,
      };
    }

    return {
      ok: true,
      status: response.status,
      data: parsed,
      networkOrHtmlError: false,
    };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return {
      ok: false,
      status: 0,
      data: null,
      networkOrHtmlError: true,
      error: isAbort
        ? 'Request timed out waiting for the backend server.'
        : 'Unable to reach the BuildSmart AI backend server.',
    };
  } finally {
    window.clearTimeout(timer);
  }
}
