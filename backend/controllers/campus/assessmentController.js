import { Assessment, AssessmentAttempt } from '../../models/campus/Assessment.js';
import { handle, text, findOr404, mustOwn, HttpError } from './helpers.js';

// Checks the questions a lecturer sends: 1-50 questions, 2-6 options each, one correct option
const readQuestions = (questions) => {
  if (!Array.isArray(questions) || questions.length === 0 || questions.length > 50) {
    throw new HttpError(400, 'An assessment needs 1 to 50 questions');
  }
  return questions.map((q, i) => {
    const label = `Question ${i + 1}`;
    const options = Array.isArray(q?.options) ? q.options.map((o, j) => text(o, `${label}, option ${j + 1}`, 200)) : [];
    if (options.length < 2 || options.length > 6) throw new HttpError(400, `${label} needs 2 to 6 options`);
    const correctIndex = Number(q.correctIndex);
    if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex >= options.length) {
      throw new HttpError(400, `${label}: choose the correct option`);
    }
    return { text: text(q.text, label, 500), options, correctIndex };
  });
};

// The assessment without the answers, for students
const withoutAnswers = (a) => ({
  _id: a._id,
  title: a.title,
  courseName: a.courseName,
  isOpen: a.isOpen,
  questions: a.questions.map((q) => ({ _id: q._id, text: q.text, options: q.options })),
});

// GET /api/assessments
// Lecturers: the ones they made, with the number of attempts.
// Students: open ones, plus any they already took, with their score.
export const listAssessments = handle(async (req, res) => {
  if (req.user.role === 'lecturer') {
    const list = await Assessment.find({ createdBy: req.user._id }).sort({ createdAt: -1 }).lean();
    const counts = await AssessmentAttempt.aggregate([
      { $match: { assessment: { $in: list.map((a) => a._id) } } },
      { $group: { _id: '$assessment', n: { $sum: 1 }, avg: { $avg: { $divide: ['$score', '$total'] } } } },
    ]);
    return res.status(200).json(list.map((a) => {
      const c = counts.find((x) => String(x._id) === String(a._id));
      return { ...a, questionCount: a.questions.length, attempts: c?.n ?? 0, averagePercent: c ? Math.round(c.avg * 100) : null };
    }));
  }

  const attempts = await AssessmentAttempt.find({ student: req.user._id });
  const takenIds = attempts.map((t) => t.assessment);
  const list = await Assessment.find({ $or: [{ isOpen: true }, { _id: { $in: takenIds } }] })
    .sort({ createdAt: -1 })
    .populate('createdBy', 'name');
  res.status(200).json(list.map((a) => {
    const attempt = attempts.find((t) => String(t.assessment) === String(a._id));
    return {
      _id: a._id,
      title: a.title,
      courseName: a.courseName,
      lecturer: a.createdBy?.name,
      isOpen: a.isOpen,
      questionCount: a.questions.length,
      myScore: attempt ? { score: attempt.score, total: attempt.total } : null,
    };
  }));
});

// POST /api/assessments   (lecturers) body: { title, courseName, questions, isOpen }
export const createAssessment = handle(async (req, res) => {
  const b = req.body ?? {};
  const assessment = await Assessment.create({
    title: text(b.title, 'Title', 120),
    courseName: text(b.courseName, 'Course', 100),
    questions: readQuestions(b.questions),
    isOpen: Boolean(b.isOpen),
    createdBy: req.user._id,
  });
  res.status(201).json({ ...assessment.toObject(), questionCount: assessment.questions.length, attempts: 0, averagePercent: null });
});

// GET /api/assessments/:id
// The creator gets everything; a student gets the questions without answers, only while open and not yet taken
export const getAssessment = handle(async (req, res) => {
  const assessment = await findOr404(Assessment, req.params.id, 'Assessment');
  if (String(assessment.createdBy) === String(req.user._id)) return res.status(200).json(assessment);
  if (req.user.role !== 'student') throw new HttpError(403, 'Only students can take assessments');
  if (!assessment.isOpen) throw new HttpError(403, 'This assessment is closed');
  if (await AssessmentAttempt.exists({ assessment: assessment._id, student: req.user._id })) {
    throw new HttpError(409, 'You have already taken this assessment');
  }
  res.status(200).json(withoutAnswers(assessment));
});

// PATCH /api/assessments/:id   (creator) body: { isOpen }
export const setOpen = handle(async (req, res) => {
  const assessment = await findOr404(Assessment, req.params.id, 'Assessment');
  mustOwn(req, assessment.createdBy, 'This is not your assessment');
  assessment.isOpen = Boolean(req.body?.isOpen);
  await assessment.save();
  res.status(200).json({ _id: assessment._id, isOpen: assessment.isOpen });
});

// DELETE /api/assessments/:id   (creator) — also deletes the attempts
export const deleteAssessment = handle(async (req, res) => {
  const assessment = await findOr404(Assessment, req.params.id, 'Assessment');
  mustOwn(req, assessment.createdBy, 'This is not your assessment');
  await AssessmentAttempt.deleteMany({ assessment: assessment._id });
  await assessment.deleteOne();
  res.status(204).end();
});

// POST /api/assessments/:id/attempts   (students, once, while open) body: { answers: [optionIndex, ...] }
// The server marks it and sends back the score and the correct answers
export const submitAttempt = handle(async (req, res) => {
  const assessment = await findOr404(Assessment, req.params.id, 'Assessment');
  if (!assessment.isOpen) throw new HttpError(403, 'This assessment is closed');
  const answers = req.body?.answers;
  if (!Array.isArray(answers) || answers.length !== assessment.questions.length) {
    throw new HttpError(400, 'Answer every question');
  }
  const clean = answers.map((a, i) => {
    const n = Number(a);
    if (!Number.isInteger(n) || n < 0 || n >= assessment.questions[i].options.length) throw new HttpError(400, `Answer question ${i + 1}`);
    return n;
  });
  const score = clean.filter((a, i) => a === assessment.questions[i].correctIndex).length;

  try {
    await AssessmentAttempt.create({ assessment: assessment._id, student: req.user._id, answers: clean, score, total: clean.length });
  } catch (err) {
    if (err.code === 11000) throw new HttpError(409, 'You have already taken this assessment');
    throw err;
  }
  res.status(201).json({ score, total: clean.length, correct: assessment.questions.map((q) => q.correctIndex), answers: clean });
});

// GET /api/assessments/:id/attempts   (creator) — every student's score
export const listAttempts = handle(async (req, res) => {
  const assessment = await findOr404(Assessment, req.params.id, 'Assessment');
  mustOwn(req, assessment.createdBy, 'This is not your assessment');
  const attempts = await AssessmentAttempt.find({ assessment: assessment._id })
    .sort({ score: -1 })
    .populate('student', 'name email')
    .select('-answers');
  res.status(200).json(attempts);
});
