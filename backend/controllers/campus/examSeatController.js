import { ExamSitting, SeatBooking } from '../../models/campus/ExamSeat.js';
import User from '../../models/User.js';
import { handle, text, int, oneOf, day, timeOfDay, today, findOr404, mustOwn } from './helpers.js';

const ROW_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

// Every seat in the hall, front to back: A1, A2, ... B1, B2, ...
const allSeats = (exam) => Array.from({ length: exam.rows * exam.seatsPerRow },
  (_, i) => `${ROW_LETTERS[Math.floor(i / exam.seatsPerRow)]}${(i % exam.seatsPerRow) + 1}`);

// Gives every student who has no seat in this exam the next free seat, in name order.
// Students already seated keep their seat. Returns how many students did not fit in the hall.
async function assignSeats(exam) {
  const [students, bookings] = await Promise.all([
    User.find({ role: 'student' }).sort({ name: 1, email: 1 }).select('_id'),
    SeatBooking.find({ exam: exam._id }).select('student seat'),
  ]);
  const seated = new Set(bookings.map((b) => String(b.student)));
  const used = new Set(bookings.map((b) => b.seat));
  const free = allSeats(exam).filter((s) => !used.has(s));
  const waiting = students.filter((s) => !seated.has(String(s._id)));
  const docs = waiting.slice(0, free.length).map((s, i) => ({ exam: exam._id, student: s._id, seat: free[i] }));
  try {
    if (docs.length > 0) await SeatBooking.insertMany(docs, { ordered: false });
  } catch (err) {
    // Another request assigned some of these at the same moment: those students are seated already
    if (err.code !== 11000) throw err;
  }
  return waiting.length - docs.length;
}

// GET /api/exam-seats
// Students: upcoming exams with their assigned seat. Lecturers: the exams they created.
export const listExams = handle(async (req, res) => {
  const filter = req.user.role === 'lecturer' ? { createdBy: req.user._id } : { date: { $gte: today() } };
  const exams = await ExamSitting.find(filter).sort({ date: 1, startTime: 1 }).lean();
  const ids = exams.map((e) => e._id);

  // A student added after an exam was created gets a seat the first time they look
  if (req.user.role === 'student') {
    const seatedIn = new Set((await SeatBooking.find({ exam: { $in: ids }, student: req.user._id }).select('exam')).map((b) => String(b.exam)));
    for (const exam of exams.filter((e) => !seatedIn.has(String(e._id)))) await assignSeats(exam);
  }

  const counts = await SeatBooking.aggregate([{ $match: { exam: { $in: ids } } }, { $group: { _id: '$exam', n: { $sum: 1 } } }]);
  const mine = req.user.role === 'student' ? await SeatBooking.find({ exam: { $in: ids }, student: req.user._id }) : [];

  res.status(200).json(exams.map((e) => ({
    ...e,
    taken: counts.find((c) => String(c._id) === String(e._id))?.n ?? 0,
    mySeat: mine.find((b) => String(b.exam) === String(e._id))?.seat ?? null,
  })));
});

// POST /api/exam-seats   (lecturers) — seats every student at once
export const createExam = handle(async (req, res) => {
  const b = req.body ?? {};
  timeOfDay(b.startTime, 'Start time');
  const exam = await ExamSitting.create({
    courseName: text(b.courseName, 'Course', 100),
    examType: oneOf(b.examType, 'Exam type', ['Midterm', 'Final', 'Quiz']),
    date: day(b.date, 'Exam date', { notPast: true }),
    startTime: b.startTime,
    hall: text(b.hall, 'Hall', 50),
    rows: int(b.rows, 'Rows', 1, 26),
    seatsPerRow: int(b.seatsPerRow, 'Seats per row', 1, 30),
    createdBy: req.user._id,
  });
  const unseated = await assignSeats(exam);
  const taken = await SeatBooking.countDocuments({ exam: exam._id });
  res.status(201).json({ ...exam.toObject(), taken, mySeat: null, unseated });
});

// DELETE /api/exam-seats/:id   (the lecturer who created it) — also removes its bookings
export const deleteExam = handle(async (req, res) => {
  const exam = await findOr404(ExamSitting, req.params.id, 'Exam');
  mustOwn(req, exam.createdBy, 'You can only delete exams you created');
  await SeatBooking.deleteMany({ exam: exam._id });
  await exam.deleteOne();
  res.status(204).end();
});

// GET /api/exam-seats/:id/seats
// Taken seats. The lecturer who created the exam also sees who sits where;
// a student sees which seat is theirs, but not who sits in the others.
export const seatMap = handle(async (req, res) => {
  const exam = await findOr404(ExamSitting, req.params.id, 'Exam');
  const isOwner = String(exam.createdBy) === String(req.user._id);
  const bookings = await SeatBooking.find({ exam: exam._id }).populate(isOwner ? { path: 'student', select: 'name email' } : []);
  res.status(200).json({
    exam,
    seats: bookings.map((b) => ({
      seat: b.seat,
      mine: String(b.student?._id ?? b.student) === String(req.user._id),
      ...(isOwner ? { student: b.student } : {}),
    })),
  });
});
