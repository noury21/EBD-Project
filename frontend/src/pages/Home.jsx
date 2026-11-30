import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { API_URL } from '../api';

export default function Home() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user') || 'null'));

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      setUser(null);
      return;
    }

    fetch(`${API_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.message);
        localStorage.setItem('user', JSON.stringify(data.user));
        setUser(data.user);
      })
      .catch(() => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setUser(null);
      });
  }, []);

  return (
    <main className="page">
      {user ? (
        <>
          <h2>Welcome, {user.name}</h2>
          <p>You are logged in as a {user.role}.</p>
        </>
      ) : (
        <>
          <h2>Welcome to GIU App</h2>
          <p>Academic and campus services for GIU students and staff.</p>
          <p>
            <Link to="/login">Log in</Link> or <Link to="/register">register</Link> to start.
          </p>
        </>
      )}
    </main>
  );
}
