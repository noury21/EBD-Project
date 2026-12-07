import { api } from '../../campusApi';
import { useApi, useAction, useForm } from '../../hooks';
import { PageHeader, Notices, ListState, Field } from '../../components/ui';
import { money, when, toIso } from '../../format';

// Offer a ride or join one. The driver's contact is shown once you join.
export default function Carpool() {
  const list = useApi('/carpool');
  const action = useAction();
  const [form, change, reset] = useForm({ origin: '', destination: 'GIU campus', departAt: '', seats: '3', pricePerSeat: '0', meetingPoint: '', contact: '', notes: '' });

  const replace = (ride) => list.setData((rows) => rows.map((r) => (r._id === ride._id ? ride : r)));

  async function offer(e) {
    e.preventDefault();
    const ride = await action.run(() => api('/carpool', { method: 'POST', body: { ...form, departAt: toIso(form.departAt), seats: Number(form.seats), pricePerSeat: Number(form.pricePerSeat) } }), 'Your ride is listed. 🚗');
    if (ride) {
      list.setData((rows) => [...(rows ?? []), ride].sort((a, b) => new Date(a.departAt) - new Date(b.departAt)));
      reset();
    }
  }

  async function act(ride, method, path, message, confirmText) {
    if (confirmText && !window.confirm(confirmText)) return;
    const updated = await action.run(() => api(`/carpool/${ride._id}${path}`, { method }), message);
    if (updated) replace(updated);
  }

  const rides = list.data ?? [];

  return (
    <main className="page page-wide">
      <PageHeader title="Carpooling" subtitle="Share rides to and from campus with other students and staff." />
      <Notices message={action.message} error={action.error} />
      <div className="split">
        <form className="card auth-form" onSubmit={offer}>
          <h2 className="card-title">Offer a ride</h2>
          <div className="field-row">
            <Field label="From"><input name="origin" value={form.origin} onChange={change} placeholder="Maadi" required maxLength={100} /></Field>
            <Field label="To"><input name="destination" value={form.destination} onChange={change} required maxLength={100} /></Field>
          </div>
          <Field label="Leaving at"><input type="datetime-local" name="departAt" value={form.departAt} onChange={change} required /></Field>
          <div className="field-row">
            <Field label="Free seats"><input type="number" name="seats" min="1" max="6" value={form.seats} onChange={change} required /></Field>
            <Field label="Price per seat (EGP)"><input type="number" name="pricePerSeat" min="0" step="any" value={form.pricePerSeat} onChange={change} required /></Field>
          </div>
          <Field label="Meeting point"><input name="meetingPoint" value={form.meetingPoint} onChange={change} placeholder="Grand Mall, gate 2" required maxLength={150} /></Field>
          <Field label="Contact" hint="Only shown to people who join"><input name="contact" value={form.contact} onChange={change} placeholder="WhatsApp 01xxxxxxxxx" required maxLength={100} /></Field>
          <Field label="Notes (optional)"><input name="notes" value={form.notes} onChange={change} maxLength={500} placeholder="No smoking, AC on" /></Field>
          <button type="submit" className="btn-primary" disabled={action.busy}>List my ride</button>
        </form>

        <div>
          <h2 className="section-title">Upcoming rides</h2>
          <ListState loading={list.loading} error={list.error} empty={rides.length === 0} emptyTitle="No rides yet" emptyText="Be the first to offer one." />
          <div className="listing-grid">
            {rides.map((r) => (
              <article key={r._id} className={`listing ${r.status === 'Cancelled' ? 'sold' : ''}`}>
                <div className="item-head">
                  <span className="price">{r.pricePerSeat === 0 ? 'Free' : money(r.pricePerSeat)}</span>
                  {r.isDriver ? <span className="badge badge-brand">Your ride</span> : r.isPassenger ? <span className="badge badge-success">Joined</span>
                    : <span className={`badge ${r.seatsLeft === 0 ? 'badge-danger' : ''}`}>{r.seatsLeft} seat{r.seatsLeft === 1 ? '' : 's'} left</span>}
                </div>
                <strong>🚗 {r.origin} → {r.destination}</strong>
                <p className="small">🕐 {when(r.departAt)}<br />📍 {r.meetingPoint}<br />👤 {r.driver?.name}</p>
                {r.notes && <p className="small muted">{r.notes}</p>}
                {r.contact && <p className="small"><strong>Contact:</strong> {r.contact}</p>}
                {r.isDriver && <p className="small"><strong>Passengers:</strong> {r.passengers.length ? r.passengers.map((p) => p.name).join(', ') : 'none yet'}</p>}
                {r.status === 'Cancelled' && <p className="small"><strong>This ride was cancelled.</strong></p>}
                {r.status === 'Open' && (
                  <div className="listing-actions">
                    {r.isDriver && <button className="btn-danger btn-sm" onClick={() => act(r, 'PATCH', '/cancel', 'Ride cancelled.', 'Cancel this ride for everyone?')} disabled={action.busy}>Cancel ride</button>}
                    {!r.isDriver && !r.isPassenger && <button className="btn-primary btn-sm" onClick={() => act(r, 'POST', '/join', 'You joined the ride. The contact is now shown.')} disabled={action.busy || r.seatsLeft === 0}>Join</button>}
                    {r.isPassenger && <button className="btn-sm" onClick={() => act(r, 'DELETE', '/join', 'You left the ride.')} disabled={action.busy}>Leave</button>}
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
