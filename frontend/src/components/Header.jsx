import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { API_URL } from '../api';
import { ROLE_LABELS } from '../roles';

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
        // Only a 401 means the token is bad: log out
        if (res.status === 401) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          setUser(null);
          return;
        }
        if (!res.ok) return; // server problem: keep the saved user
        const data = await res.json();
        localStorage.setItem('user', JSON.stringify(data.user));
        setUser(data.user);
      })
      // Server down or no network: stay logged in with the saved user
      .catch(() => {});
  }, [location.pathname]);

  function handleLogout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    navigate('/login');
  }

  return (
    <header className="header">
      <div className="header-inner">
        <Link to="/" className="header-title">
          <span className="brand-mark" aria-hidden="true">G</span>
          <span id="project-name">GIU App</span>
        </Link>

        <nav className="header-nav">
          {user ? (
            <>
              {/* end: so "Grades" is not highlighted on /grades/add */}
              {['student', 'lecturer'].includes(user.role) && <NavLink to="/grades" end>Grades</NavLink>}
              {user.role === 'lecturer' && <NavLink to="/grades/add">Add a grade</NavLink>}
              {(user.role === 'student' || user.role === 'ta') && <NavLink to="/attendance">Attendance</NavLink>}
              {user.role === 'student' && <NavLink to="/academic-requests">Exam Requests</NavLink>}
              {user.role === 'student' && <NavLink to="/marketplace">Marketplace</NavLink>}
              {/* Campus life: open to everyone */}
              <NavLink to="/food">Food court</NavLink>
              <NavLink to="/carpool">Carpooling</NavLink>
              <NavLink to="/services">Services</NavLink>
              <span className="header-user">
                <span className="avatar" aria-hidden="true">{user.name?.charAt(0).toUpperCase()}</span>
                <span>
                  {user.name}
                  <small>{ROLE_LABELS[user.role] || user.role}</small>
                </span>
              </span>
              <button className="btn-sm" onClick={handleLogout}>Log out</button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-primary btn-sm">Log in</Link>
              <Link to="/register">Register</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
