const pool = require('../../config/database');
const Q = require('./queries');

// GET /api/migration
async function list(req, res) {
  const { service_type, stage, vendor_id, assigned_to, search, stuck_days } = req.query;

  const stages   = stage        ? stage.split(',').filter(Boolean)        : [];
  const services = service_type ? service_type.split(',').filter(Boolean) : [];

  try {
    let query = Q.LIST;
    const params = [];
    const conditions = [];

    if (services.length) {
      conditions.push(`m.service_type = ANY($${params.length + 1})`);
      params.push(services);
    }
    if (stages.length) {
      conditions.push(`m.stage = ANY($${params.length + 1})`);
      params.push(stages);
    }
    if (vendor_id) {
      conditions.push(`m.source_vendor_id = $${params.length + 1}`);
      params.push(vendor_id);
    }
    if (assigned_to) {
      conditions.push(`m.assigned_to = $${params.length + 1}`);
      params.push(assigned_to);
    }
    if (stuck_days) {
      conditions.push(`EXTRACT(DAY FROM NOW() - m.created_at) >= $${params.length + 1}`);
      params.push(parseInt(stuck_days));
    }
    if (search) {
      conditions.push(`c.company_name ILIKE $${params.length + 1}`);
      params.push(`%${search}%`);
    }
    if (conditions.length) query += ' WHERE ' + conditions.join(' AND ');
    query += ' ORDER BY m.created_at DESC';

    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// GET /api/migration/:id
async function getById(req, res) {
  try {
    const { rows } = await pool.query(Q.GET_BY_ID, [req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Migration record not found' });

    const record = rows[0];

    // Fetch sub-records by service type
    if (record.service_type === 'SMS') {
      const [headers, templates] = await Promise.all([
        pool.query(Q.GET_DLT_HEADERS, [record.id]),
        pool.query(Q.GET_DLT_TEMPLATES, [record.id]),
      ]);
      record.headers   = headers.rows;
      record.templates = templates.rows;
    } else if (record.service_type === 'RCS') {
      const templates = await pool.query(Q.GET_RCS_TEMPLATES, [record.id]);
      record.templates = templates.rows;
    } else if (record.service_type === 'WABA') {
      const templates = await pool.query(Q.GET_WABA_TEMPLATES, [record.id]);
      record.templates = templates.rows;
    }

    res.json(record);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// POST /api/migration
async function create(req, res) {
  const {
    customer_id, service_type, source_vendor_id, assigned_to, notes,
    dlt_pe_id, dlt_platform,
    waba_id, waba_phone, meta_business_id, waba_display_name,
    rcs_agent_id, rcs_brand_name, rcs_operator
  } = req.body;
  if (!customer_id || !service_type) return res.status(400).json({ error: 'customer_id and service_type required' });

  try {
    const { rows } = await pool.query(Q.CREATE, [
      customer_id, service_type, source_vendor_id || null, assigned_to || req.user.id, notes,
      dlt_pe_id, dlt_platform,
      waba_id, waba_phone, meta_business_id, waba_display_name,
      rcs_agent_id, rcs_brand_name, rcs_operator,
    ]);
    res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Migration record already exists for this service' });
    res.status(500).json({ error: err.message });
  }
}

// PUT /api/migration/:id
async function update(req, res) {
  const { stage, assigned_to, notes, last_followup_at, ...rest } = req.body;
  try {
    const { rows } = await pool.query(Q.UPDATE, [
      stage, assigned_to, notes, last_followup_at || null,
      rest.dlt_pe_id, rest.dlt_platform, rest.waba_id, rest.waba_phone,
      rest.meta_business_id, rest.waba_display_name, rest.waba_quality_rating,
      rest.rcs_agent_id, rest.rcs_brand_name, req.params.id,
    ]);
    if (!rows[0]) return res.status(404).json({ error: 'Record not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// POST /:id/headers
async function createHeader(req, res) {
  const { header_name, header_type, approval_status } = req.body;
  try {
    const { rows } = await pool.query(Q.CREATE_HEADER, [
      req.params.id, header_name, header_type, approval_status || 'Pending',
    ]);
    res.status(201).json(rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
}

// PUT /headers/:headerId
async function updateHeader(req, res) {
  const { header_name, header_type, approval_status, loaded_in_new_panel } = req.body;
  try {
    const { rows } = await pool.query(Q.UPDATE_HEADER, [
      header_name, header_type, approval_status, loaded_in_new_panel, req.params.headerId,
    ]);
    res.json(rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
}

// POST /:id/dlt-templates
async function createDltTemplate(req, res) {
  const { template_name, template_type, template_content, template_id, status } = req.body;
  try {
    const { rows } = await pool.query(Q.CREATE_DLT_TEMPLATE, [
      req.params.id, template_name, template_type, template_content, template_id, status || 'Pending',
    ]);
    res.status(201).json(rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
}

// PUT /dlt-templates/:tplId
async function updateDltTemplate(req, res) {
  const { template_name, template_type, template_content, template_id, status, loaded_in_new_panel } = req.body;
  try {
    const { rows } = await pool.query(Q.UPDATE_DLT_TEMPLATE, [
      template_name, template_type, template_content, template_id, status, loaded_in_new_panel, req.params.tplId,
    ]);
    res.json(rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
}

// POST /:id/rcs-templates
async function createRcsTemplate(req, res) {
  const { template_name, template_content, template_id, status } = req.body;
  try {
    const { rows } = await pool.query(Q.CREATE_RCS_TEMPLATE, [
      req.params.id, template_name, template_content, template_id, status || 'Pending',
    ]);
    res.status(201).json(rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
}

// POST /:id/waba-templates
async function createWabaTemplate(req, res) {
  const { template_name, category, language, template_id, status } = req.body;
  try {
    const { rows } = await pool.query(Q.CREATE_WABA_TEMPLATE, [
      req.params.id, template_name, category, language || 'en', template_id, status || 'Pending',
    ]);
    res.status(201).json(rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
}

module.exports = {
  list,
  getById,
  create,
  update,
  createHeader,
  updateHeader,
  createDltTemplate,
  updateDltTemplate,
  createRcsTemplate,
  createWabaTemplate,
};
