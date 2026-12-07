import mongoose from 'mongoose';

const attendanceSchema = new mongoose.Schema({
  session: { type: mongoose.Schema.Types.ObjectId, ref: 'AttendanceSession', required: true },
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['Present', 'Absent'], default: 'Present' }
}, { timestamps: true });

// A student can only be marked once per session
attendanceSchema.index({ session: 1, student: 1 }, { unique: true });

const Attendance = mongoose.model('Attendance', attendanceSchema);

export default Attendance;

// The functions below are the only code that touches the attendance collection.

// The TA records a student as Present or Absent; recording again changes the status
export const setAttendance = (session, student, status) => {
  return Attendance.findOneAndUpdate(
    { session, student },
    { status },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  ).populate('student', 'name email');
};

export const getAttendanceBySession = (sessionId) => {
  return Attendance.find({ session: sessionId })
    .populate('student', 'name email')
    .sort({ createdAt: 1 });
};

export const getAttendanceByStudent = (studentId) => {
  return Attendance.find({ student: studentId })
    .populate('session', 'courseName group createdAt')
    .sort({ createdAt: -1 });
};