const pool = require('../../config/database');
const Q = require('./requestQueries');

// GET /api/onboarding-requests
async function listRequests(req, res) {
  try {
    let query = Q.LIST_REQUESTS;
    const params = [];
    if (req.user.role === 'sales_rep') {
      query += ' WHERE r.submitted_by = $1';
      params.push(req.user.id);
    }
    query += ' ORDER BY r.created_at DESC';
    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// POST /api/onboarding-requests
async function createRequest(req, res) {
  const { company_name, contact_person, mobile, email, services_interested, estimated_volume, notes } = req.body;
  if (!company_name) return res.status(400).json({ error: 'Company name is required' });

  try {
    const { rows } = await pool.query(Q.CREATE_REQUEST, [
      company_name, contact_person, mobile, email,
      services_interested || [], estimated_volume, notes, req.user.id,
    ]);

    // Alert admin and support staff
    await pool.query(Q.ALERT_ADMINS, [
      `New onboarding request from sales: ${company_name} — interested in ${(services_interested || []).join(', ')}`,
    ]);

    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// PUT /api/onboarding-requests/:id/status
async function updateStatus(req, res) {
  const { status } = req.body;
  const validStatuses = ['pending','processing','completed','rejected'];
  if (!validStatuses.includes(status)) return res.status(400).json({ error: 'Invalid status' });

  try {
    const { rows } = await pool.query(Q.UPDATE_STATUS, [status, req.user.id, req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Request not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { listRequests, createRequest, updateStatus };
