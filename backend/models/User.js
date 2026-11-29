import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true }, // stored hashed with bcrypt, never as plain text
  role: { type: String, enum: ['student', 'ta', 'lecturer'], default: 'student' },
}, { timestamps: true });

const User = mongoose.model('User', userSchema);

export default User;
