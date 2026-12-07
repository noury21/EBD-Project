import mongoose from 'mongoose';

const rating = { type: Number, required: true, min: 1, max: 5 };

// A student's evaluation of a course. Staff only ever see averages and comments, never who wrote them.
const courseEvaluationSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  courseName: { type: String, required: true, trim: true, maxlength: 100 },
  semester: { type: String, required: true, trim: true, maxlength: 40 },
  instructor: { type: String, trim: true, maxlength: 100, default: '' },
  ratings: {
    content: rating,
    teaching: rating,
    organisation: rating,
    workload: rating,
  },
  comment: { type: String, trim: true, maxlength: 1500, default: '' },
}, { timestamps: true });
courseEvaluationSchema.index({ student: 1, courseName: 1, semester: 1 }, { unique: true });

export default mongoose.model('CourseEvaluation', courseEvaluationSchema);
