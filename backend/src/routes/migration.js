const router = require('express').Router();
const db     = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate, authorize('admin','support_staff','accounts_staff'));

// GET /api/migration — list all migration records
router.get('/', async (req, res) => {
  const { service_type, stage, vendor_id } = req.query;
  try {
    let query = `
      SELECT m.*, c.company_name, c.customer_id AS cust_id,
             v.name AS vendor_name, u.name AS assigned_to_name,
             EXTRACT(DAY FROM NOW() - m.created_at)::INT AS days_since_start
      FROM migration_records m
      JOIN customers c ON c.id = m.customer_id
      LEFT JOIN vendors v ON v.id = m.source_vendor_id
      LEFT JOIN users u ON u.id = m.assigned_to
    `;
    const params = [];
    const conditions = [];
    if (service_type) { conditions.push(`m.service_type = $${params.length+1}`); params.push(service_type); }
    if (stage)        { conditions.push(`m.stage = $${params.length+1}`);        params.push(stage); }
    if (vendor_id)    { conditions.push(`m.source_vendor_id = $${params.length+1}`); params.push(vendor_id); }
    if (conditions.length) query += ' WHERE ' + conditions.join(' AND ');
    query += ' ORDER BY m.created_at DESC';

    const { rows } = await db.query(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/migration/:id — single record with all sub-details
router.get('/:id', async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT m.*, c.company_name, v.name AS vendor_name, u.name AS assigned_to_name
      FROM migration_records m
      JOIN customers c ON c.id = m.customer_id
      LEFT JOIN vendors v ON v.id = m.source_vendor_id
      LEFT JOIN users u ON u.id = m.assigned_to
      WHERE m.id = $1
    `, [req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Migration record not found' });

    const record = rows[0];

    // Fetch sub-records by service type
    if (record.service_type === 'SMS') {
      const [headers, templates] = await Promise.all([
        db.query('SELECT * FROM dlt_headers WHERE migration_id = $1', [record.id]),
        db.query('SELECT * FROM dlt_templates WHERE migration_id = $1', [record.id]),
      ]);
      record.headers   = headers.rows;
      record.templates = templates.rows;
    } else if (record.service_type === 'RCS') {
      const templates = await db.query('SELECT * FROM rcs_templates WHERE migration_id = $1', [record.id]);
      record.templates = templates.rows;
    } else if (record.service_type === 'WABA') {
      const templates = await db.query('SELECT * FROM waba_templates WHERE migration_id = $1', [record.id]);
      record.templates = templates.rows;
    }

    res.json(record);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/migration — create migration record
router.post('/', async (req, res) => {
  const {
    customer_id, service_type, source_vendor_id, assigned_to, notes,
    dlt_pe_id, dlt_platform,
    waba_id, waba_phone, meta_business_id, waba_display_name,
    rcs_agent_id, rcs_brand_name, rcs_operator
  } = req.body;
  if (!customer_id || !service_type) return res.status(400).json({ error: 'customer_id and service_type required' });

  try {
    const { rows } = await db.query(`
      INSERT INTO migration_records
        (customer_id, service_type, source_vendor_id, assigned_to, notes,
         dlt_pe_id, dlt_platform,
         waba_id, waba_phone, meta_business_id, waba_display_name,
         rcs_agent_id, rcs_brand_name, rcs_operator)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
      RETURNING *
    `, [customer_id, service_type, source_vendor_id || null, assigned_to || req.user.id, notes,
        dlt_pe_id, dlt_platform,
        waba_id, waba_phone, meta_business_id, waba_display_name,
        rcs_agent_id, rcs_brand_name, rcs_operator]);
    res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Migration record already exists for this service' });
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/migration/:id — update stage / details
router.put('/:id', async (req, res) => {
  const { stage, assigned_to, notes, last_followup_at, ...rest } = req.body;
  try {
    const { rows } = await db.query(`
      UPDATE migration_records SET
        stage            = COALESCE($1, stage),
        assigned_to      = COALESCE($2, assigned_to),
        notes            = COALESCE($3, notes),
        last_followup_at = COALESCE($4, last_followup_at),
        dlt_pe_id        = COALESCE($5, dlt_pe_id),
        dlt_platform     = COALESCE($6, dlt_platform),
        waba_id          = COALESCE($7, waba_id),
        waba_phone       = COALESCE($8, waba_phone),
        meta_business_id = COALESCE($9, meta_business_id),
        waba_display_name= COALESCE($10, waba_display_name),
        waba_quality_rating = COALESCE($11, waba_quality_rating),
        rcs_agent_id     = COALESCE($12, rcs_agent_id),
        rcs_brand_name   = COALESCE($13, rcs_brand_name),
        updated_at       = NOW()
      WHERE id = $14 RETURNING *
    `, [stage, assigned_to, notes, last_followup_at || null,
        rest.dlt_pe_id, rest.dlt_platform, rest.waba_id, rest.waba_phone,
        rest.meta_business_id, rest.waba_display_name, rest.waba_quality_rating,
        rest.rcs_agent_id, rest.rcs_brand_name, req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Record not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---- DLT Headers ----
router.post('/:id/headers', async (req, res) => {
  const { header_name, header_type, approval_status } = req.body;
  try {
    const { rows } = await db.query(
      'INSERT INTO dlt_headers (migration_id, header_name, header_type, approval_status) VALUES ($1,$2,$3,$4) RETURNING *',
      [req.params.id, header_name, header_type, approval_status || 'Pending']
    );
    res.status(201).json(rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/headers/:headerId', async (req, res) => {
  const { header_name, header_type, approval_status, loaded_in_new_panel } = req.body;
  try {
    const { rows } = await db.query(`
      UPDATE dlt_headers SET
        header_name = COALESCE($1, header_name),
        header_type = COALESCE($2, header_type),
        approval_status = COALESCE($3, approval_status),
        loaded_in_new_panel = COALESCE($4, loaded_in_new_panel)
      WHERE id = $5 RETURNING *
    `, [header_name, header_type, approval_status, loaded_in_new_panel, req.params.headerId]);
    res.json(rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ---- DLT Templates ----
router.post('/:id/dlt-templates', async (req, res) => {
  const { template_name, template_type, template_content, template_id, status } = req.body;
  try {
    const { rows } = await db.query(
      'INSERT INTO dlt_templates (migration_id, template_name, template_type, template_content, template_id, status) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *',
      [req.params.id, template_name, template_type, template_content, template_id, status || 'Pending']
    );
    res.status(201).json(rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/dlt-templates/:tplId', async (req, res) => {
  const { template_name, template_type, template_content, template_id, status, loaded_in_new_panel } = req.body;
  try {
    const { rows } = await db.query(`
      UPDATE dlt_templates SET
        template_name = COALESCE($1, template_name),
        template_type = COALESCE($2, template_type),
        template_content = COALESCE($3, template_content),
        template_id = COALESCE($4, template_id),
        status = COALESCE($5, status),
        loaded_in_new_panel = COALESCE($6, loaded_in_new_panel)
      WHERE id = $7 RETURNING *
    `, [template_name, template_type, template_content, template_id, status, loaded_in_new_panel, req.params.tplId]);
    res.json(rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ---- RCS Templates ----
router.post('/:id/rcs-templates', async (req, res) => {
  const { template_name, template_content, template_id, status } = req.body;
  try {
    const { rows } = await db.query(
      'INSERT INTO rcs_templates (migration_id, template_name, template_content, template_id, status) VALUES ($1,$2,$3,$4,$5) RETURNING *',
      [req.params.id, template_name, template_content, template_id, status || 'Pending']
    );
    res.status(201).json(rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ---- WABA Templates ----
router.post('/:id/waba-templates', async (req, res) => {
  const { template_name, category, language, template_id, status } = req.body;
  try {
    const { rows } = await db.query(
      'INSERT INTO waba_templates (migration_id, template_name, category, language, template_id, status) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *',
      [req.params.id, template_name, category, language || 'en', template_id, status || 'Pending']
    );
    res.status(201).json(rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
