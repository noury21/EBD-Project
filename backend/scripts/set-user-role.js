import 'dotenv/config';
import mongoose from 'mongoose';
import User from '../models/User.js';

const [emailArg, roleArg] = process.argv.slice(2);
const email = emailArg?.trim().toLowerCase();
const role = roleArg?.trim().toLowerCase();

if (!email || !role) {
  console.error('Usage: npm run set-role -- <email> <student|ta|lecturer|admin>');
  process.exit(1);
}

if (!['student', 'ta', 'lecturer', 'admin'].includes(role)) {
  console.error('Role must be student, ta, lecturer, or admin');
  process.exit(1);
}

if (!process.env.MONGODB_URI) {
  console.error('MONGODB_URI is missing from backend/.env');
  process.exit(1);
}

try {
  await mongoose.connect(process.env.MONGODB_URI);
  const user = await User.findOneAndUpdate(
    { email },
    { $set: { role } },
    { returnDocument: 'after' }
  ).select('name email role');

  if (!user) {
    console.error(`No user found with email ${email}`);
  } else {
    console.log(`Updated ${user.email} to role ${user.role}`);
  }
} finally {
  await mongoose.disconnect();
}
