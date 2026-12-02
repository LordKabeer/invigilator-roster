const router = require('express').Router();
const { body, validationResult } = require('express-validator');
const db = require('../db/db');
const { requireAuth, requireRole } = require('../middleware/auth');

router.use(requireAuth);

router.get('/', (req, res) => {
  const rows = db.prepare(`
    SELECT e.*, v.name AS venue_name
    FROM exams e LEFT JOIN venues v ON v.id = e.venue_id
    ORDER BY e.exam_date, e.start_time`).all();
  res.json(rows);
});

const time = /^([01]\d|2[0-3]):[0-5]\d$/;

router.post('/', requireRole('admin'),
  body('course_code').trim().isLength({ min: 3, max: 20 }),
  body('exam_date').isDate({ format: 'YYYY-MM-DD', strictMode: true }),
  body('start_time').matches(time),
  body('end_time').matches(time),
  body('student_count').isInt({ min: 1 }).toInt(),
  body('venue_id').isInt({ min: 1 }).toInt(),
  (req, res) => {
    if (!validationResult(req).isEmpty())
      return res.status(400).json({ error: 'Invalid input' });

    const e = req.body;
    if (e.end_time <= e.start_time)
      return res.status(400).json({ error: 'End time must be after start time' });

    const venue = db.prepare('SELECT * FROM venues WHERE id = ?').get(e.venue_id);
    if (!venue) return res.status(404).json({ error: 'Venue not found' });

    // Rule 1: capacity
    if (venue.capacity < e.student_count)
      return res.status(409).json({ error: 'Venue is too small for this exam' });

    // Rule 2: venue clash (overlapping times on the same date)
    const clash = db.prepare(`
      SELECT 1 FROM exams
      WHERE venue_id = ? AND exam_date = ?
        AND start_time < ? AND end_time > ?`
    ).get(e.venue_id, e.exam_date, e.end_time, e.start_time);
    if (clash)
      return res.status(409).json({ error: 'Venue is already booked at that time' });

    const r = db.prepare(`
      INSERT INTO exams (course_code, exam_date, start_time, end_time, student_count, venue_id)
      VALUES (?, ?, ?, ?, ?, ?)`
    ).run(e.course_code, e.exam_date, e.start_time, e.end_time, e.student_count, e.venue_id);
    res.status(201).json({ id: r.lastInsertRowid, ...e });
  });

module.exports = router;