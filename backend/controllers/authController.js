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
