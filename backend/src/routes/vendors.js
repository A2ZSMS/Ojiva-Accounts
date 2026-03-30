const router = require('express').Router();
const db     = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);

// GET /api/vendors
router.get('/', async (req, res) => {
  try {
    const { rows } = await db.query('SELECT * FROM vendors WHERE is_active = TRUE ORDER BY name');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/vendors — admin only
router.post('/', authorize('admin'), async (req, res) => {
  const { name, services } = req.body;
  if (!name) return res.status(400).json({ error: 'Vendor name required' });
  try {
    const { rows } = await db.query(
      'INSERT INTO vendors (name, services) VALUES ($1, $2) RETURNING *',
      [name, services || []]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/vendors/:id — admin only
router.put('/:id', authorize('admin'), async (req, res) => {
  const { name, services, is_active } = req.body;
  try {
    const { rows } = await db.query(
      'UPDATE vendors SET name = COALESCE($1, name), services = COALESCE($2, services), is_active = COALESCE($3, is_active) WHERE id = $4 RETURNING *',
      [name, services, is_active, req.params.id]
    );
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
