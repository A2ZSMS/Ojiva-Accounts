const router = require('express').Router();
const db     = require('../config/database');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);

// GET /api/alerts — get alerts for current user
router.get('/', async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT a.*, c.company_name, c.customer_id AS cust_id
      FROM alerts a
      LEFT JOIN customers c ON c.id = a.customer_id
      WHERE a.target_user_id = $1
         OR (a.target_user_id IS NULL AND $2 = 'admin')
      ORDER BY a.created_at DESC
      LIMIT 100
    `, [req.user.id, req.user.role]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/alerts/unread-count
router.get('/unread-count', async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT COUNT(*) AS count FROM alerts
      WHERE is_read = FALSE
        AND (target_user_id = $1 OR (target_user_id IS NULL AND $2 = 'admin'))
    `, [req.user.id, req.user.role]);
    res.json({ count: parseInt(rows[0].count) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/alerts/:id/read
router.put('/:id/read', async (req, res) => {
  try {
    await db.query('UPDATE alerts SET is_read = TRUE WHERE id = $1', [req.params.id]);
    res.json({ message: 'Marked as read' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/alerts/mark-all-read
router.put('/mark-all-read', async (req, res) => {
  try {
    await db.query(`
      UPDATE alerts SET is_read = TRUE
      WHERE (target_user_id = $1 OR (target_user_id IS NULL AND $2 = 'admin'))
    `, [req.user.id, req.user.role]);
    res.json({ message: 'All marked as read' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
