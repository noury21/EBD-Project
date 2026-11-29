import { Navigate } from 'react-router-dom';

// Wrap any page that needs a logged-in user, for example:
// <Route path="/grades" element={<ProtectedRoute><Grades /></ProtectedRoute>} />
export default function ProtectedRoute({ children, roles }) {
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user') || 'null');

  if (!token) {
    return <Navigate to="/login" />;
  }

  if (roles && (!user || !roles.includes(user.role))) {
    return <Navigate to="/grades" />;
  }

  return children;
}
