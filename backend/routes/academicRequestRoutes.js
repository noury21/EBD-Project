import express from 'express';
import { protect, allowRoles } from '../middleware/auth.js';
import {
  createRequest,
  editRequest,
  listRequests,
  validateRequest,
  withdrawRequest,
} from '../controllers/academicRequestController.js';

const router = express.Router();

// All request actions require a student account. Staff review is outside use case 4.
router.use(protect, allowRoles('student'));

router.param('id', (req, res, next, id) => {
  if (!/^[a-f0-9]{24}$/i.test(id)) {
    return res.status(400).json({ message: 'Invalid exam request ID.' });
  }
  next();
});

router.get('/', listRequests);
router.post('/', validateRequest, createRequest);
router.put('/:id', validateRequest, editRequest);
router.patch('/:id/withdraw', withdrawRequest);

router.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  console.error('Could not process an exam request:', error.name);
  res.status(500).json({ message: 'Could not process the exam request. Please try again.' });
});

export default router;
