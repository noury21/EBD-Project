import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { API_URL } from '../api';
import { ROLE_LABELS } from '../roles';
import { servicesFor } from './campus/catalog';

// The services on the home page, and which roles can use each one
const SERVICES = [
  { to: '/grades', icon: '📊', title: 'Grades', text: 'Quizzes, assignments, projects, labs and exams, this semester and before.', roles: ['student'] },
  { to: '/grades', icon: '📊', title: 'Students grades', text: 'Review, edit and remove the grades you gave.', roles: ['lecturer'] },
  { to: '/grades/add', icon: '➕', title: 'Add a grade', text: 'Record a quiz, assignment, project, lab test or exam grade.', roles: ['lecturer'] },
  { to: '/attendance', icon: '✅', title: 'Attendance', text: 'See your attendance in each course, session by session.', roles: ['student'] },
  { to: '/attendance', icon: '✅', title: 'Attendance', text: 'Open sessions and record each student as attended or absent.', roles: ['ta'] },
  { to: '/academic-requests', icon: '📝', title: 'Exam Requests', text: 'Submit and follow exam excuses and make-ups.', roles: ['student'] },
  { to: '/marketplace', icon: '🛒', title: 'Marketplace', text: 'Buy and sell items with other students.', roles: ['student'] },
];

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
  }, []);

  if (!user) {
    return (
      <main className="page page-wide">
        <section className="hero">
          <span className="hero-tag">🇩🇪 German International University</span>
          <h1>Welcome to <span className="gold">GIU</span> App</h1>
          <p>Academic and campus services for GIU students and staff, all in one place.</p>
          <div className="hero-actions">
            <Link to="/login" className="btn">Log in</Link>
            <Link to="/register" className="btn">Register as a student</Link>
          </div>
        </section>

        <div className="tiles home-tiles">
          <div className="tile"><span className="tile-icon">📊</span><h3>Grades</h3><p>Follow your results each semester.</p></div>
          <div className="tile"><span className="tile-icon">✅</span><h3>Attendance</h3><p>See your attendance in each course.</p></div>
          <div className="tile"><span className="tile-icon">📝</span><h3>Exam Requests</h3><p>Ask for an excuse or a make-up exam.</p></div>
          <div className="tile"><span className="tile-icon">🛒</span><h3>Marketplace</h3><p>Buy and sell with fellow students.</p></div>
        </div>
        <p className="home-more">…plus schedules, food court orders, exam seats, online assessments, events, carpooling and more.</p>
      </main>
    );
  }

  const services = SERVICES.filter((s) => s.roles.includes(user.role));
  const campus = servicesFor(user.role);

  return (
    <main className="page page-wide">
      <div className="page-header">
        <div>
          <h1><span className="hl">Welcome back, {user.name}</span> <span className="wave" aria-hidden="true">👋</span></h1>
          <p className="subtitle">
            Signed in as <span className="badge badge-brand">{ROLE_LABELS[user.role] || user.role}</span>
          </p>
        </div>
      </div>

      <div className="tiles">
        {services.map((s) => (
          <Link key={s.title + s.to} to={s.to} className="tile">
            <span className="tile-icon">{s.icon}</span>
            <h3>{s.title}</h3>
            <p>{s.text}</p>
            <span className="tile-go">Open →</span>
          </Link>
        ))}
      </div>

      <div className="page-header section-title">
        <div>
          <h2>Campus services</h2>
          <p className="subtitle">Food, schedules, events and more.</p>
        </div>
        <Link to="/services" className="btn">See all →</Link>
      </div>
      <div className="chips">
        {campus.map((s) => (
          <Link key={s.path} to={s.path} className="chip">
            <span aria-hidden="true">{s.icon}</span> {s.title}
          </Link>
        ))}
      </div>
    </main>
  );
}
