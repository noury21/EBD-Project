import { Link, useNavigate, useLocation } from 'react-router-dom';

export default function Header() {
  const navigate = useNavigate();
  useLocation(); // re-render on every page change so the name updates after login/logout
  const user = JSON.parse(localStorage.getItem('user'));

  function handleLogout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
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
            {['lecturer', 'ta'].includes(user.role) && <Link to="/grades/add">Add a grade</Link>}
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
