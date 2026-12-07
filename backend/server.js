import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import connectDB from './db.js';
import authRoutes from './routes/authRoutes.js';
import gradeRoutes from './routes/gradeRoutes.js';
import listingRoutes from './routes/listingRoutes.js';
import academicRequestRoutes from './routes/academicRequestRoutes.js';
import attendanceRoutes from './routes/attendanceRoutes.js';
import { campusRoutes } from './routes/campus/index.js';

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

// Full-product campus services: schedules, food court, exam seats, assessments,
// remarking, evaluations, finance, summer/language courses, thesis and
// internships, events, carpooling
for (const [path, routes] of Object.entries(campusRoutes)) {
  app.use(path, routes);
}

// Stop at once if a setting is missing, instead of failing later on the first login
const missing = ['MONGODB_URI', 'JWT_SECRET'].filter((name) => !process.env[name]);
if (missing.length > 0) {
  console.error(`Missing in backend/.env: ${missing.join(', ')}. Copy backend/.env.example and fill it in.`);
  process.exit(1);
}

// Start taking requests only once the database is connected
try {
  await connectDB();
} catch (err) {
  console.error('Could not connect to MongoDB:', err.message);
  if (err.message.includes('querySrv')) {
    console.error('Your network could not look up the Atlas address. Try another network, or set your DNS to 1.1.1.1 or 8.8.8.8.');
  }
  process.exit(1);
}

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});
