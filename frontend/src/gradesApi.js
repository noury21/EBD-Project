import { API_URL, authHeaders } from './api';

// One place for every grades request. A failed request throws an Error
// with the message the API sent.
async function send(path, options = {}) {
  const res = await fetch(`${API_URL}/grades${path}`, {
    ...options,
    headers: authHeaders(),
  });

  if (res.status === 204) return null; // deleted: nothing to read

  const data = await res.json();
  if (!res.ok) throw new Error(data.message);
  return data;
}

export function getGrades() {
  return send('');
}

export function getStudents() {
  return send('/students');
}

// The courses the logged-in lecturer is assigned to: [{ courseName, group }]
export function getMyCourses() {
  return send('/my-courses');
}

export function createGrade(grade) {
  return send('', { method: 'POST', body: JSON.stringify(grade) });
}

export function updateGrade(id, changes) {
  return send(`/${id}`, { method: 'PUT', body: JSON.stringify(changes) });
}

export function removeGrade(id) {
  return send(`/${id}`, { method: 'DELETE' });
}
