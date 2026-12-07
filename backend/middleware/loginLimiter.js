// Slows down password guessing: after too many failed logins for one email from one
// address, that pair must wait before trying again. Other accounts are not affected.
// Kept in memory, so a restart resets it.
const MAX_FAILED_ATTEMPTS = 10;
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes

const failedAttempts = new Map(); // 'ip|email' -> { count, firstFailedAt }

export const loginLimiter = (req, res, next) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const key = `${req.ip}|${email}`;
  const now = Date.now();
  const entry = failedAttempts.get(key);

  // The window is over: start counting again
  if (entry && now - entry.firstFailedAt > WINDOW_MS) {
    failedAttempts.delete(key);
  } else if (entry && entry.count >= MAX_FAILED_ATTEMPTS) {
    const minutesLeft = Math.ceil((entry.firstFailedAt + WINDOW_MS - now) / 60000);
    return res.status(429).json({ message: `Too many failed logins. Try again in ${minutesLeft} minutes.` });
  }

  // Count the attempt after the response: 401 is a failure, 200 clears the count
  res.on('finish', () => {
    if (res.statusCode === 401) {
      const current = failedAttempts.get(key);
      if (current) current.count += 1;
      else failedAttempts.set(key, { count: 1, firstFailedAt: Date.now() });
    } else if (res.statusCode === 200) {
      failedAttempts.delete(key);
    }
  });

  next();
};
