const router = require('express').Router();
const db     = require('../config/database');
const https  = require('https');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate, authorize('admin'));

// GET /api/reports/daily — daily summary data
router.get('/daily', async (req, res) => {
  const date = req.query.date || new Date().toISOString().split('T')[0];
  try {
    const [payments, newCustomers, lowBalance, overdueInvoices] = await Promise.all([
      db.query(`
        SELECT t.*, c.company_name, c.customer_id AS cust_id
        FROM transactions t
        JOIN customers c ON c.id = t.customer_id
        WHERE DATE(t.created_at) = $1
        ORDER BY t.created_at DESC
      `, [date]),
      db.query(`
        SELECT * FROM customers WHERE DATE(created_at) = $1
      `, [date]),
      db.query(`
        SELECT c.company_name, c.customer_id, c.current_balance, c.balance_threshold,
               u.name AS sales_rep_name
        FROM customers c
        LEFT JOIN users u ON u.id = c.assigned_sales_rep
        WHERE c.current_balance < c.balance_threshold AND c.status = 'active'
        ORDER BY c.current_balance ASC
      `),
      db.query(`
        SELECT i.*, c.company_name FROM invoices i
        JOIN customers c ON c.id = i.customer_id
        WHERE i.status IN ('overdue','pending') AND i.due_date <= CURRENT_DATE
        ORDER BY i.due_date ASC
      `),
    ]);

    const report = {
      date,
      payments_received: {
        count: payments.rows.filter(r => ['top_up','invoice_payment','partial_payment'].includes(r.type)).length,
        total: payments.rows.filter(r => ['top_up','invoice_payment','partial_payment'].includes(r.type))
                            .reduce((s, r) => s + parseFloat(r.amount), 0),
        records: payments.rows,
      },
      new_customers: { count: newCustomers.rows.length, records: newCustomers.rows },
      low_balance:   { count: lowBalance.rows.length, records: lowBalance.rows },
      overdue_invoices: { count: overdueInvoices.rows.length, records: overdueInvoices.rows },
    };

    res.json(report);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/reports/monthly — monthly summary
router.get('/monthly', async (req, res) => {
  const year  = req.query.year  || new Date().getFullYear();
  const month = req.query.month || (new Date().getMonth() + 1);
  try {
    const [revenue, newCustomers, serviceStats] = await Promise.all([
      db.query(`
        SELECT
          SUM(amount) FILTER (WHERE type IN ('top_up','invoice_payment','partial_payment')) AS collected,
          COUNT(*)    FILTER (WHERE type IN ('top_up','invoice_payment','partial_payment')) AS payment_count
        FROM transactions
        WHERE EXTRACT(YEAR FROM created_at) = $1 AND EXTRACT(MONTH FROM created_at) = $2
      `, [year, month]),
      db.query(`
        SELECT COUNT(*) AS count FROM customers
        WHERE EXTRACT(YEAR FROM created_at) = $1 AND EXTRACT(MONTH FROM created_at) = $2
      `, [year, month]),
      db.query(`
        SELECT service_type, COUNT(DISTINCT customer_id) AS total
        FROM customer_services GROUP BY service_type
      `),
    ]);

    res.json({
      period: `${year}-${String(month).padStart(2,'0')}`,
      revenue: revenue.rows[0],
      new_customers: newCustomers.rows[0].count,
      service_breakdown: serviceStats.rows,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/reports/trigger-make — send report to Make.com webhook
router.post('/trigger-make', async (req, res) => {
  const webhookUrl = process.env.MAKE_WEBHOOK_URL;
  if (!webhookUrl) return res.status(400).json({ error: 'Make.com webhook URL not configured' });

  try {
    // Build today's report
    const date = new Date().toISOString().split('T')[0];
    const [payments, newCust, lowBal, overdue] = await Promise.all([
      db.query(`SELECT COALESCE(SUM(amount),0) AS total, COUNT(*) AS count FROM transactions WHERE DATE(created_at) = $1 AND type IN ('top_up','invoice_payment','partial_payment')`, [date]),
      db.query(`SELECT COUNT(*) AS count FROM customers WHERE DATE(created_at) = $1`, [date]),
      db.query(`SELECT COUNT(*) AS count FROM customers WHERE current_balance < balance_threshold AND status='active'`),
      db.query(`SELECT COUNT(*) AS count FROM invoices WHERE status IN ('overdue','pending') AND due_date <= CURRENT_DATE`),
    ]);

    const payload = JSON.stringify({
      date,
      payments_collected: { total: payments.rows[0].total, count: payments.rows[0].count },
      new_customers_today: newCust.rows[0].count,
      low_balance_count: lowBal.rows[0].count,
      overdue_invoice_count: overdue.rows[0].count,
      generated_by: req.user.name,
      generated_at: new Date().toISOString(),
    });

    // POST to Make.com webhook
    const url = new URL(webhookUrl);
    const options = {
      hostname: url.hostname, path: url.pathname + url.search,
      method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }
    };
    const makeReq = https.request(options, (makeRes) => {
      res.json({ message: 'Report sent to Make.com', status: makeRes.statusCode });
    });
    makeReq.on('error', (e) => res.status(500).json({ error: e.message }));
    makeReq.write(payload);
    makeReq.end();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
