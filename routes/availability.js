const router = require('express').Router();
const { body, validationResult } = require('express-validator');
const db = require('../db/db');
const { requireAuth, requireRole } = require('../middleware/auth');

router.use(requireAuth, requireRole('invigilator'));

router.get('/', (req, res) => {
  res.json(db.prepare(
    'SELECT id, unavailable_date, reason FROM availability WHERE user_id = ? ORDER BY unavailable_date'
  ).all(req.user.id));
});

router.post('/',
  body('unavailable_date').isDate({ format: 'YYYY-MM-DD', strictMode: true }),
  body('reason').optional({ values: 'falsy' }).trim().isLength({ max: 200 }),
  (req, res) => {
    if (!validationResult(req).isEmpty())
      return res.status(400).json({ error: 'Invalid input' });
    const { unavailable_date, reason } = req.body;
    const r = db.prepare(
      'INSERT INTO availability (user_id, unavailable_date, reason) VALUES (?, ?, ?)'
    ).run(req.user.id, unavailable_date, reason || null);
    res.status(201).json({ id: r.lastInsertRowid, unavailable_date, reason: reason || null });
  });

module.exports = router;