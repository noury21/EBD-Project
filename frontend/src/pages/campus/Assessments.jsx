import { useState } from 'react';
import { api, currentUser } from '../../campusApi';
import { useApi, useAction } from '../../hooks';
import { PageHeader, Notices, ListState, Field, StatusBadge } from '../../components/ui';
import { when } from '../../format';

export default function Assessments() {
  return currentUser().role === 'lecturer' ? <LecturerAssessments /> : <StudentAssessments />;
}

// ---------- Students: take open assessments once, see the score ----------
function StudentAssessments() {
  const list = useApi('/assessments');
  const action = useAction();
  const [taking, setTaking] = useState(null); // the assessment being taken
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(null);

  async function start(a) {
    const full = await action.run(() => api(`/assessments/${a._id}`));
    if (full) {
      setTaking(full);
      setAnswers(full.questions.map(() => null));
      setResult(null);
    }
  }

  async function submit(e) {
    e.preventDefault();
    if (answers.some((a) => a === null)) return action.setError('Answer every question first.');
    if (!window.confirm('Submit your answers? You can only take this once.')) return;
    const res = await action.run(() => api(`/assessments/${taking._id}/attempts`, { method: 'POST', body: { answers } }));
    if (res) {
      setResult(res);
      list.setData((rows) => rows.map((r) => (r._id === taking._id ? { ...r, myScore: { score: res.score, total: res.total } } : r)));
    }
  }

  if (taking) {
    return (
      <main className="page page-wide">
        <PageHeader title={taking.title} subtitle={`${taking.courseName} · ${taking.questions.length} questions · one attempt`}>
          <button onClick={() => setTaking(null)}>← All assessments</button>
        </PageHeader>
        <Notices message={action.message} error={action.error} />
        {result && (
          <div className="score-banner">
            <span className="score-big">{result.score} / {result.total}</span>
            <span>{result.score === result.total ? 'Perfect score! 🎉' : result.score / result.total >= 0.5 ? 'Well done! 👏' : 'Keep practising 💪'}</span>
          </div>
        )}
        <form onSubmit={submit} className="quiz">
          {taking.questions.map((q, qi) => (
            <fieldset key={q._id} className="card question" disabled={!!result}>
              <legend><span className="badge badge-brand">Q{qi + 1}</span> {q.text}</legend>
              {q.options.map((o, oi) => {
                const correct = result && result.correct[qi] === oi;
                const wrongPick = result && answers[qi] === oi && !correct;
                return (
                  <label key={oi} className={`option ${answers[qi] === oi ? 'picked' : ''} ${correct ? 'correct' : ''} ${wrongPick ? 'wrong' : ''}`}>
                    <input type="radio" name={`q${qi}`} checked={answers[qi] === oi}
                      onChange={() => setAnswers((a) => a.map((x, i) => (i === qi ? oi : x)))} />
                    {o} {correct && '✅'} {wrongPick && '❌'}
                  </label>
                );
              })}
            </fieldset>
          ))}
          {!result && <button type="submit" className="btn-primary" disabled={action.busy}>Submit answers</button>}
        </form>
      </main>
    );
  }

  return (
    <main className="page page-wide">
      <PageHeader title="Online assessments" subtitle="Multiple-choice quizzes from your lecturers. Each can be taken once." />
      <Notices message={action.message} error={action.error} />
      <ListState loading={list.loading} error={list.error} empty={(list.data ?? []).length === 0} emptyTitle="No assessments" emptyText="Open assessments will show up here." />
      <div className="listing-grid">
        {(list.data ?? []).map((a) => (
          <article key={a._id} className="listing">
            <div className="item-head">
              <span className="badge badge-brand">{a.courseName}</span>
              {a.myScore ? <span className="badge badge-success">Done</span> : <StatusBadge status={a.isOpen ? 'Open' : 'Closed'} />}
            </div>
            <strong>{a.title}</strong>
            <p className="small muted">{a.questionCount} questions · by {a.lecturer}</p>
            {a.myScore ? (
              <p className="score-chip">Your score: <strong>{a.myScore.score} / {a.myScore.total}</strong></p>
            ) : (
              <button className="btn-primary btn-sm" onClick={() => start(a)} disabled={action.busy || !a.isOpen}>Start ✏️</button>
            )}
          </article>
        ))}
      </div>
    </main>
  );
}

// ---------- Lecturers: build assessments, open/close them, see results ----------
const emptyQuestion = () => ({ text: '', options: ['', ''], correctIndex: 0 });

function LecturerAssessments() {
  const list = useApi('/assessments');
  const action = useAction();
  const [title, setTitle] = useState('');
  const [courseName, setCourseName] = useState('');
  const [questions, setQuestions] = useState([emptyQuestion()]);
  const [results, setResults] = useState(null); // { assessment, attempts }

  const setQ = (qi, update) => setQuestions((qs) => qs.map((q, i) => (i === qi ? { ...q, ...update } : q)));

  async function create(e) {
    e.preventDefault();
    const saved = await action.run(() => api('/assessments', { method: 'POST', body: { title, courseName, questions, isOpen: false } }), 'Assessment saved as closed. Open it when students should take it.');
    if (saved) {
      list.setData((rows) => [saved, ...(rows ?? [])]);
      setTitle('');
      setCourseName('');
      setQuestions([emptyQuestion()]);
    }
  }

  async function setOpen(a, isOpen) {
    const saved = await action.run(() => api(`/assessments/${a._id}`, { method: 'PATCH', body: { isOpen } }), isOpen ? 'Assessment opened for students.' : 'Assessment closed.');
    if (saved) list.setData((rows) => rows.map((r) => (r._id === a._id ? { ...r, isOpen } : r)));
  }

  async function remove(a) {
    if (!window.confirm(`Delete "${a.title}" and all its results?`)) return;
    if (await action.run(() => api(`/assessments/${a._id}`, { method: 'DELETE' }), 'Assessment deleted.')) {
      list.setData((rows) => rows.filter((r) => r._id !== a._id));
      if (results?.assessment._id === a._id) setResults(null);
    }
  }

  async function showResults(a) {
    const attempts = await action.run(() => api(`/assessments/${a._id}/attempts`));
    if (attempts) setResults({ assessment: a, attempts });
  }

  return (
    <main className="page page-wide">
      <PageHeader title="Online assessments" subtitle="Write multiple-choice assessments; the server marks them." />
      <Notices message={action.message} error={action.error} />

      <ListState loading={list.loading} error={list.error} empty={(list.data ?? []).length === 0} emptyTitle="No assessments yet" emptyText="Create your first one below." />
      <div className="listing-grid">
        {(list.data ?? []).map((a) => (
          <article key={a._id} className="listing">
            <div className="item-head"><span className="badge badge-brand">{a.courseName}</span><StatusBadge status={a.isOpen ? 'Open' : 'Closed'} /></div>
            <strong>{a.title}</strong>
            <p className="small muted">{a.questionCount} questions · {a.attempts} attempts{a.averagePercent !== null && ` · average ${a.averagePercent}%`}</p>
            <div className="listing-actions">
              <button className="btn-sm" onClick={() => setOpen(a, !a.isOpen)} disabled={action.busy}>{a.isOpen ? 'Close' : 'Open'}</button>
              <button className="btn-sm" onClick={() => showResults(a)} disabled={action.busy}>Results</button>
              <button className="btn-danger btn-sm" onClick={() => remove(a)} disabled={action.busy}>Delete</button>
            </div>
          </article>
        ))}
      </div>

      {results && (
        <section className="section-title">
          <h2>Results: {results.assessment.title}</h2>
          {results.attempts.length === 0 ? <div className="empty">No student has taken it yet.</div> : (
            <div className="table-wrap">
              <table className="grades">
                <thead><tr><th>Student</th><th>Email</th><th>Score</th><th>Submitted</th></tr></thead>
                <tbody>
                  {results.attempts.map((t) => (
                    <tr key={t._id}><td><strong>{t.student?.name}</strong></td><td className="muted">{t.student?.email}</td><td>{t.score} / {t.total}</td><td>{when(t.createdAt)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      <form className="card auth-form section-title" onSubmit={create}>
        <h2 className="card-title">New assessment</h2>
        <div className="field-row">
          <Field label="Title"><input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={120} /></Field>
          <Field label="Course"><input value={courseName} onChange={(e) => setCourseName(e.target.value)} required maxLength={100} /></Field>
        </div>
        {questions.map((q, qi) => (
          <fieldset key={qi} className="question-editor">
            <legend>Question {qi + 1}</legend>
            <Field label="Question"><input value={q.text} onChange={(e) => setQ(qi, { text: e.target.value })} required maxLength={500} /></Field>
            <span className="field-label">Options (tick the correct one)</span>
            {q.options.map((o, oi) => (
              <div key={oi} className="option-editor">
                <input type="radio" name={`correct${qi}`} checked={q.correctIndex === oi} onChange={() => setQ(qi, { correctIndex: oi })} aria-label={`Option ${oi + 1} is correct`} />
                <input value={o} placeholder={`Option ${oi + 1}`} required maxLength={200}
                  onChange={(e) => setQ(qi, { options: q.options.map((x, i) => (i === oi ? e.target.value : x)) })} />
                {q.options.length > 2 && (
                  <button type="button" className="btn-sm" aria-label={`Remove option ${oi + 1}`}
                    onClick={() => setQ(qi, { options: q.options.filter((_, i) => i !== oi), correctIndex: q.correctIndex >= oi && q.correctIndex > 0 ? q.correctIndex - 1 : q.correctIndex })}>✕</button>
                )}
              </div>
            ))}
            <div className="form-actions">
              {q.options.length < 6 && <button type="button" className="btn-sm" onClick={() => setQ(qi, { options: [...q.options, ''] })}>+ Option</button>}
              {questions.length > 1 && <button type="button" className="btn-danger btn-sm" onClick={() => setQuestions((qs) => qs.filter((_, i) => i !== qi))}>Remove question</button>}
            </div>
          </fieldset>
        ))}
        <div className="form-actions">
          {questions.length < 50 && <button type="button" onClick={() => setQuestions((qs) => [...qs, emptyQuestion()])}>+ Add question</button>}
          <button type="submit" className="btn-primary" disabled={action.busy}>Save assessment</button>
        </div>
      </form>
    </main>
  );
}
