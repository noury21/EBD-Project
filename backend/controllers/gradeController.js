import User from '../models/User.js';
import {
  getGradesByStudent,
  getGradesByLecturer,
  getGradeById,
  addGrade,
  updateGrade,
  removeGrade,
  GRADE_TYPES,
} from '../models/Grade.js';

// A grade must be between 0 and its maximum
const isValidGrade = (gradeValue, maxGrade) => {
  return typeof gradeValue === 'number' && gradeValue >= 0 && gradeValue <= maxGrade;
};

// GET /api/grades   (needs a token)
// A lecturer gets the grades they entered. A student gets only their own.
export const handleGetAll = async (req, res) => {
  try {
    const grades = req.user.role === 'lecturer'
      ? await getGradesByLecturer(req.user._id)
      : await getGradesByStudent(req.user._id);

    res.status(200).json(grades);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/grades/students   (lecturers only)
// The students a lecturer can choose from when adding a grade
export const handleGetStudents = async (req, res) => {
  try {
    const students = await User.find({ role: 'student' }).select('name email');
    res.status(200).json(students);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/grades/my-courses   (lecturers only)
// The courses this lecturer is assigned to, for the course dropdown
export const handleGetMyCourses = (req, res) => {
  res.status(200).json(req.user.assignments ?? []);
};

// POST /api/grades   (lecturers only)
// body: { student, courseName, semester, type, title, gradeValue, maxGrade }
export const handleCreate = async (req, res) => {
  try {
    const { student, courseName, semester, type, gradeValue, maxGrade } = req.body;
    const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
    const max = maxGrade ?? 100;

    if (!student || !courseName || !semester || !type || gradeValue === undefined) {
      return res.status(400).json({ message: 'Student, course, semester, type and grade are required' });
    }
    // A lecturer can only grade the courses they are assigned to
    const isAssigned = req.user.assignments?.some((assignment) => assignment.courseName === courseName);
    if (!isAssigned) {
      return res.status(403).json({ message: 'You are not assigned to this course.' });
    }
    if (!GRADE_TYPES.includes(type)) {
      return res.status(400).json({ message: `Type must be one of: ${GRADE_TYPES.join(', ')}` });
    }
    if (title.length > 60) {
      return res.status(400).json({ message: 'The title can be at most 60 characters' });
    }
    if (typeof max !== 'number' || max < 1) {
      return res.status(400).json({ message: 'The maximum grade must be at least 1' });
    }
    if (!isValidGrade(gradeValue, max)) {
      return res.status(400).json({ message: `Grade must be between 0 and ${max}` });
    }

    // The student must exist
    const foundStudent = await User.findOne({ _id: student, role: 'student' });
    if (!foundStudent) {
      return res.status(400).json({ message: 'Student not found' });
    }

    // The lecturer is the logged-in user, never taken from the body
    const grade = await addGrade({
      student,
      lecturer: req.user._id,
      courseName,
      semester,
      type,
      title,
      gradeValue,
      maxGrade: max,
    });

    res.status(201).json(grade);
  } catch (err) {
    // A student id that is not a valid id
    if (err.name === 'CastError') {
      return res.status(400).json({ message: 'Student not found' });
    }
    res.status(500).json({ message: err.message });
  }
};

// PUT /api/grades/:id   (lecturers only, their own grades)
// body: { gradeValue }
export const handleUpdate = async (req, res) => {
  try {
    const grade = await getGradeById(req.params.id);
    if (!grade) {
      return res.status(404).json({ message: 'Grade not found' });
    }
    if (String(grade.lecturer) !== String(req.user._id)) {
      return res.status(403).json({ message: 'This is not your grade to edit' });
    }

    const { gradeValue } = req.body;
    if (!isValidGrade(gradeValue, grade.maxGrade)) {
      return res.status(400).json({ message: `Grade must be between 0 and ${grade.maxGrade}` });
    }

    const updated = await updateGrade(req.params.id, { gradeValue });
    res.status(200).json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// DELETE /api/grades/:id   (lecturers only, their own grades)
export const handleDelete = async (req, res) => {
  try {
    const grade = await getGradeById(req.params.id);
    if (!grade) {
      return res.status(404).json({ message: 'Grade not found' });
    }
    if (String(grade.lecturer) !== String(req.user._id)) {
      return res.status(403).json({ message: 'This is not your grade to delete' });
    }

    await removeGrade(req.params.id);
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
