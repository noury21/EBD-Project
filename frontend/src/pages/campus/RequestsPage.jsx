import { useState } from 'react';
import { api, currentUser } from '../../campusApi';
import { useApi, useAction } from '../../hooks';
import { PageHeader, Notices, ListState, Field, StatusBadge } from '../../components/ui';
import { when } from '../../format';

// One page for every "student asks, staff decides" request.
//   endpoint      e.g. '/financial-requests'
//   fields        the form inputs: { name, label, type, options, placeholder, hint, required, showIf(form) }
//   initial       the empty form
//   toBody(form)  turns the form into the request body (default: the form as it is)
//   describe(r)   { heading, details: [[label, value]], text } for one request card
//   reviewerName  who decides, e.g. 'the finance office'
export default function RequestsPage({ title, subtitle, endpoint, fields, initial, toBody = (f) => f, describe, reviewerName, formTitle }) {
  const user = currentUser();
  const isStudent = user.role === 'student';
  const list = useApi(endpoint);
  const action = useAction();
  const [form, setForm] = useState(initial);
  const [show, setShow] = useState('Pending'); // reviewers: 'Pending' or 'All'
  const [notes, setNotes] = useState({}); // reviewers: note per request id

  const change = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    const saved = await action.run(() => api(endpoint, { method: 'POST', body: toBody(form) }), 'Request submitted. You can follow its status below.');
    if (saved) {
      list.setData((rows) => [saved, ...(rows ?? [])]);
      setForm(initial);
    }
  }

  async function update(id, path, body, message) {
    const saved = await action.run(() => api(`${endpoint}/${id}/${path}`, { method: 'PATCH', body }), message);
    if (saved) list.setData((rows) => rows.map((r) => (r._id === id ? saved : r)));
  }

  const rows = (list.data ?? []).filter((r) => isStudent || show === 'All' || r.status === 'Pending');
  const pendingCount = (list.data ?? []).filter((r) => r.status === 'Pending').length;

  const cards = (
    <ul className="exam-request-list">
      {rows.map((r) => {
        const info = describe(r);
        return (
          <li key={r._id}>
            <div className="item-head">
              <h4>{info.heading}</h4>
              <StatusBadge status={r.status} />
            </div>
            {info.text && <p>{info.text}</p>}
            <div className="item-meta">
              {!isStudent && <span>From <strong>{r.student?.name}</strong> ({r.student?.email})</span>}
              {info.details?.map(([label, value]) => value ? <span key={label}>{label}: <strong>{value}</strong></span> : null)}
              <span>Sent {when(r.createdAt)}</span>
            </div>
            {r.reviewedBy && (
              <p className="small" style={{ marginTop: 10 }}>
                <strong>{r.status} by {r.reviewedBy.name}</strong>{r.reviewNote && `: “${r.reviewNote}”`}
              </p>
            )}

            {isStudent && r.status === 'Pending' && (
              <div className="exam-request-actions">
                <button type="button" className="btn-danger btn-sm" disabled={action.busy}
                  onClick={() => window.confirm('Cancel this request?') && update(r._id, 'cancel', undefined, 'Request cancelled.')}>
                  Cancel request
                </button>
              </div>
            )}

            {!isStudent && r.status === 'Pending' && (
              <div className="review-box">
                <input placeholder="Note to the student (optional)" value={notes[r._id] ?? ''} maxLength={1000}
                  onChange={(e) => setNotes((n) => ({ ...n, [r._id]: e.target.value }))} aria-label="Note to the student" />
                <div className="exam-request-actions">
                  <button type="button" className="btn-primary btn-sm" disabled={action.busy}
                    onClick={() => update(r._id, 'review', { status: 'Approved', note: notes[r._id] }, 'Request approved.')}>Approve</button>
                  <button type="button" className="btn-danger btn-sm" disabled={action.busy}
                    onClick={() => update(r._id, 'review', { status: 'Rejected', note: notes[r._id] }, 'Request rejected.')}>Reject</button>
                </div>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );

  if (!isStudent) {
    return (
      <main className="page page-wide">
        <PageHeader title={title} subtitle={`Review requests sent to ${reviewerName}.`} />
        <Notices message={action.message} error={action.error} />
        <div className="tabs" role="group" aria-label="Which requests to show">
          <button type="button" className={`tab ${show === 'Pending' ? 'active' : ''}`} onClick={() => setShow('Pending')}>Pending ({pendingCount})</button>
          <button type="button" className={`tab ${show === 'All' ? 'active' : ''}`} onClick={() => setShow('All')}>All ({list.data?.length ?? 0})</button>
        </div>
        <ListState loading={list.loading} error={list.error} empty={rows.length === 0}
          emptyTitle="Nothing to review" emptyText={show === 'Pending' ? 'There are no pending requests.' : 'No requests yet.'} />
        {cards}
      </main>
    );
  }

  return (
    <main className="page page-wide">
      <PageHeader title={title} subtitle={subtitle} />
      <Notices message={action.message} error={action.error} />
      <div className="split">
        <form className="card auth-form" onSubmit={submit}>
          <h2 className="card-title">{formTitle}</h2>
          {fields.filter((f) => !f.showIf || f.showIf(form)).map((f) => (
            <Field key={f.name} label={f.label} hint={f.hint}>
              {f.type === 'select' ? (
                <select name={f.name} value={form[f.name]} onChange={change} required={f.required !== false}>
                  {f.placeholder && <option value="">{f.placeholder}</option>}
                  {f.options.map((o) => typeof o === 'string'
                    ? <option key={o} value={o}>{o}</option>
                    : <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              ) : f.type === 'textarea' ? (
                <textarea name={f.name} rows={4} value={form[f.name]} onChange={change} maxLength={f.max ?? 1000}
                  placeholder={f.placeholder} required={f.required !== false} />
              ) : (
                <input name={f.name} type={f.type ?? 'text'} value={form[f.name]} onChange={change} maxLength={f.max}
                  min={f.min} step={f.step} placeholder={f.placeholder} required={f.required !== false} />
              )}
            </Field>
          ))}
          <button type="submit" className="btn-primary" disabled={action.busy}>Submit request</button>
          <p className="hint">Decided by {reviewerName}. You can cancel while it is pending.</p>
        </form>

        <div>
          <h2 className="section-title">My requests</h2>
          <ListState loading={list.loading} error={list.error} empty={rows.length === 0}
            emptyTitle="No requests yet" emptyText="Requests you submit will show up here." />
          {cards}
        </div>
      </div>
    </main>
  );
}
