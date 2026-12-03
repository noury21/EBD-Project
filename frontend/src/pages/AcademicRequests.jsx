import { useEffect, useState } from 'react';
import {
  createAcademicRequest,
  editAcademicRequest,
  getAcademicRequests,
  withdrawAcademicRequest,
} from '../academicRequestsApi';

const emptyForm = {
  examType: 'Midterm',
  courseDetails: '',
  reason: '',
  supportingDocumentLink: '',
  makeUp: false,
};

export default function AcademicRequests() {
  const [requests, setRequests] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    getAcademicRequests(controller.signal)
      .then(setRequests)
      .catch((err) => {
        if (!controller.signal.aborted) setListError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  function changeField(event) {
    const { name, type, value, checked } = event.target;
    setForm((previous) => ({ ...previous, [name]: type === 'checkbox' ? checked : value }));
  }

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm);
  }

  function startEditing(request) {
    const match = /^(Midterm|Final): (.*)$/s.exec(request.examDetails);
    setEditingId(request._id);
    setForm({
      examType: match?.[1] ?? 'Midterm',
      courseDetails: match?.[2] ?? request.examDetails,
      reason: request.reason,
      supportingDocumentLink: request.supportingDocumentLink,
      makeUp: request.requestType === 'Make-up Registration',
    });
    setMessage('');
    setError('');
    document.getElementById('exam-type').focus();
  }

  async function save(operation, successMessage, { isNew = false, reset = false } = {}) {
    setSaving(true);
    setMessage('');
    setError('');

    try {
      const saved = await operation();
      setRequests((previous) => isNew
        ? [saved, ...previous]
        : previous.map((request) => request._id === saved._id ? saved : request));
      if (reset) resetForm();
      setMessage(successMessage);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function submit(event) {
    event.preventDefault();
    const supportingDocumentLink = form.supportingDocumentLink.trim();
    const hasWebAddress = /^https?:\/\/[^\s/\\?#]/i.test(supportingDocumentLink)
      && !/[\s\\]/.test(supportingDocumentLink);
    const documentUrl = hasWebAddress && URL.canParse(supportingDocumentLink)
      ? new URL(supportingDocumentLink)
      : null;
    if (!documentUrl || documentUrl.username || documentUrl.password || documentUrl.href.length > 2048) {
      setMessage('');
      setError('Enter a valid HTTP or HTTPS supporting-document link.');
      event.currentTarget.elements.namedItem('supportingDocumentLink').focus();
      return;
    }

    const fields = {
      examDetails: `${form.examType}: ${form.courseDetails.trim()}`,
      reason: form.reason,
      supportingDocumentLink,
      requestType: form.makeUp ? 'Make-up Registration' : 'Excuse',
    };

    if (editingId) {
      return save(() => editAcademicRequest(editingId, fields), 'Request updated.', { reset: true });
    }
    return save(() => createAcademicRequest(fields), 'Exam excuse submitted.', { isNew: true, reset: true });
  }

  function withdraw(request) {
    if (!window.confirm('Withdraw this exam request?')) return;
    return save(() => withdrawAcademicRequest(request._id), 'Request withdrawn.', {
      reset: editingId === request._id,
    });
  }

  return (
    <main className="page">
      <h2>Exam Requests</h2>
      {message && <p role="status">{message}</p>}
      {error && <p className="error" role="alert">{error}</p>}

      <form onSubmit={submit}>
        <fieldset className="auth-form exam-request-form" disabled={loading || saving}>
          <legend>{editingId ? 'Edit exam request' : 'Submit an exam excuse'}</legend>

          <label htmlFor="exam-type">Exam type</label>
          <select id="exam-type" name="examType" value={form.examType} onChange={changeField}>
            <option>Midterm</option>
            <option>Final</option>
          </select>

          <label htmlFor="exam-course">Course and exam date</label>
          <input id="exam-course" name="courseDetails" value={form.courseDetails}
            onChange={changeField} maxLength={190} placeholder="EBD, 7 December 2026" required />

          <label htmlFor="exam-reason">Reason</label>
          <textarea id="exam-reason" name="reason" rows={4} value={form.reason}
            onChange={changeField} maxLength={2000} required />

          <label htmlFor="exam-document">Supporting-document link</label>
          <input id="exam-document" name="supportingDocumentLink" type="url"
            value={form.supportingDocumentLink} onChange={changeField} maxLength={2048} required />

          <label>
            <input name="makeUp" type="checkbox" checked={form.makeUp} onChange={changeField} />
            {' '}Also request a make-up exam
          </label>

          <button type="submit">{editingId ? 'Save changes' : 'Submit request'}</button>
          {editingId && <button type="button" onClick={resetForm}>Cancel edit</button>}
        </fieldset>
      </form>

      <h3>My Requests</h3>
      {loading && <p role="status">Loading requests…</p>}
      {listError && <p className="error" role="alert">{listError} Refresh to reload your history.</p>}
      {!loading && !listError && requests.length === 0 && <p>No requests yet.</p>}
      <ul className="exam-request-list">
        {requests.map((request) => (
          <li key={request._id}>
            <h4>{request.examDetails}</h4>
            <p>{request.reason}</p>
            <p>Status: <strong>{request.status}</strong></p>
            <p>Make-up exam requested: {request.requestType === 'Make-up Registration' ? 'Yes' : 'No'}</p>
            {/^https?:\/\//i.test(request.supportingDocumentLink) && (
              <p><a href={request.supportingDocumentLink} target="_blank" rel="noreferrer">Supporting document</a></p>
            )}
            {request.status === 'Pending' && (
              <div className="exam-request-actions">
                <button type="button" disabled={saving} onClick={() => startEditing(request)}>
                  Edit
                </button>
                <button type="button" disabled={saving} onClick={() => withdraw(request)}>
                  Withdraw
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </main>
  );
}
