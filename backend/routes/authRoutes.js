const express = require('express');
const crypto = require('crypto');
const { rateLimit } = require('express-rate-limit');
const {
  registerTeacher,
  issueRecoveryCode,
  updateProfile,
  resetTeacherPin,
  verifyTeacherPin,
} = require('../services/userManagement');
const{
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
  message: {message: 'Too many attempts. Please try again later.'},
});

// Recovery remains separate from open sign-up.
function validResetCode(code){
  const expected = process.env.PIN_RESET_CODE;
  if (!expected || typeof code !== 'string') return false;
  const a = crypto.createHash('sha256').update(code).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

function sendError(res, err, label) {
  if (err.status) return res.status(err.status).json({ message: err.message });
  console.error(label, err);
  return res.status(500).json({ message: 'Server error. Please try again.' });
}

router.post('/register', codeLimiter, async (req, res) => {
  const { teacherName, teacherPin, email, school } = req.body || {};
  try {
    const teacher = await registerTeacher(teacherName, teacherPin, email, school);
    return res.status(201).json({ message: 'Account created.', teacher });
  } catch (err) {
    return sendError(res, err, 'Register error:');
  }
});

router.patch('/profile', requireTeacherAuth, async (req, res) => {
  const { email, school } = req.body || {};
  try {
    return res.json(await updateProfile(req.teacher.teacherId, email, school));
  } catch (err) {
    return sendError(res, err, 'Profile update failed:');
  }
});

router.post('/recovery-code', requireTeacherAuth, codeLimiter, async (req, res) => {
  try {
    const code = await issueRecoveryCode(req.teacher, req.body?.pin);
    return res.set('Cache-Control','no-store').json({code});
  } catch (err) {
    return sendError(res, err, 'Recovery setup failed:');
  }
});

router.post('/reset-pin', codeLimiter, async (req, res) => {
  const { teacherName, newPin, resetCode } = req.body || {};
  if (typeof resetCode !== 'string' || !resetCode.trim() || resetCode.length > 256) {
    return res.status(400).json({ message: 'Enter a recovery code.' });
  }
  try {
    await resetTeacherPin(teacherName, newPin, resetCode, validResetCode(resetCode));
    return res.status(200).json({ message: 'PIN has been reset.' });
  } catch (err) {
    return sendError(res, err, 'Reset error:');
  }
});

// POST /api/auth/verify-pin -> username or email + PIN login, returns a token
router.post('/verify-pin', async (req, res) => {
  try {
    const { teacherName, teacherPin } = req.body;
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
      uploadToken: createTeacherToken(result.teacher, 'upload'),
      teacher: result.teacher,
    });
  } catch (err) {
    console.error('PIN verification error:', err);
    return res.status(500).json({
      authenticated: false,
      message: 'Internal server error during login.',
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