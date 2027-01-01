// The value is sometimes saved with a trailing "/api", and every path below already
// starts with it, so drop it here instead of requesting /api/api/...
const configured = import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? '' : 'https://api.karunasubedi.com.np');
export const API_BASE_URL = configured.replace(/\/+$/, '').replace(/\/api$/, '');

export class ApiError extends Error {
  constructor(status, data) {
    super(data?.detail || 'Something went wrong. Please try again.');
    this.status = status;
    this.data = data;
  }
}

let csrfToken = '';

// The API only answers the real domain, so preview addresses read the public content
// through the rewrite in vercel.json. Nothing private goes that way.
const PUBLIC_URL = window.location.hostname.endsWith('.vercel.app') ? '/preview-api' : `${API_BASE_URL}/api`;

async function request(path, { method = 'GET', body, session = false, base = `${API_BASE_URL}/api` } = {}) {
  const isForm = body instanceof FormData;
  const headers = {};
  if (body && !isForm) headers['Content-Type'] = 'application/json';
  if (session && method !== 'GET') headers['X-CSRFToken'] = csrfToken;

  let response;
  try {
    response = await fetch(`${base}/${path}`, {
      method,
      headers,
      credentials: session ? 'include' : 'same-origin',
      body: isForm ? body : body && JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, { detail: 'The server could not be reached. Check your connection and try again.' });
  }
  const data = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(response.status, data);
  if (data?.csrf_token) csrfToken = data.csrf_token;
  return data;
}

/** Public content, no cookies. */
export const get = (path) => request(path, { base: PUBLIC_URL });
export const submitContact = (body) => request('contact/', { method: 'POST', body });

/** Calls made as the signed-in visitor. */
export const authed = (path, options) => request(path, { ...options, session: true });

export const journalImageUrl = (id) => `${API_BASE_URL}/api/journal/images/${id}/`;
