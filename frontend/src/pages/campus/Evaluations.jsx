import { useState } from 'react';
import { api, currentUser } from '../../campusApi';
import { useApi, useAction, useForm } from '../../hooks';
import { PageHeader, Notices, ListState, Field } from '../../components/ui';
import { when } from '../../format';

const ASPECTS = [
  ['content', 'Course content'],
  ['teaching', 'Teaching quality'],
  ['organisation', 'Organisation'],
  ['workload', 'Workload is fair'],
];

export default function Evaluations() {
  return currentUser().role === 'student' ? <StudentEvaluations /> : <EvaluationSummary />;
}

function Stars({ value, onChange, label }) {
  return (
    <div className="stars" role="radiogroup" aria-label={label}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} of 5`}
          className={`star ${n <= value ? 'on' : ''}`} onClick={() => onChange(n)}>★</button>
      ))}
    </div>
  );
}

function StudentEvaluations() {
  const mine = useApi('/evaluations/mine');
  const action = useAction();
  const [form, change, reset] = useForm({ courseName: '', semester: 'Winter 2026', instructor: '', comment: '' });
  const [ratings, setRatings] = useState({ content: 0, teaching: 0, organisation: 0, workload: 0 });

  async function submit(e) {
    e.preventDefault();
    if (Object.values(ratings).some((r) => r === 0)) return action.setError('Give every part a rating from 1 to 5 stars.');
    const saved = await action.run(() => api('/evaluations', { method: 'POST', body: { ...form, ratings } }), 'Thank you! Your evaluation is anonymous to staff.');
    if (saved) {
      mine.setData((rows) => [saved, ...(rows ?? [])]);
      reset();
      setRatings({ content: 0, teaching: 0, organisation: 0, workload: 0 });
    }
  }

  return (
    <main className="page page-wide">
      <PageHeader title="Course evaluations" subtitle="Rate your courses. Staff only see averages and comments, never your name." />
      <Notices message={action.message} error={action.error} />
      <div className="split">
        <form className="card auth-form" onSubmit={submit}>
          <h2 className="card-title">Evaluate a course</h2>
          <Field label="Course"><input name="courseName" value={form.courseName} onChange={change} required maxLength={100} /></Field>
          <div className="field-row">
            <Field label="Semester"><input name="semester" value={form.semester} onChange={change} required maxLength={40} /></Field>
            <Field label="Lecturer (optional)"><input name="instructor" value={form.instructor} onChange={change} maxLength={100} /></Field>
          </div>
          {ASPECTS.map(([key, label]) => (
            <div key={key} className="field">
              <span className="field-label">{label}</span>
              <Stars label={label} value={ratings[key]} onChange={(n) => setRatings((r) => ({ ...r, [key]: n }))} />
            </div>
          ))}
          <Field label="Comment (optional)"><textarea name="comment" rows={3} value={form.comment} onChange={change} maxLength={1500} /></Field>
          <button type="submit" className="btn-primary" disabled={action.busy}>Send evaluation</button>
        </form>
        <div>
          <h2 className="section-title">My evaluations</h2>
          <ListState loading={mine.loading} error={mine.error} empty={(mine.data ?? []).length === 0} emptyTitle="None yet" emptyText="Courses you evaluate will show up here." />
          <ul className="exam-request-list">
            {(mine.data ?? []).map((e) => (
              <li key={e._id}>
                <div className="item-head"><h4>{e.courseName}</h4><span className="badge">{e.semester}</span></div>
                <div className="item-meta">{ASPECTS.map(([k, l]) => <span key={k}>{l}: <strong>{'★'.repeat(e.ratings[k])}</strong></span>)}</div>
                {e.comment && <p className="small" style={{ marginTop: 8 }}>“{e.comment}”</p>}
                <p className="small muted">Sent {when(e.createdAt)}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </main>
  );
}

function EvaluationSummary() {
  const summary = useApi('/evaluations/summary');
  return (
    <main className="page page-wide">
      <PageHeader title="Course evaluations" subtitle="Anonymous averages and comments from students." />
      <ListState loading={summary.loading} error={summary.error} empty={(summary.data ?? []).length === 0} emptyTitle="No evaluations yet" emptyText="Results appear once students evaluate a course." />
      <div className="listing-grid">
        {(summary.data ?? []).map((c) => (
          <article key={`${c.courseName}-${c.semester}`} className="listing">
            <div className="item-head"><strong>{c.courseName}</strong><span className="badge">{c.semester}</span></div>
            <p className="small muted">{c.responses} response{c.responses === 1 ? '' : 's'}</p>
            {ASPECTS.map(([k, l]) => (
              <div key={k} className="rating-row">
                <span className="small">{l}</span>
                <span className="score-bar" aria-hidden="true"><span style={{ width: `${(c.averages[k] / 5) * 100}%` }} /></span>
                <strong className="small">{c.averages[k]}</strong>
              </div>
            ))}
            {c.comments.length > 0 && (
              <details>
                <summary className="small">{c.comments.length} comment{c.comments.length === 1 ? '' : 's'}</summary>
                {c.comments.map((t, i) => <p key={i} className="small">“{t}”</p>)}
              </details>
            )}
          </article>
        ))}
      </div>
    </main>
  );
}
