// TRiPSPHERE — Centralized Fetch API Client
// Uses HttpOnly SameSite=None Secure Partitioned cookies + in-memory Bearer token
// (never stores JWT tokens in localStorage or sessionStorage).

export const API_BASE =
  (window.TRIPSPHERE_API_BASE && String(window.TRIPSPHERE_API_BASE).replace(/\/$/, '')) ||
  '';

let inMemoryToken = null;

export function setMemoryToken(token) {
  inMemoryToken = typeof token === 'string' && token ? token : null;
}

export function clearMemoryToken() {
  inMemoryToken = null;
}

export async function apiRequest(path, options = {}) {
  const headers = {
    'X-Requested-With': 'TripSphere',
    ...(options.headers || {}),
  };

  if (options.body !== undefined && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  if (inMemoryToken) {
    headers.Authorization = `Bearer ${inMemoryToken}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method: options.method || 'GET',
    headers,
    credentials: 'include',
    body:
      options.body !== undefined && !(options.body instanceof FormData)
        ? JSON.stringify(options.body)
        : options.body,
  });

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json();
  } else {
    data = { message: await response.text() };
  }

  if (!response.ok) {
    const err = new Error(data?.error || data?.message || `Request failed (${response.status})`);
    err.status = response.status;
    err.data = data;
    throw err;
  }

  return data;
}

export async function downloadPdfBlob(path, fallbackFilename = 'TRiPSPHERE_Trip_Details.pdf', options = {}) {
  const headers = {
    'X-Requested-With': 'TripSphere',
    ...(options.headers || {}),
  };
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (inMemoryToken) {
    headers.Authorization = `Bearer ${inMemoryToken}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method: options.method || 'GET',
    headers,
    credentials: 'include',
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (!response.ok) {
    let errMsg = `Could not export trip PDF (${response.status})`;
    try {
      const errJson = await response.json();
      if (errJson?.error) errMsg = errJson.error;
    } catch {
      // ignore non-JSON errors
    }
    throw new Error(errMsg);
  }

  const blob = await response.blob();
  const disposition = response.headers.get('content-disposition') || '';
  const match = disposition.match(/filename="([^"]+)"/i);
  const filename = match?.[1] || fallbackFilename;

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return filename;
}
