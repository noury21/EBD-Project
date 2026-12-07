import ScheduleEntry, { DAYS, SLOT_KINDS, TUTORIAL_GROUPS } from '../../models/campus/Schedule.js';
import { handle, text, optionalText, oneOf, timeOfDay, findOr404, mustOwn, HttpError } from './helpers.js';

// GET /api/schedules?course=&group=   (everyone logged in)
// Course schedules (filter by course) and group schedules (filter by group)
export const listSchedule = handle(async (req, res) => {
  const filter = {};
  if (req.query.course) filter.courseName = String(req.query.course);
  if (req.query.group) filter.group = String(req.query.group);
  const entries = await ScheduleEntry.find(filter).lean();
  // Saturday first, then by start time
  entries.sort((a, b) => DAYS.indexOf(a.day) - DAYS.indexOf(b.day) || a.startTime.localeCompare(b.startTime));
  res.status(200).json(entries);
});

// POST /api/schedules   (lecturers, TAs, admin)
export const addScheduleEntry = handle(async (req, res) => {
  const b = req.body ?? {};
  const start = timeOfDay(b.startTime, 'Start time');
  const end = timeOfDay(b.endTime, 'End time');
  if (end <= start) throw new HttpError(400, 'The end time must be after the start time');

  // A lecture is for every group; a tutorial or lab is for one tutorial group
  const kind = oneOf(b.kind, 'Type', SLOT_KINDS);
  const group = kind === 'Lecture' ? 'All' : oneOf(b.group, 'Tutorial group', TUTORIAL_GROUPS);

  const entry = await ScheduleEntry.create({
    courseName: text(b.courseName, 'Course', 100),
    group,
    kind,
    day: oneOf(b.day, 'Day', DAYS),
    startTime: b.startTime,
    endTime: b.endTime,
    room: text(b.room, 'Room', 50),
    instructor: optionalText(b.instructor, 'Instructor', 100) || req.user.name,
    createdBy: req.user._id,
  });
  res.status(201).json(entry);
});

// DELETE /api/schedules/:id   (whoever added it, or admin)
export const removeScheduleEntry = handle(async (req, res) => {
  const entry = await findOr404(ScheduleEntry, req.params.id, 'Schedule entry');
  mustOwn(req, entry.createdBy, 'You can only remove schedule entries you added', { adminToo: true });
  await entry.deleteOne();
  res.status(204).end();
});
