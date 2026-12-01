const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const { body, validationResult } = require('express-validator');
const db = require('../db/db');

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20 });

router.post('/login', limiter,
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6, max: 100 }),
  (req, res) => {
    if (!validationResult(req).isEmpty())
      return res.status(400).json({ error: 'Invalid input' });

    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(req.body.email);
    if (!user || !bcrypt.compareSync(req.body.password, user.password_hash))
      return res.status(401).json({ error: 'Wrong email or password' });

    const token = jwt.sign({ id: user.id, role: user.role },
      process.env.JWT_SECRET, { expiresIn: '8h' });
    res.json({ token, role: user.role, name: user.full_name });
  });

module.exports = router;