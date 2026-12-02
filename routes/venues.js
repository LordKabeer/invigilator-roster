const router = require('express').Router();
const { body, validationResult } = require('express-validator');
const db = require('../db/db');
const { requireAuth, requireRole } = require('../middleware/auth');

router.use(requireAuth);

router.get('/', (req, res) => {
  res.json(db.prepare('SELECT * FROM venues ORDER BY name').all());
});

router.post('/', requireRole('admin'),
  body('name').trim().isLength({ min: 1, max: 100 }),
  body('capacity').isInt({ min: 1, max: 100000 }).toInt(),
  body('location').optional({ values: 'falsy' }).trim().isLength({ max: 200 }),
  (req, res) => {
    if (!validationResult(req).isEmpty())
      return res.status(400).json({ error: 'Invalid input' });
    const { name, capacity, location } = req.body;
    try {
      const r = db.prepare(
        'INSERT INTO venues (name, capacity, location) VALUES (?, ?, ?)'
      ).run(name, capacity, location || null);
      res.status(201).json({ id: r.lastInsertRowid, name, capacity, location });
    } catch {
      res.status(409).json({ error: 'Venue already exists' });
    }
  });

module.exports = router;