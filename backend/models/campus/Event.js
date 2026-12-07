import mongoose from 'mongoose';

// A university event that students and staff can register for
const eventSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, required: true, trim: true, maxlength: 2000 },
  location: { type: String, required: true, trim: true, maxlength: 100 },
  startsAt: { type: Date, required: true },
  capacity: { type: Number, required: true, min: 1, max: 5000 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

const eventRegistrationSchema = new mongoose.Schema({
  event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });
eventRegistrationSchema.index({ event: 1, user: 1 }, { unique: true });

export const Event = mongoose.model('Event', eventSchema);
export const EventRegistration = mongoose.model('EventRegistration', eventRegistrationSchema);
