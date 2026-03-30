const router = require('express').Router();
const db     = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);

// GET /api/customers — list all customers (filtered by role)
router.get('/', async (req, res) => {
  const { status, service, search } = req.query;
  try {
    let query = `
      SELECT c.*,
             u.name AS sales_rep_name,
             ARRAY_AGG(DISTINCT cs.service_type) FILTER (WHERE cs.service_type IS NOT NULL) AS services
      FROM customers c
      LEFT JOIN users u ON u.id = c.assigned_sales_rep
      LEFT JOIN customer_services cs ON cs.customer_id = c.id
    `;
    const params = [];
    const conditions = [];

    // Sales reps only see their assigned customers
    if (req.user.role === 'sales_rep') {
      conditions.push(`c.assigned_sales_rep = $${params.length + 1}`);
      params.push(req.user.id);
    }
    if (status) {
      conditions.push(`c.status = $${params.length + 1}`);
      params.push(status);
    }
    if (search) {
      conditions.push(`(c.company_name ILIKE $${params.length + 1} OR c.contact_person ILIKE $${params.length + 1} OR c.customer_id ILIKE $${params.length + 1})`);
      params.push(`%${search}%`);
    }
    if (conditions.length) query += ' WHERE ' + conditions.join(' AND ');
    query += ' GROUP BY c.id, u.name ORDER BY c.created_at DESC';

    if (service) {
      query = `SELECT * FROM (${query}) t WHERE $${params.length + 1} = ANY(services)`;
      params.push(service);
    }

    const { rows } = await db.query(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/customers/:id — single customer with full detail
router.get('/:id', async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT c.*, u.name AS sales_rep_name
      FROM customers c
      LEFT JOIN users u ON u.id = c.assigned_sales_rep
      WHERE c.id = $1
    `, [req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Customer not found' });

    // Enforce sales rep can only view their own customers
    if (req.user.role === 'sales_rep' && rows[0].assigned_sales_rep !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const customer = rows[0];

    // Fetch services
    const services = await db.query('SELECT * FROM customer_services WHERE customer_id = $1', [req.params.id]);
    customer.services = services.rows;

    res.json(customer);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/customers — admin, accounts_staff only
router.post('/', authorize('admin','accounts_staff'), async (req, res) => {
  const {
    company_name, contact_person, email, mobile,
    billing_type, assigned_sales_rep, balance_threshold, notes, services
  } = req.body;
  if (!company_name) return res.status(400).json({ error: 'Company name is required' });

  const client = await db.connect();
  try {
    await client.query('BEGIN');

    const { rows } = await client.query(`
      INSERT INTO customers
        (company_name, contact_person, email, mobile, billing_type, assigned_sales_rep, balance_threshold, notes, created_by)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
      RETURNING *
    `, [company_name, contact_person, email, mobile, billing_type || 'prepaid',
        assigned_sales_rep || null, balance_threshold || 500, notes, req.user.id]);

    const customer = rows[0];

    // Insert services
    if (services && services.length) {
      for (const svc of services) {
        await client.query(
          'INSERT INTO customer_services (customer_id, service_type) VALUES ($1, $2)',
          [customer.id, svc]
        );
      }
    }

    // Create new customer alert
    await client.query(`
      INSERT INTO alerts (type, customer_id, target_user_id, message)
      VALUES ('new_customer', $1, NULL, $2)
    `, [customer.id, `New customer onboarded: ${company_name} (${customer.customer_id})`]);

    await client.query('COMMIT');
    res.status(201).json(customer);
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

// PUT /api/customers/:id
router.put('/:id', authorize('admin','accounts_staff'), async (req, res) => {
  const {
    company_name, contact_person, email, mobile,
    billing_type, status, assigned_sales_rep, balance_threshold, notes
  } = req.body;
  try {
    const { rows } = await db.query(`
      UPDATE customers SET
        company_name       = COALESCE($1, company_name),
        contact_person     = COALESCE($2, contact_person),
        email              = COALESCE($3, email),
        mobile             = COALESCE($4, mobile),
        billing_type       = COALESCE($5, billing_type),
        status             = COALESCE($6, status),
        assigned_sales_rep = COALESCE($7, assigned_sales_rep),
        balance_threshold  = COALESCE($8, balance_threshold),
        notes              = COALESCE($9, notes),
        updated_at         = NOW()
      WHERE id = $10 RETURNING *
    `, [company_name, contact_person, email, mobile, billing_type,
        status, assigned_sales_rep, balance_threshold, notes, req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Customer not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/customers/:id/services — update services for a customer
router.put('/:id/services', authorize('admin','accounts_staff'), async (req, res) => {
  const { services } = req.body; // array of { service_type, status }
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM customer_services WHERE customer_id = $1', [req.params.id]);
    for (const svc of services) {
      await client.query(
        'INSERT INTO customer_services (customer_id, service_type, status) VALUES ($1, $2, $3)',
        [req.params.id, svc.service_type, svc.status || 'onboarding']
      );
    }
    await client.query('COMMIT');
    res.json({ message: 'Services updated' });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

module.exports = router;
