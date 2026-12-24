const {withHistoryLock,removals,erase} = require('../services/historyRemoval');
const router = require('express').Router();
const db = require('../db');
const { requireTeacherAuth, requireSession } = require('../middleware/requireTeacherAuth');

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function valid(item) {
  return item && typeof item.activityId === 'string' && uuid.test(item.activityId)
    && typeof item.sessionId === 'string' && uuid.test(item.sessionId)
    && ['studentId', 'studentName', 'iconId', 'category', 'phrase'].every(key =>
      typeof item[key] === 'string' && item[key].trim() && item[key].length <= 500 && !item[key].includes('\0'))
    && typeof item.timestamp === 'string' && Number.isFinite(Date.parse(item.timestamp));
}

router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

// The server always takes the teacher identity from the verified session.
// Accepting one row per request lets each offline tap be acknowledged independently.
router.post('/', requireSession, async (req, res) => {
  const row = req.body;
  if (!valid(row) || row.owner !== req.teacher.owner) return res.sendStatus(400);
  const teacher = req.teacher.teacherId;
  const removed = await withHistoryLock(teacher,false,async client => {
    const blocked = await client.query(
      `SELECT kind,target_id AS id FROM history_removals WHERE teacher_id=$1
       AND ((kind='student' AND target_id=$2) OR (kind='icon' AND target_id=$3))`,
      [teacher,row.studentId,row.iconId]);
    if (blocked.rowCount) return blocked.rows;
    await client.query(
      `INSERT INTO activities
        (teacher_id,activity_id,session_id,student_id,student_name,icon_id,category,phrase,occurred_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       ON CONFLICT (teacher_id,activity_id) DO NOTHING`,
      [teacher,row.activityId,row.sessionId,row.studentId,row.studentName,
        row.iconId,row.category,row.phrase,row.timestamp]);
    return null;
  });
  if (removed) return res.status(410).json({removed});
  res.json({ activityId: row.activityId });
});

router.delete('/icon', requireTeacherAuth, async (req,res) => {
  const id = req.body?.iconId;
  if (typeof id !== 'string' || !id.trim() || id.length > 500 || id.includes('\0') || id === 'quick-help') {
    return res.sendStatus(400);
  }
  const teacher = req.teacher.teacherId;
  await withHistoryLock(teacher,true,db => erase(db,teacher,'icon',id));
  res.json({removed:[{kind:'icon',id}]});
});

router.get('/', requireTeacherAuth, async (req, res) => {
  const result = await db.query(
    `SELECT activity_id AS "activityId", session_id AS "sessionId", student_id AS "studentId",
     student_name AS "studentName", icon_id AS "iconId", category, phrase, occurred_at AS "timestamp"
     FROM activities WHERE teacher_id=$1 ORDER BY occurred_at DESC`, [req.teacher.teacherId]);
  if (req.query.removed === '1') {
    return res.json({rows:result.rows,removed:await removals(db,req.teacher.teacherId)});
  }
  res.json(result.rows);
});

router.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  res.status(503).json({ message: 'Activity storage unavailable' });
});
module.exports = router;
