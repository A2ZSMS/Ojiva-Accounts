const pool = require('../../config/database');
const Q = require('./queries');

const DEFAULT_CHECKLISTS = {
  SMS:      ['KYC documents received','DLT registration verified','Sender ID registered','Test SMS sent','Customer trained'],
  RCS:      ['Brand details received','RCS agent registered','Test RCS message sent','Customer trained'],
  WABA:     ['Meta Business verification','WABA ID received','Phone number linked','Test WhatsApp sent','Customer trained'],
  Voice:    ['IVR script received','Call flow configured','Test call made','Customer trained'],
  Chatbot:  ['Bot flow designed','Bot deployed','Test conversation done','Customer trained'],
  AI_Agent: ['Agent configured','Voice model tested','Integration verified','Customer trained'],
};

// GET /api/onboarding
async function list(req, res) {
  const { stage, service_type, assigned_to, search, stuck_days } = req.query;
  const stages   = stage        ? stage.split(',').filter(Boolean)        : [];
  const services = service_type ? service_type.split(',').filter(Boolean) : [];

  try {
    let query = Q.LIST;
    const params = [];
    const conditions = [];

    if (stages.length) {
      conditions.push(`o.stage = ANY($${params.length + 1})`);
      params.push(stages);
    }
    if (services.length) {
      conditions.push(`o.service_type = ANY($${params.length + 1})`);
      params.push(services);
    }
    if (assigned_to) {
      conditions.push(`o.assigned_to = $${params.length + 1}`);
      params.push(assigned_to);
    }
    if (stuck_days) {
      conditions.push(`EXTRACT(DAY FROM NOW() - o.started_at) >= $${params.length + 1}`);
      params.push(parseInt(stuck_days));
    }
    if (search) {
      conditions.push(`c.company_name ILIKE $${params.length + 1}`);
      params.push(`%${search}%`);
    }
    if (conditions.length) query += ' WHERE ' + conditions.join(' AND ');
    query += ' ORDER BY o.created_at DESC';

    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// GET /api/onboarding/customer/:customerId
async function getByCustomer(req, res) {
  try {
    const { rows } = await pool.query(Q.GET_BY_CUSTOMER, [req.params.customerId]);
    for (const record of rows) {
      const checklist = await pool.query(Q.GET_CHECKLIST, [record.id]);
      record.checklist = checklist.rows;
    }
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// POST /api/onboarding
async function create(req, res) {
  const { customer_id, service_type, assigned_to, notes } = req.body;
  if (!customer_id || !service_type) return res.status(400).json({ error: 'customer_id and service_type required' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows } = await client.query(Q.CREATE_RECORD, [customer_id, service_type, assigned_to || req.user.id, notes]);
    const record = rows[0];

    const items = DEFAULT_CHECKLISTS[service_type] || [];
    for (let i = 0; i < items.length; i++) {
      await client.query(Q.CREATE_CHECKLIST_ITEM, [record.id, items[i], i]);
    }

    // Log activity on customer
    await client.query(
      `INSERT INTO customer_activity_log (customer_id, actor_id, actor_name, event_type, title, body, meta)
       VALUES ($1,$2,$3,'stage_changed',$4,NULL,$5)`,
      [customer_id, req.user.id, req.user.name,
       `${service_type} onboarding started`,
       JSON.stringify({ service_type, stage: 'documents_requested' })]
    );

    await client.query('COMMIT');
    res.status(201).json(record);
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') return res.status(409).json({ error: 'Onboarding record already exists for this service' });
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
}

// PUT /api/onboarding/:id
async function update(req, res) {
  const { stage, assigned_to, notes } = req.body;
  try {
    // Get old record to detect stage change
    const old = await pool.query('SELECT * FROM onboarding_records WHERE id = $1', [req.params.id]);
    if (!old.rows[0]) return res.status(404).json({ error: 'Record not found' });
    const oldRecord = old.rows[0];

    let completed_at = null;
    if (stage === 'active') completed_at = new Date();

    const { rows } = await pool.query(Q.UPDATE_RECORD, [stage, assigned_to, notes, completed_at, req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Record not found' });

    // Log stage change to customer activity
    if (stage && stage !== oldRecord.stage) {
      await pool.query(
        `INSERT INTO customer_activity_log (customer_id, actor_id, actor_name, event_type, title, body, meta)
         VALUES ($1,$2,$3,'stage_changed',$4,NULL,$5)`,
        [rows[0].customer_id, req.user.id, req.user.name,
         `${rows[0].service_type} onboarding → ${stage}`,
         JSON.stringify({ service_type: rows[0].service_type, old_stage: oldRecord.stage, new_stage: stage })]
      );
    }

    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// PUT /api/onboarding/checklist/:itemId
async function updateChecklist(req, res) {
  const { is_completed } = req.body;
  try {
    const { rows } = await pool.query(Q.UPDATE_CHECKLIST_ITEM, [
      is_completed,
      is_completed ? new Date() : null,
      is_completed ? req.user.id : null,
      req.params.itemId,
    ]);
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// ─── NOTES ───────────────────────────────────────────────────
async function getNotes(req, res) {
  try {
    const { rows } = await pool.query(Q.GET_NOTES, [req.params.id]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function addNote(req, res) {
  const { body } = req.body;
  if (!body?.trim()) return res.status(400).json({ error: 'Note body is required' });
  try {
    const { rows } = await pool.query(Q.CREATE_NOTE, [
      req.params.id, req.user.id, req.user.name, body.trim(),
    ]);
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// ─── ANALYTICS ───────────────────────────────────────────────
async function getAnalytics(req, res) {
  try {
    const [funnel, stats, byService, stuck] = await Promise.all([
      pool.query(Q.STAGE_FUNNEL),
      pool.query(Q.COMPLETION_STATS),
      pool.query(Q.AVG_DAYS_BY_SERVICE),
      pool.query(Q.STUCK_COUNTS),
    ]);
    res.json({
      funnel:    funnel.rows,
      stats:     stats.rows[0],
      byService: byService.rows,
      stuck:     stuck.rows[0],
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { list, getByCustomer, create, update, updateChecklist, getNotes, addNote, getAnalytics };
