require('dotenv').config();
const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const { requireTeacherAuth } = require('./middleware/requireTeacherAuth');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

const { AUDIO_DIR } = require('./services/speechService');
app.use('/audio', express.static(AUDIO_DIR));

// Public health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'suara-saya-authentication' });
});

// Teacher authentication routes
app.use('/api/auth', authRoutes);
app.use('/api/speech', require('./routes/friendlySpeech'));
app.use('/api/activities', require('./routes/activityRoutes'));
app.use('/api/students', require('./routes/studentRoutes'));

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
  app.get('/sw.js', (req, res) => {
    res.set('Cache-Control', 'no-cache').sendFile(path.join(dist, 'sw.js'));
  });
  app.use(express.static(dist, { index: 'index.html', maxAge: 0 }));
  app.get('/{*path}', (req, res) => {
    if (!req.accepts('html')) return res.sendStatus(404);
    res.sendFile(path.join(dist, 'index.html'));
  });
}

const host = localBoard ? '127.0.0.1' : undefined;
const server = app.listen(PORT, host);
server.once('error', error => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use. This copy of Suara Saya did not start.`);
    console.error('Stop the previous Suara Saya server in its own terminal, then run node start.cjs again.');
  } else {
    console.error('Suara Saya could not start:', error.message);
  }
  process.exitCode = 1;
});
server.once('listening', () => {
  const origin = `http://${host || 'localhost'}:${PORT}`;
  console.log(`Suara Saya backend running on ${origin}`);
  if (localBoard) console.log(`Teacher sign-up: ${origin}/teacher/signup`);
});
