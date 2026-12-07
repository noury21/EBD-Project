import 'dotenv/config';
import mongoose from 'mongoose';
import { ROLES, createAccount } from './userAccounts.js';

// Usage: npm run create-user -- <email> <student|ta|lecturer|admin> "<full name>"
const [emailArg, roleArg, ...nameParts] = process.argv.slice(2);
const email = emailArg?.trim().toLowerCase();
const role = roleArg?.trim().toLowerCase();
const name = nameParts.join(' ').trim();

if (!email || !role || !name) {
  console.error('Usage: npm run create-user -- <email> <student|ta|lecturer|admin> "<full name>"');
  process.exit(1);
}
if (!ROLES.includes(role)) {
  console.error('Role must be student, ta, lecturer, or admin');
  process.exit(1);
}
if (!process.env.MONGODB_URI) {
  console.error('MONGODB_URI is missing from backend/.env');
  process.exit(1);
}

try {
  await mongoose.connect(process.env.MONGODB_URI);
  const password = await createAccount({ name, email, role });

  if (!password) {
    console.error(`A user with email ${email} already exists`);
    process.exitCode = 1;
  } else {
    console.log(`Created ${role} ${name}`);
    console.log(`  email:    ${email}`);
    console.log(`  password: ${password}`);
    console.log('Give these to the user. The password is not stored anywhere in plain text.');
  }
} finally {
  await mongoose.disconnect();
}
