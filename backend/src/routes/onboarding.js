const router = require('express').Router();
const db     = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);

// GET /api/onboarding — list all onboarding records
router.get('/', async (req, res) => {
  const { stage, service_type } = req.query;
  try {
    let query = `
      SELECT o.*, c.company_name, c.customer_id AS cust_id, u.name AS assigned_to_name,
             EXTRACT(DAY FROM NOW() - o.started_at)::INT AS days_in_stage
      FROM onboarding_records o
      JOIN customers c ON c.id = o.customer_id
      LEFT JOIN users u ON u.id = o.assigned_to
    `;
    const params = [];
    const conditions = [];
    if (stage) { conditions.push(`o.stage = $${params.length+1}`); params.push(stage); }
    if (service_type) { conditions.push(`o.service_type = $${params.length+1}`); params.push(service_type); }
    if (conditions.length) query += ' WHERE ' + conditions.join(' AND ');
    query += ' ORDER BY o.created_at DESC';

    const { rows } = await db.query(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/onboarding/customer/:customerId
router.get('/customer/:customerId', async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT o.*, u.name AS assigned_to_name,
             EXTRACT(DAY FROM NOW() - o.started_at)::INT AS days_in_stage
      FROM onboarding_records o
      LEFT JOIN users u ON u.id = o.assigned_to
      WHERE o.customer_id = $1
      ORDER BY o.created_at DESC
    `, [req.params.customerId]);

    // Attach checklist items
    for (const record of rows) {
      const checklist = await db.query(
        'SELECT * FROM onboarding_checklist WHERE onboarding_id = $1 ORDER BY sort_order',
        [record.id]
      );
      record.checklist = checklist.rows;
    }
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/onboarding — create onboarding record (admin, support_staff)
router.post('/', authorize('admin','support_staff'), async (req, res) => {
  const { customer_id, service_type, assigned_to, notes } = req.body;
  if (!customer_id || !service_type) return res.status(400).json({ error: 'customer_id and service_type required' });

  const client = await db.connect();
  try {
    await client.query('BEGIN');

    const { rows } = await client.query(`
      INSERT INTO onboarding_records (customer_id, service_type, assigned_to, notes)
      VALUES ($1, $2, $3, $4) RETURNING *
    `, [customer_id, service_type, assigned_to || req.user.id, notes]);

    const record = rows[0];

    // Default checklist per service
    const checklists = {
      SMS:     ['KYC documents received','DLT registration verified','Sender ID registered','Test SMS sent','Customer trained'],
      RCS:     ['Brand details received','RCS agent registered','Test RCS message sent','Customer trained'],
      WABA:    ['Meta Business verification','WABA ID received','Phone number linked','Test WhatsApp sent','Customer trained'],
      Voice:   ['IVR script received','Call flow configured','Test call made','Customer trained'],
      Chatbot: ['Bot flow designed','Bot deployed','Test conversation done','Customer trained'],
      AI_Agent:['Agent configured','Voice model tested','Integration verified','Customer trained'],
    };

    const items = checklists[service_type] || [];
    for (let i = 0; i < items.length; i++) {
      await client.query(
        'INSERT INTO onboarding_checklist (onboarding_id, item_name, sort_order) VALUES ($1, $2, $3)',
        [record.id, items[i], i]
      );
    }

    await client.query('COMMIT');
    res.status(201).json(record);
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') return res.status(409).json({ error: 'Onboarding record already exists for this service' });
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

// PUT /api/onboarding/:id — update stage / notes
router.put('/:id', authorize('admin','support_staff'), async (req, res) => {
  const { stage, assigned_to, notes } = req.body;
  try {
    let completed_at = null;
    if (stage === 'active') completed_at = new Date();

    const { rows } = await db.query(`
      UPDATE onboarding_records SET
        stage        = COALESCE($1, stage),
        assigned_to  = COALESCE($2, assigned_to),
        notes        = COALESCE($3, notes),
        completed_at = COALESCE($4, completed_at),
        updated_at   = NOW()
      WHERE id = $5 RETURNING *
    `, [stage, assigned_to, notes, completed_at, req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Record not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/onboarding/checklist/:itemId — toggle checklist item
router.put('/checklist/:itemId', authorize('admin','support_staff'), async (req, res) => {
  const { is_completed } = req.body;
  try {
    const { rows } = await db.query(`
      UPDATE onboarding_checklist SET
        is_completed = $1,
        completed_at = $2,
        completed_by = $3
      WHERE id = $4 RETURNING *
    `, [is_completed, is_completed ? new Date() : null, is_completed ? req.user.id : null, req.params.itemId]);
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
