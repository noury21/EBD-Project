import { Link } from 'react-router-dom';

export default function Home() {
  const user = JSON.parse(localStorage.getItem('user'));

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
