require('dotenv').config();
const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const { requireTeacherAuth } = require('./middleware/requireTeacherAuth');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

// Public health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'suara-saya-authentication' });
});

// Teacher authentication routes
app.use('/api/auth', authRoutes);
app.use('/api/activities', require('./routes/activityRoutes'));

// Sample protected teacher route
app.get('/api/teacher/dashboard-data', requireTeacherAuth, (req, res) => {
  res.json({
    message: `Welcome, ${req.teacher.teacherName}`,
    teacher: req.teacher,
  });
});

app.listen(PORT, () => {
  console.log(`Suara Saya backend running on http://localhost:${PORT}`);
});