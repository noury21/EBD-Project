import mongoose from 'mongoose';

export const DAYS = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'];
export const SLOT_KINDS = ['Lecture', 'Tutorial', 'Lab'];
// Students are split into tutorial groups T1 to T10. A lecture is for all of them ("All").
export const TUTORIAL_GROUPS = Array.from({ length: 10 }, (_, i) => `T${i + 1}`);

// One weekly class slot of a course for one group, e.g. Database, T1, Tutorial, Monday 08:30-10:00
const scheduleEntrySchema = new mongoose.Schema({
  courseName: { type: String, required: true, trim: true, maxlength: 100 },
  group: { type: String, enum: ['All', ...TUTORIAL_GROUPS], required: true },
  kind: { type: String, enum: SLOT_KINDS, required: true },
  day: { type: String, enum: DAYS, required: true },
  startTime: { type: String, required: true }, // "HH:MM"
  endTime: { type: String, required: true },
  room: { type: String, required: true, trim: true, maxlength: 50 },
  instructor: { type: String, trim: true, maxlength: 100, default: '' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

export default mongoose.model('ScheduleEntry', scheduleEntrySchema);
