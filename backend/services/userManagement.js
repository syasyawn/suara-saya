const bcrypt = require('bcrypt');
const { Pool } = require('pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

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

/** Creates a new teacher account with a hashed PIN */
async function registerTeacher(teacherName, plainPin) {
  const name = cleanName(teacherName);
  checkPin(plainPin);
  const pinHash = await bcrypt.hash(String(plainPin), SALT_ROUNDS);
  try {
    const result = await pool.query(
      `INSERT INTO teachers (teacher_name, pin_hash)
       VALUES ($1, $2)
       RETURNING teacher_id, teacher_name`,
      [name, pinHash]
    );
    return result.rows[0];
  } catch (err) {
    if (err.code === '23505') throw httpError(409, 'That username is already taken.');
    throw err;
  }
}

/** Sets a new PIN for an existing teacher and clears any lockout */
async function resetTeacherPin(teacherName, newPin) {
  const name = cleanName(teacherName);
  checkPin(newPin);
  const pinHash = await bcrypt.hash(String(newPin), SALT_ROUNDS);
  const result = await pool.query(
    `UPDATE teachers
     SET pin_hash = $1, failed_attempts = 0, locked_until = NULL
     WHERE lower(teacher_name) = lower($2)
     RETURNING teacher_id, teacher_name`,
    [pinHash, name]
  );
  if (result.rows.length === 0) {
    throw httpError(404, 'No teacher found with that username.');
  }
  return result.rows[0];
}

/** Verifies username + PIN, with a temporary lockout per account */
async function verifyTeacherPin(teacherName, plainPin) {
  const name = String(teacherName || '').trim();
  const pin = String(plainPin || '');

  const result = await pool.query(
    `SELECT teacher_id, teacher_name, pin_hash, failed_attempts, locked_until
     FROM teachers
     WHERE lower(teacher_name) = lower($1)
     LIMIT 1`,
    [name]
  );

  if (result.rows.length === 0) {
    await bcrypt.compare(pin, DUMMY_HASH);
    return { ok: false, status: 401, message: 'Invalid username or PIN.' };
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
      message: `Invalid username or PIN. ${attemptsLeft} attempt(s) remaining.`,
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
    teacher: { teacherId: teacher.teacher_id, teacherName: teacher.teacher_name },
  };
}

module.exports = { registerTeacher, resetTeacherPin, verifyTeacherPin };