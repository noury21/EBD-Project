import { useEffect, useState } from 'react';
import { getMyAttendance } from '../attendanceApi';
import { courseLabel, sessionLabel } from './campus/courses';

// Students only see their attendance: their TA records it for each session
export default function StudentAttendance() {
  const [data, setData] = useState({ records: [], summary: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  // The course whose sessions are listed
  const [course, setCourse] = useState('');

  // Once, when the page opens: load my attendance
  useEffect(() => {
    getMyAttendance()
      .then((result) => setData(result))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <main className="page page-wide"><p className="loading">Loading attendance…</p></main>;

  // One row per course
  const summaryRows = data.summary.map((item) => (
    <tr key={`${item.courseName}-${item.group}`}>
      <td><strong>{item.courseName}</strong></td>
      <td>{item.group}</td>
      <td>{item.attended}</td>
      <td>{item.missed}</td>
      <td>
        {item.warning
          ? <span className="badge badge-danger">Too many absences</span>
          : <span className="badge badge-success">OK</span>}
      </td>
    </tr>
  ));

  // The chosen course's sessions, oldest first and numbered, like the portal
  const courses = [...new Set(data.records.map((r) => r.session.courseName))].sort();
  const sessions = data.records
    .filter((r) => r.session.courseName === course)
    .sort((a, b) => new Date(a.session.createdAt) - new Date(b.session.createdAt));

  return (
    <main className="page page-wide">
      <div className="page-header">
        <div>
          <h1>Attendance</h1>
          <p className="subtitle">Your attendance in each course, as your TA recorded it.</p>
        </div>
      </div>

      {error && <p className="error" role="alert">{error}</p>}

      <h2 className="section-title">My attendance by course</h2>
      {data.summary.length === 0 ? (
        <div className="empty">No attendance recorded yet.</div>
      ) : (
        <div className="table-wrap">
          <table className="grades">
            <thead>
              <tr>
                <th>Course</th>
                <th>Group</th>
                <th>Attended</th>
                <th>Missed</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>{summaryRows}</tbody>
          </table>
        </div>
      )}

      {courses.length > 0 && (
        <>
          <h2 className="section-title">Detailed course attendance</h2>
          <div className="filters">
            <select value={course} onChange={(e) => setCourse(e.target.value)} aria-label="Course">
              <option value="">[Choose Course]</option>
              {courses.map((c) => <option key={c} value={c}>{courseLabel(c)}</option>)}
            </select>
          </div>

          {course && (
            <div className="table-wrap">
              <table className="grades">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Attendance</th>
                    <th>Session</th>
                  </tr>
                </thead>
                <tbody>
                  {sessions.map((r, i) => (
                    <tr key={r._id}>
                      <td className="muted">{i + 1}</td>
                      <td>
                        <span className={`badge ${r.status === 'Present' ? 'badge-success' : 'badge-danger'}`}>
                          {r.status === 'Present' ? 'Attended' : 'Absent'}
                        </span>
                      </td>
                      <td>{sessionLabel(r.session)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      <p className="muted small page-note">
        Please contact your TA if a session is wrong. Missing 3 or more sessions of a course shows a warning.
      </p>
    </main>
  );
}
