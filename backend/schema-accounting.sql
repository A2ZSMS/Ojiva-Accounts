-- ============================================================
-- OJIVA AI - Accounting Module Schema
-- Double-entry bookkeeping with GST support
-- ============================================================

-- ============================================================
-- CHART OF ACCOUNTS
-- ============================================================
CREATE TABLE acct_accounts (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code          VARCHAR(10) UNIQUE NOT NULL,
  name          VARCHAR(200) NOT NULL,
  account_type  VARCHAR(20) NOT NULL CHECK (account_type IN ('asset','liability','equity','revenue','expense')),
  parent_code   VARCHAR(10),
  is_active     BOOLEAN DEFAULT TRUE,
  description   TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_acct_accounts_type ON acct_accounts(account_type);

-- ============================================================
-- JOURNAL ENTRIES (Header)
-- ============================================================
CREATE SEQUENCE acct_je_seq START 1;

CREATE TABLE acct_journal_entries (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  entry_number  VARCHAR(20) UNIQUE NOT NULL,
  entry_date    DATE NOT NULL DEFAULT CURRENT_DATE,
  narration     TEXT NOT NULL,
  reference     VARCHAR(100),
  status        VARCHAR(20) DEFAULT 'posted' CHECK (status IN ('draft','posted','reversed')),
  created_by    UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_acct_je_date ON acct_journal_entries(entry_date);
CREATE INDEX idx_acct_je_status ON acct_journal_entries(status);

-- ============================================================
-- JOURNAL LINES (Debit / Credit)
-- ============================================================
CREATE TABLE acct_journal_lines (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  journal_id    UUID NOT NULL REFERENCES acct_journal_entries(id) ON DELETE CASCADE,
  account_id    UUID NOT NULL REFERENCES acct_accounts(id) ON DELETE RESTRICT,
  debit         NUMERIC(14,2) DEFAULT 0.00 CHECK (debit >= 0),
  credit        NUMERIC(14,2) DEFAULT 0.00 CHECK (credit >= 0),
  description   TEXT,
  CONSTRAINT chk_debit_or_credit CHECK (
    (debit > 0 AND credit = 0) OR (debit = 0 AND credit > 0)
  )
);
CREATE INDEX idx_acct_jl_journal ON acct_journal_lines(journal_id);
CREATE INDEX idx_acct_jl_account ON acct_journal_lines(account_id);

-- ============================================================
-- SALES INVOICES (with GST)
-- ============================================================
CREATE TABLE acct_sales_invoices (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  invoice_number  VARCHAR(30) UNIQUE NOT NULL,
  invoice_date    DATE NOT NULL DEFAULT CURRENT_DATE,
  customer_id     UUID REFERENCES customers(id) ON DELETE SET NULL,
  customer_name   VARCHAR(200) NOT NULL,
  customer_gstin  VARCHAR(20),
  customer_state  VARCHAR(50),
  subtotal        NUMERIC(14,2) NOT NULL DEFAULT 0,
  cgst_rate       NUMERIC(5,2) DEFAULT 0,
  sgst_rate       NUMERIC(5,2) DEFAULT 0,
  igst_rate       NUMERIC(5,2) DEFAULT 0,
  cgst_amount     NUMERIC(14,2) DEFAULT 0,
  sgst_amount     NUMERIC(14,2) DEFAULT 0,
  igst_amount     NUMERIC(14,2) DEFAULT 0,
  total_amount    NUMERIC(14,2) NOT NULL DEFAULT 0,
  status          VARCHAR(20) DEFAULT 'unpaid' CHECK (status IN ('unpaid','partial','paid','cancelled')),
  journal_id      UUID REFERENCES acct_journal_entries(id) ON DELETE SET NULL,
  notes           TEXT,
  created_by      UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_acct_si_date ON acct_sales_invoices(invoice_date);
CREATE INDEX idx_acct_si_customer ON acct_sales_invoices(customer_id);
CREATE INDEX idx_acct_si_status ON acct_sales_invoices(status);

-- ============================================================
-- SALES INVOICE LINE ITEMS
-- ============================================================
CREATE TABLE acct_sales_invoice_items (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  invoice_id      UUID NOT NULL REFERENCES acct_sales_invoices(id) ON DELETE CASCADE,
  service_type    VARCHAR(30) CHECK (service_type IN ('SMS','RCS','WABA','Voice','Chatbot','AI_Agent','Setup','Other')),
  description     TEXT,
  quantity        NUMERIC(12,2) DEFAULT 1,
  rate            NUMERIC(14,2) NOT NULL,
  amount          NUMERIC(14,2) NOT NULL,
  hsn_sac_code    VARCHAR(10) DEFAULT '998369'
);

-- ============================================================
-- BANK TRANSACTIONS (for reconciliation)
-- ============================================================
CREATE TABLE acct_bank_transactions (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  bank_account_id UUID NOT NULL REFERENCES acct_accounts(id) ON DELETE RESTRICT,
  txn_date        DATE NOT NULL,
  description     TEXT NOT NULL,
  reference       VARCHAR(100),
  debit           NUMERIC(14,2) DEFAULT 0 CHECK (debit >= 0),
  credit          NUMERIC(14,2) DEFAULT 0 CHECK (credit >= 0),
  balance         NUMERIC(14,2),
  is_reconciled   BOOLEAN DEFAULT FALSE,
  journal_id      UUID REFERENCES acct_journal_entries(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_acct_bt_bank ON acct_bank_transactions(bank_account_id);
CREATE INDEX idx_acct_bt_date ON acct_bank_transactions(txn_date);
CREATE INDEX idx_acct_bt_reconciled ON acct_bank_transactions(is_reconciled);
