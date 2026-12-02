import mongoose from 'mongoose';

const attendanceSessionSchema = new mongoose.Schema({
  courseName: { type: String, required: true },
  group: { type: String, required: true },
  ta: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  sessionCode: { type: String, required: true },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

const AttendanceSession = mongoose.model('AttendanceSession', attendanceSessionSchema);

export default AttendanceSession;