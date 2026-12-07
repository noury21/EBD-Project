import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import User from '../models/User.js';

// admin: university administration staff (food court, finance, course offerings)
export const ROLES = ['student', 'ta', 'lecturer', 'admin'];

// Letters and numbers that are hard to mix up (no 0/O, 1/l/I)
const PASSWORD_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';

// A random 12-character password, made with a secure random generator
export const generatePassword = (length = 12) => {
  let password = '';
  for (let i = 0; i < length; i++) {
    password += PASSWORD_CHARS[crypto.randomInt(PASSWORD_CHARS.length)];
  }
  return password;
};

// Creates one account and returns its password in plain text, so it can be handed out.
// Returns null if the email is already taken (the existing account is not touched).
export const createAccount = async ({ name, email, role, assignments = [] }) => {
  const cleanEmail = email.trim().toLowerCase();
  if (await User.exists({ email: cleanEmail })) return null;

  const password = generatePassword();
  const hashedPassword = await bcrypt.hash(password, 10);
  await User.create({ name: name.trim(), email: cleanEmail, password: hashedPassword, role, assignments });
  return password;
};
