import { CourseOffering, CourseRegistration } from '../../models/campus/CourseOffering.js';
import { handle, text, int, amount, oneOf, day, findOr404, HttpError } from './helpers.js';

// How many students are registered for each offering
const registeredCounts = async (ids) => {
  const counts = await CourseRegistration.aggregate([
    { $match: { offering: { $in: ids }, status: 'Registered' } },
    { $group: { _id: '$offering', n: { $sum: 1 } } },
  ]);
  return (id) => counts.find((c) => String(c._id) === String(id))?.n ?? 0;
};

// GET /api/course-offerings   (everyone) — students also get their own status
export const listOfferings = handle(async (req, res) => {
  const offerings = await CourseOffering.find().sort({ kind: 1, startDate: 1 }).lean();
  const countFor = await registeredCounts(offerings.map((o) => o._id));
  const mine = req.user.role === 'student' ? await CourseRegistration.find({ student: req.user._id }) : [];
  res.status(200).json(offerings.map((o) => ({
    ...o,
    registered: countFor(o._id),
    myStatus: mine.find((r) => String(r.offering) === String(o._id))?.status ?? null,
  })));
});

// POST /api/course-offerings   (lecturers)
export const createOffering = handle(async (req, res) => {
  const b = req.body ?? {};
  const offering = await CourseOffering.create({
    kind: oneOf(b.kind, 'Type', ['Summer', 'Language']),
    code: text(b.code, 'Code', 20),
    title: text(b.title, 'Title', 120),
    term: text(b.term, 'Term', 40),
    schedule: text(b.schedule, 'Schedule', 200),
    startDate: day(b.startDate, 'Start date', { notPast: true }),
    fee: amount(b.fee, 'Fee (EGP)', 1_000_000),
    capacity: int(b.capacity, 'Capacity', 1, 1000),
    createdBy: req.user._id,
  });
  res.status(201).json({ ...offering.toObject(), registered: 0, myStatus: null });
});

// DELETE /api/course-offerings/:id   (lecturers) — also removes its registrations
export const deleteOffering = handle(async (req, res) => {
  const offering = await findOr404(CourseOffering, req.params.id, 'Course');
  await CourseRegistration.deleteMany({ offering: offering._id });
  await offering.deleteOne();
  res.status(204).end();
});

// POST /api/course-offerings/:id/register   (students)
export const register = handle(async (req, res) => {
  const offering = await findOr404(CourseOffering, req.params.id, 'Course');
  const existing = await CourseRegistration.findOne({ offering: offering._id, student: req.user._id });
  if (existing?.status === 'Registered') throw new HttpError(409, 'You are already registered for this course');
  const countFor = await registeredCounts([offering._id]);
  if (countFor(offering._id) >= offering.capacity) throw new HttpError(409, 'This course is full');

  await CourseRegistration.findOneAndUpdate(
    { offering: offering._id, student: req.user._id },
    { status: 'Registered' },
    { upsert: true },
  );
  res.status(200).json({ myStatus: 'Registered', registered: countFor(offering._id) + 1 });
});

// PATCH /api/course-offerings/:id/drop   (students)
export const drop = handle(async (req, res) => {
  const registration = await CourseRegistration.findOneAndUpdate(
    { offering: req.params.id, student: req.user._id, status: 'Registered' },
    { status: 'Dropped' },
    { new: true },
  ).catch(() => null);
  if (!registration) throw new HttpError(404, 'You are not registered for this course');
  const countFor = await registeredCounts([registration.offering]);
  res.status(200).json({ myStatus: 'Dropped', registered: countFor(registration.offering) });
});

// GET /api/course-offerings/:id/registrations   (lecturers)
export const listRegistrations = handle(async (req, res) => {
  const offering = await findOr404(CourseOffering, req.params.id, 'Course');
  const list = await CourseRegistration.find({ offering: offering._id, status: 'Registered' }).populate('student', 'name email');
  res.status(200).json(list);
});
