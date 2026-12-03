const router = require('express').Router();
const { body, param, validationResult } = require('express-validator');
const db = require('../db/db');
const { requireAuth, requireRole } = require('../middleware/auth');

const STUDENTS_PER_INVIGILATOR = 40; // rule 5, change it here only

// Rules 3 and 4: returns a message if this person cannot take this exam
function conflictFor(userId, exam) {
  if (db.prepare('SELECT 1 FROM assignments WHERE exam_id = ? AND user_id = ?')
        .get(exam.id, userId))
    return 'Already assigned to this exam';

  if (db.prepare('SELECT 1 FROM availability WHERE user_id = ? AND unavailable_date = ?')
        .get(userId, exam.exam_date))
    return 'Invigilator is unavailable on this date';

  if (db.prepare(`
      SELECT 1 FROM assignments a JOIN exams e ON e.id = a.exam_id
      WHERE a.user_id = ? AND a.status != 'declined'
        AND e.exam_date = ? AND e.start_time < ? AND e.end_time > ?`)
        .get(userId, exam.exam_date, exam.end_time, exam.start_time))
    return 'Invigilator has a clashing duty';

  return null;
}

const idParam = param('id').isInt({ min: 1 }).toInt();

// Rules 5 and 6: auto-assign, fewest duties first
router.post('/:id/auto-assign', requireAuth, requireRole('admin'), idParam,
  (req, res) => {
    if (!validationResult(req).isEmpty())
      return res.status(400).json({ error: 'Invalid input' });

    const exam = db.prepare('SELECT * FROM exams WHERE id = ?').get(Number(req.params.id));
    if (!exam) return res.status(404).json({ error: 'Exam not found' });

    const needed = Math.ceil(exam.student_count / STUDENTS_PER_INVIGILATOR);
    const already = db.prepare(
      "SELECT COUNT(*) AS n FROM assignments WHERE exam_id = ? AND status != 'declined'"
    ).get(exam.id).n;
    const missing = needed - already;
    if (missing <= 0)
      return res.json({ assigned: [], needed, message: 'Exam already has enough invigilators' });

    const candidates = db.prepare(`
      SELECT u.id, u.full_name,
        (SELECT COUNT(*) FROM assignments a
          WHERE a.user_id = u.id AND a.status != 'declined') AS duties
      FROM users u WHERE u.role = 'invigilator'
      ORDER BY duties ASC, u.id ASC`).all();

    const chosen = [];
    for (const c of candidates) {
      if (chosen.length >= missing) break;
      if (!conflictFor(c.id, exam)) chosen.push(c);
    }
    if (chosen.length === 0)
      return res.status(409).json({ error: 'No available invigilators for this exam' });

    const insert = db.prepare('INSERT INTO assignments (exam_id, user_id) VALUES (?, ?)');
    db.transaction(() => chosen.forEach(c => insert.run(exam.id, c.id)))();

    res.status(201).json({
      assigned: chosen.map(c => ({ id: c.id, full_name: c.full_name })),
      needed,
      shortfall: missing - chosen.length
    });
  });

// Manual assignment, with the same clash checks
router.post('/:id/assign', requireAuth, requireRole('admin'), idParam,
  body('user_id').isInt({ min: 1 }).toInt(),
  (req, res) => {
    if (!validationResult(req).isEmpty())
      return res.status(400).json({ error: 'Invalid input' });

    const exam = db.prepare('SELECT * FROM exams WHERE id = ?').get(Number(req.params.id));
    if (!exam) return res.status(404).json({ error: 'Exam not found' });

    const user = db.prepare("SELECT id FROM users WHERE id = ? AND role = 'invigilator'")
      .get(req.body.user_id);
    if (!user) return res.status(404).json({ error: 'Invigilator not found' });

    const problem = conflictFor(user.id, exam);
    if (problem) return res.status(409).json({ error: problem });

    const r = db.prepare('INSERT INTO assignments (exam_id, user_id) VALUES (?, ?)')
      .run(exam.id, user.id);
    res.status(201).json({ id: r.lastInsertRowid, exam_id: exam.id, user_id: user.id });
  });

// Who is assigned to this exam
router.get('/:id/assignments', requireAuth, requireRole('admin'), idParam,
  (req, res) => {
    if (!validationResult(req).isEmpty())
      return res.status(400).json({ error: 'Invalid input' });
    res.json(db.prepare(`
      SELECT a.id, a.status, u.full_name FROM assignments a
      JOIN users u ON u.id = a.user_id
      WHERE a.exam_id = ? ORDER BY u.full_name`).all(Number(req.params.id)));
  });

module.exports = router;