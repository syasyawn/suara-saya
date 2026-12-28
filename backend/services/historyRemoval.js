const pool = require('../db')

// A delete and a delayed upload for the same teacher must never pass each other.
// Shared locks let different taps be written concurrently.
async function withHistoryLock(teacher, exclusive, work) {
  const db = await pool.connect()
  try {
    await db.query('BEGIN')
    await db.query('SELECT teacher_id FROM teachers WHERE teacher_id=$1 FOR ' +
      (exclusive ? 'UPDATE' : 'SHARE'), [teacher])
    const result = await work(db)
    await db.query('COMMIT')
    return result
  } catch (error) {
    await db.query('ROLLBACK')
    throw error
  } finally { db.release() }
}

async function removals(db, teacher) {
  const {rows} = await db.query(
    'SELECT kind, target_id AS id FROM history_removals WHERE teacher_id=$1', [teacher])
  return rows
}

async function erase(db, teacher, kind, id) {
  const column = kind === 'student' ? 'student_id' : 'icon_id'
  await db.query(
    'INSERT INTO history_removals(teacher_id,kind,target_id) VALUES($1,$2,$3) ON CONFLICT DO NOTHING',
    [teacher,kind,id])
  await db.query('DELETE FROM activities WHERE teacher_id=$1 AND ' + column + '=$2', [teacher,id])
}

module.exports = {withHistoryLock,removals,erase}
