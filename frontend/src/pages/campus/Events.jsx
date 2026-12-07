import { useState } from 'react';
import { api, currentUser } from '../../campusApi';
import { useApi, useAction, useForm } from '../../hooks';
import { PageHeader, Notices, ListState, Field } from '../../components/ui';
import { when, toIso } from '../../format';

// University events: everyone registers; lecturers, TAs and administration organise
export default function Events() {
  const canOrganise = currentUser().role !== 'student';
  const list = useApi('/events');
  const action = useAction();
  const [people, setPeople] = useState(null);
  const [form, change, reset] = useForm({ title: '', description: '', location: '', startsAt: '', capacity: '100' });

  const patch = (id, res) => list.setData((rows) => rows.map((r) => (r._id === id ? { ...r, ...res } : r)));

  async function register(ev) {
    const res = await action.run(() => api(`/events/${ev._id}/register`, { method: 'POST' }), `You're going to ${ev.title}! 🎉`);
    if (res) patch(ev._id, res);
  }

  async function unregister(ev) {
    const res = await action.run(() => api(`/events/${ev._id}/register`, { method: 'DELETE' }), 'Registration cancelled.');
    if (res) patch(ev._id, res);
  }

  async function create(e) {
    e.preventDefault();
    const saved = await action.run(() => api('/events', { method: 'POST', body: { ...form, startsAt: toIso(form.startsAt), capacity: Number(form.capacity) } }), 'Event published.');
    if (saved) {
      list.setData((rows) => [...(rows ?? []), saved].sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt)));
      reset();
    }
  }

  async function remove(ev) {
    if (!window.confirm(`Cancel ${ev.title}? Registrations are removed.`)) return;
    if (await action.run(() => api(`/events/${ev._id}`, { method: 'DELETE' }), 'Event cancelled.')) list.setData((rows) => rows.filter((r) => r._id !== ev._id));
  }

  async function showPeople(ev) {
    const registrations = await action.run(() => api(`/events/${ev._id}/registrations`));
    if (registrations) setPeople({ event: ev, registrations });
  }

  return (
    <main className="page page-wide">
      <PageHeader title="Events" subtitle="Talks, fairs and celebrations on campus." />
      <Notices message={action.message} error={action.error} />
      <ListState loading={list.loading} error={list.error} empty={(list.data ?? []).length === 0} emptyTitle="No upcoming events" emptyText="New events show up here." />
      <div className="listing-grid">
        {(list.data ?? []).map((ev) => {
          const full = ev.registered >= ev.capacity;
          const date = new Date(ev.startsAt);
          return (
            <article key={ev._id} className="listing">
              <div className="item-head">
                <div className="date-tile"><span>{date.toLocaleDateString([], { month: 'short' })}</span><strong>{date.getDate()}</strong></div>
                {ev.isRegistered ? <span className="badge badge-success">Going</span> : full ? <span className="badge badge-danger">Full</span> : <span className="badge">{ev.capacity - ev.registered} places left</span>}
              </div>
              <strong>{ev.title}</strong>
              <p className="small">{ev.description}</p>
              <p className="small">📍 {ev.location}<br />🕐 {when(ev.startsAt)}</p>
              <p className="listing-footer">Organised by {ev.createdBy?.name} · {ev.registered} going</p>
              <div className="listing-actions">
                {ev.isRegistered
                  ? <button className="btn-sm" onClick={() => unregister(ev)} disabled={action.busy}>Can't go</button>
                  : <button className="btn-primary btn-sm" onClick={() => register(ev)} disabled={action.busy || full}>Register</button>}
                {ev.isOrganiser && <>
                  <button className="btn-sm" onClick={() => showPeople(ev)} disabled={action.busy}>Guest list</button>
                  <button className="btn-danger btn-sm" onClick={() => remove(ev)} disabled={action.busy}>Cancel event</button>
                </>}
              </div>
            </article>
          );
        })}
      </div>

      {people && (
        <section className="section-title">
          <h2>Guest list: {people.event.title}</h2>
          {people.registrations.length === 0 ? <div className="empty">Nobody registered yet.</div> : (
            <div className="table-wrap"><table className="grades">
              <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Registered</th></tr></thead>
              <tbody>{people.registrations.map((r) => <tr key={r._id}><td><strong>{r.user?.name}</strong></td><td className="muted">{r.user?.email}</td><td>{r.user?.role}</td><td>{when(r.createdAt)}</td></tr>)}</tbody>
            </table></div>
          )}
        </section>
      )}

      {canOrganise && (
        <form className="card auth-form section-title" onSubmit={create}>
          <h2 className="card-title">Organise an event</h2>
          <Field label="Title"><input name="title" value={form.title} onChange={change} required maxLength={120} /></Field>
          <Field label="Description"><textarea name="description" rows={3} value={form.description} onChange={change} required maxLength={2000} /></Field>
          <div className="field-row">
            <Field label="Location"><input name="location" value={form.location} onChange={change} required maxLength={100} /></Field>
            <Field label="Starts"><input type="datetime-local" name="startsAt" value={form.startsAt} onChange={change} required /></Field>
          </div>
          <Field label="Places"><input type="number" name="capacity" min="1" max="5000" value={form.capacity} onChange={change} required /></Field>
          <button type="submit" className="btn-primary" disabled={action.busy}>Publish event</button>
        </form>
      )}
    </main>
  );
}
