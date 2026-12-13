const express = require('express');
const {
  createOrUpdateTeacher,
  verifyTeacherPin,
} = require('../services/userManagement');
const {
  createTeacherToken,
  requireTeacherAuth,
} = require('../middleware/requireTeacherAuth');

const router = express.Router();

// POST /api/auth/seed-teacher -> creates a new teacher account or updates an existing one in PostgreSQL
router.post('/seed-teacher', async (req, res) => {
  // Only allow setup if the correct key from .env is provided
  const setupKey = process.env.SETUP_KEY;
  if (!setupKey || req.headers['x-setup-key'] !== setupKey) {
    return res.status(403).json({ message: 'Forbidden.' });
  }
  
  try {
    const { teacherName = 'Teacher Admin', teacherPin } = req.body;
    const teacher = await createOrUpdateTeacher(teacherName, String(teacherPin || ''));
    return res.status(201).json({
      message: 'Teacher PIN configured successfully.',
      teacher,
    });
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }
});

// POST /api/auth/verify-pin -> verifies teacherPin, enforces lockout rules, and returns a token
router.post('/verify-pin', async (req, res) => {
  try {
    const { teacherPin } = req.body;
    const result = await verifyTeacherPin(teacherPin);
    if (!result.ok) {
      return res.status(result.status).json({
        authenticated: false,
        message: result.message,
        attemptsLeft: result.attemptsLeft,
        remainingSeconds: result.remainingSeconds,
      });
    }

    const token = createTeacherToken(result.teacher);
    return res.status(200).json({
      authenticated: true,
      token,
      teacher: result.teacher,
    });
  } catch (err) {
    console.error('PIN verification error:', err);
    return res.status(500).json({
      authenticated: false,
      message: 'Internal server error during PIN verification.',
    });
  }
});

// GET /api/auth/session -> confirms an existing token is still valid
router.get('/session', requireTeacherAuth, (req, res) => {
  return res.status(200).json({
    authenticated: true,
    teacher: req.teacher,
  });
});

module.exports = router;
