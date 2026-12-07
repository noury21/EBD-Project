import 'dotenv/config';
import mongoose from 'mongoose';
import User from '../models/User.js';

// Assigns a course (and group) to a lecturer, so they can grade it, or to a TA,
// so they can take attendance in it.
//   npm run assign-course -- <email> "<course>" [group]
// The group is All (every tutorial group) unless given, for example T3.
// Add --remove at the end to take the course away again.
const [emailArg, courseArg, groupArg = 'All', flag] = process.argv.slice(2);
const email = emailArg?.trim().toLowerCase();
const courseName = courseArg?.trim();
const remove = groupArg === '--remove' || flag === '--remove';
const group = groupArg === '--remove' ? 'All' : groupArg.trim();

if (!email || !courseName) {
  console.error('Usage: npm run assign-course -- <email> "<course>" [group] [--remove]');
  process.exit(1);
}

if (!process.env.MONGODB_URI) {
  console.error('MONGODB_URI is missing from backend/.env');
  process.exit(1);
}

try {
  await mongoose.connect(process.env.MONGODB_URI);
  const user = await User.findOne({ email });
  if (!user) {
    console.error(`No user with the email ${email}`);
    process.exitCode = 1;
  } else if (!['lecturer', 'ta'].includes(user.role)) {
    console.error(`${email} is a ${user.role}; only lecturers and TAs are assigned courses`);
    process.exitCode = 1;
  } else {
    const has = user.assignments.some((a) => a.courseName === courseName && a.group === group);
    if (remove) {
      user.assignments = user.assignments.filter((a) => !(a.courseName === courseName && a.group === group));
    } else if (!has) {
      user.assignments.push({ courseName, group });
    }
    await user.save();
    const list = user.assignments.map((a) => `${a.courseName} (${a.group})`).join(', ') || 'none';
    console.log(`${user.name} now teaches: ${list}`);
  }
} finally {
  await mongoose.disconnect();
}
