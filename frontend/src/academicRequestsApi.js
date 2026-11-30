import { API_URL, authHeaders } from './api';

async function send(path = '', options = {}) {
  const response = await fetch(`${API_URL}/academic-requests${path}`, {
    ...options,
    headers: authHeaders(),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    throw new Error(data?.message || 'Could not load or save exam requests.');
  }
  return data;
}

export function getAcademicRequests(signal) {
  return send('', { signal });
}

export function createAcademicRequest(fields) {
  return send('', { method: 'POST', body: JSON.stringify(fields) });
}

export function editAcademicRequest(id, fields) {
  return send(`/${id}`, { method: 'PUT', body: JSON.stringify(fields) });
}

export function withdrawAcademicRequest(id) {
  return send(`/${id}/withdraw`, { method: 'PATCH' });
}
