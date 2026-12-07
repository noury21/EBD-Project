import { Navigate } from 'react-router-dom';

// Wrap any page that needs a logged-in user, for example:
// <Route path="/grades" element={<ProtectedRoute><Grades /></ProtectedRoute>} />
export default function ProtectedRoute({ children, roles }) {
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user') || 'null');

  // Pages read the user's role, so both the token and the user must be there
  if (!token || !user) {
    return <Navigate to="/login" />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/grades" />;
  }

  return children;
}
