const pool       = require('../../config/database');
const nodemailer = require('nodemailer');
const Q          = require('./queries');

// ============================================================
// CHART OF ACCOUNTS
// ============================================================

const listAccounts = async (req, res) => {
  try {
    const { type } = req.query;
    let query = Q.accountsList;
    const params = [];
    if (type) {
      query = Q.accountsListByType;
      params.push(type);
    } else {
      query = Q.accountsListAll;
    }
    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const createAccount = async (req, res) => {
  const { code, name, account_type, parent_code, description } = req.body;
  if (!code || !name || !account_type) return res.status(400).json({ error: 'code, name, account_type required' });
  try {
    const { rows } = await pool.query(Q.accountsCreate, [code, name, account_type, parent_code || null, description || null]);
    res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Account code already exists' });
    res.status(500).json({ error: err.message });
  }
};

const updateAccount = async (req, res) => {
  const { name, is_active, description } = req.body;
  try {
    const { rows } = await pool.query(Q.accountsUpdate, [name, is_active, description, req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Account not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ============================================================
// JOURNAL ENTRIES
// ============================================================

const listJournalEntries = async (req, res) => {
  try {
    const { from, to, status } = req.query;
    let query = Q.journalEntriesListBase;
    const params = [];
    const conditions = [];
    if (from) { conditions.push(`je.entry_date >= $${params.length + 1}`); params.push(from); }
    if (to) { conditions.push(`je.entry_date <= $${params.length + 1}`); params.push(to); }
    if (status) { conditions.push(`je.status = $${params.length + 1}`); params.push(status); }
    if (conditions.length) query += ' WHERE ' + conditions.join(' AND ');
    query += ' ORDER BY je.entry_date DESC, je.created_at DESC';
    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const getJournalEntry = async (req, res) => {
  try {
    const [entry, lines] = await Promise.all([
      pool.query(Q.journalEntryGetById, [req.params.id]),
      pool.query(Q.journalEntryGetLines, [req.params.id]),
    ]);
    if (!entry.rows[0]) return res.status(404).json({ error: 'Entry not found' });
    res.json({ ...entry.rows[0], lines: lines.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const createJournalEntry = async (req, res) => {
  const { entry_date, narration, reference, lines, status: entryStatus } = req.body;
  if (!narration || !lines || lines.length < 2) {
    return res.status(400).json({ error: 'narration and at least 2 lines required' });
  }
  const totalDebit = lines.reduce((s, l) => s + parseFloat(l.debit || 0), 0);
  const totalCredit = lines.reduce((s, l) => s + parseFloat(l.credit || 0), 0);
  if (Math.abs(totalDebit - totalCredit) > 0.01) {
    return res.status(400).json({ error: `Entry not balanced. Debit: ${totalDebit}, Credit: ${totalCredit}` });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const numResult = await client.query(Q.journalEntryNextNumber);
    const entry_number = numResult.rows[0].entry_number;

    const { rows } = await client.query(Q.journalEntryInsert,
      [entry_number, entry_date || new Date(), narration, reference || null, entryStatus || 'posted', req.user.id]
    );
    const entryId = rows[0].id;

    for (const line of lines) {
      await client.query(Q.journalLineInsert,
        [entryId, line.account_id, parseFloat(line.debit || 0), parseFloat(line.credit || 0), line.description || null]
      );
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

const reverseJournalEntry = async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const orig = await client.query(Q.journalEntryGetPosted, [req.params.id, 'posted']);
    if (!orig.rows[0]) { await client.query('ROLLBACK'); return res.status(400).json({ error: 'Entry not found or not posted' }); }

    await client.query(Q.journalEntrySetReversed, [req.params.id]);

    const origLines = await client.query(Q.journalEntryGetLinesByJournal, [req.params.id]);
    const numResult = await client.query(Q.journalEntryNextNumber);

    const { rows } = await client.query(Q.journalEntryInsertReversal,
      [numResult.rows[0].entry_number, `Reversal of ${orig.rows[0].entry_number}: ${orig.rows[0].narration}`, orig.rows[0].entry_number, req.user.id]
    );

    for (const line of origLines.rows) {
      await client.query(Q.journalLineInsert,
        [rows[0].id, line.account_id, line.credit, line.debit, `Reversal: ${line.description || ''}`]
      );
    }

    await client.query('COMMIT');
    res.json(rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
};

// ============================================================
// GENERAL LEDGER
// ============================================================

const getLedger = async (req, res) => {
  try {
    const { from, to } = req.query;
    const account = await pool.query(Q.ledgerGetAccount, [req.params.accountId]);
    if (!account.rows[0]) return res.status(404).json({ error: 'Account not found' });

    const acct = account.rows[0];
    const isDebitNormal = ['asset', 'expense'].includes(acct.account_type);

    let openingQuery = Q.ledgerOpeningBase;
    const openingParams = [req.params.accountId];
    if (from) {
      openingQuery += ` AND je.entry_date < $${openingParams.length + 1}`;
      openingParams.push(from);
    }
    const openingResult = await pool.query(openingQuery, openingParams);
    const ob = openingResult.rows[0];
    const openingBalance = isDebitNormal
      ? parseFloat(ob.total_debit) - parseFloat(ob.total_credit)
      : parseFloat(ob.total_credit) - parseFloat(ob.total_debit);

    let entriesQuery = Q.ledgerEntriesBase;
    const entriesParams = [req.params.accountId];
    if (from) { entriesQuery += ` AND je.entry_date >= $${entriesParams.length + 1}`; entriesParams.push(from); }
    if (to) { entriesQuery += ` AND je.entry_date <= $${entriesParams.length + 1}`; entriesParams.push(to); }
    entriesQuery += ' ORDER BY je.entry_date, je.created_at';

    const entries = await pool.query(entriesQuery, entriesParams);

    let running = openingBalance;
    const ledgerEntries = entries.rows.map(e => {
      if (isDebitNormal) {
        running += parseFloat(e.debit) - parseFloat(e.credit);
      } else {
        running += parseFloat(e.credit) - parseFloat(e.debit);
      }
      return { ...e, running_balance: running };
    });

    res.json({
      account: acct,
      opening_balance: openingBalance,
      entries: ledgerEntries,
      closing_balance: running,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ============================================================
// TRIAL BALANCE
// ============================================================

const getTrialBalance = async (req, res) => {
  try {
    const { from, to } = req.query;
    let query = Q.trialBalanceBase;
    const params = [];
    const conditions = [];
    if (from) { conditions.push(`je.entry_date >= $${params.length + 1}`); params.push(from); }
    if (to) { conditions.push(`je.entry_date <= $${params.length + 1}`); params.push(to); }
    if (conditions.length) query += ' AND ' + conditions.join(' AND ');
    query += ' GROUP BY a.id, a.code, a.name, a.account_type HAVING COALESCE(SUM(jl.debit),0) > 0 OR COALESCE(SUM(jl.credit),0) > 0 ORDER BY a.code';

    const { rows } = await pool.query(query, params);

    const accounts = rows.map(r => {
      const isDebitNormal = ['asset', 'expense'].includes(r.account_type);
      const net = parseFloat(r.total_debit) - parseFloat(r.total_credit);
      return {
        ...r,
        total_debit: parseFloat(r.total_debit),
        total_credit: parseFloat(r.total_credit),
        balance: Math.abs(net),
        balance_type: net >= 0 ? 'debit' : 'credit',
      };
    });

    const totals = {
      debit: accounts.filter(a => a.balance_type === 'debit').reduce((s, a) => s + a.balance, 0),
      credit: accounts.filter(a => a.balance_type === 'credit').reduce((s, a) => s + a.balance, 0),
    };

    res.json({ period: { from: from || 'beginning', to: to || 'now' }, accounts, totals });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ============================================================
// PROFIT & LOSS
// ============================================================

const getProfitLoss = async (req, res) => {
  try {
    const { from, to } = req.query;
    let query = Q.profitLossBase;
    const params = [];
    if (from) { query += ` AND je.entry_date >= $${params.length + 1}`; params.push(from); }
    if (to) { query += ` AND je.entry_date <= $${params.length + 1}`; params.push(to); }
    query += ' GROUP BY a.id, a.code, a.name, a.account_type ORDER BY a.account_type DESC, a.code';

    const { rows } = await pool.query(query, params);

    const revenue = rows
      .filter(r => r.account_type === 'revenue')
      .map(r => ({ ...r, amount: parseFloat(r.total_credit) - parseFloat(r.total_debit) }));
    const expenses = rows
      .filter(r => r.account_type === 'expense')
      .map(r => ({ ...r, amount: parseFloat(r.total_debit) - parseFloat(r.total_credit) }));

    const totalRevenue = revenue.reduce((s, r) => s + r.amount, 0);
    const totalExpenses = expenses.reduce((s, r) => s + r.amount, 0);

    res.json({
      period: { from: from || 'beginning', to: to || 'now' },
      revenue,
      expenses,
      total_revenue: totalRevenue,
      total_expenses: totalExpenses,
      net_profit: totalRevenue - totalExpenses,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ============================================================
// BALANCE SHEET
// ============================================================

const getBalanceSheet = async (req, res) => {
  try {
    const asOf = req.query.as_of || new Date().toISOString().split('T')[0];

    const { rows } = await pool.query(Q.balanceSheet, [asOf]);

    const assets = rows
      .filter(r => r.account_type === 'asset')
      .map(r => ({ ...r, balance: parseFloat(r.total_debit) - parseFloat(r.total_credit) }))
      .filter(r => Math.abs(r.balance) > 0.01);

    const liabilities = rows
      .filter(r => r.account_type === 'liability')
      .map(r => ({ ...r, balance: parseFloat(r.total_credit) - parseFloat(r.total_debit) }))
      .filter(r => Math.abs(r.balance) > 0.01);

    const equity = rows
      .filter(r => r.account_type === 'equity')
      .map(r => ({ ...r, balance: parseFloat(r.total_credit) - parseFloat(r.total_debit) }))
      .filter(r => Math.abs(r.balance) > 0.01);

    // Calculate current P&L and add to retained earnings
    const plRows = rows.filter(r => ['revenue', 'expense'].includes(r.account_type));
    const plRevenue = plRows.filter(r => r.account_type === 'revenue').reduce((s, r) => s + parseFloat(r.total_credit) - parseFloat(r.total_debit), 0);
    const plExpenses = plRows.filter(r => r.account_type === 'expense').reduce((s, r) => s + parseFloat(r.total_debit) - parseFloat(r.total_credit), 0);
    const netPL = plRevenue - plExpenses;

    // Add net P&L to equity as "Current Year Profit/Loss"
    if (Math.abs(netPL) > 0.01) {
      equity.push({ code: '—', name: 'Current Year Profit / (Loss)', account_type: 'equity', balance: netPL });
    }

    const totalAssets = assets.reduce((s, a) => s + a.balance, 0);
    const totalLiabilities = liabilities.reduce((s, a) => s + a.balance, 0);
    const totalEquity = equity.reduce((s, a) => s + a.balance, 0);

    res.json({
      as_of: asOf,
      assets, liabilities, equity,
      total_assets: totalAssets,
      total_liabilities: totalLiabilities,
      total_equity: totalEquity,
      balanced: Math.abs(totalAssets - (totalLiabilities + totalEquity)) < 0.01,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ============================================================
// SALES INVOICES
// ============================================================

const listSalesInvoices = async (req, res) => {
  try {
    const { from, to, status, customer_id } = req.query;
    let query = Q.salesInvoicesListBase;
    const params = [];
    if (from) { query += ` AND si.invoice_date >= $${params.length + 1}`; params.push(from); }
    if (to) { query += ` AND si.invoice_date <= $${params.length + 1}`; params.push(to); }
    if (status) { query += ` AND si.status = $${params.length + 1}`; params.push(status); }
    if (customer_id) { query += ` AND si.customer_id = $${params.length + 1}`; params.push(customer_id); }
    query += ' ORDER BY si.invoice_date DESC';
    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const getSalesInvoice = async (req, res) => {
  try {
    const [inv, items] = await Promise.all([
      pool.query(Q.salesInvoiceGetById, [req.params.id]),
      pool.query(Q.salesInvoiceGetItems, [req.params.id]),
    ]);
    if (!inv.rows[0]) return res.status(404).json({ error: 'Invoice not found' });
    res.json({ ...inv.rows[0], items: items.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const createSalesInvoice = async (req, res) => {
  const { customer_id, customer_name, customer_gstin, customer_state, invoice_date, items, notes } = req.body;
  if (!customer_name || !items || !items.length) {
    return res.status(400).json({ error: 'customer_name and items required' });
  }

  const subtotal = items.reduce((s, i) => s + parseFloat(i.quantity || 1) * parseFloat(i.rate), 0);
  const isIntraState = (customer_state || '').toLowerCase() === 'telangana';
  const cgst_rate = isIntraState ? 9 : 0;
  const sgst_rate = isIntraState ? 9 : 0;
  const igst_rate = isIntraState ? 0 : 18;
  const cgst_amount = Math.round(subtotal * cgst_rate) / 100;
  const sgst_amount = Math.round(subtotal * sgst_rate) / 100;
  const igst_amount = Math.round(subtotal * igst_rate) / 100;
  const total_amount = subtotal + cgst_amount + sgst_amount + igst_amount;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Generate invoice number
    const countResult = await client.query(Q.salesInvoiceCount);
    const invNum = `OJVA/25-26/${String(parseInt(countResult.rows[0].count) + 1).padStart(4, '0')}`;

    // Create journal entry
    const jeNum = await client.query(Q.journalEntryNextNumber);
    const je = await client.query(Q.salesInvoiceJournalInsert,
      [jeNum.rows[0].entry_number, invoice_date || new Date(), `Sales invoice ${invNum} to ${customer_name}`, invNum, req.user.id]
    );
    const journalId = je.rows[0].id;

    // DR Accounts Receivable
    const arAcct = await client.query(Q.accountByCode, ['1004']);
    await client.query(Q.salesInvoiceJournalLineInsert,
      [journalId, arAcct.rows[0].id, total_amount, 0, `Invoice ${invNum}`]
    );

    // CR Revenue accounts by service type
    const serviceRevenueCodes = { SMS: '4001', RCS: '4002', WABA: '4003', Voice: '4004', Setup: '4005', Other: '4006', Chatbot: '4006', AI_Agent: '4006' };
    for (const item of items) {
      const revenueCode = serviceRevenueCodes[item.service_type] || '4006';
      const revenueAcct = await client.query(Q.accountByCode, [revenueCode]);
      const amount = parseFloat(item.quantity || 1) * parseFloat(item.rate);
      await client.query(
        'INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit, description) VALUES ($1,$2,0,$3,$4)',
        [journalId, revenueAcct.rows[0].id, amount, `${item.service_type}: ${item.description || ''}`]
      );
    }

    // CR GST Payable
    if (cgst_amount > 0) {
      const cgstAcct = await client.query(Q.accountByCode, ['2002']);
      await client.query(Q.salesInvoiceJournalLineInsertNodesc, [journalId, cgstAcct.rows[0].id, cgst_amount]);
    }
    if (sgst_amount > 0) {
      const sgstAcct = await client.query(Q.accountByCode, ['2003']);
      await client.query(Q.salesInvoiceJournalLineInsertNodesc, [journalId, sgstAcct.rows[0].id, sgst_amount]);
    }
    if (igst_amount > 0) {
      const igstAcct = await client.query(Q.accountByCode, ['2004']);
      await client.query(Q.salesInvoiceJournalLineInsertNodesc, [journalId, igstAcct.rows[0].id, igst_amount]);
    }

    // Insert invoice
    const inv = await client.query(Q.salesInvoiceInsert,
      [invNum, invoice_date || new Date(), customer_id || null, customer_name, customer_gstin || null, customer_state || null,
       subtotal, cgst_rate, sgst_rate, igst_rate, cgst_amount, sgst_amount, igst_amount, total_amount, journalId, notes || null, req.user.id]
    );

    // Insert invoice items
    for (const item of items) {
      const amount = parseFloat(item.quantity || 1) * parseFloat(item.rate);
      await client.query(Q.salesInvoiceItemInsert,
        [inv.rows[0].id, item.service_type || 'Other', item.description || null, item.quantity || 1, item.rate, amount, item.hsn_sac_code || '998369']
      );
    }

    await client.query('COMMIT');
    res.status(201).json(inv.rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
};

// ============================================================
// SALES REPORT
// ============================================================

const getSalesReport = async (req, res) => {
  try {
    const { from, to } = req.query;
    let dateFilter = '';
    const params = [];
    if (from) { dateFilter += ` AND si.invoice_date >= $${params.length + 1}`; params.push(from); }
    if (to) { dateFilter += ` AND si.invoice_date <= $${params.length + 1}`; params.push(to); }

    const [summary, byCustomer, byService] = await Promise.all([
      pool.query(Q.salesReportSummaryBase + dateFilter, params),
      pool.query(Q.salesReportByCustomerBase + dateFilter + ` GROUP BY si.customer_name ORDER BY total DESC`, params),
      pool.query(Q.salesReportByServiceBase + dateFilter + ` GROUP BY sii.service_type ORDER BY total DESC`, params),
    ]);

    res.json({
      summary: summary.rows[0],
      by_customer: byCustomer.rows,
      by_service: byService.rows,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ============================================================
// BANK TRANSACTIONS & RECONCILIATION
// ============================================================

const listBankTransactions = async (req, res) => {
  try {
    const { bank_account_id, from, to, reconciled } = req.query;
    let query = Q.bankTransactionsListBase;
    const params = [];
    if (bank_account_id) { query += ` AND bt.bank_account_id = $${params.length + 1}`; params.push(bank_account_id); }
    if (from) { query += ` AND bt.txn_date >= $${params.length + 1}`; params.push(from); }
    if (to) { query += ` AND bt.txn_date <= $${params.length + 1}`; params.push(to); }
    if (reconciled === 'true') query += ' AND bt.is_reconciled = TRUE';
    if (reconciled === 'false') query += ' AND bt.is_reconciled = FALSE';
    query += ' ORDER BY bt.txn_date DESC, bt.created_at DESC';
    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const createBankTransaction = async (req, res) => {
  const { bank_account_id, txn_date, description, reference, debit, credit, balance } = req.body;
  if (!bank_account_id || !txn_date || !description) {
    return res.status(400).json({ error: 'bank_account_id, txn_date, description required' });
  }
  try {
    const { rows } = await pool.query(Q.bankTransactionCreate,
      [bank_account_id, txn_date, description, reference || null, debit || 0, credit || 0, balance || null]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const reconcileBankTransaction = async (req, res) => {
  const { journal_id } = req.body;
  if (!journal_id) return res.status(400).json({ error: 'journal_id required' });
  try {
    const { rows } = await pool.query(Q.bankTransactionReconcile, [journal_id, req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Transaction not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const unreconcileBankTransaction = async (req, res) => {
  try {
    const { rows } = await pool.query(Q.bankTransactionUnreconcile, [req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Transaction not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const getBankReconciliationSummary = async (req, res) => {
  try {
    const { bank_account_id } = req.query;
    if (!bank_account_id) return res.status(400).json({ error: 'bank_account_id required' });

    const [stats, bookBalance] = await Promise.all([
      pool.query(Q.bankReconciliationStats, [bank_account_id]),
      pool.query(Q.bankReconciliationBookBalance, [bank_account_id]),
    ]);

    const s = stats.rows[0];
    const bb = parseFloat(bookBalance.rows[0].balance);
    res.json({
      total: parseInt(s.total),
      reconciled: parseInt(s.reconciled),
      unreconciled: parseInt(s.unreconciled),
      bank_balance: parseFloat(s.bank_balance),
      book_balance: bb,
      difference: parseFloat(s.bank_balance) - bb,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Bank accounts list (for dropdown)
const listBankAccounts = async (req, res) => {
  try {
    const { rows } = await pool.query(Q.bankAccountsList);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ============================================================
// SEND INVOICE EMAIL
// ============================================================

function buildInvoiceHtml(invoice, items) {
  const fmt = (x) => Number(x || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 });
  const fmtINR = (x) => `&#8377;${fmt(x)}`;

  const cgst  = parseFloat(invoice.cgst_amount  || 0);
  const sgst  = parseFloat(invoice.sgst_amount  || 0);
  const igst  = parseFloat(invoice.igst_amount  || 0);
  const sub   = parseFloat(invoice.subtotal     || 0);
  const total = parseFloat(invoice.total_amount || 0);
  const isIntra = cgst > 0 || sgst > 0;

  const invDate = invoice.invoice_date
    ? new Date(invoice.invoice_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })
    : '';
  const dueDate = invoice.invoice_date
    ? new Date(new Date(invoice.invoice_date).getTime() + 30 * 86400000)
        .toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })
    : '';

  const itemRows = items.map((item, i) => `
    <tr style="background:${i % 2 === 0 ? '#fff' : '#f9fafb'}">
      <td style="padding:10px 12px;border-bottom:1px solid #f1f5f9;font-size:12px;color:#6b7280;text-align:center;">${i + 1}</td>
      <td style="padding:10px 12px;border-bottom:1px solid #f1f5f9;font-size:12px;color:#374151;">${item.description || ''}</td>
      <td style="padding:10px 12px;border-bottom:1px solid #f1f5f9;font-size:12px;color:#374151;text-align:center;">
        <span style="background:#e0f2fe;color:#0369a1;font-size:10px;font-weight:700;padding:2px 6px;border-radius:4px;">${item.service_type}</span>
      </td>
      <td style="padding:10px 12px;border-bottom:1px solid #f1f5f9;font-size:12px;font-family:monospace;color:#6b7280;">${item.hsn_sac_code || '998369'}</td>
      <td style="padding:10px 12px;border-bottom:1px solid #f1f5f9;font-size:12px;text-align:right;">${Number(item.quantity || 1).toLocaleString('en-IN')}</td>
      <td style="padding:10px 12px;border-bottom:1px solid #f1f5f9;font-size:12px;text-align:right;">${fmt(item.rate)}</td>
      <td style="padding:10px 12px;border-bottom:1px solid #f1f5f9;font-size:12px;font-weight:600;text-align:right;">${fmt(parseFloat(item.quantity || 1) * parseFloat(item.rate || 0))}</td>
    </tr>`).join('');

  const taxRows = isIntra
    ? `<tr><td style="padding:6px 16px;font-size:12px;color:#6b7280;">CGST @ ${invoice.cgst_rate}%</td><td style="padding:6px 16px;font-size:12px;text-align:right;font-weight:600;">${fmtINR(cgst)}</td></tr>
       <tr><td style="padding:6px 16px;font-size:12px;color:#6b7280;">SGST @ ${invoice.sgst_rate}%</td><td style="padding:6px 16px;font-size:12px;text-align:right;font-weight:600;">${fmtINR(sgst)}</td></tr>`
    : `<tr><td style="padding:6px 16px;font-size:12px;color:#6b7280;">IGST @ ${invoice.igst_rate}%</td><td style="padding:6px 16px;font-size:12px;text-align:right;font-weight:600;">${fmtINR(igst)}</td></tr>`;

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>Invoice ${invoice.invoice_number}</title></head>
<body style="margin:0;padding:0;background:#f3f4f6;font-family:Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6;padding:24px 0;">
<tr><td align="center">
<table width="800" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.10);max-width:800px;width:100%;">

  <!-- Header -->
  <tr><td style="background:linear-gradient(135deg,#0d9488,#0f766e);padding:28px 36px;">
    <table width="100%"><tr>
      <td><div style="font-size:24px;font-weight:800;color:#fff;letter-spacing:-0.5px;">Ojiva AI</div>
        <div style="font-size:11px;color:rgba(255,255,255,0.85);margin-top:6px;line-height:1.6;">
          Plot No. 12, Hi-Tech City, Madhapur<br>Hyderabad – 500081, Telangana<br>
          accounts@ojiva.ai &nbsp;|&nbsp; www.ojiva.ai
        </div>
      </td>
      <td align="right">
        <div style="font-size:18px;font-weight:700;color:#fff;letter-spacing:2px;text-transform:uppercase;">Tax Invoice</div>
        <div style="font-size:11px;color:rgba(255,255,255,0.85);margin-top:6px;line-height:1.6;">
          GSTIN: 36AABCO1234A1ZX<br>PAN: AABCO1234A<br>State Code: 36
        </div>
      </td>
    </tr></table>
  </td></tr>

  <!-- Invoice Meta -->
  <tr><td style="background:#f8fafc;padding:16px 36px;border-bottom:1px solid #e2e8f0;">
    <table width="100%"><tr>
      <td style="text-align:center;">
        <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#64748b;">Invoice No.</div>
        <div style="font-size:14px;font-weight:700;color:#1a1a1a;margin-top:4px;">${invoice.invoice_number}</div>
      </td>
      <td style="text-align:center;">
        <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#64748b;">Invoice Date</div>
        <div style="font-size:14px;font-weight:700;color:#1a1a1a;margin-top:4px;">${invDate}</div>
      </td>
      <td style="text-align:center;">
        <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#64748b;">Due Date</div>
        <div style="font-size:14px;font-weight:700;color:#d97706;margin-top:4px;">${dueDate}</div>
      </td>
      <td style="text-align:center;">
        <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#64748b;">Amount Due</div>
        <div style="font-size:18px;font-weight:800;color:#0d9488;margin-top:4px;">${fmtINR(total)}</div>
      </td>
    </tr></table>
  </td></tr>

  <!-- Bill To -->
  <tr><td style="padding:20px 36px;border-bottom:1px solid #e2e8f0;">
    <table width="100%"><tr>
      <td width="50%">
        <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#0d9488;border-bottom:2px solid #0d9488;padding-bottom:4px;display:inline-block;margin-bottom:10px;">Bill To</div>
        <div style="font-size:16px;font-weight:700;color:#1a1a1a;">${invoice.customer_name}</div>
        ${invoice.customer_gstin ? `<div style="font-size:12px;color:#4b5563;margin-top:4px;">GSTIN: ${invoice.customer_gstin}</div>` : ''}
        ${invoice.customer_state ? `<div style="font-size:12px;color:#4b5563;">State: ${invoice.customer_state}</div>` : ''}
      </td>
      <td width="50%" style="text-align:right;">
        <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#64748b;margin-bottom:10px;">Supply Type</div>
        <div style="font-size:13px;font-weight:600;color:#1a1a1a;">${isIntra ? 'Intra-State Supply' : 'Inter-State Supply'}</div>
        <div style="font-size:11px;color:#6b7280;margin-top:4px;">${isIntra ? 'CGST + SGST applicable' : 'IGST applicable'}</div>
      </td>
    </tr></table>
  </td></tr>

  <!-- Items Table -->
  <tr><td style="padding:0;">
    <table width="100%" cellpadding="0" cellspacing="0">
      <thead><tr style="background:#0d9488;">
        <th style="padding:10px 12px;font-size:11px;font-weight:700;color:#fff;text-transform:uppercase;text-align:center;width:36px;">#</th>
        <th style="padding:10px 12px;font-size:11px;font-weight:700;color:#fff;text-transform:uppercase;text-align:left;">Description</th>
        <th style="padding:10px 12px;font-size:11px;font-weight:700;color:#fff;text-transform:uppercase;text-align:center;width:80px;">Service</th>
        <th style="padding:10px 12px;font-size:11px;font-weight:700;color:#fff;text-transform:uppercase;text-align:left;width:70px;">HSN/SAC</th>
        <th style="padding:10px 12px;font-size:11px;font-weight:700;color:#fff;text-transform:uppercase;text-align:right;width:60px;">Qty</th>
        <th style="padding:10px 12px;font-size:11px;font-weight:700;color:#fff;text-transform:uppercase;text-align:right;width:90px;">Rate</th>
        <th style="padding:10px 12px;font-size:11px;font-weight:700;color:#fff;text-transform:uppercase;text-align:right;width:110px;">Amount</th>
      </tr></thead>
      <tbody>${itemRows || '<tr><td colspan="7" style="padding:24px;text-align:center;color:#9ca3af;">No items</td></tr>'}</tbody>
    </table>
  </td></tr>

  <!-- Totals -->
  <tr><td style="padding:16px 36px;">
    <table width="100%"><tr><td></td>
      <td align="right" width="300">
        <table width="300" cellpadding="0" cellspacing="0" style="border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;">
          <tr><td style="padding:7px 16px;font-size:12px;color:#6b7280;border-bottom:1px solid #f1f5f9;">Taxable Amount</td>
              <td style="padding:7px 16px;font-size:12px;font-weight:600;text-align:right;border-bottom:1px solid #f1f5f9;">${fmtINR(sub)}</td></tr>
          ${taxRows}
          <tr style="background:#0d9488;">
            <td style="padding:10px 16px;font-size:15px;font-weight:800;color:#fff;">Grand Total</td>
            <td style="padding:10px 16px;font-size:15px;font-weight:800;color:#fff;text-align:right;">${fmtINR(total)}</td>
          </tr>
        </table>
      </td>
    </tr></table>
  </td></tr>

  <!-- Bank Details -->
  <tr><td style="background:#f8fafc;padding:16px 36px;border-top:1px solid #e2e8f0;border-bottom:1px solid #e2e8f0;">
    <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#0d9488;border-bottom:2px solid #0d9488;padding-bottom:4px;display:inline-block;margin-bottom:10px;">Bank Details</div>
    <div style="font-size:12px;color:#374151;line-height:1.8;">
      <strong>Account Name:</strong> Ojiva AI Private Limited &nbsp;|&nbsp;
      <strong>Bank:</strong> HDFC Bank &nbsp;|&nbsp;
      <strong>Account No.:</strong> 50200098765432<br>
      <strong>IFSC:</strong> HDFC0001234 &nbsp;|&nbsp;
      <strong>Branch:</strong> Madhapur, Hyderabad
    </div>
  </td></tr>

  <!-- Footer -->
  <tr><td style="padding:16px 36px;text-align:center;">
    <div style="font-size:11px;color:#9ca3af;">
      Thank you for your business! &nbsp;·&nbsp; Payment due within 30 days &nbsp;·&nbsp; Subject to Hyderabad jurisdiction<br>
      <strong style="color:#0d9488;">Ojiva AI Private Limited</strong> &nbsp;·&nbsp; accounts@ojiva.ai &nbsp;·&nbsp; www.ojiva.ai
    </div>
  </td></tr>

</table>
</td></tr></table>
</body></html>`;
}

const sendInvoiceEmail = async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'email is required' });

  try {
    const [invResult, itemsResult] = await Promise.all([
      pool.query(Q.sendEmailGetInvoice, [req.params.id]),
      pool.query(Q.sendEmailGetItems, [req.params.id]),
    ]);
    const invoice = invResult.rows[0];
    if (!invoice) return res.status(404).json({ error: 'Invoice not found' });

    const htmlContent = buildInvoiceHtml(invoice, itemsResult.rows);

    // Create transporter — uses SMTP settings or Brevo SMTP
    const smtpHost = process.env.SMTP_HOST || 'smtp-relay.brevo.com';
    const smtpPort = parseInt(process.env.SMTP_PORT || '587');
    const smtpUser = process.env.SMTP_USER || process.env.BREVO_SMTP_LOGIN || '';
    const smtpPass = process.env.SMTP_PASS || process.env.BREVO_SMTP_KEY  || '';

    // If no SMTP configured, use Ethereal test account (dev fallback)
    let transporter;
    if (!smtpUser || !smtpPass) {
      const testAccount = await nodemailer.createTestAccount();
      transporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        auth: { user: testAccount.user, pass: testAccount.pass },
      });
    } else {
      transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: { user: smtpUser, pass: smtpPass },
      });
    }

    const info = await transporter.sendMail({
      from: `"Ojiva AI" <${process.env.BREVO_FROM_EMAIL || 'accounts@ojiva.ai'}>`,
      to: email,
      subject: `Tax Invoice ${invoice.invoice_number} from Ojiva AI — ₹${Number(invoice.total_amount).toLocaleString('en-IN')}`,
      html: htmlContent,
    });

    // For dev, log preview URL (Ethereal)
    const previewUrl = nodemailer.getTestMessageUrl(info);
    console.log(`Invoice email sent: ${info.messageId}${previewUrl ? ' | Preview: ' + previewUrl : ''}`);

    res.json({ success: true, messageId: info.messageId, previewUrl: previewUrl || null });
  } catch (err) {
    console.error('Email send error:', err);
    res.status(500).json({ error: err.message });
  }
};

module.exports = {
  listAccounts, createAccount, updateAccount,
  listJournalEntries, getJournalEntry, createJournalEntry, reverseJournalEntry,
  getLedger, getTrialBalance, getProfitLoss, getBalanceSheet,
  listSalesInvoices, getSalesInvoice, createSalesInvoice,
  getSalesReport, sendInvoiceEmail,
  listBankAccounts, listBankTransactions, createBankTransaction,
  reconcileBankTransaction, unreconcileBankTransaction, getBankReconciliationSummary,
};
