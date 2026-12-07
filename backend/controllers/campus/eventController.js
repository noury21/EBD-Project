import { Event, EventRegistration } from '../../models/campus/Event.js';
import { handle, text, int, dateTime, findOr404, mustOwn, HttpError } from './helpers.js';

const registeredCounts = async (ids) => {
  const counts = await EventRegistration.aggregate([{ $match: { event: { $in: ids } } }, { $group: { _id: '$event', n: { $sum: 1 } } }]);
  return (id) => counts.find((c) => String(c._id) === String(id))?.n ?? 0;
};

// GET /api/events — upcoming events, places taken, and whether the user is registered
export const listEvents = handle(async (req, res) => {
  const events = await Event.find({ startsAt: { $gte: new Date() } }).sort({ startsAt: 1 }).populate('createdBy', 'name').lean();
  const countFor = await registeredCounts(events.map((e) => e._id));
  const mine = await EventRegistration.find({ user: req.user._id, event: { $in: events.map((e) => e._id) } });
  res.status(200).json(events.map((e) => ({
    ...e,
    registered: countFor(e._id),
    isRegistered: mine.some((r) => String(r.event) === String(e._id)),
    isOrganiser: String(e.createdBy?._id) === String(req.user._id) || req.user.role === 'admin',
  })));
});

// POST /api/events   (lecturers, TAs, admin)
export const createEvent = handle(async (req, res) => {
  const b = req.body ?? {};
  const event = await Event.create({
    title: text(b.title, 'Title', 120),
    description: text(b.description, 'Description', 2000),
    location: text(b.location, 'Location', 100),
    startsAt: dateTime(b.startsAt, 'Start', { future: true }),
    capacity: int(b.capacity, 'Capacity', 1, 5000),
    createdBy: req.user._id,
  });
  await event.populate('createdBy', 'name');
  res.status(201).json({ ...event.toObject(), registered: 0, isRegistered: false, isOrganiser: true });
});

// DELETE /api/events/:id   (organiser or admin) — also removes registrations
export const deleteEvent = handle(async (req, res) => {
  const event = await findOr404(Event, req.params.id, 'Event');
  mustOwn(req, event.createdBy, 'Only the organiser can cancel this event', { adminToo: true });
  await EventRegistration.deleteMany({ event: event._id });
  await event.deleteOne();
  res.status(204).end();
});

// POST /api/events/:id/register
export const registerForEvent = handle(async (req, res) => {
  const event = await findOr404(Event, req.params.id, 'Event');
  if (event.startsAt <= new Date()) throw new HttpError(400, 'This event has already started');
  const countFor = await registeredCounts([event._id]);
  if (countFor(event._id) >= event.capacity) throw new HttpError(409, 'This event is full');
  try {
    await EventRegistration.create({ event: event._id, user: req.user._id });
  } catch (err) {
    if (err.code === 11000) throw new HttpError(409, 'You are already registered');
    throw err;
  }
  res.status(201).json({ isRegistered: true, registered: countFor(event._id) + 1 });
});

// DELETE /api/events/:id/register
export const unregisterFromEvent = handle(async (req, res) => {
  const event = await findOr404(Event, req.params.id, 'Event');
  const removed = await EventRegistration.findOneAndDelete({ event: event._id, user: req.user._id });
  if (!removed) throw new HttpError(404, 'You are not registered for this event');
  const countFor = await registeredCounts([event._id]);
  res.status(200).json({ isRegistered: false, registered: countFor(event._id) });
});

// GET /api/events/:id/registrations   (organiser or admin)
export const listEventRegistrations = handle(async (req, res) => {
  const event = await findOr404(Event, req.params.id, 'Event');
  mustOwn(req, event.createdBy, 'Only the organiser can see who registered', { adminToo: true });
  const list = await EventRegistration.find({ event: event._id }).sort({ createdAt: 1 }).populate('user', 'name email role');
  res.status(200).json(list);
});
