import CourseEvaluation from '../../models/campus/CourseEvaluation.js';
import { handle, text, optionalText, int, HttpError } from './helpers.js';

const ASPECTS = ['content', 'teaching', 'organisation', 'workload'];

// GET /api/evaluations/mine   (students)
export const myEvaluations = handle(async (req, res) => {
  const list = await CourseEvaluation.find({ student: req.user._id }).sort({ createdAt: -1 });
  res.status(200).json(list);
});

// POST /api/evaluations   (students) — one per course per semester
export const submitEvaluation = handle(async (req, res) => {
  const b = req.body ?? {};
  const ratings = {};
  for (const aspect of ASPECTS) ratings[aspect] = int(b.ratings?.[aspect], `Rating for ${aspect}`, 1, 5);
  try {
    const evaluation = await CourseEvaluation.create({
      student: req.user._id,
      courseName: text(b.courseName, 'Course', 100),
      semester: text(b.semester, 'Semester', 40),
      instructor: optionalText(b.instructor, 'Instructor', 100),
      ratings,
      comment: optionalText(b.comment, 'Comment', 1500),
    });
    res.status(201).json(evaluation);
  } catch (err) {
    if (err.code === 11000) throw new HttpError(409, 'You have already evaluated this course for this semester');
    throw err;
  }
});

// GET /api/evaluations/summary   (staff)
// Averages and comments per course and semester. No student names are ever sent.
export const evaluationSummary = handle(async (req, res) => {
  const groups = await CourseEvaluation.aggregate([
    { $sort: { createdAt: -1 } },
    {
      $group: {
        _id: { courseName: '$courseName', semester: '$semester' },
        responses: { $sum: 1 },
        content: { $avg: '$ratings.content' },
        teaching: { $avg: '$ratings.teaching' },
        organisation: { $avg: '$ratings.organisation' },
        workload: { $avg: '$ratings.workload' },
        comments: { $push: '$comment' },
      },
    },
    { $sort: { '_id.semester': -1, '_id.courseName': 1 } },
  ]);
  const round = (n) => Math.round(n * 10) / 10;
  res.status(200).json(groups.map((g) => ({
    courseName: g._id.courseName,
    semester: g._id.semester,
    responses: g.responses,
    averages: Object.fromEntries(ASPECTS.map((a) => [a, round(g[a])])),
    comments: g.comments.filter(Boolean),
  })));
});
