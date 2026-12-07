// Small shared pieces for the campus-service pages

// ---------- Layout pieces ----------

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="page-header">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="subtitle">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

// The success / error lines under a page header or inside a form
export function Notices({ message, error }) {
  return (
    <>
      {message && <p className="alert alert-success" role="status">{message}</p>}
      {error && <p className="error" role="alert">{error}</p>}
    </>
  );
}

// Loading, error and empty states for a list
export function ListState({ loading, error, empty, emptyTitle, emptyText }) {
  if (loading) return <p className="loading">Loading…</p>;
  if (error) return <p className="error" role="alert">{error}</p>;
  if (empty) return <div className="empty"><strong>{emptyTitle}</strong>{emptyText}</div>;
  return null;
}

// A labelled form field: <Field label="Course"><input … /></Field>
export function Field({ label, hint, children }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="hint">{hint}</span>}
    </label>
  );
}

const BADGES = {
  Pending: 'badge-warning', Placed: 'badge-warning', Preparing: 'badge-warning',
  Approved: 'badge-success', Registered: 'badge-success', Booked: 'badge-success', Open: 'badge-success',
  Active: 'badge-success', Ready: 'badge-success', Available: 'badge-success', Submitted: 'badge-success',
  Rejected: 'badge-danger', Full: 'badge-danger', Late: 'badge-danger', Closed: 'badge-danger',
};

export function StatusBadge({ status }) {
  return <span className={`badge ${BADGES[status] ?? ''}`}>{status}</span>;
}
