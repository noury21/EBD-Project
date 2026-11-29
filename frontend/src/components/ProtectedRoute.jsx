import { Navigate } from 'react-router-dom';

// Wrap any page that needs a logged-in user, for example:
// <Route path="/grades" element={<ProtectedRoute><Grades /></ProtectedRoute>} />
export default function ProtectedRoute({ children }) {
  const token = localStorage.getItem('token');

  if (!token) {
    return <Navigate to="/login" />;
  }

  return children;
}
