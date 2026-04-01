const pool = require('../../config/database');
const Q = require('./queries');

const list = async (req, res) => {
  const {
    status, service, search,
    billing_type, sales_rep,
    balance_min, balance_max,
    created_from, created_to,
  } = req.query;

  const statuses     = status       ? status.split(',').filter(Boolean)       : [];
  const services     = service      ? service.split(',').filter(Boolean)      : [];
  const billingTypes = billing_type ? billing_type.split(',').filter(Boolean) : [];

  try {
    const { text, values } = Q.buildListQuery({
      user: req.user, statuses, services, billingTypes,
      sales_rep, balance_min, balance_max, created_from, created_to, search,
    });
    const { rows } = await pool.query(text, values);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const getById = async (req, res) => {
  try {
    const { rows } = await pool.query(Q.getById, [req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Customer not found' });

    if (req.user.role === 'sales_rep' && rows[0].assigned_sales_rep !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const customer = rows[0];
    const services = await pool.query(Q.getServices, [req.params.id]);
    customer.services = services.rows;

    res.json(customer);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const create = async (req, res) => {
  const {
    company_name, contact_person, email, mobile,
    billing_type, assigned_sales_rep, balance_threshold, notes, services,
    gstin, address, city, state, industry, website,
  } = req.body;
  if (!company_name) return res.status(400).json({ error: 'Company name is required' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows } = await client.query(Q.create, [
      company_name, contact_person, email, mobile, billing_type || 'prepaid',
      assigned_sales_rep || null, balance_threshold || 500, notes, req.user.id,
      gstin || null, address || null, city || null, state || null, industry || null, website || null,
    ]);

    const customer = rows[0];

    if (services && services.length) {
      for (const svc of services) {
        await client.query(Q.insertService, [customer.id, svc]);
      }
    }

    await client.query(Q.insertNewCustomerAlert, [
      customer.id, `New customer onboarded: ${company_name} (${customer.customer_id})`
    ]);

    // Log activity
    await client.query(Q.insertActivity, [
      customer.id, req.user.id, req.user.name, 'customer_created',
      `Customer account created`, `${company_name} added to the system`, {},
    ]);

    await client.query('COMMIT');
    res.status(201).json(customer);
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
};

const update = async (req, res) => {
  const {
    company_name, contact_person, email, mobile,
    billing_type, status, assigned_sales_rep, balance_threshold, notes,
    gstin, address, city, state, industry, website,
  } = req.body;
  try {
    // Get old record to detect changes
    const old = await pool.query('SELECT * FROM customers WHERE id = $1', [req.params.id]);
    if (!old.rows[0]) return res.status(404).json({ error: 'Customer not found' });

    const { rows } = await pool.query(Q.update, [
      company_name, contact_person, email, mobile, billing_type,
      status, assigned_sales_rep, balance_threshold, notes,
      gstin, address, city, state, industry, website,
      req.params.id,
    ]);
    if (!rows[0]) return res.status(404).json({ error: 'Customer not found' });

    // Log status change if it changed
    if (status && status !== old.rows[0].status) {
      await pool.query(Q.insertActivity, [
        req.params.id, req.user.id, req.user.name, 'status_changed',
        `Status changed to ${status}`,
        `Changed from ${old.rows[0].status} → ${status}`,
        { old_status: old.rows[0].status, new_status: status },
      ]);
    } else {
      await pool.query(Q.insertActivity, [
        req.params.id, req.user.id, req.user.name, 'profile_updated',
        'Profile updated', null, {},
      ]);
    }

    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const updateServices = async (req, res) => {
  const { services } = req.body;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(Q.deleteServices, [req.params.id]);
    for (const svc of services) {
      await client.query(Q.insertServiceWithStatus, [
        req.params.id, svc.service_type, svc.status || 'onboarding'
      ]);
    }
    // Log
    await client.query(Q.insertActivity, [
      req.params.id, req.user.id, req.user.name, 'service_updated',
      'Services updated',
      `Services set to: ${services.map(s => s.service_type).join(', ')}`,
      { services: services.map(s => s.service_type) },
    ]);
    await client.query('COMMIT');
    res.json({ message: 'Services updated' });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
};

const remove = async (req, res) => {
  try {
    const { rows } = await pool.query(Q.remove, [req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Customer not found or already inactive' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ─── ACTIVITY LOG ──────────────────────────────────────────
const getActivity = async (req, res) => {
  try {
    const { rows } = await pool.query(Q.getActivity, [req.params.id]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const addNote = async (req, res) => {
  const { body } = req.body;
  if (!body?.trim()) return res.status(400).json({ error: 'Note body is required' });
  try {
    const { rows } = await pool.query(Q.insertActivity, [
      req.params.id, req.user.id, req.user.name,
      'note_added', 'Note added', body.trim(), {},
    ]);
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ─── BULK ACTIONS ──────────────────────────────────────────
const bulkAction = async (req, res) => {
  const { ids, action, value } = req.body;
  if (!ids?.length) return res.status(400).json({ error: 'ids required' });
  try {
    if (action === 'status') {
      const { rows } = await pool.query(Q.bulkUpdateStatus, [value, ids]);
      return res.json({ updated: rows.length, rows });
    }
    if (action === 'assign_rep') {
      const { rows } = await pool.query(Q.bulkAssignRep, [value, ids]);
      return res.json({ updated: rows.length, rows });
    }
    if (action === 'export') {
      const { rows } = await pool.query(Q.bulkExport, [ids]);
      return res.json(rows);
    }
    res.status(400).json({ error: `Unknown action: ${action}` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { list, getById, create, update, updateServices, remove, getActivity, addNote, bulkAction };
