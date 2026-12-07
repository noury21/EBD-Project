import express from 'express';
import { register, login, getMe } from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { loginLimiter } from '../middleware/loginLimiter.js';

const router = express.Router();

// Anyone can register, always as a student. TA and lecturer accounts are created
// by the university with scripts/create-user.js and scripts/seed-users.js
router.post('/register', register);
router.post('/login', loginLimiter, login);
router.get('/me', protect, getMe);

export default router;
