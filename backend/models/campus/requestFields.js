// Fields every reviewable request has (student asks, staff approves or rejects).
// Spread into a schema: new mongoose.Schema({ ...requestFields(mongoose), ... })
export const requestFields = (mongoose) => ({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  status: { type: String, enum: ['Pending', 'Approved', 'Rejected', 'Cancelled'], default: 'Pending' },
  reviewNote: { type: String, trim: true, maxlength: 1000, default: '' },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reviewedAt: { type: Date },
});
