import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { API_URL } from '../api';

// Students create their own account. TA and lecturer accounts are created by the university.
export default function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    try {
      const res = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.message);
        return;
      }

      // Registered and logged in at once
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
          <h1>Register</h1>
          <p className="muted">Create your student account.</p>
        </div>

        <div className="field">
          <label htmlFor="register-name">Full name</label>
          <input
            id="register-name"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={100}
            required
          />
        </div>

        <div className="field">
          <label htmlFor="register-email">Email</label>
          <input
            id="register-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="field">
          <label htmlFor="register-password">Password</label>
          <input
            id="register-password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" className="btn-primary btn-block">Register</button>

        <p className="auth-note">
          Already have an account? <Link to="/login">Log in</Link>. TA and lecturer accounts are created by the university.
        </p>
      </form>
    </main>
  );
}
