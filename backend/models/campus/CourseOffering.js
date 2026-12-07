import mongoose from 'mongoose';

// A summer course or a language course that students can register for
const courseOfferingSchema = new mongoose.Schema({
  kind: { type: String, enum: ['Summer', 'Language'], required: true },
  code: { type: String, required: true, trim: true, maxlength: 20 },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  term: { type: String, required: true, trim: true, maxlength: 40 },
  schedule: { type: String, required: true, trim: true, maxlength: 200 }, // e.g. "Sun & Tue 10:00-12:00"
  startDate: { type: String, required: true }, // "YYYY-MM-DD"
  fee: { type: Number, required: true, min: 0 },
  capacity: { type: Number, required: true, min: 1 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

const courseRegistrationSchema = new mongoose.Schema({
  offering: { type: mongoose.Schema.Types.ObjectId, ref: 'CourseOffering', required: true },
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['Registered', 'Dropped'], default: 'Registered' },
}, { timestamps: true });
courseRegistrationSchema.index({ offering: 1, student: 1 }, { unique: true });

export const CourseOffering = mongoose.model('CourseOffering', courseOfferingSchema);
export const CourseRegistration = mongoose.model('CourseRegistration', courseRegistrationSchema);
