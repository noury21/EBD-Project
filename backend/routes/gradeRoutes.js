import express from 'express';
import { protect, allowRoles } from '../middleware/auth.js';
import {
  handleGetAll,
  handleGetStudents,
  handleCreate,
  handleUpdate,
  handleDelete,
} from '../controllers/gradeController.js';

const router = express.Router();

// Every grade route needs a logged-in user
router.use(protect);

router.get('/', handleGetAll);
router.get('/students', allowRoles('lecturer', 'ta'), handleGetStudents);
router.post('/', allowRoles('lecturer', 'ta'), handleCreate);
router.put('/:id', allowRoles('lecturer', 'ta'), handleUpdate);
router.delete('/:id', allowRoles('lecturer', 'ta'), handleDelete);

export default router;
