// ─── CHART OF ACCOUNTS ─────────────────────────────────────
const accountsList = `SELECT * FROM acct_accounts`;
const accountsListByType = `SELECT * FROM acct_accounts WHERE account_type = $1 ORDER BY code`;
const accountsListAll = `SELECT * FROM acct_accounts ORDER BY code`;

const accountsCreate = `
  INSERT INTO acct_accounts (code, name, account_type, parent_code, description)
  VALUES ($1,$2,$3,$4,$5) RETURNING *
`;

const accountsUpdate = `
  UPDATE acct_accounts SET
    name = COALESCE($1, name),
    is_active = COALESCE($2, is_active),
    description = COALESCE($3, description)
  WHERE id = $4 RETURNING *
`;

// ─── JOURNAL ENTRIES ───────────────────────────────────────
const journalEntriesListBase = `
  SELECT je.*, u.name AS created_by_name,
    (SELECT SUM(debit) FROM acct_journal_lines WHERE journal_id = je.id) AS total_amount
  FROM acct_journal_entries je
  LEFT JOIN users u ON u.id = je.created_by
`;

const journalEntryGetById = `SELECT je.*, u.name AS created_by_name FROM acct_journal_entries je LEFT JOIN users u ON u.id = je.created_by WHERE je.id = $1`;

const journalEntryGetLines = `
  SELECT jl.*, a.code AS account_code, a.name AS account_name, a.account_type
  FROM acct_journal_lines jl
  JOIN acct_accounts a ON a.id = jl.account_id
  WHERE jl.journal_id = $1
  ORDER BY jl.debit DESC, a.code
`;

const journalEntryNextNumber = `SELECT 'JE-' || LPAD(nextval('acct_je_seq')::TEXT, 4, '0') AS entry_number`;

const journalEntryInsert = `
  INSERT INTO acct_journal_entries (entry_number, entry_date, narration, reference, status, created_by)
  VALUES ($1,$2,$3,$4,$5,$6) RETURNING *
`;

const journalLineInsert = `
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit, description)
  VALUES ($1,$2,$3,$4,$5)
`;

const journalEntryGetPosted = `SELECT * FROM acct_journal_entries WHERE id = $1 AND status = $2`;

const journalEntrySetReversed = `UPDATE acct_journal_entries SET status = 'reversed' WHERE id = $1`;

const journalEntryGetLinesByJournal = `SELECT * FROM acct_journal_lines WHERE journal_id = $1`;

const journalEntryInsertReversal = `
  INSERT INTO acct_journal_entries (entry_number, entry_date, narration, reference, status, created_by)
  VALUES ($1, CURRENT_DATE, $2, $3, 'posted', $4) RETURNING *
`;

// ─── GENERAL LEDGER ────────────────────────────────────────
const ledgerGetAccount = `SELECT * FROM acct_accounts WHERE id = $1`;

const ledgerOpeningBase = `
  SELECT COALESCE(SUM(jl.debit),0) AS total_debit, COALESCE(SUM(jl.credit),0) AS total_credit
  FROM acct_journal_lines jl
  JOIN acct_journal_entries je ON je.id = jl.journal_id
  WHERE jl.account_id = $1 AND je.status = 'posted'
`;

const ledgerEntriesBase = `
  SELECT jl.debit, jl.credit, jl.description AS line_desc,
         je.entry_number, je.entry_date, je.narration, je.id AS journal_id
  FROM acct_journal_lines jl
  JOIN acct_journal_entries je ON je.id = jl.journal_id
  WHERE jl.account_id = $1 AND je.status = 'posted'
`;

// ─── TRIAL BALANCE ─────────────────────────────────────────
const trialBalanceBase = `
  SELECT a.id, a.code, a.name, a.account_type,
    COALESCE(SUM(jl.debit), 0) AS total_debit,
    COALESCE(SUM(jl.credit), 0) AS total_credit
  FROM acct_accounts a
  LEFT JOIN acct_journal_lines jl ON jl.account_id = a.id
  LEFT JOIN acct_journal_entries je ON je.id = jl.journal_id AND je.status = 'posted'
`;

// ─── PROFIT & LOSS ─────────────────────────────────────────
const profitLossBase = `
  SELECT a.id, a.code, a.name, a.account_type,
    COALESCE(SUM(jl.debit), 0) AS total_debit,
    COALESCE(SUM(jl.credit), 0) AS total_credit
  FROM acct_accounts a
  JOIN acct_journal_lines jl ON jl.account_id = a.id
  JOIN acct_journal_entries je ON je.id = jl.journal_id AND je.status = 'posted'
  WHERE a.account_type IN ('revenue','expense')
`;

// ─── BALANCE SHEET ─────────────────────────────────────────
const balanceSheet = `
  SELECT a.id, a.code, a.name, a.account_type,
    COALESCE(SUM(jl.debit), 0) AS total_debit,
    COALESCE(SUM(jl.credit), 0) AS total_credit
  FROM acct_accounts a
  JOIN acct_journal_lines jl ON jl.account_id = a.id
  JOIN acct_journal_entries je ON je.id = jl.journal_id AND je.status = 'posted' AND je.entry_date <= $1
  GROUP BY a.id, a.code, a.name, a.account_type
  ORDER BY a.code
`;

// ─── SALES INVOICES ────────────────────────────────────────
const salesInvoicesListBase = `SELECT si.*, c.customer_id AS cust_code FROM acct_sales_invoices si LEFT JOIN customers c ON c.id = si.customer_id WHERE 1=1`;

const salesInvoiceGetById = `SELECT si.*, c.customer_id AS cust_code FROM acct_sales_invoices si LEFT JOIN customers c ON c.id = si.customer_id WHERE si.id = $1`;

const salesInvoiceGetItems = `SELECT * FROM acct_sales_invoice_items WHERE invoice_id = $1 ORDER BY id`;

const salesInvoiceCount = `SELECT COUNT(*) FROM acct_sales_invoices`;

const salesInvoiceInsert = `
  INSERT INTO acct_sales_invoices (invoice_number, invoice_date, customer_id, customer_name, customer_gstin, customer_state,
    subtotal, cgst_rate, sgst_rate, igst_rate, cgst_amount, sgst_amount, igst_amount, total_amount, journal_id, notes, created_by)
  VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17) RETURNING *
`;

const salesInvoiceItemInsert = `
  INSERT INTO acct_sales_invoice_items (invoice_id, service_type, description, quantity, rate, amount, hsn_sac_code)
  VALUES ($1,$2,$3,$4,$5,$6,$7)
`;

const salesInvoiceJournalInsert = `
  INSERT INTO acct_journal_entries (entry_number, entry_date, narration, reference, status, created_by)
  VALUES ($1,$2,$3,$4,'posted',$5) RETURNING *
`;

const salesInvoiceJournalLineInsert = `INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit, description) VALUES ($1,$2,$3,$4,$5)`;

const salesInvoiceJournalLineInsertNodesc = `INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES ($1,$2,0,$3)`;

const accountByCode = `SELECT id FROM acct_accounts WHERE code = $1`;

// ─── SALES REPORT ──────────────────────────────────────────
const salesReportSummaryBase = `
  SELECT COUNT(*) AS invoice_count,
    COALESCE(SUM(subtotal),0) AS total_sales,
    COALESCE(SUM(cgst_amount),0) AS total_cgst,
    COALESCE(SUM(sgst_amount),0) AS total_sgst,
    COALESCE(SUM(igst_amount),0) AS total_igst,
    COALESCE(SUM(total_amount),0) AS grand_total
  FROM acct_sales_invoices si WHERE status != 'cancelled'
`;

const salesReportByCustomerBase = `
  SELECT si.customer_name, COUNT(*) AS invoices, SUM(si.total_amount) AS total
  FROM acct_sales_invoices si WHERE si.status != 'cancelled'
`;

const salesReportByServiceBase = `
  SELECT sii.service_type, COUNT(*) AS items, SUM(sii.amount) AS total
  FROM acct_sales_invoice_items sii
  JOIN acct_sales_invoices si ON si.id = sii.invoice_id
  WHERE si.status != 'cancelled'
`;

// ─── BANK TRANSACTIONS ────────────────────────────────────
const bankTransactionsListBase = `
  SELECT bt.*, a.name AS bank_name, je.entry_number AS matched_entry
  FROM acct_bank_transactions bt
  JOIN acct_accounts a ON a.id = bt.bank_account_id
  LEFT JOIN acct_journal_entries je ON je.id = bt.journal_id
  WHERE 1=1
`;

const bankTransactionCreate = `
  INSERT INTO acct_bank_transactions (bank_account_id, txn_date, description, reference, debit, credit, balance)
  VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *
`;

const bankTransactionReconcile = `UPDATE acct_bank_transactions SET is_reconciled = TRUE, journal_id = $1 WHERE id = $2 RETURNING *`;

const bankTransactionUnreconcile = `UPDATE acct_bank_transactions SET is_reconciled = FALSE, journal_id = NULL WHERE id = $1 RETURNING *`;

const bankReconciliationStats = `
  SELECT COUNT(*) AS total,
    COUNT(*) FILTER (WHERE is_reconciled) AS reconciled,
    COUNT(*) FILTER (WHERE NOT is_reconciled) AS unreconciled,
    COALESCE(SUM(credit) - SUM(debit), 0) AS bank_balance
  FROM acct_bank_transactions WHERE bank_account_id = $1
`;

const bankReconciliationBookBalance = `
  SELECT COALESCE(SUM(jl.debit) - SUM(jl.credit), 0) AS balance
  FROM acct_journal_lines jl
  JOIN acct_journal_entries je ON je.id = jl.journal_id AND je.status = 'posted'
  WHERE jl.account_id = $1
`;

// ─── BANK ACCOUNTS ─────────────────────────────────────────
const bankAccountsList = `SELECT * FROM acct_accounts WHERE account_type = 'asset' AND (code LIKE '1002%' OR code LIKE '1003%' OR name ILIKE '%bank%' OR name ILIKE '%hdfc%' OR name ILIKE '%icici%' OR name ILIKE '%sbi%' OR name ILIKE '%current%') ORDER BY code`;

// ─── SEND INVOICE EMAIL ────────────────────────────────────
const sendEmailGetInvoice = `SELECT * FROM acct_sales_invoices WHERE id = $1`;
const sendEmailGetItems = `SELECT * FROM acct_sales_invoice_items WHERE invoice_id = $1 ORDER BY id`;

module.exports = {
  accountsList, accountsListByType, accountsListAll, accountsCreate, accountsUpdate,
  journalEntriesListBase, journalEntryGetById, journalEntryGetLines,
  journalEntryNextNumber, journalEntryInsert, journalLineInsert,
  journalEntryGetPosted, journalEntrySetReversed, journalEntryGetLinesByJournal, journalEntryInsertReversal,
  ledgerGetAccount, ledgerOpeningBase, ledgerEntriesBase,
  trialBalanceBase,
  profitLossBase,
  balanceSheet,
  salesInvoicesListBase, salesInvoiceGetById, salesInvoiceGetItems,
  salesInvoiceCount, salesInvoiceInsert, salesInvoiceItemInsert,
  salesInvoiceJournalInsert, salesInvoiceJournalLineInsert, salesInvoiceJournalLineInsertNodesc,
  accountByCode,
  salesReportSummaryBase, salesReportByCustomerBase, salesReportByServiceBase,
  bankTransactionsListBase, bankTransactionCreate, bankTransactionReconcile, bankTransactionUnreconcile,
  bankReconciliationStats, bankReconciliationBookBalance,
  bankAccountsList,
  sendEmailGetInvoice, sendEmailGetItems,
};
