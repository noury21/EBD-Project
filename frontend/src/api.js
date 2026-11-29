// Base address of our Express API
export const API_URL = 'http://localhost:3000/api';

// Headers for API routes that need a logged-in user
export function authHeaders() {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${localStorage.getItem('token')}`,
  };
}
