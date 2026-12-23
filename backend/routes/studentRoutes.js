const {withHistoryLock,removals,erase} = require('../services/historyRemoval');
const router = require('express').Router();
const pool = require('../db');
const {requireTeacherAuth} = require('../middleware/requireTeacherAuth');

router.use(requireTeacherAuth, (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

const examples = [
  {id:'1',name:'Ahmad',age:8}, {id:'2',name:'Aisyah',age:7},
  {id:'3',name:'Daniel',age:9}, {id:'4',name:'Sara',age:7},
];
function validId(id) {
  return typeof id === 'string' && /^[a-zA-Z0-9_-]{1,100}$/.test(id);
}
function validProfile(row) {
  return validId(row.id) && typeof row.name === 'string' && row.name.trim() &&
    row.name.length <= 80 && !row.name.includes('\0') &&
    Number.isSafeInteger(row.age) && row.age > 0 && row.age <= 130 &&
    typeof row.support === 'string' && row.support.length <= 100 && !row.support.includes('\0');
}

async function roster(db, teacherId) {
  const profiles = await db.query(
    'SELECT student_id AS id,name,age,support,revision FROM teacher_students WHERE teacher_id=$1 ORDER BY lower(name),student_id',
    [teacherId]);
  // Only offer matches by original ID. Two children may share a name.
  const missing = await db.query(
    `SELECT DISTINCT ON (a.student_id) a.student_id AS id, a.student_name AS name
     FROM activities a WHERE a.teacher_id=$1 AND NOT EXISTS (
       SELECT 1 FROM teacher_students s WHERE s.teacher_id=a.teacher_id AND s.student_id=a.student_id
     ) ORDER BY a.student_id, a.occurred_at DESC`, [teacherId]);
  return {
    removed: await removals(db,teacherId),
    students: profiles.rows.filter(row => row.name !== null),
    deleted: profiles.rows.filter(row => row.name === null).map(row => row.id),
    missing: missing.rows.filter(row => validId(row.id)),
  };
}

// Serialise the initial import per teacher. Reopening an old tablet never replaces server edits.
router.post('/open', async (req, res) => {
  const teacher = req.teacher.teacherId;
  const previous = req.body?.previous;
  if (previous != null && !Array.isArray(previous)) return res.sendStatus(400);
  const legacy = previous?.map(s => ({id:String(s?.id ?? ''), name:s?.name, age:s?.age, support:''}));
  if (legacy?.some(s => !validProfile(s))) return res.status(400).json({message:'Check the saved student details on this device.'});
  const db = await pool.connect();
  try {
    await db.query('BEGIN');
    const first = await db.query('UPDATE teachers SET roster_started=true WHERE teacher_id=$1 AND NOT roster_started RETURNING teacher_id',[teacher]);
    const initial = legacy ?? (first.rowCount ? examples : []);
    if (initial.length) {
      await db.query(
        `INSERT INTO teacher_students(teacher_id,student_id,name,age,support)
         SELECT $1,id,trim(name),age,'' FROM jsonb_to_recordset($2::jsonb) AS old(id text,name text,age int)
         ON CONFLICT (teacher_id,student_id) DO NOTHING`,
        [teacher, JSON.stringify(initial)]);
    }
    const data = await roster(db, teacher);
    await db.query('COMMIT');
    res.json(data);
  } catch (error) {
    await db.query('ROLLBACK');
    throw error;
  } finally { db.release(); }
});

router.put('/:id', async (req,res) => {
  const teacher = req.teacher.teacherId;
  const id = req.params.id;
  const {name,age,support='',revision} = req.body || {};
  if (!validProfile({id,name,age,support}) || !Number.isSafeInteger(revision) || revision < 0) {
    return res.status(400).json({message:'Check the student name, age and support needs.'});
  }
  const args = [teacher,id,name.trim(),age,support.trim()];
  const result = revision === 0
    ? await pool.query(`INSERT INTO teacher_students(teacher_id,student_id,name,age,support)
        VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING`,args)
    : await pool.query(`UPDATE teacher_students SET name=$3,age=$4,support=$5,revision=revision+1
        WHERE teacher_id=$1 AND student_id=$2 AND revision=$6 AND name IS NOT NULL`,[...args,revision]);
  if (!result.rowCount) return res.status(409).json({message:'The roster changed. Close this form and refresh the student list.'});
  res.json(await roster(pool, teacher));
});

router.delete('/:id', async (req,res) => {
  const teacher = req.teacher.teacherId;
  const revision = Number(req.query.revision);
  if (!validId(req.params.id) || !Number.isSafeInteger(revision)) return res.sendStatus(400);
  const result = await withHistoryLock(teacher,true,async db => {
    const changed = await db.query(
      `UPDATE teacher_students SET name=NULL,age=NULL,support=NULL,revision=revision+1
       WHERE teacher_id=$1 AND student_id=$2 AND revision=$3 AND name IS NOT NULL`,
      [teacher,req.params.id,revision]);
    if (!changed.rowCount) return null;
    await erase(db,teacher,'student',req.params.id);
    return roster(db,teacher);
  });
  if (!result) return res.status(409).json({message:'The roster changed. Cancel and refresh the student list.'});
  res.json(result);
});

router.use((err,req,res,next) => {
  if (res.headersSent) return next(err);
  res.status(503).json({message:'Student storage unavailable. Please retry.'});
});
module.exports = router;
