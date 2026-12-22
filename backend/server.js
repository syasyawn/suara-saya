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

// Only shared board content is public. Student and activity data stay separate.
app.get('/api/icons', async (req, res) => {
  const result = await require('./db').query(
    'SELECT id, name, category, phrase, image, emoji FROM picture_icons ORDER BY id'
  );
  res.set('Cache-Control', 'no-store').json(result.rows);
});

// Sample protected teacher route
app.get('/api/teacher/dashboard-data', requireTeacherAuth, (req, res) => {
  res.json({
    message: `Welcome, ${req.teacher.teacherName}`,
    teacher: req.teacher,
  });
});

// The local launcher serves the production board and its API on one origin.
const localBoard = process.env.SUARA_LOCAL_BOARD === '1';
if (localBoard) {
  const path = require('node:path');
  const dist = path.resolve(__dirname, '../frontend/dist');
  app.use('/api', (req, res) => res.sendStatus(404));
  app.use(express.static(dist, { index: 'index.html', maxAge: 0 }));
  app.get('/{*path}', (req, res) => {
    if (!req.accepts('html')) return res.sendStatus(404);
    res.sendFile(path.join(dist, 'index.html'));
  });
}

app.listen(PORT, localBoard ? '127.0.0.1' : undefined, () => {
  console.log(`Suara Saya backend running on http://${localBoard ? '127.0.0.1' : 'localhost'}:${PORT}`);
});