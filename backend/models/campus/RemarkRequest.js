import mongoose from 'mongoose';
import { requestFields } from './requestFields.js';

// A student asks the lecturer to remark one of their grades.
// The course and grade are copied so the request still reads well if the grade changes.
const remarkRequestSchema = new mongoose.Schema({
  ...requestFields(mongoose),
  grade: { type: mongoose.Schema.Types.ObjectId, ref: 'Grade', required: true },
  lecturer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  courseName: { type: String, required: true },
  semester: { type: String, required: true },
  gradeShown: { type: String, required: true }, // e.g. "41 / 60"
  reason: { type: String, required: true, trim: true, maxlength: 1000 },
}, { timestamps: true });

export default mongoose.model('RemarkRequest', remarkRequestSchema);
