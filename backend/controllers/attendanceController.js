import {
  createSession,
  getSessionsByTa,
  getSessionById,
  getActiveSessionByCode,
  closeSession,
  getClosedSessions,
} from '../models/AttendanceSession.js';
import {
  addAttendance,
  getAttendanceBySession,
  getAttendanceByStudent,
} from '../models/Attendance.js';

// Letters and numbers the session code is made of (no 0, O, 1, I: easy to mix up)
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

// A student gets a warning when they missed this many sessions or more
const ABSENCE_LIMIT = 3;

// Makes a random 6-character code, for example "K7P2XM"
const makeCode = () => {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
};

// POST /api/attendance/sessions   (TAs only)
// body: { courseName, group }
export const handleOpenSession = async (req, res) => {
  try {
    const { courseName, group } = req.body;

    if (!courseName || !group) {
      return res.status(400).json({ message: 'Course and group are required' });
    }

    // Keep making codes until we find one that no open session is using
    let sessionCode = makeCode();
    while (await getActiveSessionByCode(sessionCode)) {
      sessionCode = makeCode();
    }

    // The TA is the logged-in user, never taken from the body
    const session = await createSession({
      courseName: String(courseName).trim(),
      group: String(group).trim(),
      ta: req.user._id,
      sessionCode,
    });

    res.status(201).json(session);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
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

// POST /api/attendance/mark   (students only)
// body: { sessionCode }
export const handleMarkPresent = async (req, res) => {
  try {
    const code = String(req.body.sessionCode || '').trim().toUpperCase();

    if (!code) {
      return res.status(400).json({ message: 'Session code is required' });
    }

    const session = await getActiveSessionByCode(code);
    if (!session) {
      return res.status(404).json({ message: 'Invalid code, or the session is closed' });
    }

    // The student is the logged-in user, never taken from the body
    await addAttendance({ session: session._id, student: req.user._id });

    res.status(201).json({
      courseName: session.courseName,
      group: session.group,
      status: 'Present',
    });
  } catch (err) {
    // The unique index in the Attendance model rejects a second mark
    if (err.code === 11000) {
      return res.status(409).json({ message: 'You already marked yourself present' });
    }
    res.status(500).json({ message: err.message });
  }
};

// GET /api/attendance/my   (students only)
// The student's own records, and a summary per course with an absence warning
export const handleGetMyAttendance = async (req, res) => {
  try {
    const records = await getAttendanceByStudent(req.user._id);

    // The ids of the sessions this student attended
    const attendedIds = new Set(records.map((r) => String(r.session._id)));

    // One summary per course and group the student has attended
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
      summary[key].attended += 1;
    }

    // Missed = closed sessions of that course and group that the student did not attend
    for (const item of Object.values(summary)) {
      const closed = await getClosedSessions(item.courseName, item.group);
      item.missed = closed.filter((s) => !attendedIds.has(String(s._id))).length;
      item.warning = item.missed >= ABSENCE_LIMIT;
    }

    res.status(200).json({ records, summary: Object.values(summary) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};