
const express = require('express');
const crypto = require('crypto');
const rateLimit = require('express-rate-limit');

const {
  registerTeacher,
  resetTeacherPin,
  verifyTeacherPin,
} = require('../services/userManagement');

const {
  createTeacherToken,
  requireTeacherAuth,
} = require('../middleware/requireTeacherAuth');

const router = express.Router();

// Limit repeated account creation and recovery attempts.
const codeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many attempts. Please try again later.' },
});

// Soft IP-level limiter complementing per-account PIN lockout.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { authenticated: false, message: 'Too many login requests. Please try again shortly.' },
});

// Compare the submitted registration code with the one in .env
function validInviteCode(code) {
  const expected = process.env.TEACHER_INVITE_CODE;

  if (!expected || typeof code !== 'string') return false;

  const a = crypto.createHash('sha256').update(code).digest();
  const b = crypto.createHash('sha256').update(expected).digest();

  return crypto.timingSafeEqual(a, b);
}

function sendError(res, err, label) {
  if (err.status) {
    return res.status(err.status).json({ message: err.message });
  }

  console.error(label, err);
  return res.status(500).json({
    message: 'Server error. Please try again.',
  });
}

// POST /api/auth/register
router.post('/register', codeLimiter, async (req, res) => {
  const { teacherName, teacherPin, inviteCode } = req.body;

  if (!validInviteCode(inviteCode)) {
    return res.status(403).json({
      message: 'Invalid registration code.',
    });
  }

  try {
    const teacher = await registerTeacher(teacherName, teacherPin);

    return res.status(201).json({
      message: 'Account created.',
      teacher,
    });
  } catch (err) {
    return sendError(res, err, 'Register error:');
  }
});

// POST /api/auth/reset-pin
router.post('/reset-pin', codeLimiter, async (req, res) => {
  const { teacherName, newPin, inviteCode } = req.body;

  if (!validInviteCode(inviteCode)) {
    return res.status(403).json({
      message: 'Invalid registration code.',
    });
  }

  try {
    await resetTeacherPin(teacherName, newPin);

    return res.status(200).json({
      message: 'PIN has been reset.',
    });
  } catch (err) {
    return sendError(res, err, 'Reset error:');
  }
});

// POST /api/auth/verify-pin -> username or email + PIN login, returns a token
router.post('/verify-pin', loginLimiter, async (req, res) => {
  try {
    const { teacherName, teacherPin } = req.body || {};

    if (typeof teacherName !== 'string' || !teacherName.trim() || !teacherPin) {
      return res.status(400).json({
        authenticated: false,
        message: 'Enter your username or email and PIN.',
      });
    }

    const result = await verifyTeacherPin(teacherName, teacherPin);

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

    return res.status(err.status || 500).json({
      authenticated: false,
      message: err.status
        ? err.message
        : 'Internal server error during login.',
    });
  }
});

// GET /api/auth/session
router.get('/session', requireTeacherAuth, (req, res) => {
  return res.status(200).json({
    authenticated: true,
    teacher: req.teacher,
  });
});

module.exports = router;
