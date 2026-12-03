import express from 'express';
import { protect, allowRoles } from '../middleware/auth.js';
import {
  handleOpenSession,
  handleGetMySessions,
  handleCloseSession,
  handleGetSessionRecords,
  handleMarkPresent,
  handleGetMyAttendance,
} from '../controllers/attendanceController.js';

const router = express.Router();

// Every attendance route needs a logged-in user
router.use(protect);

// Teaching assistants
router.post('/sessions', allowRoles('ta'), handleOpenSession);
router.get('/sessions', allowRoles('ta'), handleGetMySessions);
router.put('/sessions/:id/close', allowRoles('ta'), handleCloseSession);
router.get('/sessions/:id/records', allowRoles('ta'), handleGetSessionRecords);

// Students
router.post('/mark', allowRoles('student'), handleMarkPresent);
router.get('/my', allowRoles('student'), handleGetMyAttendance);

export default router;