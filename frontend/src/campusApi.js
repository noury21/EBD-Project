import { API_URL, authHeaders } from './api';

// One helper for every campus-service call. Throws an Error with the server's message.
export async function api(path, { method = 'GET', body, signal } = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: authHeaders(),
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  // A 404 that is not JSON means the server does not have this route: it is running old code
  if (res.status === 404 && !data) throw new Error('The server does not have this feature yet. Restart the backend (npm start) and try again.');
  if (!res.ok) throw new Error(data?.message || 'Something went wrong. Please try again.');
  return data;
}

export const currentUser = () => JSON.parse(localStorage.getItem('user') || 'null');
