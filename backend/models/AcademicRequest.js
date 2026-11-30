import mongoose from 'mongoose';

const academicRequestSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  examDetails: { type: String, required: true, trim: true, maxlength: 200 },
  reason: { type: String, required: true, trim: true, maxlength: 2000 },
  supportingDocumentLink: { type: String, required: true, trim: true, maxlength: 2048 },
  requestType: { type: String, enum: ['Excuse', 'Make-up Registration'], required: true },
  status: { type: String, enum: ['Pending', 'Approved', 'Rejected', 'Withdrawn'], default: 'Pending' },
}, { timestamps: true });

export default mongoose.model('AcademicRequest', academicRequestSchema);
