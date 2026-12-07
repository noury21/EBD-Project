import mongoose from 'mongoose';

// Shared helpers for the campus-service controllers.

// An error with an HTTP status. Throw it inside a handler: handle() sends it.
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Wraps a handler: sends HttpErrors with their status, and hides other errors
export const handle = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (err) {
    if (err instanceof HttpError) return res.status(err.status).json({ message: err.message });
    if (err.name === 'ValidationError') return res.status(400).json({ message: Object.values(err.errors)[0].message });
    if (err.code === 11000) return res.status(409).json({ message: 'That already exists' });
    console.error(err);
    res.status(500).json({ message: 'Something went wrong. Please try again.' });
  }
};

// A required text field: trimmed, not empty, at most max characters
export const text = (value, label, max = 200) => {
  if (typeof value !== 'string' || value.trim() === '') throw new HttpError(400, `${label} is required`);
  if (value.trim().length > max) throw new HttpError(400, `${label} must be at most ${max} characters`);
  return value.trim();
};

// An optional text field: '' when not sent
export const optionalText = (value, label, max = 500) => {
  if (value === undefined || value === null || value === '') return '';
  return text(value, label, max);
};

// A whole number between min and max
export const int = (value, label, min, max) => {
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) throw new HttpError(400, `${label} must be a whole number from ${min} to ${max}`);
  return n;
};

// A number (money) that is 0 or more
export const amount = (value, label, max = 10_000_000) => {
  const n = Number(value);
  if (value === '' || value === null || Number.isNaN(n) || n < 0 || n > max) throw new HttpError(400, `${label} must be a number from 0 to ${max}`);
  return Math.round(n * 100) / 100;
};

// One of a fixed list of values
export const oneOf = (value, label, options) => {
  if (!options.includes(value)) throw new HttpError(400, `${label} must be one of: ${options.join(', ')}`);
  return value;
};

// A date and time sent as text, e.g. "2026-12-20T09:00:00.000Z"
export const dateTime = (value, label, { future = false } = {}) => {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) throw new HttpError(400, `${label} must be a valid date and time`);
  if (future && date <= new Date()) throw new HttpError(400, `${label} must be in the future`);
  return date;
};

// A calendar day as "YYYY-MM-DD"
export const day = (value, label, { notPast = false } = {}) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(new Date(value).getTime())) {
    throw new HttpError(400, `${label} must be a date like 2026-12-20`);
  }
  if (notPast && value < today()) throw new HttpError(400, `${label} cannot be in the past`);
  return value;
};

// A time of day as "HH:MM"; returns minutes since midnight
export const timeOfDay = (value, label) => {
  const match = typeof value === 'string' && /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match) throw new HttpError(400, `${label} must be a time like 09:30`);
  return Number(match[1]) * 60 + Number(match[2]);
};

// Today as "YYYY-MM-DD" (server time)
export const today = () => {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

// Finds a document by id, or throws 404
export const findOr404 = async (Model, id, label) => {
  const doc = mongoose.isValidObjectId(id) ? await Model.findById(id) : null;
  if (!doc) throw new HttpError(404, `${label} not found`);
  return doc;
};

// Throws 403 unless the document field points to the logged-in user (admins pass too when allowed)
export const mustOwn = (req, ownerId, message, { adminToo = false } = {}) => {
  if (String(ownerId) === String(req.user._id)) return;
  if (adminToo && req.user.role === 'admin') return;
  throw new HttpError(403, message);
};

export const isSameUser = (a, b) => String(a?._id ?? a) === String(b?._id ?? b);
