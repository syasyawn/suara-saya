/**
 * Teacher account management, PIN hashing, lockout & recovery service
 * (Member 2 — User Authentication & Access Control).
 */
const crypto = require('node:crypto');
const bcrypt = require('bcrypt');
const pool = require('../db');

const SALT_ROUNDS = 10;
const MAX_PIN_ATTEMPTS = Number(process.env.MAX_PIN_ATTEMPTS || 3);
const LOCKOUT_SECONDS = Number(process.env.LOCKOUT_SECONDS || 60);

// Keeps response time similar when the username does not exist
const DUMMY_HASH = bcrypt.hashSync('0000', SALT_ROUNDS);

function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function cleanName(teacherName) {
  const name = String(teacherName || '').trim();
  if (name.length < 3 || name.length > 30) {
    throw httpError(400, 'Username must be 3 to 30 characters.');
  }
  return name;
}

function checkPin(plainPin) {
  if (!/^\d{4,6}$/.test(String(plainPin || ''))) {
    throw httpError(400, 'PIN must be 4 to 6 digits.');
  }
}

async function cleanProfile(email, school) {
  const address = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const schoolName = typeof school === 'string' ? school.trim() : '';
  if (address.length > 254 || !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(address)) {
    throw httpError(400, 'Enter a valid email address.');
  }
  if (!schoolName || schoolName.length > 140) {
    throw httpError(400, 'Enter your school or centre name (up to 140 characters).');
  }
  // Older accounts could use email-shaped usernames.
  const existing = await pool.query('SELECT 1 FROM teachers WHERE lower(teacher_name) = lower($1)', [address]);
  if (existing.rowCount) throw httpError(409, 'That email is already in use.');
  return [address, schoolName];
}

function profileError(err) {
  if (err.code !== '23505') throw err;
  throw httpError(
    409,
    err.constraint === 'teachers_email_unique'
      ? 'That email is already in use.'
      : 'That username is already taken.'
  );
}

async function registerTeacher(teacherName, plainPin, email, school) {
  const name = cleanName(typeof teacherName === 'string' ? teacherName : '');
  if (name.includes('@')) throw httpError(400, 'Choose a username without @.');
  checkPin(plainPin);
  const [address, schoolName] = await cleanProfile(email, school);
  const pinHash = await bcrypt.hash(String(plainPin), SALT_ROUNDS);
  try {
    const result = await pool.query(
      `INSERT INTO teachers (teacher_name, pin_hash, email, school)
       VALUES ($1, $2, $3, $4) RETURNING teacher_id, teacher_name`,
      [name, pinHash, address, schoolName]
    );
    return result.rows[0];
  } catch (err) {
    profileError(err);
  }
}

async function updateProfile(teacherId, email, school) {
  const [address, schoolName] = await cleanProfile(email, school);
  try {
    const result = await pool.query(
      'UPDATE teachers SET email=$2, school=$3 WHERE teacher_id=$1 RETURNING email, school',
      [teacherId, address, schoolName]
    );
    if (!result.rowCount) throw httpError(404, 'Teacher account unavailable.');
    return result.rows[0];
  } catch (err) {
    profileError(err);
  }
}

// Existing long codes remain valid until used or replaced.
function recoveryHash(code, teacherId) {
  if (/^\d{8}$/.test(code)) {
    return crypto
      .createHmac('sha256', process.env.AUTH_TOKEN_SECRET)
      .update('pin-recovery:' + teacherId + ':' + code)
      .digest('hex');
  }
  if (/^[A-F0-9]{32}$/.test(code)) {
    return crypto.createHash('sha256').update(code).digest('hex');
  }
  return null;
}

// Re-check the current PIN before replacing the only saved recovery code.
async function issueRecoveryCode(session, pin) {
  checkPin(pin);
  const result = await verifyTeacherPin(session.teacherName, pin);
  if (!result.ok) throw httpError(result.status === 423 ? 423 : 400, result.message);
  const raw = String(crypto.randomInt(100000000)).padStart(8, '0');
  const saved = await pool.query(
    'UPDATE teachers SET recovery_hash=$1, recovery_failures=0 WHERE teacher_id=$2 AND session_version=$3',
    [recoveryHash(raw, session.teacherId), session.teacherId, session.version ?? 0]
  );
  if (!saved.rowCount) throw httpError(401, 'Sign in again.');
  return raw.match(/.{4}/g).join('-');
}

// Serialize retries. Five mistakes invalidate the code without locking normal login.
async function resetTeacherPin(teacherName, newPin, code, admin) {
  const name = typeof teacherName === 'string' ? teacherName.trim() : '';
  if (!name || name.length > 254) throw httpError(400, 'Enter your email or username.');
  checkPin(newPin);
  const pinHash = await bcrypt.hash(String(newPin), SALT_ROUNDS);
  const db = await pool.connect();
  let accepted = false;
  try {
    await db.query('BEGIN');
    const { rows: [teacher] } = await db.query(
      `SELECT teacher_id, recovery_hash FROM teachers
       WHERE lower(teacher_name)=lower($1) OR lower(email)=lower($1)
       ORDER BY (lower(teacher_name)=lower($1)) DESC LIMIT 1 FOR UPDATE`,
      [name]
    );
    if (teacher) {
      const digest = recoveryHash(code.replace(/[\s-]/g, '').toUpperCase(), teacher.teacher_id);
      const savedHash = teacher.recovery_hash;
      const digestMatches =
        digest &&
        savedHash &&
        digest.length === savedHash.length &&
        crypto.timingSafeEqual(Buffer.from(digest), Buffer.from(savedHash));
      if (admin === true || digestMatches) {
        await db.query(
          `UPDATE teachers SET pin_hash=$1, failed_attempts=0, locked_until=NULL, recovery_hash=NULL,
           recovery_failures=0, session_version=session_version+1 WHERE teacher_id=$2`,
          [pinHash, teacher.teacher_id]
        );
        accepted = true;
      } else if (teacher.recovery_hash) {
        await db.query(
          `UPDATE teachers SET recovery_failures=recovery_failures+1,
           recovery_hash=CASE WHEN recovery_failures>=4 THEN NULL ELSE recovery_hash END WHERE teacher_id=$1`,
          [teacher.teacher_id]
        );
      }
    }
    await db.query('COMMIT');
  } catch (error) {
    await db.query('ROLLBACK');
    throw error;
  } finally {
    db.release();
  }
  if (!accepted) throw httpError(403, 'Check your email or username and recovery code.');
}

/** Verifies username or email and PIN, with a temporary lockout per account */
async function verifyTeacherPin(teacherName, plainPin) {
  const name = String(teacherName || '').trim();
  const pin = String(plainPin || '');

  const result = await pool.query(
    `SELECT teacher_id, teacher_name, email, school, history_key, session_version, pin_hash, failed_attempts, locked_until
     FROM teachers
     WHERE lower(teacher_name) = lower($1) OR lower(email) = lower($1)
     ORDER BY (lower(teacher_name) = lower($1)) DESC LIMIT 1`,
    [name]
  );

  if (result.rows.length === 0) {
    await bcrypt.compare(pin, DUMMY_HASH);
    return { ok: false, status: 401, message: 'Invalid sign-in details.' };
  }

  const teacher = result.rows[0];
  const now = new Date();

  if (teacher.locked_until && new Date(teacher.locked_until) > now) {
    const remainingSeconds = Math.ceil(
      (new Date(teacher.locked_until).getTime() - now.getTime()) / 1000
    );
    return {
      ok: false,
      status: 423,
      message: `Too many failed attempts. Try again in ${remainingSeconds}s.`,
      remainingSeconds,
    };
  }

  const isMatch = await bcrypt.compare(pin, teacher.pin_hash);

  if (!isMatch) {
    const nextAttempts = teacher.failed_attempts + 1;

    if (nextAttempts >= MAX_PIN_ATTEMPTS) {
      const lockedUntil = new Date(now.getTime() + LOCKOUT_SECONDS * 1000);
      await pool.query(
        `UPDATE teachers SET failed_attempts = 0, locked_until = $1 WHERE teacher_id = $2`,
        [lockedUntil, teacher.teacher_id]
      );
      return {
        ok: false,
        status: 423,
        message: `Account locked for ${LOCKOUT_SECONDS}s due to repeated invalid PINs.`,
        remainingSeconds: LOCKOUT_SECONDS,
      };
    }

    await pool.query(
      `UPDATE teachers SET failed_attempts = $1, locked_until = NULL WHERE teacher_id = $2`,
      [nextAttempts, teacher.teacher_id]
    );
    const attemptsLeft = MAX_PIN_ATTEMPTS - nextAttempts;
    return {
      ok: false,
      status: 401,
      message: `Invalid sign-in details. ${attemptsLeft} attempt(s) remaining.`,
      attemptsLeft,
    };
  }

  await pool.query(
    `UPDATE teachers SET failed_attempts = 0, locked_until = NULL WHERE teacher_id = $1`,
    [teacher.teacher_id]
  );

  return {
    ok: true,
    status: 200,
    teacher: {
      version: teacher.session_version,
      teacherId: teacher.teacher_id,
      owner: teacher.history_key,
      teacherName: teacher.teacher_name,
      email: teacher.email,
      school: teacher.school,
    },
  };
}

module.exports = { issueRecoveryCode, registerTeacher, updateProfile, resetTeacherPin, verifyTeacherPin };