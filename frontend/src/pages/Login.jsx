import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { API_URL } from '../api';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.message);
        return;
      }

      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      navigate('/');
    } catch {
      setError('Could not reach the server');
    }
  }

  return (
    <main className="page">
      <form className="card auth-card auth-form" onSubmit={handleSubmit}>
        <div className="auth-heading">
          <span className="brand-mark" aria-hidden="true">G</span>
          <h1>Log in</h1>
          <p className="muted">Welcome back to GIU App.</p>
        </div>

        <div className="field">
          <label htmlFor="login-email">Email</label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="field">
          <label htmlFor="login-password">Password</label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" className="btn-primary btn-block">Log in</button>

        <p className="auth-note">
          No account yet? <Link to="/register">Register as a student</Link>. TA and lecturer accounts are created by the university.
        </p>
      </form>
    </main>
  );
}
