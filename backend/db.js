import mongoose from 'mongoose';

// Connects to MongoDB Atlas using MONGODB_URI from .env
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB Atlas successfully!');
  } catch (err) {
    console.error('MongoDB connection error:', err.message);
  }
};

export default connectDB;
