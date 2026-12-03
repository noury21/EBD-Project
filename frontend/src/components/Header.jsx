import { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { API_URL } from '../api';

export default function Header() {
  const navigate = useNavigate();
  const location = useLocation();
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
  }, [location.pathname]);

  function handleLogout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    navigate('/login');
  }

  return (
    <header className="header">
      <Link to="/" className="header-title">
        <span id="project-name">GIU App</span>
      </Link>

      <nav className="header-nav">
        {user ? (
          <>
            <Link to="/grades">Grades</Link>
            {user.role === 'student' && <Link to="/academic-requests">Exam Requests</Link>}
            {user.role === 'student' && <Link to="/marketplace">Marketplace</Link>}
            {user.role === 'lecturer' && <Link to="/grades/add">Add a grade</Link>}
                        {(user.role === 'student' || user.role === 'ta') && <Link to="/attendance">Attendance</Link>}
            <span>Hello, {user.name}</span>
            <button onClick={handleLogout}>Log out</button>
          </>
        ) : (
          <>
            <Link to="/login">Log in</Link>
            <Link to="/register">Register</Link>
          </>
        )}
      </nav>
    </header>
  );
}
