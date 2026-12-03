const router = require('express').Router();
const db = require('../db/db');
const { requireAuth, requireRole } = require('../middleware/auth');

router.use(requireAuth, requireRole('admin'));

router.get('/workload', (req, res) => {
  res.json(db.prepare(`
    SELECT u.full_name, COUNT(a.id) AS duties
    FROM users u
    LEFT JOIN assignments a ON a.user_id = u.id AND a.status != 'declined'
    WHERE u.role = 'invigilator'
    GROUP BY u.id
    ORDER BY duties DESC, u.full_name`).all());
});

module.exports = router;