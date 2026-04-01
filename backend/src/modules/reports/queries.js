// ─── DAILY REPORT QUERIES ───────────────────────────────────
const dailyPayments = `
  SELECT t.*, c.company_name, c.customer_id AS cust_id
  FROM transactions t
  JOIN customers c ON c.id = t.customer_id
  WHERE DATE(t.created_at) = $1
  ORDER BY t.created_at DESC
`;

const dailyNewCustomers = `SELECT * FROM customers WHERE DATE(created_at) = $1`;

const dailyLowBalance = `
  SELECT c.company_name, c.customer_id, c.current_balance, c.balance_threshold,
         u.name AS sales_rep_name
  FROM customers c
  LEFT JOIN users u ON u.id = c.assigned_sales_rep
  WHERE c.current_balance < c.balance_threshold AND c.status = 'active'
  ORDER BY c.current_balance ASC
`;

const dailyOverdueInvoices = `
  SELECT i.*, c.company_name FROM invoices i
  JOIN customers c ON c.id = i.customer_id
  WHERE i.status IN ('overdue','pending') AND i.due_date <= CURRENT_DATE
  ORDER BY i.due_date ASC
`;

// ─── MONTHLY REPORT QUERIES ────────────────────────────────
const monthlyRevenue = `
  SELECT
    SUM(amount) FILTER (WHERE type IN ('top_up','invoice_payment','partial_payment')) AS collected,
    COUNT(*)    FILTER (WHERE type IN ('top_up','invoice_payment','partial_payment')) AS payment_count
  FROM transactions
  WHERE EXTRACT(YEAR FROM created_at) = $1 AND EXTRACT(MONTH FROM created_at) = $2
`;

const monthlyNewCustomers = `
  SELECT COUNT(*) AS count FROM customers
  WHERE EXTRACT(YEAR FROM created_at) = $1 AND EXTRACT(MONTH FROM created_at) = $2
`;

const monthlyServiceStats = `SELECT service_type, COUNT(DISTINCT customer_id) AS total FROM customer_services GROUP BY service_type`;

// ─── EXECUTIVE SUMMARY QUERIES ─────────────────────────────
const executiveCustStats = `
  SELECT
    COUNT(*) AS total,
    COUNT(*) FILTER (WHERE status='active') AS active,
    COUNT(*) FILTER (WHERE status='inactive') AS inactive,
    COUNT(*) FILTER (WHERE status='suspended') AS suspended,
    COUNT(*) FILTER (WHERE DATE(created_at) >= CURRENT_DATE - INTERVAL '30 days') AS new_30d,
    COALESCE(SUM(current_balance),0) AS total_wallet_balance
  FROM customers
`;

const executiveWalletStats = `
  SELECT
    COUNT(*) FILTER (WHERE current_balance < balance_threshold AND status='active') AS low_balance_count,
    COALESCE(SUM(current_balance) FILTER (WHERE status='active'),0) AS active_wallet_total
  FROM customers
`;

const executiveInvoiceStats = `
  SELECT
    COUNT(*) AS total,
    COUNT(*) FILTER (WHERE status='overdue') AS overdue,
    COUNT(*) FILTER (WHERE status='pending') AS pending,
    COUNT(*) FILTER (WHERE status='paid') AS paid,
    COALESCE(SUM(amount) FILTER (WHERE status='overdue'),0) AS overdue_amount,
    COALESCE(SUM(amount - paid_amount) FILTER (WHERE status IN ('pending','overdue')),0) AS outstanding
  FROM invoices
`;

const executiveTxnStats = `
  SELECT
    COALESCE(SUM(amount) FILTER (WHERE type IN ('top_up','invoice_payment','partial_payment') AND created_at >= DATE_TRUNC('month', CURRENT_DATE)),0) AS revenue_mtd,
    COALESCE(SUM(amount) FILTER (WHERE type IN ('top_up','invoice_payment','partial_payment') AND created_at >= DATE_TRUNC('year', CURRENT_DATE) - INTERVAL '3 months'),0) AS revenue_fy
  FROM transactions
`;

const executiveOnboardingStats = `
  SELECT
    COUNT(*) AS total,
    COUNT(*) FILTER (WHERE stage='completed') AS completed,
    COUNT(*) FILTER (WHERE stage NOT IN ('completed','cancelled')) AS in_progress
  FROM onboarding_records
`;

const executiveMigrationStats = `
  SELECT
    COUNT(*) AS total,
    COUNT(*) FILTER (WHERE stage='completed') AS completed,
    COUNT(*) FILTER (WHERE stage NOT IN ('completed','cancelled')) AS in_progress
  FROM migration_records
`;

const executiveAlertStats = `
  SELECT
    COUNT(*) AS total,
    COUNT(*) FILTER (WHERE is_read=FALSE) AS unread,
    COUNT(*) FILTER (WHERE type='low_balance') AS low_balance,
    COUNT(*) FILTER (WHERE type='overdue_invoice') AS overdue_invoice
  FROM alerts
  WHERE created_at >= CURRENT_DATE - INTERVAL '30 days'
`;

const executiveAcctStats = `
  SELECT
    COALESCE(SUM(total_amount) FILTER (WHERE DATE_TRUNC('month',invoice_date)=DATE_TRUNC('month',CURRENT_DATE)),0) AS sales_mtd,
    COUNT(*) FILTER (WHERE DATE_TRUNC('month',invoice_date)=DATE_TRUNC('month',CURRENT_DATE)) AS invoices_mtd
  FROM acct_sales_invoices WHERE status != 'cancelled'
`;

// ─── CUSTOMERS REPORT QUERIES ──────────────────────────────
const customersStatusBreakdown = `
  SELECT status, COUNT(*) AS count,
         ROUND(COUNT(*)*100.0 / NULLIF(SUM(COUNT(*)) OVER(),0), 1) AS pct
  FROM customers GROUP BY status ORDER BY count DESC
`;

const customersServiceBreakdown = `
  SELECT cs.service_type,
         COUNT(DISTINCT cs.customer_id) AS customers,
         ROUND(COUNT(DISTINCT cs.customer_id)*100.0 / NULLIF((SELECT COUNT(*) FROM customers),0), 1) AS pct
  FROM customer_services cs
  JOIN customers c ON c.id = cs.customer_id
  GROUP BY cs.service_type ORDER BY customers DESC
`;

const customersSalesRepPerf = `
  SELECT u.name AS sales_rep,
         COUNT(c.id) AS total_customers,
         COUNT(c.id) FILTER (WHERE c.status='active') AS active_customers,
         COALESCE(SUM(c.current_balance),0) AS wallet_managed,
         COUNT(c.id) FILTER (WHERE c.created_at >= CURRENT_DATE - INTERVAL '30 days') AS new_30d
  FROM users u
  JOIN customers c ON c.assigned_sales_rep = u.id
  WHERE u.role = 'sales_rep'
  GROUP BY u.id, u.name ORDER BY total_customers DESC
`;

const customersMonthlyAcquisition = `
  SELECT TO_CHAR(DATE_TRUNC('month', created_at), 'Mon YYYY') AS month,
         DATE_TRUNC('month', created_at) AS month_date,
         COUNT(*) AS new_customers
  FROM customers
  WHERE created_at >= CURRENT_DATE - INTERVAL '12 months'
  GROUP BY DATE_TRUNC('month', created_at)
  ORDER BY month_date
`;

const customersTopByBalance = `
  SELECT c.company_name, c.customer_id, c.status, c.current_balance,
         u.name AS sales_rep,
         ARRAY_AGG(DISTINCT cs.service_type) FILTER (WHERE cs.service_type IS NOT NULL) AS services
  FROM customers c
  LEFT JOIN users u ON u.id = c.assigned_sales_rep
  LEFT JOIN customer_services cs ON cs.customer_id = c.id
  GROUP BY c.id, u.name ORDER BY c.current_balance DESC LIMIT 10
`;

const customersBillingTypeBreakdown = `
  SELECT COALESCE(billing_type,'Unknown') AS state, COUNT(*) AS customers
  FROM customers GROUP BY billing_type ORDER BY customers DESC LIMIT 10
`;

// ─── FINANCIAL REPORT QUERIES ──────────────────────────────
const financialSummary = `
  SELECT
    COALESCE(SUM(amount) FILTER (WHERE type IN ('top_up','invoice_payment','partial_payment') AND DATE(created_at) BETWEEN $1 AND $2),0) AS total_collected,
    COALESCE(SUM(amount) FILTER (WHERE type = 'charge' AND DATE(created_at) BETWEEN $1 AND $2),0) AS total_charged,
    COUNT(*) FILTER (WHERE DATE(created_at) BETWEEN $1 AND $2) AS total_txns,
    (SELECT COALESCE(SUM(current_balance),0) FROM customers WHERE status='active') AS live_wallet_balance,
    (SELECT COALESCE(SUM(amount-paid_amount),0) FROM invoices WHERE status IN ('pending','overdue')) AS outstanding_dues
  FROM transactions
`;

const financialMonthlyCollections = `
  SELECT TO_CHAR(DATE_TRUNC('month', created_at), 'Mon YY') AS month,
         DATE_TRUNC('month', created_at) AS month_dt,
         COALESCE(SUM(amount) FILTER (WHERE type IN ('top_up','invoice_payment','partial_payment')),0) AS collected,
         COUNT(*) FILTER (WHERE type IN ('top_up','invoice_payment','partial_payment')) AS payments
  FROM transactions
  WHERE created_at >= CURRENT_DATE - INTERVAL '12 months'
  GROUP BY DATE_TRUNC('month', created_at) ORDER BY month_dt
`;

const financialTxnTypeBreakdown = `
  SELECT type, COUNT(*) AS count, COALESCE(SUM(amount),0) AS total
  FROM transactions
  WHERE DATE(created_at) BETWEEN $1 AND $2
  GROUP BY type ORDER BY total DESC
`;

const financialAgingBuckets = `
  SELECT
    COUNT(*) FILTER (WHERE due_date >= CURRENT_DATE) AS current,
    COUNT(*) FILTER (WHERE due_date BETWEEN CURRENT_DATE-30 AND CURRENT_DATE-1) AS overdue_1_30,
    COUNT(*) FILTER (WHERE due_date BETWEEN CURRENT_DATE-60 AND CURRENT_DATE-31) AS overdue_31_60,
    COUNT(*) FILTER (WHERE due_date < CURRENT_DATE-60) AS overdue_60_plus,
    COALESCE(SUM(amount-paid_amount) FILTER (WHERE due_date >= CURRENT_DATE),0) AS amt_current,
    COALESCE(SUM(amount-paid_amount) FILTER (WHERE due_date BETWEEN CURRENT_DATE-30 AND CURRENT_DATE-1),0) AS amt_1_30,
    COALESCE(SUM(amount-paid_amount) FILTER (WHERE due_date BETWEEN CURRENT_DATE-60 AND CURRENT_DATE-31),0) AS amt_31_60,
    COALESCE(SUM(amount-paid_amount) FILTER (WHERE due_date < CURRENT_DATE-60),0) AS amt_60_plus
  FROM invoices WHERE status IN ('pending','overdue')
`;

const financialTopPayers = `
  SELECT c.company_name, c.customer_id,
         COALESCE(SUM(t.amount),0) AS paid,
         COUNT(t.id) AS txn_count,
         c.current_balance
  FROM customers c
  LEFT JOIN transactions t ON t.customer_id = c.id
    AND t.type IN ('top_up','invoice_payment','partial_payment')
    AND DATE(t.created_at) BETWEEN $1 AND $2
  GROUP BY c.id ORDER BY paid DESC LIMIT 10
`;

const financialLowBalance = `
  SELECT c.company_name, c.customer_id, c.current_balance, c.balance_threshold,
         u.name AS sales_rep,
         ROUND((c.current_balance/NULLIF(c.balance_threshold,0))*100,0) AS pct_of_threshold
  FROM customers c
  LEFT JOIN users u ON u.id = c.assigned_sales_rep
  WHERE c.current_balance < c.balance_threshold AND c.status='active'
  ORDER BY c.current_balance ASC
`;

const financialOverdueInvoices = `
  SELECT i.invoice_number, c.company_name, i.amount, i.paid_amount,
         i.amount - i.paid_amount AS pending,
         i.due_date,
         (CURRENT_DATE - i.due_date::DATE)::INT AS days_overdue
  FROM invoices i JOIN customers c ON c.id = i.customer_id
  WHERE i.status IN ('overdue','pending') AND i.due_date < CURRENT_DATE
  ORDER BY days_overdue DESC
`;

const financialPaymentModes = `
  SELECT COALESCE(payment_mode,'unknown') AS mode,
         COUNT(*) AS count,
         COALESCE(SUM(amount),0) AS total
  FROM transactions
  WHERE type IN ('top_up','invoice_payment','partial_payment')
    AND DATE(created_at) BETWEEN $1 AND $2
  GROUP BY payment_mode ORDER BY total DESC
`;

// ─── ONBOARDING REPORT QUERIES ─────────────────────────────
const onboardingStageFunnel = `
  SELECT stage, COUNT(*) AS count,
         ROUND(COUNT(*)*100.0/NULLIF(SUM(COUNT(*)) OVER(),0),1) AS pct
  FROM onboarding_records GROUP BY stage ORDER BY count DESC
`;

const onboardingServiceBreakdown = `
  SELECT service_type,
         COUNT(*) AS total,
         COUNT(*) FILTER (WHERE stage='completed') AS completed,
         COUNT(*) FILTER (WHERE stage='cancelled') AS cancelled,
         COUNT(*) FILTER (WHERE stage NOT IN ('completed','cancelled')) AS in_progress,
         ROUND(COUNT(*) FILTER (WHERE stage='completed')*100.0/NULLIF(COUNT(*),0),1) AS completion_rate
  FROM onboarding_records
  GROUP BY service_type ORDER BY total DESC
`;

const onboardingAssigneeLoad = `
  SELECT u.name AS assignee,
         COUNT(o.id) AS total,
         COUNT(o.id) FILTER (WHERE o.stage='completed') AS completed,
         COUNT(o.id) FILTER (WHERE o.stage NOT IN ('completed','cancelled')) AS active
  FROM users u
  JOIN onboarding_records o ON o.assigned_to = u.id
  GROUP BY u.id, u.name ORDER BY active DESC
`;

const onboardingAvgDaysPerStage = `
  SELECT stage,
         ROUND(AVG(EXTRACT(DAY FROM updated_at - started_at)),1) AS avg_days,
         COUNT(*) AS count
  FROM onboarding_records
  WHERE stage='completed'
  GROUP BY stage
  UNION ALL
  SELECT stage,
         ROUND(AVG(EXTRACT(DAY FROM NOW() - started_at)),1) AS avg_days,
         COUNT(*) AS count
  FROM onboarding_records
  WHERE stage NOT IN ('completed','cancelled')
  GROUP BY stage
  ORDER BY avg_days DESC NULLS LAST
`;

const onboardingRecentCompletions = `
  SELECT o.id, c.company_name, o.service_type, o.stage,
         o.updated_at AS completed_at,
         EXTRACT(DAY FROM o.updated_at - o.started_at)::INT AS days_taken,
         u.name AS assigned_to
  FROM onboarding_records o
  JOIN customers c ON c.id = o.customer_id
  LEFT JOIN users u ON u.id = o.assigned_to
  WHERE o.stage = 'completed'
  ORDER BY o.updated_at DESC LIMIT 10
`;

const onboardingStuckRecords = `
  SELECT o.id, c.company_name, c.customer_id, o.service_type, o.stage,
         EXTRACT(DAY FROM NOW() - o.started_at)::INT AS days_in_stage,
         u.name AS assigned_to
  FROM onboarding_records o
  JOIN customers c ON c.id = o.customer_id
  LEFT JOIN users u ON u.id = o.assigned_to
  WHERE o.stage NOT IN ('completed','cancelled')
    AND o.started_at < NOW() - INTERVAL '30 days'
  ORDER BY days_in_stage DESC
`;

// ─── MIGRATION REPORT QUERIES ──────────────────────────────
const migrationStageFunnel = `
  SELECT stage, COUNT(*) AS count,
         ROUND(COUNT(*)*100.0/NULLIF(SUM(COUNT(*)) OVER(),0),1) AS pct
  FROM migration_records GROUP BY stage ORDER BY count DESC
`;

const migrationServiceBreakdown = `
  SELECT service_type,
         COUNT(*) AS total,
         COUNT(*) FILTER (WHERE stage='completed') AS completed,
         COUNT(*) FILTER (WHERE stage='in_progress' OR stage NOT IN ('completed','cancelled')) AS in_progress,
         COUNT(*) FILTER (WHERE stage='cancelled') AS cancelled,
         ROUND(COUNT(*) FILTER (WHERE stage='completed')*100.0/NULLIF(COUNT(*),0),1) AS completion_rate
  FROM migration_records
  GROUP BY service_type ORDER BY total DESC
`;

const migrationVendorBreakdown = `
  SELECT v.name AS vendor,
         v.services,
         COUNT(m.id) AS migrations,
         COUNT(m.id) FILTER (WHERE m.stage='completed') AS completed,
         ROUND(COUNT(m.id) FILTER (WHERE m.stage='completed')*100.0/NULLIF(COUNT(m.id),0),1) AS success_rate
  FROM vendors v
  LEFT JOIN migration_records m ON m.source_vendor_id = v.id
  GROUP BY v.id, v.name, v.services ORDER BY migrations DESC
`;

const migrationAssigneeLoad = `
  SELECT u.name AS assignee,
         COUNT(m.id) AS total,
         COUNT(m.id) FILTER (WHERE m.stage='completed') AS completed,
         COUNT(m.id) FILTER (WHERE m.stage NOT IN ('completed','cancelled')) AS active,
         ROUND(AVG(EXTRACT(DAY FROM m.updated_at - m.created_at)) FILTER (WHERE m.stage='completed'),1) AS avg_days
  FROM users u
  JOIN migration_records m ON m.assigned_to = u.id
  GROUP BY u.id, u.name ORDER BY active DESC
`;

const migrationRecentCompletions = `
  SELECT m.id, c.company_name, c.customer_id, m.service_type,
         m.updated_at AS completed_at,
         EXTRACT(DAY FROM m.updated_at - m.created_at)::INT AS days_taken,
         v.name AS from_vendor, u.name AS assigned_to
  FROM migration_records m
  JOIN customers c ON c.id = m.customer_id
  LEFT JOIN vendors v ON v.id = m.source_vendor_id
  LEFT JOIN users u ON u.id = m.assigned_to
  WHERE m.stage='completed'
  ORDER BY m.updated_at DESC LIMIT 10
`;

const migrationStuckRecords = `
  SELECT m.id, c.company_name, c.customer_id, m.service_type, m.stage,
         EXTRACT(DAY FROM NOW() - m.created_at)::INT AS days_elapsed,
         v.name AS from_vendor, u.name AS assigned_to
  FROM migration_records m
  JOIN customers c ON c.id = m.customer_id
  LEFT JOIN vendors v ON v.id = m.source_vendor_id
  LEFT JOIN users u ON u.id = m.assigned_to
  WHERE m.stage NOT IN ('completed','cancelled')
    AND m.created_at < NOW() - INTERVAL '30 days'
  ORDER BY days_elapsed DESC
`;

const migrationMonthlyTrend = `
  SELECT TO_CHAR(DATE_TRUNC('month', created_at), 'Mon YY') AS month,
         DATE_TRUNC('month', created_at) AS month_dt,
         COUNT(*) AS started,
         COUNT(*) FILTER (WHERE stage='completed') AS completed
  FROM migration_records
  WHERE created_at >= CURRENT_DATE - INTERVAL '12 months'
  GROUP BY DATE_TRUNC('month', created_at) ORDER BY month_dt
`;

// ─── ALERTS REPORT QUERIES ─────────────────────────────────
const alertsSummary = `
  SELECT
    COUNT(*) AS total,
    COUNT(*) FILTER (WHERE is_read=FALSE) AS unread,
    COUNT(*) FILTER (WHERE is_read=TRUE) AS read,
    COUNT(DISTINCT customer_id) FILTER (WHERE customer_id IS NOT NULL) AS affected_customers,
    ROUND(COUNT(*) FILTER (WHERE is_read=TRUE)*100.0/NULLIF(COUNT(*),0),1) AS read_rate
  FROM alerts
  WHERE DATE(created_at) BETWEEN $1 AND $2
`;

const alertsTypeBreakdown = `
  SELECT type,
         COUNT(*) AS count,
         COUNT(*) FILTER (WHERE is_read=FALSE) AS unread,
         ROUND(COUNT(*)*100.0/NULLIF(SUM(COUNT(*)) OVER(),0),1) AS pct
  FROM alerts
  WHERE DATE(created_at) BETWEEN $1 AND $2
  GROUP BY type ORDER BY count DESC
`;

const alertsDailyTrend = `
  SELECT DATE(created_at) AS day, COUNT(*) AS total,
         COUNT(*) FILTER (WHERE is_read=FALSE) AS unread
  FROM alerts
  WHERE DATE(created_at) BETWEEN $1 AND $2
  GROUP BY DATE(created_at) ORDER BY day
`;

const alertsTopCustomers = `
  SELECT c.company_name, c.customer_id,
         COUNT(a.id) AS alert_count,
         COUNT(a.id) FILTER (WHERE a.is_read=FALSE) AS unread_count,
         MAX(a.created_at) AS last_alert
  FROM customers c
  JOIN alerts a ON a.customer_id = c.id
  WHERE DATE(a.created_at) BETWEEN $1 AND $2
  GROUP BY c.id ORDER BY alert_count DESC LIMIT 10
`;

const alertsUnreadByUser = `
  SELECT u.name AS user_name, u.role,
         COUNT(a.id) AS alerts_for_user,
         COUNT(a.id) FILTER (WHERE a.is_read=FALSE) AS unread
  FROM users u
  LEFT JOIN alerts a ON a.target_user_id = u.id
    AND DATE(a.created_at) BETWEEN $1 AND $2
  GROUP BY u.id, u.name, u.role ORDER BY unread DESC
`;

const alertsRecentAlerts = `
  SELECT a.id, a.type, a.message, a.is_read, a.created_at,
         c.company_name, c.customer_id
  FROM alerts a
  LEFT JOIN customers c ON c.id = a.customer_id
  WHERE DATE(a.created_at) BETWEEN $1 AND $2
  ORDER BY a.created_at DESC LIMIT 50
`;

// ─── ACCOUNTING SUMMARY QUERIES ────────────────────────────
const acctSalesSummary = `
  SELECT
    COUNT(*) AS total_invoices,
    COUNT(*) FILTER (WHERE status='paid') AS paid,
    COUNT(*) FILTER (WHERE status='sent' OR status='draft') AS pending,
    COALESCE(SUM(subtotal),0) AS total_subtotal,
    COALESCE(SUM(cgst_amount),0) AS total_cgst,
    COALESCE(SUM(sgst_amount),0) AS total_sgst,
    COALESCE(SUM(igst_amount),0) AS total_igst,
    COALESCE(SUM(total_amount),0) AS total_with_gst
  FROM acct_sales_invoices
  WHERE invoice_date BETWEEN $1 AND $2 AND status != 'cancelled'
`;

const acctGstSummary = `
  SELECT
    COALESCE(SUM(cgst_amount),0) AS cgst,
    COALESCE(SUM(sgst_amount),0) AS sgst,
    COALESCE(SUM(igst_amount),0) AS igst,
    COALESCE(SUM(cgst_amount + sgst_amount + igst_amount),0) AS total_gst
  FROM acct_sales_invoices
  WHERE invoice_date BETWEEN $1 AND $2 AND status != 'cancelled'
`;

const acctMonthlySales = `
  SELECT TO_CHAR(DATE_TRUNC('month', invoice_date), 'Mon YY') AS month,
         DATE_TRUNC('month', invoice_date) AS month_dt,
         COUNT(*) AS invoices,
         COALESCE(SUM(subtotal),0) AS subtotal,
         COALESCE(SUM(total_amount),0) AS total_with_gst
  FROM acct_sales_invoices
  WHERE invoice_date >= CURRENT_DATE - INTERVAL '12 months' AND status != 'cancelled'
  GROUP BY DATE_TRUNC('month', invoice_date) ORDER BY month_dt
`;

const acctTopCustomers = `
  SELECT customer_name, customer_gstin,
         COUNT(*) AS invoice_count,
         COALESCE(SUM(subtotal),0) AS total_subtotal,
         COALESCE(SUM(total_amount),0) AS total_with_gst
  FROM acct_sales_invoices
  WHERE invoice_date BETWEEN $1 AND $2 AND status != 'cancelled'
  GROUP BY customer_name, customer_gstin ORDER BY total_with_gst DESC LIMIT 10
`;

const acctServiceBreakdown = `
  SELECT i.service_type,
         COUNT(DISTINCT si.id) AS invoices,
         SUM(i.amount) AS revenue
  FROM acct_sales_invoice_items i
  JOIN acct_sales_invoices si ON si.id = i.invoice_id
  WHERE si.invoice_date BETWEEN $1 AND $2 AND si.status != 'cancelled'
  GROUP BY i.service_type ORDER BY revenue DESC
`;

const acctInvoiceStatus = `
  SELECT status,
         COUNT(*) AS count,
         COALESCE(SUM(total_amount),0) AS amount
  FROM acct_sales_invoices
  WHERE invoice_date BETWEEN $1 AND $2
  GROUP BY status ORDER BY count DESC
`;

const acctPlRevenue = `
  SELECT COALESCE(SUM(jl.credit - jl.debit),0) AS net
  FROM acct_journal_lines jl
  JOIN acct_accounts a ON a.id = jl.account_id
  JOIN acct_journal_entries je ON je.id = jl.journal_id
  WHERE a.account_type = 'revenue' AND je.status = 'posted'
    AND DATE(je.entry_date) BETWEEN $1 AND $2
`;

const acctPlExpenses = `
  SELECT COALESCE(SUM(jl.debit - jl.credit),0) AS net
  FROM acct_journal_lines jl
  JOIN acct_accounts a ON a.id = jl.account_id
  JOIN acct_journal_entries je ON je.id = jl.journal_id
  WHERE a.account_type = 'expense' AND je.status = 'posted'
    AND DATE(je.entry_date) BETWEEN $1 AND $2
`;

// ─── TRIGGER MAKE QUERIES ──────────────────────────────────
const triggerMakePayments = `SELECT COALESCE(SUM(amount),0) AS total, COUNT(*) AS count FROM transactions WHERE DATE(created_at) = $1 AND type IN ('top_up','invoice_payment','partial_payment')`;
const triggerMakeNewCust = `SELECT COUNT(*) AS count FROM customers WHERE DATE(created_at) = $1`;
const triggerMakeLowBal = `SELECT COUNT(*) AS count FROM customers WHERE current_balance < balance_threshold AND status='active'`;
const triggerMakeOverdue = `SELECT COUNT(*) AS count FROM invoices WHERE status IN ('overdue','pending') AND due_date <= CURRENT_DATE`;

module.exports = {
  dailyPayments, dailyNewCustomers, dailyLowBalance, dailyOverdueInvoices,
  monthlyRevenue, monthlyNewCustomers, monthlyServiceStats,
  executiveCustStats, executiveWalletStats, executiveInvoiceStats, executiveTxnStats,
  executiveOnboardingStats, executiveMigrationStats, executiveAlertStats, executiveAcctStats,
  customersStatusBreakdown, customersServiceBreakdown, customersSalesRepPerf,
  customersMonthlyAcquisition, customersTopByBalance, customersBillingTypeBreakdown,
  financialSummary, financialMonthlyCollections, financialTxnTypeBreakdown,
  financialAgingBuckets, financialTopPayers, financialLowBalance,
  financialOverdueInvoices, financialPaymentModes,
  onboardingStageFunnel, onboardingServiceBreakdown, onboardingAssigneeLoad,
  onboardingAvgDaysPerStage, onboardingRecentCompletions, onboardingStuckRecords,
  migrationStageFunnel, migrationServiceBreakdown, migrationVendorBreakdown,
  migrationAssigneeLoad, migrationRecentCompletions, migrationStuckRecords, migrationMonthlyTrend,
  alertsSummary, alertsTypeBreakdown, alertsDailyTrend,
  alertsTopCustomers, alertsUnreadByUser, alertsRecentAlerts,
  acctSalesSummary, acctGstSummary, acctMonthlySales,
  acctTopCustomers, acctServiceBreakdown, acctInvoiceStatus,
  acctPlRevenue, acctPlExpenses,
  triggerMakePayments, triggerMakeNewCust, triggerMakeLowBal, triggerMakeOverdue,
};
