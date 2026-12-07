import { useState } from 'react';
import { api, currentUser } from '../../campusApi';
import { useApi, useAction, useForm } from '../../hooks';
import { PageHeader, Notices, ListState, Field } from '../../components/ui';
import { onDay, isoDay } from '../../format';
import { COURSES } from './courses';

const ROWS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

// Seats are assigned automatically in name order. Students see their seat on the hall map;
// lecturers create exams and see who sits where.
export default function ExamSeats() {
  const isLecturer = currentUser().role === 'lecturer';
  const exams = useApi('/exam-seats');
  const action = useAction();
  const [open, setOpen] = useState(null); // { exam, seats } of the hall shown
  const [form, change, reset] = useForm({ courseName: '', examType: 'Final', date: isoDay(7), startTime: '09:00', hall: '', rows: '8', seatsPerRow: '12' });

  async function showHall(exam) {
    const map = await action.run(() => api(`/exam-seats/${exam._id}/seats`));
    if (map) setOpen(map);
  }

  async function create(e) {
    e.preventDefault();
    const saved = await action.run(() => api('/exam-seats', { method: 'POST', body: { ...form, rows: Number(form.rows), seatsPerRow: Number(form.seatsPerRow) } }));
    if (saved) {
      if (saved.unseated > 0) action.setError(`Exam created, but ${saved.unseated} students did not fit in the hall. Delete it and create it again with more rows or seats.`);
      else action.setMessage(`Exam created. ${saved.taken} students were given seats.`);
      exams.setData((list) => [...(list ?? []), saved]);
      reset();
    }
  }

  async function remove(exam) {
    if (!window.confirm(`Delete ${exam.courseName} ${exam.examType}? Students' seats will be removed.`)) return;
    if (await action.run(() => api(`/exam-seats/${exam._id}`, { method: 'DELETE' }), 'Exam deleted.')) {
      exams.setData((list) => list.filter((x) => x._id !== exam._id));
      if (open?.exam._id === exam._id) setOpen(null);
    }
  }

  const taken = new Map((open?.seats ?? []).map((s) => [s.seat, s]));

  return (
    <main className="page page-wide">
      <PageHeader title="Exam seats" subtitle={isLecturer ? 'Create exams and see where each student sits.' : 'Your seat in each exam is assigned for you. Open the hall map to see where it is.'} />
      <Notices message={action.message} error={action.error} />

      <div className={isLecturer ? 'split' : ''}>
        {isLecturer && (
          <form className="card auth-form" onSubmit={create}>
            <h2 className="card-title">New exam</h2>
            <Field label="Course"><input name="courseName" list="course-names" value={form.courseName} onChange={change} required maxLength={100} /></Field>
            <datalist id="course-names">{COURSES.map((c) => <option key={c} value={c} />)}</datalist>
            <div className="field-row">
              <Field label="Type"><select name="examType" value={form.examType} onChange={change}><option>Midterm</option><option>Final</option><option>Quiz</option></select></Field>
              <Field label="Hall"><input name="hall" value={form.hall} onChange={change} placeholder="Exam Hall 1" required maxLength={50} /></Field>
            </div>
            <div className="field-row">
              <Field label="Date"><input type="date" name="date" min={isoDay(0)} value={form.date} onChange={change} required /></Field>
              <Field label="Starts"><input type="time" name="startTime" value={form.startTime} onChange={change} required /></Field>
            </div>
            <div className="field-row">
              <Field label="Rows (A–Z)"><input type="number" name="rows" min="1" max="26" value={form.rows} onChange={change} required /></Field>
              <Field label="Seats per row"><input type="number" name="seatsPerRow" min="1" max="30" value={form.seatsPerRow} onChange={change} required /></Field>
            </div>
            <button type="submit" className="btn-primary" disabled={action.busy}>Create exam</button>
          </form>
        )}

        <div>
          <ListState loading={exams.loading} error={exams.error} empty={(exams.data ?? []).length === 0}
            emptyTitle="No upcoming exams" emptyText={isLecturer ? 'Create one with the form.' : 'Your upcoming exams and seats will show up here.'} />
          <div className="listing-grid">
            {(exams.data ?? []).map((e) => (
              <article key={e._id} className={`listing ${open?.exam._id === e._id ? 'selected' : ''}`}>
                <div className="item-head">
                  <span className="badge badge-brand">{e.examType}</span>
                  {!isLecturer && (e.mySeat ? <span className="badge badge-success">Seat {e.mySeat}</span> : <span className="badge badge-warning">No seat: hall is full</span>)}
                </div>
                <strong>{e.courseName}</strong>
                <p className="small">📅 {onDay(e.date)} at {e.startTime}<br />📍 {e.hall}</p>
                <p className="listing-footer">{e.taken} of {e.rows * e.seatsPerRow} seats assigned</p>
                <div className="listing-actions">
                  <button className="btn-sm" onClick={() => showHall(e)} disabled={action.busy}>{isLecturer ? 'Seat plan' : 'Show on map'}</button>
                  {isLecturer && <button className="btn-danger btn-sm" onClick={() => remove(e)} disabled={action.busy}>Delete</button>}
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>

      {open && (
        <section className="card section-title">
          <div className="item-head">
            <h2>{open.exam.courseName} · {open.exam.hall}</h2>
            <button className="btn-sm" onClick={() => setOpen(null)}>Close</button>
          </div>
          <p className="muted small">The front of the hall is at the top.{!isLecturer && (open.seats.some((s) => s.mine) ? ` Your seat is ${open.seats.find((s) => s.mine).seat}, in red.` : ' You do not have a seat in this exam.')}</p>
          <div className="hall-front">FRONT · EXAMINER</div>
          <div className="seat-grid" style={{ gridTemplateColumns: `28px repeat(${open.exam.seatsPerRow}, minmax(26px, 44px))` }}>
            {Array.from({ length: open.exam.rows }, (_, r) => (
              <Row key={r} letter={ROWS[r]} count={open.exam.seatsPerRow} taken={taken} isLecturer={isLecturer} />
            ))}
          </div>
          <div className="seat-legend">
            <span><i className="seat free" /> Free</span><span><i className="seat taken" /> Assigned</span>
            {!isLecturer && <span><i className="seat mine" /> Yours</span>}
          </div>
          {isLecturer && open.seats.length > 0 && (
            <div className="table-wrap section-title">
              <table className="grades">
                <thead><tr><th>Seat</th><th>Student</th><th>Email</th></tr></thead>
                <tbody>
                  {[...open.seats].sort((a, b) => a.seat.localeCompare(b.seat, undefined, { numeric: true })).map((s) => (
                    <tr key={s.seat}><td><span className="code">{s.seat}</span></td><td>{s.student?.name}</td><td className="muted">{s.student?.email}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </main>
  );
}

function Row({ letter, count, taken, isLecturer }) {
  return (
    <>
      <span className="seat-row-label">{letter}</span>
      {Array.from({ length: count }, (_, i) => {
        const seat = `${letter}${i + 1}`;
        const t = taken.get(seat);
        const state = t?.mine ? 'mine' : t ? 'taken' : 'free';
        return (
          <span key={seat} className={`seat ${state}`}
            title={isLecturer && t ? `${seat}: ${t.student?.name}` : seat} aria-label={`Seat ${seat}, ${state === 'mine' ? 'yours' : state}`}>
            {i + 1}
          </span>
        );
      })}
    </>
  );
}
