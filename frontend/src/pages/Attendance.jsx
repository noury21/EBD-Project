import TaAttendance from './TaAttendance';
import StudentAttendance from './StudentAttendance';

// Shows the right attendance page for the logged-in role
export default function Attendance() {
  const user = JSON.parse(localStorage.getItem('user'));

  return user.role === 'ta' ? <TaAttendance /> : <StudentAttendance />;
}
