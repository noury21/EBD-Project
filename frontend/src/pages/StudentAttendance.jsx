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

  if (loading) return <main className="page"><p>Loading...</p></main>;

  // One row per course
  const summaryRows = data.summary.map((item) => (
    <tr key={`${item.courseName}-${item.group}`}>
      <td>{item.courseName}</td>
      <td>{item.group}</td>
      <td>{item.attended}</td>
      <td>{item.missed}</td>
      <td>{item.warning ? 'Warning: too many absences' : 'OK'}</td>
    </tr>
  ));

  // One row per attendance record
  const recordRows = data.records.map((r) => (
    <tr key={r._id}>
      <td>{r.session.courseName}</td>
      <td>{r.session.group}</td>
      <td>{r.status}</td>
      <td>{new Date(r.createdAt).toLocaleString()}</td>
    </tr>
  ));

  return (
    <main className="page page-wide">
      <form className="auth-form" onSubmit={handleMark}>
        <h2>Mark yourself present</h2>

        <label>Session code</label>
        <input
          value={sessionCode}
          onChange={(e) => setSessionCode(e.target.value)}
          maxLength={6}
          required
        />

        <button type="submit">Mark present</button>
        {message && <p>{message}</p>}
        {error && <p className="error">{error}</p>}
      </form>

      <h2>My attendance by course</h2>
      {data.summary.length === 0 ? (
        <p>No attendance yet.</p>
      ) : (
        <table className="grades">
          <thead>
            <tr>
              <th>Course</th>
              <th>Group</th>
              <th>Attended</th>
              <th>Missed</th>
              <th>Warning</th>
            </tr>
          </thead>
          <tbody>{summaryRows}</tbody>
        </table>
      )}

      {data.records.length > 0 && (
        <>
          <h2>My records</h2>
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
        </>
      )}
    </main>
  );
}
