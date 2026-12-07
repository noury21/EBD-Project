import { API_URL, authHeaders } from './api';

// One place for every attendance request. A failed request throws an Error
// with the message the API sent.
async function send(path, options = {}) {
  const res = await fetch(`${API_URL}/attendance${path}`, {
    ...options,
    headers: authHeaders(),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.message);
  return data;
}

// Teaching assistants
// The courses and groups assigned to me
export function getMyCourses() {
  return send('/my-courses');
}

export function openSession(session) {
  return send('/sessions', { method: 'POST', body: JSON.stringify(session) });
}

export function getMySessions() {
  return send('/sessions');
}

export function closeSession(id) {
  return send(`/sessions/${id}/close`, { method: 'PUT' });
}

export function getSessionRecords(id) {
  return send(`/sessions/${id}/records`);
}

export function getStudents() {
  return send('/students');
}

// status: "Present" or "Absent"
export function recordAttendance(sessionId, student, status) {
  return send(`/sessions/${sessionId}/records`, { method: 'PUT', body: JSON.stringify({ student, status }) });
}

// Students
export function getMyAttendance() {
  return send('/my');
}
