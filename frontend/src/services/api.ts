const RAW_API_BASE = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');

export function resolveApiUrl(endpoint: string): string {
  if (/^https?:\/\//i.test(endpoint)) {
    return endpoint;
  }
  const normalized = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  if (!RAW_API_BASE) {
    return normalized;
  }
  // Avoid double /api if VITE_API_BASE_URL already ends with /api
  if (RAW_API_BASE.endsWith('/api') && normalized.startsWith('/api/')) {
    return `${RAW_API_BASE}${normalized.slice(4)}`;
  }
  return `${RAW_API_BASE}${normalized}`;
}

function getCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp('(^|;\\s*)(' + name + ')=([^;]*)'));
  return match ? decodeURIComponent(match[3]) : null;
}

let cachedCsrfToken: string | null = null;

export function clearCsrfToken(): void {
  cachedCsrfToken = null;
}

export async function fetchCsrfToken(): Promise<string> {
  const cookieVal = getCookie('csrftoken');
  if (cookieVal) {
    cachedCsrfToken = cookieVal;
    return cookieVal;
  }
  try {
    const res = await fetch(resolveApiUrl('/api/auth/csrf/'), { credentials: 'include' });
    const data = await res.json();
    if (data.csrfToken) {
      cachedCsrfToken = data.csrfToken;
      return data.csrfToken;
    }
  } catch (err) {
    console.error('Failed to fetch CSRF token', err);
  }
  return cachedCsrfToken || '';
}

export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers || {});

  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  const method = (options.method || 'GET').toUpperCase();
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    const token = await fetchCsrfToken();
    if (token) {
      headers.set('X-CSRFToken', token);
    }
  }

  let response = await fetch(resolveApiUrl(endpoint), {
    ...options,
    headers,
    credentials: 'include',
  });

  if (response.status === 403 && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    cachedCsrfToken = null;
    const freshToken = await fetchCsrfToken();
    if (freshToken) {
      headers.set('X-CSRFToken', freshToken);
      response = await fetch(resolveApiUrl(endpoint), {
        ...options,
        headers,
        credentials: 'include',
      });
    }
  }

  const contentType = response.headers.get('content-type');
  const isJson = contentType && contentType.includes('application/json');
  const data = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    const errorMsg =
      typeof data === 'object' && data !== null && (data.error || data.detail || data.message)
        ? data.error || data.detail || data.message
        : `HTTP Error ${response.status}`;
    throw new Error(errorMsg);
  }

  return data as T;
}
