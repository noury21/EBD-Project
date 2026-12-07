import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';

// Creates a JWT that identifies the user
const createToken = (user) => {
  return jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
};

// The user data we send back to the front end (never the password)
const publicUser = (user) => {
  return { id: user._id, name: user.name, email: user.email, role: user.role };
};

// POST /api/auth/register   body: { name, email, password }
// Creates a student account and logs it in. Staff accounts (TAs, lecturers) are only
// created by the university with npm run create-user, so the role is never taken from the body.
export const register = async (req, res) => {
  try {
    const { name, email, password } = req.body ?? {};

    // Strings only, so a body like { "email": { "$ne": null } } cannot become a query
    if (typeof name !== 'string' || typeof email !== 'string' || typeof password !== 'string'
      || !name.trim() || !email.trim() || !password) {
      return res.status(400).json({ message: 'Name, email and password are required' });
    }
    if (name.trim().length > 100) {
      return res.status(400).json({ message: 'The name can be at most 100 characters' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ message: 'Enter a valid email address' });
    }

    const cleanEmail = email.trim().toLowerCase();
    if (await User.exists({ email: cleanEmail })) {
      return res.status(400).json({ message: 'Email is already registered' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({ name: name.trim(), email: cleanEmail, password: hashedPassword, role: 'student' });

    res.status(201).json({ token: createToken(user), user: publicUser(user) });
  } catch (err) {
    // Log the details here, but never send database errors to the browser
    console.error('Registration failed:', err.message);
    res.status(500).json({ message: 'Could not register. Please try again.' });
  }
};

// POST /api/auth/login   body: { email, password }
export const login = async (req, res) => {
  try {
    const { email, password } = req.body ?? {};

    // Strings only, so a body like { "email": { "$ne": null } } cannot become a query
    if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
      return res.status(401).json({ message: 'Wrong email or password' });
    }

    // Emails are stored in lowercase
    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      return res.status(401).json({ message: 'Wrong email or password' });
    }

    const passwordMatches = await bcrypt.compare(password, user.password);
    if (!passwordMatches) {
      return res.status(401).json({ message: 'Wrong email or password' });
    }

    res.status(200).json({ token: createToken(user), user: publicUser(user) });
  } catch (err) {
    // Log the details here, but never send database errors to the browser
    console.error('Login failed:', err.message);
    res.status(500).json({ message: 'Could not log in. Please try again.' });
  }
};

// GET /api/auth/me   (needs a token) - returns the logged-in user
export const getMe = (req, res) => {
  res.status(200).json({ user: publicUser(req.user) });
};
