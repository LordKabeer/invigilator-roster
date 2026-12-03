const router = require('express').Router();
const { body, param, validationResult } = require('express-validator');
const db = require('../db/db');
const { requireAuth, requireRole } = require('../middleware/auth');

router.use(requireAuth, requireRole('invigilator'));

router.get('/mine', (req, res) => {
  res.json(db.prepare(`
    SELECT a.id, a.status, e.course_code, e.exam_date, e.start_time, e.end_time,
           v.name AS venue_name
    FROM assignments a
    JOIN exams e ON e.id = a.exam_id
    LEFT JOIN venues v ON v.id = e.venue_id
    WHERE a.user_id = ?
    ORDER BY e.exam_date, e.start_time`).all(req.user.id));
});

router.patch('/:id',
  param('id').isInt({ min: 1 }).toInt(),
  body('status').isIn(['confirmed', 'declined']),
  (req, res) => {
    if (!validationResult(req).isEmpty())
      return res.status(400).json({ error: 'Invalid input' });

    // user_id in the WHERE clause: you can only change your own duties
    const r = db.prepare('UPDATE assignments SET status = ? WHERE id = ? AND user_id = ?')
      .run(req.body.status, Number(req.params.id), req.user.id);
    if (r.changes === 0) return res.status(404).json({ error: 'Duty not found' });
    res.json({ id: Number(req.params.id), status: req.body.status });
  });

module.exports = router;