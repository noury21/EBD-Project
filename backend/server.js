import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import connectDB from './db.js';
import authRoutes from './routes/authRoutes.js';
import gradeRoutes from './routes/gradeRoutes.js';
import listingRoutes from './routes/listingRoutes.js';
import academicRequestRoutes from './routes/academicRequestRoutes.js';
import attendanceRoutes from './routes/attendanceRoutes.js';

const app = express();

app.use(cors());         // allow the React app (port 5173) to call the API
app.use(express.json()); // read JSON request bodies into req.body

// Milestone 1 check
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

// Use case 1: login (accounts are issued, not self-registered)
app.use('/api/auth', authRoutes);

// Use case 2: enter and check grades
app.use('/api/grades', gradeRoutes);
// Use case 5: sell items on the marketplace
app.use('/api/listings', listingRoutes);

// Use case 4: submit and manage exam requests
app.use('/api/academic-requests', academicRequestRoutes);

// Use case 3: mark and show attendance
app.use('/api/attendance', attendanceRoutes);

if (process.env.MONGODB_URI) {
  connectDB();
}

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});
