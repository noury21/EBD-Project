import mongoose from 'mongoose';

// An exam in a hall with rows A, B, C... and numbered seats in each row
const examSittingSchema = new mongoose.Schema({
  courseName: { type: String, required: true, trim: true, maxlength: 100 },
  examType: { type: String, enum: ['Midterm', 'Final', 'Quiz'], required: true },
  date: { type: String, required: true }, // "YYYY-MM-DD"
  startTime: { type: String, required: true }, // "HH:MM"
  hall: { type: String, required: true, trim: true, maxlength: 50 },
  rows: { type: Number, required: true, min: 1, max: 26 },
  seatsPerRow: { type: Number, required: true, min: 1, max: 30 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

// One student in one seat. The unique indexes stop two students taking one seat,
// and one student taking two seats in the same exam.
const seatBookingSchema = new mongoose.Schema({
  exam: { type: mongoose.Schema.Types.ObjectId, ref: 'ExamSitting', required: true },
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  seat: { type: String, required: true }, // e.g. "C7"
}, { timestamps: true });
seatBookingSchema.index({ exam: 1, seat: 1 }, { unique: true });
seatBookingSchema.index({ exam: 1, student: 1 }, { unique: true });

export const ExamSitting = mongoose.model('ExamSitting', examSittingSchema);
export const SeatBooking = mongoose.model('SeatBooking', seatBookingSchema);
