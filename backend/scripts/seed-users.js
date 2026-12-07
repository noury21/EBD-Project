import 'dotenv/config';
import fs from 'node:fs';
import mongoose from 'mongoose';
import User from '../models/User.js';
import { createAccount } from './userAccounts.js';
import ScheduleEntry from '../models/campus/Schedule.js';
import { CourseOffering } from '../models/campus/CourseOffering.js';
import { Event } from '../models/campus/Event.js';

// The courses each test lecturer teaches (to all groups). A lecturer can only grade these.
// A TA teaches some tutorial groups of a course, and only takes attendance in those.
const ALL = 'All';
const LECTURER_ONE_COURSES = ['Research Methodology', 'Auditing Analytics', 'Electronic Business Development', 'FinTech', 'Operation Management', 'AI in Business', 'Database'];
const LECTURER_TWO_COURSES = ['FinTech', 'Operation Management', 'AI in Business'];
const TA_ONE_COURSES = ['Database', 'Auditing Analytics', 'AI in Business', 'Electronic Business Development'];
const TA_TWO_COURSES = ['FinTech', 'Operation Management', 'Research Methodology'];
const teaches = (courses, groups = [ALL]) => courses.flatMap((courseName) => groups.map((group) => ({ courseName, group })));

// Test accounts for development. Running the script again skips emails that already exist.
const TEST_USERS = [
  { name: 'Dr. Test Lecturer', email: 'lecturer1@test.giu.edu', role: 'lecturer', assignments: teaches(LECTURER_ONE_COURSES) },
  { name: 'Dr. Second Lecturer', email: 'lecturer2@test.giu.edu', role: 'lecturer', assignments: teaches(LECTURER_TWO_COURSES) },
  { name: 'Test TA One', email: 'ta1@test.giu.edu', role: 'ta', assignments: teaches(TA_ONE_COURSES, ['T1', 'T2']) },
  { name: 'Test TA Two', email: 'ta2@test.giu.edu', role: 'ta', assignments: teaches(TA_TWO_COURSES, ['T3', 'T4']) },
  { name: 'Student One', email: 'student1@test.giu.edu', role: 'student' },
  { name: 'Student Two', email: 'student2@test.giu.edu', role: 'student' },
  { name: 'Student Three', email: 'student3@test.giu.edu', role: 'student' },
  { name: 'Student Four', email: 'student4@test.giu.edu', role: 'student' },
  { name: 'Student Five', email: 'student5@test.giu.edu', role: 'student' },
  { name: 'Student Six', email: 'student6@test.giu.edu', role: 'student' },
];

// Where the new passwords are saved (ignored by git, see .gitignore)
const OUTPUT_FILE = new URL('../test-users.credentials.txt', import.meta.url);

if (!process.env.MONGODB_URI) {
  console.error('MONGODB_URI is missing from backend/.env');
  process.exit(1);
}

try {
  await mongoose.connect(process.env.MONGODB_URI);

  const created = [];
  for (const user of TEST_USERS) {
    const password = await createAccount(user);
    if (password) {
      created.push({ ...user, password });
    } else {
      console.log(`Skipped ${user.email}: already exists (password unchanged)`);
      // An existing lecturer or TA with no courses yet gets their test courses
      if (user.assignments) {
        const given = await User.updateOne(
          { email: user.email, $or: [{ assignments: { $exists: false } }, { assignments: { $size: 0 } }] },
          { $set: { assignments: user.assignments } }
        );
        if (given.modifiedCount > 0) console.log(`  Assigned ${user.assignments.length} courses and groups to ${user.email}`);
      }
    }
  }

  // There is no admin role any more: remove old admin accounts. What they made
  // (courses, events, schedule entries) moves to the first test lecturer.
  const admins = await User.collection.find({ role: 'admin' }).toArray();
  if (admins.length > 0) {
    const ids = admins.map((a) => a._id);
    const lecturer = await User.findOne({ email: 'lecturer1@test.giu.edu' });
    if (lecturer) {
      for (const Model of [CourseOffering, Event, ScheduleEntry]) {
        await Model.updateMany({ createdBy: { $in: ids } }, { $set: { createdBy: lecturer._id } });
      }
    }
    await User.collection.deleteMany({ _id: { $in: ids } });
    console.log(`Removed ${admins.length} admin account(s): ${admins.map((a) => a.email).join(', ')}`);
  }

  if (created.length > 0) {
    const lines = created.map((u) => `${u.role.padEnd(9)} ${u.email.padEnd(26)} ${u.password}   ${u.name}`);
    const text = `Created ${new Date().toISOString()}\n${lines.join('\n')}\n\n`;
    fs.appendFileSync(OUTPUT_FILE, text);
    console.log(`\nCreated ${created.length} users:\n${lines.join('\n')}`);
    console.log(`\nSaved to backend/test-users.credentials.txt (not committed to git)`);
  }
} finally {
  await mongoose.disconnect();
}
