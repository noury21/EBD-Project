import express from 'express';
import { protect, allowRoles } from '../middleware/auth.js';
import {
  handleGetAvailable,
  handleGetMine,
  handleCreate,
  handleUpdate,
  handleMarkSold,
  handleDelete,
} from '../controllers/listingController.js';

const router = express.Router();

// The marketplace is for logged-in students only
router.use(protect, allowRoles('student'));

router.get('/', handleGetAvailable);
router.get('/mine', handleGetMine);
router.post('/', handleCreate);
router.put('/:id', handleUpdate);
router.patch('/:id/sold', handleMarkSold);
router.delete('/:id', handleDelete);

export default router;