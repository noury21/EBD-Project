import mongoose from 'mongoose';
import { requestFields } from './requestFields.js';

export const FINANCIAL_KINDS = ['Installment plan', 'Refund', 'Scholarship', 'Fee waiver', 'Other'];

// A student's request to the finance office
const financialRequestSchema = new mongoose.Schema({
  ...requestFields(mongoose),
  kind: { type: String, enum: FINANCIAL_KINDS, required: true },
  amount: { type: Number, required: true, min: 0 }, // EGP
  reason: { type: String, required: true, trim: true, maxlength: 1500 },
}, { timestamps: true });

export default mongoose.model('FinancialRequest', financialRequestSchema);
