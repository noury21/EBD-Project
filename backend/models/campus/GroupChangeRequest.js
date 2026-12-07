import mongoose from 'mongoose';
import { requestFields } from './requestFields.js';

// A student asks to move from one tutorial group to another in a course
const groupChangeRequestSchema = new mongoose.Schema({
  ...requestFields(mongoose),
  courseName: { type: String, required: true, trim: true, maxlength: 100 },
  currentGroup: { type: String, required: true, trim: true, maxlength: 20 }, // T1 to T10
  requestedGroup: { type: String, required: true, trim: true, maxlength: 20 },
  reason: { type: String, required: true, trim: true, maxlength: 1000 },
}, { timestamps: true });

export default mongoose.model('GroupChangeRequest', groupChangeRequestSchema);
