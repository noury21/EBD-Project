import express from 'express';
import { protect, allowRoles } from '../middleware/auth.js';
import {
  handleGetAll,
  handleGetStudents,
  handleGetMyCourses,
  handleCreate,
  handleUpdate,
  handleDelete,
} from '../controllers/gradeController.js';

const router = express.Router();

// Every grade route needs a logged-in user
router.use(protect);

router.get('/', handleGetAll);
router.get('/students', allowRoles('lecturer'), handleGetStudents);
router.get('/my-courses', allowRoles('lecturer'), handleGetMyCourses);
router.post('/', allowRoles('lecturer'), handleCreate);
router.put('/:id', allowRoles('lecturer'), handleUpdate);
router.delete('/:id', allowRoles('lecturer'), handleDelete);

export default router;
