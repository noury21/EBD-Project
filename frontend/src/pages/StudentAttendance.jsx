import { useEffect, useState } from 'react';
import { markPresent, getMyAttendance } from '../attendanceApi';

export default function StudentAttendance() {
  const [sessionCode, setSessionCode] = useState('');
  const [data, setData] = useState({ records: [], summary: [] });
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Once, when the page opens: load my attendance
  useEffect(() => {
    getMyAttendance()
      .then((result) => setData(result))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function handleMark(e) {
    // Stop the browser from reloading the page
    e.preventDefault();
    setError('');
    setMessage('');

    try {
      // No student id: the back end uses the logged-in user
      const result = await markPresent(sessionCode);
      setMessage(`You are marked present in ${result.courseName} (group ${result.group}).`);
      setSessionCode('');
      // Load my attendance again so the new record shows
      setData(await getMyAttendance());
    } catch (err) {
      setError(err.message);
    }
  }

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

  // One row per attendance record
  const recordRows = data.records.map((r) => (
    <tr key={r._id}>
      <td>{r.session.courseName}</td>
      <td>{r.session.group}</td>
      <td>
        <span className={`badge ${r.status === 'Present' ? 'badge-success' : 'badge-danger'}`}>{r.status}</span>
      </td>
      <td>{new Date(r.createdAt).toLocaleString()}</td>
    </tr>
  ));

  return (
    <main className="page page-wide">
      <div className="page-header">
        <div>
          <h1>Attendance</h1>
          <p className="subtitle">Check in to your session and follow your attendance in each course.</p>
        </div>
      </div>

      <div className="split">
        <form className="card auth-form" onSubmit={handleMark}>
          <h2 className="card-title">Mark yourself present</h2>

          <div className="field">
            <label htmlFor="session-code">Session code</label>
            <input
              id="session-code"
              className="code"
              value={sessionCode}
              onChange={(e) => setSessionCode(e.target.value)}
              maxLength={6}
              placeholder="ABC123"
              autoComplete="off"
              required
            />
            <span className="hint">Your TA shows this code at the start of the session.</span>
          </div>

          {message && <p className="alert alert-success" role="status">{message}</p>}
          {error && <p className="error" role="alert">{error}</p>}
          <button type="submit" className="btn-primary">Mark present</button>
        </form>

        <div>
          <h2 className="section-title">My attendance by course</h2>
          {data.summary.length === 0 ? (
            <div className="empty">No attendance yet.</div>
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
        </div>
      </div>

      {data.records.length > 0 && (
        <>
          <h2 className="section-title">My records</h2>
          <div className="table-wrap">
            <table className="grades">
              <thead>
                <tr>
                  <th>Course</th>
                  <th>Group</th>
                  <th>Status</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>{recordRows}</tbody>
            </table>
          </div>
        </>
      )}
    </main>
  );
}
