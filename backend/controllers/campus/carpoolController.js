import CarpoolRide from '../../models/campus/Carpool.js';
import { handle, text, optionalText, int, amount, dateTime, findOr404, HttpError } from './helpers.js';

const WHO = [{ path: 'driver', select: 'name' }, { path: 'passengers', select: 'name' }];

// What the user may see: passengers see the driver's contact; everyone sees seats left
const show = (ride, userId) => {
  const r = ride.toObject();
  const isDriver = String(r.driver._id) === String(userId);
  const isPassenger = r.passengers.some((p) => String(p._id) === String(userId));
  return {
    ...r,
    seatsLeft: r.seats - r.passengers.length,
    isDriver,
    isPassenger,
    contact: isDriver || isPassenger ? r.contact : null, // shared once you join
    passengers: isDriver ? r.passengers : [], // only the driver sees who joined
  };
};

// GET /api/carpool — open upcoming rides, plus the user's own (as driver or passenger, even if cancelled)
export const listRides = handle(async (req, res) => {
  const rides = await CarpoolRide.find({
    departAt: { $gte: new Date() },
    $or: [{ status: 'Open' }, { driver: req.user._id }, { passengers: req.user._id }],
  }).sort({ departAt: 1 }).populate(WHO);
  res.status(200).json(rides.map((r) => show(r, req.user._id)));
});

// POST /api/carpool — offer a ride
export const offerRide = handle(async (req, res) => {
  const b = req.body ?? {};
  const ride = await CarpoolRide.create({
    driver: req.user._id,
    origin: text(b.origin, 'From', 100),
    destination: text(b.destination, 'To', 100),
    departAt: dateTime(b.departAt, 'Departure', { future: true }),
    seats: int(b.seats, 'Seats', 1, 6),
    pricePerSeat: amount(b.pricePerSeat, 'Price per seat (EGP)', 10000),
    meetingPoint: text(b.meetingPoint, 'Meeting point', 150),
    contact: text(b.contact, 'Contact', 100),
    notes: optionalText(b.notes, 'Notes', 500),
  });
  res.status(201).json(show(await ride.populate(WHO), req.user._id));
});

// PATCH /api/carpool/:id/cancel   (the driver)
export const cancelRide = handle(async (req, res) => {
  const ride = await findOr404(CarpoolRide, req.params.id, 'Ride');
  if (String(ride.driver) !== String(req.user._id)) throw new HttpError(403, 'Only the driver can cancel this ride');
  ride.status = 'Cancelled';
  await ride.save();
  res.status(200).json(show(await ride.populate(WHO), req.user._id));
});

// POST /api/carpool/:id/join — one update, so two people cannot take the last seat
export const joinRide = handle(async (req, res) => {
  const ride = await findOr404(CarpoolRide, req.params.id, 'Ride');
  if (String(ride.driver) === String(req.user._id)) throw new HttpError(400, 'You are the driver of this ride');
  const updated = await CarpoolRide.findOneAndUpdate(
    {
      _id: ride._id,
      status: 'Open',
      departAt: { $gt: new Date() },
      passengers: { $ne: req.user._id },
      $expr: { $lt: [{ $size: '$passengers' }, '$seats'] },
    },
    { $addToSet: { passengers: req.user._id } },
    { new: true },
  ).populate(WHO);
  if (!updated) throw new HttpError(409, 'You cannot join: the ride is full, cancelled, gone, or you already joined');
  res.status(200).json(show(updated, req.user._id));
});

// DELETE /api/carpool/:id/join — leave a ride
export const leaveRide = handle(async (req, res) => {
  const ride = await findOr404(CarpoolRide, req.params.id, 'Ride');
  const updated = await CarpoolRide.findOneAndUpdate(
    { _id: ride._id, passengers: req.user._id },
    { $pull: { passengers: req.user._id } },
    { new: true },
  ).populate(WHO);
  if (!updated) throw new HttpError(404, 'You are not on this ride');
  res.status(200).json(show(updated, req.user._id));
});
