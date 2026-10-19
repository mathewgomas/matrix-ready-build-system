function getCsrfToken(): string | undefined {
  if (typeof document === 'undefined') return undefined;

  const cookieStr = document.cookie;
  const match = cookieStr.match(/(?:^|;\s*)(?:__Host-)?csrf_token=([^;]+)/);
  if (!match) return undefined;

  // The signed cookie value is "rawToken.hmac" -> the header only needs the rawToken
  const fullSignedVal = decodeURIComponent(match[1]);
  return fullSignedVal.split('.')[0];
}

export async function apiFetch(endpoint: string, options: RequestInit = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const headers = new Headers(options.headers || {});

  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const csrfToken = getCsrfToken();
    if (csrfToken) {
      headers.set('X-CSRF-Token', csrfToken);
    }
  }

  return fetch(endpoint, {
    ...options,
    credentials: 'include',
    headers,
  });
}
