import mongoose from 'mongoose';

// Connects to MongoDB Atlas using MONGODB_URI from .env.
// A failed connection throws, so the server can stop with a clear message.
const connectDB = async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB Atlas successfully!');
};

export default connectDB;
