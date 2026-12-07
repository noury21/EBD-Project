import { useEffect, useState } from 'react';
import {
  getMyCourses,
  getMySessions,
  openSession,
  closeSession,
  getSessionRecords,
  getStudents,
  recordAttendance,
} from '../attendanceApi';
import { COURSES, COURSES_BY_CODE, COURSE_CODES, TUTORIAL_GROUPS, courseLabel, sessionLabel } from './campus/courses';

export default function TaAttendance() {
  const [sessions, setSessions] = useState([]);
  // The courses and groups assigned to me: [{ courseName, group }] (null while loading)
  const [assignments, setAssignments] = useState(null);
  // One piece of state per input
  const [courseName, setCourseName] = useState('');
  const [group, setGroup] = useState('');
  // The course whose sessions are listed ('' = every course)
  const [shownCourse, setShownCourse] = useState('');
  // The session whose records are shown: { session, records }
  const [details, setDetails] = useState(null);
  // The students to choose from, and the one being recorded
  const [students, setStudents] = useState([]);
  const [student, setStudent] = useState('');
  const [status, setStatus] = useState('Present');
  const [saved, setSaved] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Once, when the page opens: load the sessions I opened
  useEffect(() => {
    getMySessions()
      .then((data) => setSessions(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
    getStudents()
      .then((data) => setStudents(data))
      .catch((err) => setError(err.message));
    getMyCourses()
      .then((data) => setAssignments(data))
      .catch((err) => setError(err.message));
  }, []);

  async function handleOpen(e) {
    // Stop the browser from reloading the page
    e.preventDefault();
    setError('');

    try {
      // No TA: the back end adds it
      const session = await openSession({ courseName, group });
      // A new array: the new session first, then the old ones
      setSessions([session, ...sessions]);
      setCourseName('');
      setGroup('');
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleClose(id) {
    setError('');
    try {
      const closed = await closeSession(id);
      // The same sessions, with the closed one swapped in
      setSessions(sessions.map((s) => (s._id === id ? closed : s)));
      if (details && details.session._id === id) {
        setDetails({ ...details, session: closed });
      }
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleShow(id) {
    setError('');
    try {
      const data = await getSessionRecords(id);
      setDetails(data);
      setStudent('');
      setSaved('');
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleRecord(e) {
    // Stop the browser from reloading the page
    e.preventDefault();
    setError('');
    setSaved('');
    try {
      const record = await recordAttendance(details.session._id, student, status);
      // The same records, with this student's swapped in or added
      const others = details.records.filter((r) => r.student._id !== record.student._id);
      setDetails({ ...details, records: [...others, record] });
      setSaved(`${record.student.name}: ${record.status === 'Present' ? 'Attended' : 'Absent'}`);
      setStudent('');
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) return <main className="page page-wide"><p className="loading">Loading sessions…</p></main>;

  // My assigned courses in code order, and the groups I teach in the chosen one
  // ('All' means every tutorial group)
  const myCourses = [...new Set((assignments ?? []).map((a) => a.courseName))]
    .sort((a, b) => (COURSE_CODES[a] ?? `~${a}`).localeCompare(COURSE_CODES[b] ?? `~${b}`));
  const assigned = (assignments ?? []).filter((a) => a.courseName === courseName).map((a) => a.group);
  const myGroups = assigned.includes('All') ? TUTORIAL_GROUPS : TUTORIAL_GROUPS.filter((g) => assigned.includes(g));

  // Only the chosen course's sessions, oldest first and numbered, like the portal
  const shownSessions = sessions
    .filter((s) => !shownCourse || s.courseName === shownCourse)
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  // Courses that have sessions but are not in the list (opened before it existed)
  const otherCourses = [...new Set(sessions.map((s) => s.courseName))].filter((c) => !COURSES.includes(c));

  // One row per session
  const sessionRows = shownSessions.map((s, i) => (
    <tr key={s._id}>
      <td className="muted">{i + 1}</td>
      <td>{sessionLabel(s)}</td>
      <td>
        <span className={`badge ${s.isActive ? 'badge-success' : ''}`}>{s.isActive ? 'Open' : 'Closed'}</span>
      </td>
      <td>
        <div className="row-actions">
          <button className="btn-sm" onClick={() => handleShow(s._id)}>Records</button>
          {s.isActive && <button className="btn-danger btn-sm" onClick={() => handleClose(s._id)}>Close</button>}
        </div>
      </td>
    </tr>
  ));

  return (
    <main className="page page-wide">
      <div className="page-header">
        <div>
          <h1>Attendance</h1>
          <p className="subtitle">Open a session, then record each student as attended or absent.</p>
        </div>
      </div>

      {error && <p className="error" role="alert">{error}</p>}

      <div className="split">
        <form className="card auth-form" onSubmit={handleOpen}>
          <h2 className="card-title">Open a session</h2>

          <div className="field">
            <label htmlFor="session-course">Course</label>
            <select
              id="session-course"
              value={courseName}
              onChange={(e) => { setCourseName(e.target.value); setGroup(''); }}
              required
            >
              <option value="">[Choose Course]</option>
              {myCourses.map((c) => <option key={c} value={c}>{courseLabel(c)}</option>)}
            </select>
            {assignments && myCourses.length === 0 && (
              <span className="hint">You are not assigned to any course yet, so you cannot open sessions. Ask your team to assign them with npm run assign-course.</span>
            )}
          </div>

          <div className="field">
            <label htmlFor="session-group">Group</label>
            <select id="session-group" value={group} onChange={(e) => setGroup(e.target.value)} required disabled={!courseName}>
              <option value="">{courseName ? 'Choose a tutorial group' : 'Choose a course first'}</option>
              {myGroups.map((g) => <option key={g}>{g}</option>)}
            </select>
          </div>

          <button type="submit" className="btn-primary">Open session</button>
        </form>

        <div>
          <h2 className="section-title">My sessions</h2>
          {sessions.length > 0 && (
            <div className="filters">
              <select value={shownCourse} onChange={(e) => setShownCourse(e.target.value)} aria-label="Course">
                <option value="">[All Courses]</option>
                {COURSES_BY_CODE.map((c) => <option key={c} value={c}>{courseLabel(c)}</option>)}
                {otherCourses.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          )}
          {sessions.length === 0 ? (
            <div className="empty">No sessions yet. Open one for one of your courses.</div>
          ) : shownSessions.length === 0 ? (
            <div className="empty">No sessions for this course yet.</div>
          ) : (
            <div className="table-wrap">
              <table className="grades">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Session</th>
                    <th>Status</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>{sessionRows}</tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {details && (
        <>
          <div className="page-header section-title">
            <div>
              <h2>
                {sessionLabel(details.session)}
              </h2>
              <p className="subtitle">
                <span className={`badge ${details.session.isActive ? 'badge-success' : ''}`}>
                  {details.session.isActive ? 'Open' : 'Closed'}
                </span>{' '}
                · {details.records.filter((r) => r.status === 'Present').length} attended
                · {details.records.filter((r) => r.status === 'Absent').length} absent
              </p>
            </div>
          </div>

          <form className="card attendance-entry" onSubmit={handleRecord}>
            <h3 className="card-title">Record a student's attendance</h3>
            <div className="field-row">
              <div className="field">
                <label htmlFor="record-student">Student</label>
                <select id="record-student" value={student} onChange={(e) => setStudent(e.target.value)} required>
                  <option value="">[Choose Student]</option>
                  {students.map((st) => {
                    const done = details.records.find((r) => r.student._id === st._id);
                    return (
                      <option key={st._id} value={st._id}>
                        {st.name} ({st.email}){done ? ` - ${done.status === 'Present' ? 'Attended' : 'Absent'}` : ''}
                      </option>
                    );
                  })}
                </select>
              </div>
              <div className="field">
                <label htmlFor="record-status">Attendance</label>
                <select id="record-status" value={status} onChange={(e) => setStatus(e.target.value)}>
                  <option value="Present">Attended</option>
                  <option value="Absent">Absent</option>
                </select>
              </div>
            </div>
            {saved && <p className="alert alert-success" role="status">Saved. {saved}</p>}
            <button type="submit" className="btn-primary">Save attendance</button>
          </form>

          {details.records.length === 0 ? (
            <div className="empty">No attendance recorded for this session yet.</div>
          ) : (
            <div className="table-wrap">
              <table className="grades">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Email</th>
                    <th>Status</th>
                    <th>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {[...details.records].sort((a, b) => a.student.name.localeCompare(b.student.name)).map((r) => (
                    <tr key={r._id}>
                      <td><strong>{r.student.name}</strong></td>
                      <td className="muted">{r.student.email}</td>
                      <td>
                        <span className={`badge ${r.status === 'Present' ? 'badge-success' : 'badge-danger'}`}>
                          {r.status === 'Present' ? 'Attended' : 'Absent'}
                        </span>
                      </td>
                      <td>{new Date(r.updatedAt || r.createdAt).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </main>
  );
}
