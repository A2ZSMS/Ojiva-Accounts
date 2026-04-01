const getTransactions = `
      SELECT t.*, u.name AS created_by_name
      FROM transactions t
      LEFT JOIN users u ON u.id = t.created_by
      WHERE t.customer_id = $1
      ORDER BY t.created_at DESC
    `;

const createTransaction = `
      INSERT INTO transactions (customer_id, type, amount, payment_mode, reference_number, notes, created_by)
      VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *
    `;

const getCustomerBalance = 'SELECT current_balance, balance_threshold, company_name FROM customers WHERE id = $1';

const insertLowBalanceAlert = `
        INSERT INTO alerts (type, customer_id, target_user_id, message)
        VALUES ('low_balance', $1, NULL, $2)
      `;

const getInvoices = `
      SELECT i.*, u.name AS created_by_name
      FROM invoices i
      LEFT JOIN users u ON u.id = i.created_by
      WHERE i.customer_id = $1
      ORDER BY i.created_at DESC
    `;

const createInvoice = `
      INSERT INTO invoices (customer_id, invoice_number, amount, due_date, notes, created_by)
      VALUES ($1, $2, $3, $4, $5, $6) RETURNING *
    `;

const updateInvoice = `
      UPDATE invoices SET
        paid_amount = COALESCE($1, paid_amount),
        status      = COALESCE($2, status),
        notes       = COALESCE($3, notes),
        updated_at  = NOW()
      WHERE id = $4 RETURNING *
    `;

const summaryBalances = `
        SELECT
          COUNT(*) AS total_customers,
          SUM(current_balance) AS total_wallet_balance,
          COUNT(*) FILTER (WHERE current_balance < balance_threshold) AS low_balance_count
        FROM customers WHERE status = 'active'
      `;

const summaryInvoices = `
        SELECT
          SUM(amount) AS total_invoiced,
          SUM(paid_amount) AS total_collected,
          SUM(amount - paid_amount) FILTER (WHERE status != 'paid') AS total_pending,
          COUNT(*) FILTER (WHERE status = 'overdue') AS overdue_count
        FROM invoices
      `;

const summaryPayments = `
        SELECT t.*, c.company_name, c.customer_id AS cust_id
        FROM transactions t
        JOIN customers c ON c.id = t.customer_id
        WHERE t.type IN ('top_up','invoice_payment','partial_payment')
        ORDER BY t.created_at DESC LIMIT 10
      `;

module.exports = {
  getTransactions,
  createTransaction,
  getCustomerBalance,
  insertLowBalanceAlert,
  getInvoices,
  createInvoice,
  updateInvoice,
  summaryBalances,
  summaryInvoices,
  summaryPayments,
};
