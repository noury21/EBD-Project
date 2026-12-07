import { useState } from 'react';
import { api, currentUser } from '../../campusApi';
import { useApi, useAction, useForm } from '../../hooks';
import { PageHeader, Notices, ListState, Field, StatusBadge } from '../../components/ui';
import { money, onDay, isoDay } from '../../format';

// Summer courses and language courses: students register or drop; lecturers manage the list
export default function CourseOfferings() {
  const isLecturer = currentUser().role === 'lecturer';
  const list = useApi('/course-offerings');
  const action = useAction();
  const [kind, setKind] = useState('All');
  const [people, setPeople] = useState(null); // { offering, registrations }
  const [form, change, reset] = useForm({ kind: 'Summer', code: '', title: '', term: 'Summer 2027', schedule: '', startDate: isoDay(30), fee: '', capacity: '30' });

  const shown = (list.data ?? []).filter((o) => kind === 'All' || o.kind === kind);

  async function register(o) {
    const res = await action.run(() => api(`/course-offerings/${o._id}/register`, { method: 'POST' }), `Registered for ${o.title}.`);
    if (res) list.setData((rows) => rows.map((r) => (r._id === o._id ? { ...r, ...res } : r)));
  }

  async function drop(o) {
    if (!window.confirm(`Drop ${o.title}?`)) return;
    const res = await action.run(() => api(`/course-offerings/${o._id}/drop`, { method: 'PATCH' }), `Dropped ${o.title}.`);
    if (res) list.setData((rows) => rows.map((r) => (r._id === o._id ? { ...r, ...res } : r)));
  }

  async function create(e) {
    e.preventDefault();
    const saved = await action.run(() => api('/course-offerings', { method: 'POST', body: { ...form, fee: Number(form.fee), capacity: Number(form.capacity) } }), 'Course added.');
    if (saved) {
      list.setData((rows) => [...(rows ?? []), saved]);
      reset();
    }
  }

  async function remove(o) {
    if (!window.confirm(`Delete ${o.title}? Its registrations are removed too.`)) return;
    if (await action.run(() => api(`/course-offerings/${o._id}`, { method: 'DELETE' }), 'Course deleted.')) {
      list.setData((rows) => rows.filter((r) => r._id !== o._id));
    }
  }

  async function showPeople(o) {
    const registrations = await action.run(() => api(`/course-offerings/${o._id}/registrations`));
    if (registrations) setPeople({ offering: o, registrations });
  }

  return (
    <main className="page page-wide">
      <PageHeader title="Summer & language courses" subtitle={isLecturer ? 'Offer courses and see who registered.' : 'Register for a summer course or a German language course.'} />
      <Notices message={action.message} error={action.error} />

      <div className="tabs" role="group" aria-label="Course type">
        {['All', 'Summer', 'Language'].map((k) => (
          <button key={k} type="button" className={`tab ${kind === k ? 'active' : ''}`} onClick={() => setKind(k)}>
            {k === 'Summer' ? '☀️ Summer' : k === 'Language' ? '🇩🇪 Language' : 'All'}
          </button>
        ))}
      </div>
      <ListState loading={list.loading} error={list.error} empty={shown.length === 0} emptyTitle="No courses" emptyText="Nothing is offered right now." />
      <div className="listing-grid">
        {shown.map((o) => {
          const full = o.registered >= o.capacity;
          return (
            <article key={o._id} className="listing">
              <div className="item-head">
                <span className="price">{money(o.fee)}</span>
                {o.myStatus === 'Registered' ? <StatusBadge status="Registered" /> : full ? <StatusBadge status="Full" /> : <span className="badge">{o.kind}</span>}
              </div>
              <strong>{o.code} · {o.title}</strong>
              <p className="small">🗓️ {o.term}, starts {onDay(o.startDate)}<br />⏰ {o.schedule}</p>
              <div className="rating-row">
                <span className="small">Places</span>
                <span className="score-bar" aria-hidden="true"><span style={{ width: `${Math.min(100, (o.registered / o.capacity) * 100)}%` }} /></span>
                <strong className="small">{o.registered}/{o.capacity}</strong>
              </div>
              <div className="listing-actions">
                {!isLecturer && (o.myStatus === 'Registered'
                  ? <button className="btn-danger btn-sm" onClick={() => drop(o)} disabled={action.busy}>Drop</button>
                  : <button className="btn-primary btn-sm" onClick={() => register(o)} disabled={action.busy || full}>Register</button>)}
                {isLecturer && <>
                  <button className="btn-sm" onClick={() => showPeople(o)} disabled={action.busy}>Students</button>
                  <button className="btn-danger btn-sm" onClick={() => remove(o)} disabled={action.busy}>Delete</button>
                </>}
              </div>
            </article>
          );
        })}
      </div>

      {people && (
        <section className="section-title">
          <h2>Registered for {people.offering.title}</h2>
          {people.registrations.length === 0 ? <div className="empty">Nobody yet.</div> : (
            <div className="table-wrap"><table className="grades">
              <thead><tr><th>Student</th><th>Email</th></tr></thead>
              <tbody>{people.registrations.map((r) => <tr key={r._id}><td><strong>{r.student?.name}</strong></td><td className="muted">{r.student?.email}</td></tr>)}</tbody>
            </table></div>
          )}
        </section>
      )}

      {isLecturer && (
        <form className="card auth-form section-title" onSubmit={create}>
          <h2 className="card-title">Offer a course</h2>
          <div className="field-row">
            <Field label="Type"><select name="kind" value={form.kind} onChange={change}><option>Summer</option><option>Language</option></select></Field>
            <Field label="Code"><input name="code" value={form.code} onChange={change} placeholder="GER A2" required maxLength={20} /></Field>
          </div>
          <Field label="Title"><input name="title" value={form.title} onChange={change} required maxLength={120} /></Field>
          <div className="field-row">
            <Field label="Term"><input name="term" value={form.term} onChange={change} required maxLength={40} /></Field>
            <Field label="Starts"><input type="date" name="startDate" min={isoDay(0)} value={form.startDate} onChange={change} required /></Field>
          </div>
          <Field label="Schedule"><input name="schedule" value={form.schedule} onChange={change} placeholder="Sun & Tue 15:30-17:00" required maxLength={200} /></Field>
          <div className="field-row">
            <Field label="Fee (EGP)"><input type="number" name="fee" min="0" step="any" value={form.fee} onChange={change} required /></Field>
            <Field label="Places"><input type="number" name="capacity" min="1" max="1000" value={form.capacity} onChange={change} required /></Field>
          </div>
          <button type="submit" className="btn-primary" disabled={action.busy}>Add course</button>
        </form>
      )}
    </main>
  );
}
