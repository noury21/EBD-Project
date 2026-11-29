import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import connectDB from './db.js';
import authRoutes from './routes/authRoutes.js';
import gradeRoutes from './routes/gradeRoutes.js';

const app = express();

app.use(cors());         // allow the React app (port 5173) to call the API
app.use(express.json()); // read JSON request bodies into req.body

// Milestone 1 check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

// Use case 1: registration and login
app.use('/auth', authRoutes);

// Use case 2: enter and check grades
app.use('/grades', gradeRoutes);

if (process.env.MONGODB_URI) {
  connectDB();
}

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});
