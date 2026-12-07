import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true }, // stored hashed with bcrypt, never as plain text
  role: { type: String, enum: ['student', 'ta', 'lecturer', 'admin'], default: 'student' },
  // The courses (and groups) a lecturer teaches: a lecturer can only grade these courses
  assignments: [{ courseName: { type: String, required: true }, group: { type: String, required: true } }],
}, { timestamps: true });

const User = mongoose.model('User', userSchema);

export default User;
