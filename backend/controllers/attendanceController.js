import {
  createSession,
  getSessionsByTa,
  getSessionById,
  closeSession,
} from '../models/AttendanceSession.js';
import User from '../models/User.js';
import {
  setAttendance,
  getAttendanceBySession,
  getAttendanceByStudent,
} from '../models/Attendance.js';

// A student gets a warning when they missed this many sessions or more
const ABSENCE_LIMIT = 3;

// POST /api/attendance/sessions   (TAs only)
// body: { courseName, group }
export const handleOpenSession = async (req, res) => {
  try {
    const { courseName, group } = req.body;

    if (!courseName || !group) {
      return res.status(400).json({ message: 'Course and group are required' });
    }

    // A TA only takes attendance in the courses (and groups) assigned to them
    const course = String(courseName).trim();
    const tutorial = String(group).trim();
    const assigned = (req.user.assignments ?? []).some(
      (a) => a.courseName === course && (a.group === 'All' || a.group === tutorial)
    );
    if (!assigned) {
      return res.status(403).json({ message: 'You are not assigned to this course and group.' });
    }

    // The TA is the logged-in user, never taken from the body
    const session = await createSession({
      courseName: course,
      group: tutorial,
      ta: req.user._id,
    });

    res.status(201).json(session);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/attendance/my-courses   (TAs only)
// The courses and groups assigned to this TA, e.g. [{ courseName: 'Database', group: 'T1' }]
export const handleGetMyCourses = (req, res) => {
  res.status(200).json(req.user.assignments ?? []);
};

// GET /api/attendance/sessions   (TAs only)
// The sessions this TA opened, newest first
export const handleGetMySessions = async (req, res) => {
  try {
    const sessions = await getSessionsByTa(req.user._id);
    res.status(200).json(sessions);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PUT /api/attendance/sessions/:id/close   (TAs only, their own sessions)
export const handleCloseSession = async (req, res) => {
  try {
    const session = await getSessionById(req.params.id);
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }
    if (String(session.ta) !== String(req.user._id)) {
      return res.status(403).json({ message: 'This is not your session to close' });
    }
    if (!session.isActive) {
      return res.status(400).json({ message: 'Session is already closed' });
    }

    const closed = await closeSession(session._id);
    res.status(200).json(closed);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/attendance/sessions/:id/records   (TAs only, their own sessions)
// The session details and the students who marked themselves present
export const handleGetSessionRecords = async (req, res) => {
  try {
    const session = await getSessionById(req.params.id);
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }
    if (String(session.ta) !== String(req.user._id)) {
      return res.status(403).json({ message: 'This is not your session' });
    }

    const records = await getAttendanceBySession(session._id);
    res.status(200).json({ session, records });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/attendance/students   (TAs only)
// The students a TA can choose from when recording attendance
export const handleGetStudents = async (req, res) => {
  try {
    const students = await User.find({ role: 'student' }).select('name email').sort({ name: 1 });
    res.status(200).json(students);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PUT /api/attendance/sessions/:id/records   (TAs only, their own sessions)
// body: { student, status }   status: "Present" or "Absent"
// Records one student's attendance. Works on open and closed sessions, so a TA can correct it.
export const handleRecordAttendance = async (req, res) => {
  try {
    const { student, status } = req.body;
    if (!['Present', 'Absent'].includes(status)) {
      return res.status(400).json({ message: 'Status must be Present or Absent' });
    }

    const session = await getSessionById(req.params.id);
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }
    if (String(session.ta) !== String(req.user._id)) {
      return res.status(403).json({ message: 'This is not your session' });
    }

    // The student must exist
    const found = await User.exists({ _id: student, role: 'student' });
    if (!found) {
      return res.status(400).json({ message: 'Student not found' });
    }

    const record = await setAttendance(session._id, student, status);
    res.status(200).json(record);
  } catch (err) {
    // A student id that is not a valid id
    if (err.name === 'CastError') {
      return res.status(400).json({ message: 'Student not found' });
    }
    res.status(500).json({ message: err.message });
  }
};

// GET /api/attendance/my   (students only)
// The student's own records, and a summary per course with an absence warning
export const handleGetMyAttendance = async (req, res) => {
  try {
    const records = await getAttendanceByStudent(req.user._id);

    // One summary per course and group the TA recorded the student in
    const summary = {};
    for (const record of records) {
      const key = `${record.session.courseName}|${record.session.group}`;
      if (!summary[key]) {
        summary[key] = {
          courseName: record.session.courseName,
          group: record.session.group,
          attended: 0,
          missed: 0,
          warning: false,
        };
      }
      // The TA records every student as Present or Absent: Absent is a missed session
      if (record.status === 'Present') summary[key].attended += 1;
      else summary[key].missed += 1;
    }

    for (const item of Object.values(summary)) {
      item.warning = item.missed >= ABSENCE_LIMIT;
    }

    res.status(200).json({ records, summary: Object.values(summary) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};