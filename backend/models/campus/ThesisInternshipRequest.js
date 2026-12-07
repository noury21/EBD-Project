import mongoose from 'mongoose';
import { requestFields } from './requestFields.js';

// A bachelor thesis proposal or an internship registration, reviewed by a lecturer
const thesisInternshipRequestSchema = new mongoose.Schema({
  ...requestFields(mongoose),
  kind: { type: String, enum: ['Thesis', 'Internship'], required: true },
  title: { type: String, required: true, trim: true, maxlength: 200 }, // thesis topic or internship role
  organisation: { type: String, trim: true, maxlength: 120, default: '' }, // company or department
  supervisor: { type: String, required: true, trim: true, maxlength: 100 },
  startDate: { type: String, required: true }, // "YYYY-MM-DD"
  endDate: { type: String, required: true },
  details: { type: String, required: true, trim: true, maxlength: 3000 },
}, { timestamps: true });

export default mongoose.model('ThesisInternshipRequest', thesisInternshipRequestSchema);
