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

  if (loading) return <main className="page"><p>Loading...</p></main>;

  // One row per session
  const sessionRows = sessions.map((s) => (
    <tr key={s._id}>
      <td>{s.courseName}</td>
      <td>{s.group}</td>
      <td>{s.sessionCode}</td>
      <td>{s.isActive ? 'Open' : 'Closed'}</td>
      <td>
        <button onClick={() => handleShow(s._id)}>Records</button>
        {s.isActive && <button onClick={() => handleClose(s._id)}>Close</button>}
      </td>
    </tr>
  ));

  return (
    <main className="page page-wide">
      <form className="auth-form" onSubmit={handleOpen}>
        <h2>Open an attendance session</h2>

        <label>Course</label>
        <input value={courseName} onChange={(e) => setCourseName(e.target.value)} required />

        <label>Group</label>
        <input value={group} onChange={(e) => setGroup(e.target.value)} placeholder="T3" required />

        <button type="submit">Open session</button>
      </form>

      {error && <p className="error">{error}</p>}

      <h2>My sessions</h2>
      {sessions.length === 0 ? (
        <p>No sessions yet.</p>
      ) : (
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
      )}

      {details && (
        <>
          <h2>
            {details.session.courseName} (group {details.session.group}), code{' '}
            {details.session.sessionCode}
          </h2>
          <p>
            {details.session.isActive ? 'Open' : 'Closed'} · {details.records.length} present
          </p>

          {details.records.length === 0 ? (
            <p>No student has marked themselves present yet.</p>
          ) : (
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
                    <td>{r.student.name}</td>
                    <td>{r.student.email}</td>
                    <td>{r.status}</td>
                    <td>{new Date(r.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </main>
  );
}
