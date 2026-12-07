import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Header from './components/Header';
import Home from './pages/Home';
import Login from './pages/Login';
import './App.css';
import Grades from './pages/Grades';
import AddGrade from './pages/AddGrade';
import AcademicRequests from './pages/AcademicRequests';
import ProtectedRoute from './components/ProtectedRoute';
import Marketplace from './pages/Marketplace.jsx';
import Attendance from './pages/Attendance';


export default function App() {
  return (
    <BrowserRouter>
      <Header />
      <Routes>
      <Route path="/marketplace" element={<Marketplace />} />
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
                <Route path="/grades" element={<ProtectedRoute><Grades /></ProtectedRoute>} />
        <Route path="/grades/add" element={<ProtectedRoute roles={['lecturer']}><AddGrade /></ProtectedRoute>} />
        <Route
          path="/academic-requests"
          element={<ProtectedRoute roles={['student']}><AcademicRequests /></ProtectedRoute>}
        />
                <Route
          path="/attendance"
          element={<ProtectedRoute roles={['ta', 'student']}><Attendance /></ProtectedRoute>}
        />
      {/* Teammates add their pages here, wrapped in ProtectedRoute, e.g.
      <Route path="/listings" element={<ProtectedRoute><Listings /></ProtectedRoute>} /> */}
      </Routes>
      <footer className="site-footer">
        <span className="mini-flag" aria-hidden="true" />
        GIU App · Academic and campus services for GIU students and staff
      </footer>
    </BrowserRouter>
  );
}
