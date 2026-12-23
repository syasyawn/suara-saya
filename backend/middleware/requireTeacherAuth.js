const pool = require('../db');
const crypto = require('crypto');

// Secret used to sign session tokens (must be set in backend/.env)
const TOKEN_SECRET = process.env.AUTH_TOKEN_SECRET;
if (!TOKEN_SECRET) {
  throw new Error('AUTH_TOKEN_SECRET is missing in backend/.env');
}
// Session token lifetime: 2 hours
const TOKEN_TTL_SECONDS = 2 * 60 * 60;

function sign(encoded) {
  return crypto.createHmac('sha256', TOKEN_SECRET).update(encoded).digest('base64url');
}

/** Creates a signed base64url token containing teacher metadata and expiration */
function createTeacherToken(teacher, role = 'teacher') {
  const payload = {
    teacherId: teacher.teacherId,
    teacherName: teacher.teacherName,
    role,
    version: teacher.version ?? 0,
    owner: teacher.owner,
    exp: Date.now() + TOKEN_TTL_SECONDS * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${encoded}.${sign(encoded)}`;
}

/** Verifies the HMAC signature and expiration of a session token */
function verifyTeacherToken(token) {
  if (!token || !token.includes('.')) return null;
  const [encoded, signature] = token.split('.');

  const a = Buffer.from(signature || '');
  const b = Buffer.from(sign(encoded));
  // Reject tampered tokens (constant-time comparison)
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!payload.exp || Date.now() > payload.exp) return null; // expired
    return payload;
  } catch {
    return null;
  }
}

/** Blocks requests without a valid teacher token; attaches teacher to req.teacher */
async function requireSession(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  const session = verifyTeacherToken(token);

  if (!session?.owner || !['teacher', 'upload'].includes(session.role)) {
    return res.status(401).json({
      authenticated: false,
      message: 'Invalid or expired session token. Please log in again.',
    });
  }

  // A PIN reset expires teacher and upload tokens without changing history ownership.
  try {
    const valid = await pool.query(
      'SELECT 1 FROM teachers WHERE teacher_id=$1 AND session_version=$2 AND history_key=$3',
      [session.teacherId, session.version ?? 0, session.owner]
    );
    if (!valid.rowCount) return res.status(401).json({message:'Sign in again to continue.'});
  } catch {
    return res.status(503).json({message:'Cannot check your session right now.'});
  }
  req.teacher = session;
  return next();
}

function requireTeacherAuth(req, res, next) {
  return requireSession(req, res, () => {
    if (req.teacher.role !== 'teacher') return res.sendStatus(403);
    next();
  });
}
module.exports = { createTeacherToken, verifyTeacherToken, requireTeacherAuth, requireSession };