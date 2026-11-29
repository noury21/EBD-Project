import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { API_URL } from '../api';

export default function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    try {
      const res = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, role }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.message);
        return;
      }

      // Registering also logs the user in
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      navigate('/');
    } catch {
      setError('Could not reach the server');
    }
  }

  return (
    <main className="page">
      <form className="auth-form" onSubmit={handleSubmit}>
        <h2>Register</h2>

        <label>Name</label>
        <input type="text" value={name} onChange={(e) => setName(e.target.value)} required />

        <label>Email</label>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />

        <label>Password</label>
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />

        <label htmlFor="register-role">Role</label>
        <select
          id="register-role"
          value={role}
          onChange={(e) => setRole(e.target.value)}
          required
        >
          <option value="" disabled>Select your role</option>
          <option value="student">Student</option>
          <option value="ta">Teaching Assistant (TA)</option>
          <option value="lecturer">Doctor / Lecturer</option>
        </select>

        <button type="submit">Register</button>
        {error && <p className="error">{error}</p>}

        <p>Already have an account? <Link to="/login">Log in</Link></p>
      </form>
    </main>
  );
}
