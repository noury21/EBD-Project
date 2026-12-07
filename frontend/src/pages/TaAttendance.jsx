import { useEffect, useState } from 'react';
import {
  getMySessions,
  openSession,
  closeSession,
  getSessionRecords,
} from '../attendanceApi';

export default function TaAttendance() {
  const [sessions, setSessions] = useState([]);
  // One piece of state per input
  const [courseName, setCourseName] = useState('');
  const [group, setGroup] = useState('');
  // The session whose records are shown: { session, records }
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Once, when the page opens: load the sessions I opened
  useEffect(() => {
    getMySessions()
      .then((data) => setSessions(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function handleOpen(e) {
    // Stop the browser from reloading the page
    e.preventDefault();
    setError('');

    try {
      // No TA and no code: the back end adds them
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
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) return <main className="page page-wide"><p className="loading">Loading sessions…</p></main>;

  // One row per session
  const sessionRows = sessions.map((s) => (
    <tr key={s._id}>
      <td><strong>{s.courseName}</strong></td>
      <td>{s.group}</td>
      <td><span className="code">{s.sessionCode}</span></td>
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
          <p className="subtitle">Open a session, share its code with your group, and see who attended.</p>
        </div>
      </div>

      {error && <p className="error" role="alert">{error}</p>}

      <div className="split">
        <form className="card auth-form" onSubmit={handleOpen}>
          <h2 className="card-title">Open a session</h2>

          <div className="field">
            <label htmlFor="session-course">Course</label>
            <input id="session-course" value={courseName} onChange={(e) => setCourseName(e.target.value)} required />
          </div>

          <div className="field">
            <label htmlFor="session-group">Group</label>
            <input id="session-group" value={group} onChange={(e) => setGroup(e.target.value)} placeholder="T3" required />
          </div>

          <button type="submit" className="btn-primary">Open session</button>
        </form>

        <div>
          <h2 className="section-title">My sessions</h2>
          {sessions.length === 0 ? (
            <div className="empty">No sessions yet. Open one to get a code.</div>
          ) : (
            <div className="table-wrap">
              <table className="grades">
                <thead>
                  <tr>
                    <th>Course</th>
                    <th>Group</th>
                    <th>Code</th>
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
                {details.session.courseName} · group {details.session.group}
              </h2>
              <p className="subtitle">
                Code <span className="code">{details.session.sessionCode}</span>{' '}
                <span className={`badge ${details.session.isActive ? 'badge-success' : ''}`}>
                  {details.session.isActive ? 'Open' : 'Closed'}
                </span>{' '}
                · {details.records.length} present
              </p>
            </div>
          </div>

          {details.records.length === 0 ? (
            <div className="empty">No student has marked themselves present yet.</div>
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
                  {details.records.map((r) => (
                    <tr key={r._id}>
                      <td><strong>{r.student.name}</strong></td>
                      <td className="muted">{r.student.email}</td>
                      <td>
                        <span className={`badge ${r.status === 'Present' ? 'badge-success' : 'badge-danger'}`}>
                          {r.status}
                        </span>
                      </td>
                      <td>{new Date(r.createdAt).toLocaleString()}</td>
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
