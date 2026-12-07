import mongoose from 'mongoose';

// A ride a driver offers; other users join as passengers until the seats are full
const carpoolRideSchema = new mongoose.Schema({
  driver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  origin: { type: String, required: true, trim: true, maxlength: 100 },
  destination: { type: String, required: true, trim: true, maxlength: 100 },
  departAt: { type: Date, required: true },
  seats: { type: Number, required: true, min: 1, max: 6 },
  pricePerSeat: { type: Number, required: true, min: 0 },
  meetingPoint: { type: String, required: true, trim: true, maxlength: 150 },
  contact: { type: String, required: true, trim: true, maxlength: 100 },
  notes: { type: String, trim: true, maxlength: 500, default: '' },
  passengers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  status: { type: String, enum: ['Open', 'Cancelled'], default: 'Open' },
}, { timestamps: true });

export default mongoose.model('CarpoolRide', carpoolRideSchema);
