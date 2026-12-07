import express from 'express';
import { login, getMe } from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { loginLimiter } from '../middleware/loginLimiter.js';

const router = express.Router();

// There is no public registration: accounts are created by the university
// with scripts/create-user.js and scripts/seed-users.js
router.post('/login', loginLimiter, login);
router.get('/me', protect, getMe);

export default router;
