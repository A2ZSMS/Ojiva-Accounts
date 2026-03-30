const router = require('express').Router();
const db     = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);

// GET /api/onboarding-requests — admin & support see all; sales see only theirs
router.get('/', async (req, res) => {
  try {
    let query = `
      SELECT r.*, u.name AS submitted_by_name, p.name AS processed_by_name
      FROM onboarding_requests r
      LEFT JOIN users u ON u.id = r.submitted_by
      LEFT JOIN users p ON p.id = r.processed_by
    `;
    const params = [];
    if (req.user.role === 'sales_rep') {
      query += ' WHERE r.submitted_by = $1';
      params.push(req.user.id);
    }
    query += ' ORDER BY r.created_at DESC';
    const { rows } = await db.query(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/onboarding-requests — sales reps submit new interest
router.post('/', async (req, res) => {
  const { company_name, contact_person, mobile, email, services_interested, estimated_volume, notes } = req.body;
  if (!company_name) return res.status(400).json({ error: 'Company name is required' });

  try {
    const { rows } = await db.query(`
      INSERT INTO onboarding_requests
        (company_name, contact_person, mobile, email, services_interested, estimated_volume, notes, submitted_by)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *
    `, [company_name, contact_person, mobile, email,
        services_interested || [], estimated_volume, notes, req.user.id]);

    // Alert admin and support staff
    await db.query(`
      INSERT INTO alerts (type, target_user_id, message)
      SELECT 'new_onboarding_request', id,
             $1
      FROM users WHERE role IN ('admin','support_staff') AND is_active = TRUE
    `, [`New onboarding request from sales: ${company_name} — interested in ${(services_interested || []).join(', ')}`]);

    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/onboarding-requests/:id/status — support/admin updates status
router.put('/:id/status', authorize('admin','support_staff'), async (req, res) => {
  const { status } = req.body;
  const validStatuses = ['pending','processing','completed','rejected'];
  if (!validStatuses.includes(status)) return res.status(400).json({ error: 'Invalid status' });

  try {
    const { rows } = await db.query(`
      UPDATE onboarding_requests SET
        status       = $1,
        processed_by = $2,
        processed_at = NOW()
      WHERE id = $3 RETURNING *
    `, [status, req.user.id, req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Request not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
