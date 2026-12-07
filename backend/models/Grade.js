import mongoose from 'mongoose';

// What a grade is for. Grades added before types existed have none.
export const GRADE_TYPES = ['Quiz', 'Assignment', 'Project', 'Lab test', 'Midterm', 'Final'];

const gradeSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  lecturer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, // the lecturer who graded
  courseName: { type: String, required: true },
  semester: { type: String, required: true },
  type: { type: String, enum: GRADE_TYPES },
  title: { type: String, trim: true, maxlength: 60, default: '' }, // for example Quiz 2
  gradeValue: { type: Number, required: true },
  maxGrade: { type: Number, default: 100 }
}, { timestamps: true });

const Grade = mongoose.model('Grade', gradeSchema);

export default Grade;

// Replace the student and lecturer ids with their name and email
const WHO = [
  { path: 'student', select: 'name email' },
  { path: 'lecturer', select: 'name email' },
];

// The functions below are the only code that touches the grades collection.

export const getGradesByStudent = (studentId) => {
  return Grade.find({ student: studentId }).populate(WHO);
};

export const getGradesByLecturer = (lecturerId) => {
  return Grade.find({ lecturer: lecturerId }).populate(WHO);
};

export const getGradeById = (id) => {
  // "abc" can never be an _id: not found
  if (!mongoose.isValidObjectId(id)) return null;
  return Grade.findById(id);
};

export const addGrade = async (data) => {
  const grade = await Grade.create(data);
  return grade.populate(WHO);
};

export const updateGrade = (id, data) => {
  // new: true sends back the grade after the update
  return Grade.findByIdAndUpdate(id, data, { new: true }).populate(WHO);
};

export const removeGrade = (id) => {
  return Grade.findByIdAndDelete(id);
};
