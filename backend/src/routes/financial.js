const router = require('express').Router();
const db     = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate, authorize('admin','accounts_staff'));

// GET /api/financial/transactions/:customerId
router.get('/transactions/:customerId', async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT t.*, u.name AS created_by_name
      FROM transactions t
      LEFT JOIN users u ON u.id = t.created_by
      WHERE t.customer_id = $1
      ORDER BY t.created_at DESC
    `, [req.params.customerId]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/financial/transactions — add payment/top-up
router.post('/transactions', async (req, res) => {
  const { customer_id, type, amount, payment_mode, reference_number, notes } = req.body;
  if (!customer_id || !type || !amount) return res.status(400).json({ error: 'customer_id, type and amount are required' });
  if (amount <= 0) return res.status(400).json({ error: 'Amount must be positive' });

  const client = await db.connect();
  try {
    await client.query('BEGIN');

    const { rows } = await client.query(`
      INSERT INTO transactions (customer_id, type, amount, payment_mode, reference_number, notes, created_by)
      VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *
    `, [customer_id, type, amount, payment_mode, reference_number, notes, req.user.id]);

    // Check if balance dropped below threshold → create alert
    const cust = await client.query(
      'SELECT current_balance, balance_threshold, company_name FROM customers WHERE id = $1',
      [customer_id]
    );
    const { current_balance, balance_threshold, company_name } = cust.rows[0];
    if (current_balance < balance_threshold) {
      await client.query(`
        INSERT INTO alerts (type, customer_id, target_user_id, message)
        VALUES ('low_balance', $1, NULL, $2)
      `, [customer_id, `Low balance alert: ${company_name} — current balance ₹${current_balance}`]);
    }

    await client.query('COMMIT');
    res.status(201).json(rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

// GET /api/financial/invoices/:customerId
router.get('/invoices/:customerId', async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT i.*, u.name AS created_by_name
      FROM invoices i
      LEFT JOIN users u ON u.id = i.created_by
      WHERE i.customer_id = $1
      ORDER BY i.created_at DESC
    `, [req.params.customerId]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/financial/invoices
router.post('/invoices', async (req, res) => {
  const { customer_id, invoice_number, amount, due_date, notes } = req.body;
  if (!customer_id || !invoice_number || !amount) return res.status(400).json({ error: 'customer_id, invoice_number, amount required' });
  try {
    const { rows } = await db.query(`
      INSERT INTO invoices (customer_id, invoice_number, amount, due_date, notes, created_by)
      VALUES ($1, $2, $3, $4, $5, $6) RETURNING *
    `, [customer_id, invoice_number, amount, due_date || null, notes, req.user.id]);
    res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Invoice number already exists' });
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/financial/invoices/:id — update paid amount / status
router.put('/invoices/:id', async (req, res) => {
  const { paid_amount, status, notes } = req.body;
  try {
    const { rows } = await db.query(`
      UPDATE invoices SET
        paid_amount = COALESCE($1, paid_amount),
        status      = COALESCE($2, status),
        notes       = COALESCE($3, notes),
        updated_at  = NOW()
      WHERE id = $4 RETURNING *
    `, [paid_amount, status, notes, req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Invoice not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/financial/summary — overall financial summary (admin)
router.get('/summary', authorize('admin'), async (req, res) => {
  try {
    const [balances, invoiceSummary, recentPayments] = await Promise.all([
      db.query(`
        SELECT
          COUNT(*) AS total_customers,
          SUM(current_balance) AS total_wallet_balance,
          COUNT(*) FILTER (WHERE current_balance < balance_threshold) AS low_balance_count
        FROM customers WHERE status = 'active'
      `),
      db.query(`
        SELECT
          SUM(amount) AS total_invoiced,
          SUM(paid_amount) AS total_collected,
          SUM(amount - paid_amount) FILTER (WHERE status != 'paid') AS total_pending,
          COUNT(*) FILTER (WHERE status = 'overdue') AS overdue_count
        FROM invoices
      `),
      db.query(`
        SELECT t.*, c.company_name, c.customer_id AS cust_id
        FROM transactions t
        JOIN customers c ON c.id = t.customer_id
        WHERE t.type IN ('top_up','invoice_payment','partial_payment')
        ORDER BY t.created_at DESC LIMIT 10
      `)
    ]);
    res.json({
      balances: balances.rows[0],
      invoices: invoiceSummary.rows[0],
      recent_payments: recentPayments.rows
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
