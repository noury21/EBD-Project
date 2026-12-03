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

// The functions below are the only code that touches the attendance sessions collection.

export const createSession = (data) => {
  return AttendanceSession.create(data);
};

export const getSessionsByTa = (taId) => {
  return AttendanceSession.find({ ta: taId }).sort({ createdAt: -1 });
};

export const getSessionById = (id) => {
  // "abc" can never be an _id: not found
  if (!mongoose.isValidObjectId(id)) return null;
  return AttendanceSession.findById(id);
};

// A code only works while its session is open
export const getActiveSessionByCode = (code) => {
  return AttendanceSession.findOne({ sessionCode: code, isActive: true });
};

export const closeSession = (id) => {
  // new: true sends back the session after the update
  return AttendanceSession.findByIdAndUpdate(id, { isActive: false }, { new: true });
};

export const getClosedSessions = (courseName, group) => {
  return AttendanceSession.find({ courseName, group, isActive: false }).select('_id');
};