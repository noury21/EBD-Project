import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Header from './components/Header';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import './App.css';
import Grades from './pages/Grades';
import AddGrade from './pages/AddGrade';
import AcademicRequests from './pages/AcademicRequests';
import ProtectedRoute from './components/ProtectedRoute';
import Marketplace from './pages/Marketplace.jsx';
import Attendance from './pages/Attendance';
import { CAMPUS_SERVICES } from './pages/campus/catalog';
import Services from './pages/campus/Services';
import Schedules from './pages/campus/Schedules';
import FoodCourt from './pages/campus/FoodCourt';
import ExamSeats from './pages/campus/ExamSeats';
import Assessments from './pages/campus/Assessments';
import Evaluations from './pages/campus/Evaluations';
import Coursework from './pages/campus/Coursework';
import CourseOfferings from './pages/campus/CourseOfferings';
import Events from './pages/campus/Events';
import Carpool from './pages/campus/Carpool';
import { GroupChanges, ThesisInternship, RemarkRequests } from './pages/campus/requestPages';

// The page for each campus service in pages/campus/catalog.js
const CAMPUS_PAGES = {
  '/schedules': Schedules,
  '/group-changes': GroupChanges,
  '/exam-seats': ExamSeats,
  '/assessments': Assessments,
  '/coursework': Coursework,
  '/remarking': RemarkRequests,
  '/evaluations': Evaluations,
  '/course-registration': CourseOfferings,
  '/thesis-internship': ThesisInternship,
  '/food': FoodCourt,
  '/events': Events,
  '/carpool': Carpool,
};


export default function App() {
  return (
    <BrowserRouter>
      <Header />
      <Routes>
      <Route path="/marketplace" element={<Marketplace />} />
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
                <Route path="/grades" element={<ProtectedRoute roles={['student', 'lecturer']}><Grades /></ProtectedRoute>} />
        <Route path="/grades/add" element={<ProtectedRoute roles={['lecturer']}><AddGrade /></ProtectedRoute>} />
        <Route
          path="/academic-requests"
          element={<ProtectedRoute roles={['student']}><AcademicRequests /></ProtectedRoute>}
        />
                <Route
          path="/attendance"
          element={<ProtectedRoute roles={['ta', 'student']}><Attendance /></ProtectedRoute>}
        />
        {/* Full-product campus services: who can open each page comes from the catalog */}
        <Route path="/services" element={<ProtectedRoute><Services /></ProtectedRoute>} />
        {CAMPUS_SERVICES.map(({ path, roles }) => {
          const Page = CAMPUS_PAGES[path];
          return <Route key={path} path={path} element={<ProtectedRoute roles={roles}><Page /></ProtectedRoute>} />;
        })}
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
