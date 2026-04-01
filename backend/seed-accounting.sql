-- ============================================================
-- CHART OF ACCOUNTS — Standard Indian CPaaS Company
-- ============================================================

INSERT INTO acct_accounts (code, name, account_type, description) VALUES
-- Assets (1xxx)
('1001', 'Cash in Hand',               'asset',     'Petty cash'),
('1002', 'HDFC Bank - Current A/c',    'asset',     'Primary business account'),
('1003', 'SBI Bank - Current A/c',     'asset',     'Secondary bank account'),
('1004', 'Accounts Receivable',        'asset',     'Trade debtors'),
('1005', 'TDS Receivable (194J)',      'asset',     'TDS deducted by clients'),
('1006', 'Prepaid Expenses',           'asset',     'Advance payments'),
('1007', 'GST Input Credit',           'asset',     'ITC available'),
-- Liabilities (2xxx)
('2001', 'Accounts Payable',           'liability', 'Trade creditors'),
('2002', 'CGST Payable',              'liability', 'Central GST output'),
('2003', 'SGST Payable',              'liability', 'State GST output'),
('2004', 'IGST Payable',              'liability', 'Integrated GST output'),
('2005', 'TDS Payable (194C)',        'liability', 'TDS to be deposited'),
('2006', 'Salary Payable',            'liability', 'Accrued salaries'),
-- Equity (3xxx)
('3001', 'Owner''s Capital',           'equity',    'Proprietor capital account'),
('3002', 'Retained Earnings',         'equity',    'Accumulated profits'),
-- Revenue (4xxx)
('4001', 'SMS Revenue',               'revenue',   'SMS messaging services'),
('4002', 'RCS Revenue',               'revenue',   'RCS messaging services'),
('4003', 'WABA Revenue',              'revenue',   'WhatsApp Business API'),
('4004', 'Voice Revenue',             'revenue',   'Voice call services'),
('4005', 'Setup Fees',                'revenue',   'One-time setup charges'),
('4006', 'Other Income',              'revenue',   'Miscellaneous income'),
-- Expenses (5xxx)
('5001', 'Vendor Costs - SMS',        'expense',   'Pinnacle/VIH SMS costs'),
('5002', 'Vendor Costs - RCS',        'expense',   'RCS provider costs'),
('5003', 'Vendor Costs - WABA',       'expense',   'Meta WABA charges'),
('5004', 'Salary & Wages',            'expense',   'Employee salaries'),
('5005', 'Rent',                      'expense',   'Office rent'),
('5006', 'Hosting & Cloud',           'expense',   'AWS/server costs'),
('5007', 'Marketing & Advertising',   'expense',   'Digital marketing spend'),
('5008', 'Office Expenses',           'expense',   'Stationery, supplies'),
('5009', 'Bank Charges',              'expense',   'Bank fees & charges');

-- ============================================================
-- JOURNAL ENTRIES with lines
-- Using a DO block to capture account IDs
-- ============================================================
DO $$
DECLARE
  v_admin_id UUID;
  v_je_id UUID;
  a_cash UUID; a_hdfc UUID; a_sbi UUID; a_ar UUID; a_tds_r UUID; a_prepaid UUID; a_gst_in UUID;
  a_ap UUID; a_cgst UUID; a_sgst UUID; a_igst UUID; a_tds_p UUID; a_sal_p UUID;
  a_capital UUID; a_retained UUID;
  a_sms_rev UUID; a_rcs_rev UUID; a_waba_rev UUID; a_voice_rev UUID; a_setup UUID; a_other UUID;
  a_sms_exp UUID; a_rcs_exp UUID; a_waba_exp UUID; a_salary UUID; a_rent UUID; a_hosting UUID; a_marketing UUID; a_office UUID; a_bank_chg UUID;
BEGIN
  SELECT id INTO v_admin_id FROM users WHERE role = 'admin' LIMIT 1;

  -- Get account IDs
  SELECT id INTO a_cash     FROM acct_accounts WHERE code = '1001';
  SELECT id INTO a_hdfc     FROM acct_accounts WHERE code = '1002';
  SELECT id INTO a_sbi      FROM acct_accounts WHERE code = '1003';
  SELECT id INTO a_ar       FROM acct_accounts WHERE code = '1004';
  SELECT id INTO a_tds_r    FROM acct_accounts WHERE code = '1005';
  SELECT id INTO a_prepaid  FROM acct_accounts WHERE code = '1006';
  SELECT id INTO a_gst_in   FROM acct_accounts WHERE code = '1007';
  SELECT id INTO a_ap       FROM acct_accounts WHERE code = '2001';
  SELECT id INTO a_cgst     FROM acct_accounts WHERE code = '2002';
  SELECT id INTO a_sgst     FROM acct_accounts WHERE code = '2003';
  SELECT id INTO a_igst     FROM acct_accounts WHERE code = '2004';
  SELECT id INTO a_tds_p    FROM acct_accounts WHERE code = '2005';
  SELECT id INTO a_sal_p    FROM acct_accounts WHERE code = '2006';
  SELECT id INTO a_capital  FROM acct_accounts WHERE code = '3001';
  SELECT id INTO a_retained FROM acct_accounts WHERE code = '3002';
  SELECT id INTO a_sms_rev  FROM acct_accounts WHERE code = '4001';
  SELECT id INTO a_rcs_rev  FROM acct_accounts WHERE code = '4002';
  SELECT id INTO a_waba_rev FROM acct_accounts WHERE code = '4003';
  SELECT id INTO a_voice_rev FROM acct_accounts WHERE code = '4004';
  SELECT id INTO a_setup    FROM acct_accounts WHERE code = '4005';
  SELECT id INTO a_other    FROM acct_accounts WHERE code = '4006';
  SELECT id INTO a_sms_exp  FROM acct_accounts WHERE code = '5001';
  SELECT id INTO a_rcs_exp  FROM acct_accounts WHERE code = '5002';
  SELECT id INTO a_waba_exp FROM acct_accounts WHERE code = '5003';
  SELECT id INTO a_salary   FROM acct_accounts WHERE code = '5004';
  SELECT id INTO a_rent     FROM acct_accounts WHERE code = '5005';
  SELECT id INTO a_hosting  FROM acct_accounts WHERE code = '5006';
  SELECT id INTO a_marketing FROM acct_accounts WHERE code = '5007';
  SELECT id INTO a_office   FROM acct_accounts WHERE code = '5008';
  SELECT id INTO a_bank_chg FROM acct_accounts WHERE code = '5009';

  -- JE-0001: Capital injection
  INSERT INTO acct_journal_entries (entry_number, entry_date, narration, reference, status, created_by)
  VALUES ('JE-0001', '2025-04-01', 'Opening capital injection by proprietor', 'CAP-001', 'posted', v_admin_id) RETURNING id INTO v_je_id;
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_hdfc, 5000000, 0);
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_capital, 0, 5000000);

  -- JE-0002: SMS revenue (intra-state, Telangana)
  INSERT INTO acct_journal_entries (entry_number, entry_date, narration, reference, status, created_by)
  VALUES ('JE-0002', '2025-04-05', 'SMS services invoice to Reliance Retail - Apr', 'OJVA/25-26/0001', 'posted', v_admin_id) RETURNING id INTO v_je_id;
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_ar, 118000, 0);
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_sms_rev, 0, 100000);
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_cgst, 0, 9000);
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_sgst, 0, 9000);

  -- JE-0003: WABA revenue (inter-state, Maharashtra)
  INSERT INTO acct_journal_entries (entry_number, entry_date, narration, reference, status, created_by)
  VALUES ('JE-0003', '2025-04-10', 'WABA services invoice to Tata Motors - Apr', 'OJVA/25-26/0002', 'posted', v_admin_id) RETURNING id INTO v_je_id;
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_ar, 236000, 0);
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_waba_rev, 0, 200000);
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_igst, 0, 36000);

  -- JE-0004: Payment received from Reliance
  INSERT INTO acct_journal_entries (entry_number, entry_date, narration, reference, status, created_by)
  VALUES ('JE-0004', '2025-04-15', 'Payment received from Reliance Retail via NEFT', 'NEFT-REF-001', 'posted', v_admin_id) RETURNING id INTO v_je_id;
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_hdfc, 118000, 0);
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_ar, 0, 118000);

  -- JE-0005: Vendor cost payment (Pinnacle SMS)
  INSERT INTO acct_journal_entries (entry_number, entry_date, narration, reference, status, created_by)
  VALUES ('JE-0005', '2025-04-20', 'SMS vendor cost payment to Pinnacle', 'VND-PIN-001', 'posted', v_admin_id) RETURNING id INTO v_je_id;
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_sms_exp, 80000, 0);
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_hdfc, 0, 80000);

  -- JE-0006: Salary payment Apr
  INSERT INTO acct_journal_entries (entry_number, entry_date, narration, reference, status, created_by)
  VALUES ('JE-0006', '2025-04-30', 'Salary payment for April 2025', 'SAL-APR-25', 'posted', v_admin_id) RETURNING id INTO v_je_id;
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_salary, 350000, 0);
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_hdfc, 0, 350000);

  -- JE-0007: Rent payment May
  INSERT INTO acct_journal_entries (entry_number, entry_date, narration, reference, status, created_by)
  VALUES ('JE-0007', '2025-05-01', 'Office rent for May 2025', 'RENT-MAY-25', 'posted', v_admin_id) RETURNING id INTO v_je_id;
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_rent, 75000, 0);
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_hdfc, 0, 75000);

  -- JE-0008: RCS revenue (intra-state)
  INSERT INTO acct_journal_entries (entry_number, entry_date, narration, reference, status, created_by)
  VALUES ('JE-0008', '2025-05-05', 'RCS services invoice to Nykaa Fashion - May', 'OJVA/25-26/0003', 'posted', v_admin_id) RETURNING id INTO v_je_id;
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_ar, 59000, 0);
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_rcs_rev, 0, 50000);
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_cgst, 0, 4500);
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_sgst, 0, 4500);

  -- JE-0009: Hosting payment
  INSERT INTO acct_journal_entries (entry_number, entry_date, narration, reference, status, created_by)
  VALUES ('JE-0009', '2025-05-10', 'AWS hosting & cloud charges - May', 'AWS-MAY-25', 'posted', v_admin_id) RETURNING id INTO v_je_id;
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_hosting, 45000, 0);
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_hdfc, 0, 45000);

  -- JE-0010: Payment from Tata Motors
  INSERT INTO acct_journal_entries (entry_number, entry_date, narration, reference, status, created_by)
  VALUES ('JE-0010', '2025-05-15', 'Payment received from Tata Motors via RTGS', 'RTGS-REF-002', 'posted', v_admin_id) RETURNING id INTO v_je_id;
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_hdfc, 236000, 0);
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_ar, 0, 236000);

  -- JE-0011: Setup fee invoice
  INSERT INTO acct_journal_entries (entry_number, entry_date, narration, reference, status, created_by)
  VALUES ('JE-0011', '2025-05-20', 'Setup fee invoice to BigBasket', 'OJVA/25-26/0004', 'posted', v_admin_id) RETURNING id INTO v_je_id;
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_ar, 35400, 0);
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_setup, 0, 30000);
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_cgst, 0, 2700);
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_sgst, 0, 2700);

  -- JE-0012: Vendor cost RCS
  INSERT INTO acct_journal_entries (entry_number, entry_date, narration, reference, status, created_by)
  VALUES ('JE-0012', '2025-05-25', 'RCS vendor cost payment to VIH', 'VND-VIH-001', 'posted', v_admin_id) RETURNING id INTO v_je_id;
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_rcs_exp, 40000, 0);
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_hdfc, 0, 40000);

  -- JE-0013: Salary May
  INSERT INTO acct_journal_entries (entry_number, entry_date, narration, reference, status, created_by)
  VALUES ('JE-0013', '2025-05-30', 'Salary payment for May 2025', 'SAL-MAY-25', 'posted', v_admin_id) RETURNING id INTO v_je_id;
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_salary, 350000, 0);
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_hdfc, 0, 350000);

  -- JE-0014: Voice revenue (inter-state)
  INSERT INTO acct_journal_entries (entry_number, entry_date, narration, reference, status, created_by)
  VALUES ('JE-0014', '2025-06-05', 'Voice services invoice to Swiggy - Jun', 'OJVA/25-26/0005', 'posted', v_admin_id) RETURNING id INTO v_je_id;
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_ar, 70800, 0);
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_voice_rev, 0, 60000);
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_igst, 0, 10800);

  -- JE-0015: Marketing expense
  INSERT INTO acct_journal_entries (entry_number, entry_date, narration, reference, status, created_by)
  VALUES ('JE-0015', '2025-06-10', 'Digital marketing - Google Ads Jun', 'MKT-JUN-25', 'posted', v_admin_id) RETURNING id INTO v_je_id;
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_marketing, 25000, 0);
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_hdfc, 0, 25000);

  -- JE-0016: Bank charges
  INSERT INTO acct_journal_entries (entry_number, entry_date, narration, reference, status, created_by)
  VALUES ('JE-0016', '2025-06-15', 'Bank charges - HDFC quarterly', 'BNK-Q1-25', 'posted', v_admin_id) RETURNING id INTO v_je_id;
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_bank_chg, 1500, 0);
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_hdfc, 0, 1500);

  -- JE-0017: Payment from Nykaa via SBI
  INSERT INTO acct_journal_entries (entry_number, entry_date, narration, reference, status, created_by)
  VALUES ('JE-0017', '2025-06-20', 'Payment received from Nykaa Fashion via NEFT to SBI', 'NEFT-REF-003', 'posted', v_admin_id) RETURNING id INTO v_je_id;
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_sbi, 59000, 0);
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_ar, 0, 59000);

  -- JE-0018: Office supplies (cash)
  INSERT INTO acct_journal_entries (entry_number, entry_date, narration, reference, status, created_by)
  VALUES ('JE-0018', '2025-06-25', 'Office supplies & stationery purchase', 'OFF-JUN-25', 'posted', v_admin_id) RETURNING id INTO v_je_id;
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_office, 12000, 0);
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_cash, 0, 12000);

  -- JE-0019: Salary Jun
  INSERT INTO acct_journal_entries (entry_number, entry_date, narration, reference, status, created_by)
  VALUES ('JE-0019', '2025-06-30', 'Salary payment for June 2025', 'SAL-JUN-25', 'posted', v_admin_id) RETURNING id INTO v_je_id;
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_salary, 350000, 0);
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_hdfc, 0, 350000);

  -- JE-0020: WABA revenue (inter-state)
  INSERT INTO acct_journal_entries (entry_number, entry_date, narration, reference, status, created_by)
  VALUES ('JE-0020', '2025-07-05', 'WABA services invoice to Flipkart - Jul', 'OJVA/25-26/0006', 'posted', v_admin_id) RETURNING id INTO v_je_id;
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_ar, 354000, 0);
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_waba_rev, 0, 300000);
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_igst, 0, 54000);

  -- JE-0021: CGST payment Q1
  INSERT INTO acct_journal_entries (entry_number, entry_date, narration, reference, status, created_by)
  VALUES ('JE-0021', '2025-07-10', 'CGST payment for Q1 FY25-26', 'GST-CGST-Q1', 'posted', v_admin_id) RETURNING id INTO v_je_id;
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_cgst, 16200, 0);
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_hdfc, 0, 16200);

  -- JE-0022: SGST payment Q1
  INSERT INTO acct_journal_entries (entry_number, entry_date, narration, reference, status, created_by)
  VALUES ('JE-0022', '2025-07-10', 'SGST payment for Q1 FY25-26', 'GST-SGST-Q1', 'posted', v_admin_id) RETURNING id INTO v_je_id;
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_sgst, 16200, 0);
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_hdfc, 0, 16200);

  -- JE-0023: IGST payment Q1
  INSERT INTO acct_journal_entries (entry_number, entry_date, narration, reference, status, created_by)
  VALUES ('JE-0023', '2025-07-10', 'IGST payment for Q1 FY25-26', 'GST-IGST-Q1', 'posted', v_admin_id) RETURNING id INTO v_je_id;
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_igst, 100800, 0);
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_hdfc, 0, 100800);

  -- JE-0024: WABA vendor cost
  INSERT INTO acct_journal_entries (entry_number, entry_date, narration, reference, status, created_by)
  VALUES ('JE-0024', '2025-07-15', 'WABA vendor cost payment to Meta/BSP', 'VND-META-001', 'posted', v_admin_id) RETURNING id INTO v_je_id;
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_waba_exp, 120000, 0);
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_hdfc, 0, 120000);

  -- JE-0025: Prepaid annual hosting
  INSERT INTO acct_journal_entries (entry_number, entry_date, narration, reference, status, created_by)
  VALUES ('JE-0025', '2025-07-20', 'Annual AWS reserved instance payment', 'AWS-ANNUAL-25', 'posted', v_admin_id) RETURNING id INTO v_je_id;
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_prepaid, 240000, 0);
  INSERT INTO acct_journal_lines (journal_id, account_id, debit, credit) VALUES (v_je_id, a_hdfc, 0, 240000);

  -- Update sequence to match
  PERFORM setval('acct_je_seq', 25);

  -- ============================================================
  -- SALES INVOICES (linked to journal entries above)
  -- ============================================================

  -- Invoice 1: JE-0002 (Reliance, intra-state SMS)
  INSERT INTO acct_sales_invoices (invoice_number, invoice_date, customer_id, customer_name, customer_gstin, customer_state,
    subtotal, cgst_rate, sgst_rate, cgst_amount, sgst_amount, total_amount, status, journal_id, created_by)
  SELECT 'OJVA/25-26/0001', '2025-04-05', c.id, 'Reliance Retail Ltd', '36AABCR1234A1ZQ', 'Telangana',
    100000, 9, 9, 9000, 9000, 118000, 'paid',
    (SELECT id FROM acct_journal_entries WHERE entry_number = 'JE-0002'), v_admin_id
  FROM customers c WHERE c.customer_id = 'OJV-0001';

  INSERT INTO acct_sales_invoice_items (invoice_id, service_type, description, quantity, rate, amount)
  SELECT si.id, 'SMS', 'SMS messaging services - April 2025', 1, 100000, 100000
  FROM acct_sales_invoices si WHERE si.invoice_number = 'OJVA/25-26/0001';

  -- Invoice 2: JE-0003 (Tata Motors, inter-state WABA)
  INSERT INTO acct_sales_invoices (invoice_number, invoice_date, customer_id, customer_name, customer_gstin, customer_state,
    subtotal, igst_rate, igst_amount, total_amount, status, journal_id, created_by)
  SELECT 'OJVA/25-26/0002', '2025-04-10', c.id, 'Tata Motors Ltd', '27AABCT1234A1ZP', 'Maharashtra',
    200000, 18, 36000, 236000, 'paid',
    (SELECT id FROM acct_journal_entries WHERE entry_number = 'JE-0003'), v_admin_id
  FROM customers c WHERE c.customer_id = 'OJV-0005';

  INSERT INTO acct_sales_invoice_items (invoice_id, service_type, description, quantity, rate, amount)
  SELECT si.id, 'WABA', 'WhatsApp Business API services - April 2025', 1, 200000, 200000
  FROM acct_sales_invoices si WHERE si.invoice_number = 'OJVA/25-26/0002';

  -- Invoice 3: JE-0008 (Nykaa, intra-state RCS)
  INSERT INTO acct_sales_invoices (invoice_number, invoice_date, customer_id, customer_name, customer_gstin, customer_state,
    subtotal, cgst_rate, sgst_rate, cgst_amount, sgst_amount, total_amount, status, journal_id, created_by)
  SELECT 'OJVA/25-26/0003', '2025-05-05', c.id, 'Nykaa Fashion', '36AABCN5678B2ZR', 'Telangana',
    50000, 9, 9, 4500, 4500, 59000, 'paid',
    (SELECT id FROM acct_journal_entries WHERE entry_number = 'JE-0008'), v_admin_id
  FROM customers c WHERE c.customer_id = 'OJV-0011';

  INSERT INTO acct_sales_invoice_items (invoice_id, service_type, description, quantity, rate, amount)
  SELECT si.id, 'RCS', 'RCS messaging services - May 2025', 1, 50000, 50000
  FROM acct_sales_invoices si WHERE si.invoice_number = 'OJVA/25-26/0003';

  -- Invoice 4: JE-0011 (BigBasket, intra-state Setup)
  INSERT INTO acct_sales_invoices (invoice_number, invoice_date, customer_id, customer_name, customer_gstin, customer_state,
    subtotal, cgst_rate, sgst_rate, cgst_amount, sgst_amount, total_amount, status, journal_id, created_by)
  SELECT 'OJVA/25-26/0004', '2025-05-20', c.id, 'BigBasket Online', '36AABCB9012C3ZS', 'Telangana',
    30000, 9, 9, 2700, 2700, 35400, 'unpaid',
    (SELECT id FROM acct_journal_entries WHERE entry_number = 'JE-0011'), v_admin_id
  FROM customers c WHERE c.customer_id = 'OJV-0006';

  INSERT INTO acct_sales_invoice_items (invoice_id, service_type, description, quantity, rate, amount)
  SELECT si.id, 'Setup', 'SMS & RCS platform setup and integration', 1, 30000, 30000
  FROM acct_sales_invoices si WHERE si.invoice_number = 'OJVA/25-26/0004';

  -- Invoice 5: JE-0014 (Swiggy, inter-state Voice)
  INSERT INTO acct_sales_invoices (invoice_number, invoice_date, customer_id, customer_name, customer_gstin, customer_state,
    subtotal, igst_rate, igst_amount, total_amount, status, journal_id, created_by)
  SELECT 'OJVA/25-26/0005', '2025-06-05', c.id, 'Swiggy Ltd', '29AABCS3456D4ZT', 'Karnataka',
    60000, 18, 10800, 70800, 'unpaid',
    (SELECT id FROM acct_journal_entries WHERE entry_number = 'JE-0014'), v_admin_id
  FROM customers c WHERE c.customer_id = 'OJV-0008';

  INSERT INTO acct_sales_invoice_items (invoice_id, service_type, description, quantity, rate, amount)
  SELECT si.id, 'Voice', 'Voice call services - June 2025', 1, 60000, 60000
  FROM acct_sales_invoices si WHERE si.invoice_number = 'OJVA/25-26/0005';

  -- Invoice 6: JE-0020 (Flipkart, inter-state WABA)
  INSERT INTO acct_sales_invoices (invoice_number, invoice_date, customer_id, customer_name, customer_gstin, customer_state,
    subtotal, igst_rate, igst_amount, total_amount, status, journal_id, created_by)
  SELECT 'OJVA/25-26/0006', '2025-07-05', c.id, 'Flipkart Internet', '29AABCF7890E5ZU', 'Karnataka',
    300000, 18, 54000, 354000, 'unpaid',
    (SELECT id FROM acct_journal_entries WHERE entry_number = 'JE-0020'), v_admin_id
  FROM customers c WHERE c.customer_id = 'OJV-0015';

  INSERT INTO acct_sales_invoice_items (invoice_id, service_type, description, quantity, rate, amount)
  SELECT si.id, 'WABA', 'WhatsApp Business API services - July 2025', 1, 300000, 300000
  FROM acct_sales_invoices si WHERE si.invoice_number = 'OJVA/25-26/0006';

  -- ============================================================
  -- BANK TRANSACTIONS (HDFC Bank statement)
  -- ============================================================

  -- Reconciled entries (matched to journal entries)
  INSERT INTO acct_bank_transactions (bank_account_id, txn_date, description, reference, debit, credit, balance, is_reconciled, journal_id)
  VALUES
    (a_hdfc, '2025-04-01', 'Capital deposit - Proprietor', 'CAP-001', 0, 5000000, 5000000, TRUE, (SELECT id FROM acct_journal_entries WHERE entry_number = 'JE-0001')),
    (a_hdfc, '2025-04-15', 'NEFT - Reliance Retail Ltd', 'NEFT-REF-001', 0, 118000, 5118000, TRUE, (SELECT id FROM acct_journal_entries WHERE entry_number = 'JE-0004')),
    (a_hdfc, '2025-04-20', 'Payment - Pinnacle Teleservices', 'VND-PIN-001', 80000, 0, 5038000, TRUE, (SELECT id FROM acct_journal_entries WHERE entry_number = 'JE-0005')),
    (a_hdfc, '2025-04-30', 'Salary transfer - April', 'SAL-APR-25', 350000, 0, 4688000, TRUE, (SELECT id FROM acct_journal_entries WHERE entry_number = 'JE-0006')),
    (a_hdfc, '2025-05-01', 'Rent payment - Office', 'RENT-MAY-25', 75000, 0, 4613000, TRUE, (SELECT id FROM acct_journal_entries WHERE entry_number = 'JE-0007')),
    (a_hdfc, '2025-05-10', 'AWS charges - May', 'AWS-MAY-25', 45000, 0, 4568000, TRUE, (SELECT id FROM acct_journal_entries WHERE entry_number = 'JE-0009')),
    (a_hdfc, '2025-05-15', 'RTGS - Tata Motors Ltd', 'RTGS-REF-002', 0, 236000, 4804000, TRUE, (SELECT id FROM acct_journal_entries WHERE entry_number = 'JE-0010')),
    (a_hdfc, '2025-05-25', 'Payment - VIH Group', 'VND-VIH-001', 40000, 0, 4764000, TRUE, (SELECT id FROM acct_journal_entries WHERE entry_number = 'JE-0012')),
    (a_hdfc, '2025-05-30', 'Salary transfer - May', 'SAL-MAY-25', 350000, 0, 4414000, TRUE, (SELECT id FROM acct_journal_entries WHERE entry_number = 'JE-0013')),
    (a_hdfc, '2025-06-10', 'Google Ads - Marketing', 'MKT-JUN-25', 25000, 0, 4389000, TRUE, (SELECT id FROM acct_journal_entries WHERE entry_number = 'JE-0015')),
    (a_hdfc, '2025-06-15', 'Bank charges Q1', 'BNK-Q1-25', 1500, 0, 4387500, TRUE, (SELECT id FROM acct_journal_entries WHERE entry_number = 'JE-0016')),
    (a_hdfc, '2025-06-30', 'Salary transfer - June', 'SAL-JUN-25', 350000, 0, 4037500, TRUE, (SELECT id FROM acct_journal_entries WHERE entry_number = 'JE-0019')),
    (a_hdfc, '2025-07-10', 'GST CGST payment Q1', 'GST-CGST-Q1', 16200, 0, 4021300, TRUE, (SELECT id FROM acct_journal_entries WHERE entry_number = 'JE-0021')),
    (a_hdfc, '2025-07-10', 'GST SGST payment Q1', 'GST-SGST-Q1', 16200, 0, 4005100, TRUE, (SELECT id FROM acct_journal_entries WHERE entry_number = 'JE-0022'));

  -- Unreconciled entries (not yet matched)
  INSERT INTO acct_bank_transactions (bank_account_id, txn_date, description, reference, debit, credit, balance, is_reconciled)
  VALUES
    (a_hdfc, '2025-07-10', 'GST IGST payment Q1', 'GST-IGST-Q1', 100800, 0, 3904300, FALSE),
    (a_hdfc, '2025-07-12', 'Interest credited - Q1', 'INT-Q1-25', 0, 8500, 3912800, FALSE),
    (a_hdfc, '2025-07-15', 'Payment - Meta/BSP WABA', 'VND-META-001', 120000, 0, 3792800, FALSE),
    (a_hdfc, '2025-07-18', 'SMS charges reversal', 'REV-SMS-001', 0, 5200, 3798000, FALSE),
    (a_hdfc, '2025-07-20', 'Annual AWS payment', 'AWS-ANNUAL-25', 240000, 0, 3558000, FALSE),
    (a_hdfc, '2025-07-25', 'Misc bank charges', 'BNK-MISC-001', 750, 0, 3557250, FALSE);

END $$;
