import mongoose from 'mongoose';

// A multiple-choice online assessment made by a lecturer
const assessmentSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  courseName: { type: String, required: true, trim: true, maxlength: 100 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  questions: [{
    text: { type: String, required: true, trim: true, maxlength: 500 },
    options: [{ type: String, required: true, trim: true, maxlength: 200 }],
    correctIndex: { type: Number, required: true, min: 0 },
  }],
  isOpen: { type: Boolean, default: false }, // students can only take it while it is open
}, { timestamps: true });

// One student's single attempt, marked by the server
const assessmentAttemptSchema = new mongoose.Schema({
  assessment: { type: mongoose.Schema.Types.ObjectId, ref: 'Assessment', required: true },
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  answers: [{ type: Number }],
  score: { type: Number, required: true },
  total: { type: Number, required: true },
}, { timestamps: true });
assessmentAttemptSchema.index({ assessment: 1, student: 1 }, { unique: true });

export const Assessment = mongoose.model('Assessment', assessmentSchema);
export const AssessmentAttempt = mongoose.model('AssessmentAttempt', assessmentAttemptSchema);
