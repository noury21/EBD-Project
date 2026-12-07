// ---------- Formatting ----------

export const money = (n) => `${Number(n).toLocaleString()} EGP`;
export const when = (date) => new Date(date).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export const onDay = (yyyyMmDd) => new Date(`${yyyyMmDd}T00:00:00`).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

// "YYYY-MM-DD" for today plus n days, in the user's time zone (for date inputs)
export const isoDay = (n = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// A datetime-local input value ("2026-12-20T09:00") as an ISO time for the API
export const toIso = (local) => (local ? new Date(local).toISOString() : '');
