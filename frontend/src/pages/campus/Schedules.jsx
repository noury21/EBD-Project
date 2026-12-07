import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, currentUser } from '../../campusApi';
import { useApi, useAction, useForm } from '../../hooks';
import { PageHeader, Notices, ListState, Field } from '../../components/ui';
import { COURSES, PERIODS, TUTORIAL_GROUPS, periodOf } from './courses';

const DAYS = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'];

// Course schedules and group schedules as a weekly timetable, laid out by GIU period like the portal.
// Staff can add and remove classes.
export default function Schedules() {
  const user = currentUser();
  const isStaff = user.role !== 'student';
  const all = useApi('/schedules');
  const action = useAction();
  const [course, setCourse] = useState('');
  const [group, setGroup] = useState('');
  const [form, change, reset] = useForm({ courseName: '', group: 'T1', kind: 'Lecture', day: 'Sunday', period: '0', room: '', instructor: '' });

  const entries = all.data ?? [];
  const courses = [...new Set(entries.map((e) => e.courseName))].sort();
  // Lectures ("All") are for every tutorial group
  const shown = entries.filter((e) => (!course || e.courseName === course) && (!group || e.group === group || e.group === 'All'));

  async function add(e) {
    e.preventDefault();
    const { period, ...rest } = form;
    const body = { ...rest, startTime: PERIODS[period].start, endTime: PERIODS[period].end };
    const saved = await action.run(() => api('/schedules', { method: 'POST', body }), 'Class added to the timetable.');
    if (saved) {
      await all.reload();
      reset();
    }
  }

  async function remove(id) {
    if (!window.confirm('Remove this slot from the timetable?')) return;
    if (await action.run(() => api(`/schedules/${id}`, { method: 'DELETE' }), 'Slot removed.')) {
      all.setData((rows) => rows.filter((r) => r._id !== id));
    }
  }

  return (
    <main className="page page-wide">
      <PageHeader title="Schedules" subtitle="Course and group timetables for the week.">
        {user.role === 'student' && <Link to="/group-changes" className="btn">Request a group change</Link>}
      </PageHeader>
      <Notices message={action.message} error={action.error} />

      <div className="filters">
        <select value={course} onChange={(e) => setCourse(e.target.value)} aria-label="Course">
          <option value="">All courses</option>
          {courses.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select value={group} onChange={(e) => setGroup(e.target.value)} aria-label="Tutorial group">
          <option value="">All tutorial groups</option>
          {TUTORIAL_GROUPS.map((g) => <option key={g} value={g}>Tutorial group {g}</option>)}
        </select>
      </div>

      <ListState loading={all.loading} error={all.error} empty={shown.length === 0}
        emptyTitle="No classes" emptyText="Nothing is scheduled for this course and group." />

      {shown.length > 0 && (
        <div className="table-wrap">
          <table className="timetable">
            <thead>
              <tr>
                <th />
                {PERIODS.map((p) => <th key={p.name}>{p.name} period<span>{p.start}–{p.end}</span></th>)}
              </tr>
            </thead>
            <tbody>
              {DAYS.map((day) => {
                const slots = shown.filter((s) => s.day === day);
                return (
                  <tr key={day}>
                    <th scope="row">{day}</th>
                    {slots.length === 0 ? <td colSpan={PERIODS.length} className="day-off">Free</td> : PERIODS.map((p, i) => {
                      const here = slots.filter((s) => periodOf(s.startTime) === i);
                      return (
                        <td key={p.name} className={here.length === 0 ? 'free' : ''}>
                          {here.length === 0 ? 'Free' : here.map((s) => (
                            <article key={s._id} className={`slot slot-${s.kind.toLowerCase()}`}>
                              <strong>{s.courseName}</strong>
                              <span className="small">{s.room} · {s.group === 'All' ? 'all groups' : `group ${s.group}`}</span>
                              <span className="small">{s.kind}{s.startTime !== p.start ? ` · ${s.startTime}–${s.endTime}` : ''}</span>
                              {s.instructor && <span className="small muted">{s.instructor}</span>}
                              {isStaff && (String(s.createdBy) === String(user.id) || user.role === 'admin') && (
                                <button className="btn-danger btn-sm" onClick={() => remove(s._id)} disabled={action.busy}>Remove</button>
                              )}
                            </article>
                          ))}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {isStaff && (
        <form className="card auth-form section-title" onSubmit={add}>
          <h2 className="card-title">Add a class to the timetable</h2>
          <div className="field-row">
            <Field label="Course"><input name="courseName" list="course-names" value={form.courseName} onChange={change} required maxLength={100} /></Field>
            <Field label="Type"><select name="kind" value={form.kind} onChange={change}><option>Lecture</option><option>Tutorial</option><option>Lab</option></select></Field>
          </div>
          <div className="field-row">
            {form.kind === 'Lecture' ? (
              <Field label="Tutorial group"><input value="All groups (lecture)" disabled /></Field>
            ) : (
              <Field label="Tutorial group">
                <select name="group" value={form.group} onChange={change}>{TUTORIAL_GROUPS.map((g) => <option key={g}>{g}</option>)}</select>
              </Field>
            )}
            <Field label="Day"><select name="day" value={form.day} onChange={change}>{DAYS.map((d) => <option key={d}>{d}</option>)}</select></Field>
          </div>
          <div className="field-row">
            <Field label="Period">
              <select name="period" value={form.period} onChange={change}>
                {PERIODS.map((p, i) => <option key={p.name} value={i}>{p.name} ({p.start}–{p.end})</option>)}
              </select>
            </Field>
            <Field label="Room"><input name="room" value={form.room} onChange={change} placeholder="C.308" required maxLength={50} /></Field>
          </div>
          <div className="field-row">
            <Field label="Instructor (optional)"><input name="instructor" value={form.instructor} onChange={change} placeholder={user.name} maxLength={100} /></Field>
          </div>
          <datalist id="course-names">{COURSES.map((c) => <option key={c} value={c} />)}</datalist>
          <button type="submit" className="btn-primary" disabled={action.busy}>Add class</button>
        </form>
      )}
    </main>
  );
}
