import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true }, // stored hashed with bcrypt, never as plain text
  role: { type: String, enum: ['student', 'ta', 'lecturer'], default: 'student' },
  // The courses (and groups) a lecturer or TA teaches: lecturers grade only these,
  // TAs take attendance only in these
  assignments: [{ courseName: { type: String, required: true }, group: { type: String, required: true } }],
}, { timestamps: true });

const User = mongoose.model('User', userSchema);

export default User;
