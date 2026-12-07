import express from 'express';
import { protect, allowRoles } from '../middleware/auth.js';
import {
  handleOpenSession,
  handleGetMyCourses,
  handleGetMySessions,
  handleCloseSession,
  handleGetSessionRecords,
  handleGetStudents,
  handleRecordAttendance,
  handleGetMyAttendance,
} from '../controllers/attendanceController.js';

const router = express.Router();

// Every attendance route needs a logged-in user
router.use(protect);

// Teaching assistants
router.get('/my-courses', allowRoles('ta'), handleGetMyCourses);
router.post('/sessions', allowRoles('ta'), handleOpenSession);
router.get('/sessions', allowRoles('ta'), handleGetMySessions);
router.put('/sessions/:id/close', allowRoles('ta'), handleCloseSession);
router.get('/sessions/:id/records', allowRoles('ta'), handleGetSessionRecords);
router.put('/sessions/:id/records', allowRoles('ta'), handleRecordAttendance);
router.get('/students', allowRoles('ta'), handleGetStudents);

// Students
router.get('/my', allowRoles('student'), handleGetMyAttendance);

export default router;