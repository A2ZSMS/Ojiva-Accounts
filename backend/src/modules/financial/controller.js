const pool = require('../../config/database');
const Q = require('./queries');

const getTransactions = async (req, res) => {
  try {
    const { rows } = await pool.query(Q.getTransactions, [req.params.customerId]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const createTransaction = async (req, res) => {
  const { customer_id, type, amount, payment_mode, reference_number, notes } = req.body;
  if (!customer_id || !type || !amount) return res.status(400).json({ error: 'customer_id, type and amount are required' });
  if (amount <= 0) return res.status(400).json({ error: 'Amount must be positive' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows } = await client.query(Q.createTransaction, [
      customer_id, type, amount, payment_mode, reference_number, notes, req.user.id
    ]);

    // Check if balance dropped below threshold -> create alert
    const cust = await client.query(Q.getCustomerBalance, [customer_id]);
    const { current_balance, balance_threshold, company_name } = cust.rows[0];
    if (current_balance < balance_threshold) {
      await client.query(Q.insertLowBalanceAlert, [
        customer_id, `Low balance alert: ${company_name} — current balance ₹${current_balance}`
      ]);
    }

    await client.query('COMMIT');
    res.status(201).json(rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
};

const getInvoices = async (req, res) => {
  try {
    const { rows } = await pool.query(Q.getInvoices, [req.params.customerId]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const createInvoice = async (req, res) => {
  const { customer_id, invoice_number, amount, due_date, notes } = req.body;
  if (!customer_id || !invoice_number || !amount) return res.status(400).json({ error: 'customer_id, invoice_number, amount required' });
  try {
    const { rows } = await pool.query(Q.createInvoice, [
      customer_id, invoice_number, amount, due_date || null, notes, req.user.id
    ]);
    res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Invoice number already exists' });
    res.status(500).json({ error: err.message });
  }
};

const updateInvoice = async (req, res) => {
  const { paid_amount, status, notes } = req.body;
  try {
    const { rows } = await pool.query(Q.updateInvoice, [
      paid_amount, status, notes, req.params.id
    ]);
    if (!rows[0]) return res.status(404).json({ error: 'Invoice not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const getSummary = async (req, res) => {
  try {
    const [balances, invoiceSummary, recentPayments] = await Promise.all([
      pool.query(Q.summaryBalances),
      pool.query(Q.summaryInvoices),
      pool.query(Q.summaryPayments),
    ]);
    res.json({
      balances: balances.rows[0],
      invoices: invoiceSummary.rows[0],
      recent_payments: recentPayments.rows,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { getTransactions, createTransaction, getInvoices, createInvoice, updateInvoice, getSummary };
