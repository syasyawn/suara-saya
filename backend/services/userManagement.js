const bcrypt = require('bcrypt');
const { Pool } = require('pg');

// Create a connection pool using DATABASE_URL from backend/.env
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Cost factor for bcrypt hashing (higher = slower, more secure)
const SALT_ROUNDS = 10;
// Maximum wrong PIN tries before temporary account lockout
const MAX_PIN_ATTEMPTS = Number(process.env.MAX_PIN_ATTEMPTS || 3);
// Lockout duration in seconds after reaching MAX_PIN_ATTEMPTS
const LOCKOUT_SECONDS = Number(process.env.LOCKOUT_SECONDS || 60);

/**
 * Inserts a new teacher PIN or updates an existing teacher's hashed PIN,
 * resetting any prior failed attempts and lockouts.
 */
async function createOrUpdateTeacher(teacherName, plainPin) {
  // Enforce a 4-to-6 digit numeric PIN format
  if (!/^\d{4,6}$/.test(plainPin)) {
    throw new Error('PIN must be 4 to 6 digits.');
  }

  // Hash the PIN with a unique salt so raw PINs are never stored
  const pinHash = await bcrypt.hash(plainPin, SALT_ROUNDS);

  // Check if a teacher row with this name already exists
  const existing = await pool.query(
    'SELECT teacher_id FROM teachers WHERE teacher_name = $1 LIMIT 1',
    [teacherName]
  );

  if (existing.rows.length > 0) {
    // Update existing teacher record and clear lockout state
    const updated = await pool.query(
      `UPDATE teachers
       SET pin_hash = $1, failed_attempts = 0, locked_until = NULL
       WHERE teacher_id = $2
       RETURNING teacher_id, teacher_name`,
      [pinHash, existing.rows[0].teacher_id]
    );
    return updated.rows[0];
  }

  // Insert a new teacher record
  const inserted = await pool.query(
    `INSERT INTO teachers (teacher_name, pin_hash)
     VALUES ($1, $2)
     RETURNING teacher_id, teacher_name`,
    [teacherName, pinHash]
  );
  return inserted.rows[0];
}

/**
 * Verifies a teacher PIN against the stored bcrypt hash, enforcing
 * temporary lockouts after repeated failed attempts.
 */
async function verifyTeacherPin(plainPin) {
  // Load the teacher record (adjust query if supporting multiple teacher logins by name/ID)
  const result = await pool.query(
    `SELECT teacher_id, teacher_name, pin_hash, failed_attempts, locked_until
     FROM teachers
     ORDER BY teacher_id ASC
     LIMIT 1`
  );

  if (result.rows.length === 0) {
    return { ok: false, status: 404, message: 'No teacher account configured.' };
  }

  const teacher = result.rows[0];
  const now = new Date();

  // Reject login attempts while a temporary lockout is still active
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

  // Compare submitted PIN against the stored bcrypt hash
  const isMatch = await bcrypt.compare(String(plainPin || ''), teacher.pin_hash);

  if (!isMatch) {
    const nextAttempts = teacher.failed_attempts + 1;

    // Lock the account once the maximum failed attempt threshold is reached
    if (nextAttempts >= MAX_PIN_ATTEMPTS) {
      const lockedUntil = new Date(now.getTime() + LOCKOUT_SECONDS * 1000);
      await pool.query(
        `UPDATE teachers
         SET failed_attempts = 0, locked_until = $1
         WHERE teacher_id = $2`,
        [lockedUntil, teacher.teacher_id]
      );
      return {
        ok: false,
        status: 423,
        message: `Account locked for ${LOCKOUT_SECONDS}s due to repeated invalid PINs.`,
        remainingSeconds: LOCKOUT_SECONDS,
      };
    }

    // Otherwise increment failed_attempts and return remaining tries
    await pool.query(
      `UPDATE teachers
       SET failed_attempts = $1, locked_until = NULL
       WHERE teacher_id = $2`,
      [nextAttempts, teacher.teacher_id]
    );

    const attemptsLeft = MAX_PIN_ATTEMPTS - nextAttempts;
    return {
      ok: false,
      status: 401,
      message: `Invalid PIN. ${attemptsLeft} attempt(s) remaining.`,
      attemptsLeft,
    };
  }

  // Reset failed attempt counter and clear any expired lockout on successful login
  await pool.query(
    `UPDATE teachers
     SET failed_attempts = 0, locked_until = NULL
     WHERE teacher_id = $1`,
    [teacher.teacher_id]
  );

  return {
    ok: true,
    status: 200,
    teacher: {
      teacherId: teacher.teacher_id,
      teacherName: teacher.teacher_name,
    },
  };
}

module.exports = {
  createOrUpdateTeacher,
  verifyTeacherPin,
};