-- ============================================================
-- OJIVA AI - Customer Account Management Dashboard
-- PostgreSQL Schema
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- USERS (Staff, Sales Reps, Admin)
-- ============================================================
CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(150) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role          VARCHAR(30) NOT NULL CHECK (role IN ('admin','accounts_staff','support_staff','sales_rep')),
  is_active     BOOLEAN DEFAULT TRUE,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- VENDORS (Pinnacle, VIH, S Cube)
-- ============================================================
CREATE TABLE vendors (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name       VARCHAR(100) NOT NULL,
  services   TEXT[] NOT NULL DEFAULT '{}',  -- e.g. {SMS,RCS,WABA,Voice}
  is_active  BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO vendors (name, services) VALUES
  ('Pinnacle', ARRAY['SMS','RCS','WABA']),
  ('VIH',      ARRAY['SMS','RCS','WABA','Voice']),
  ('S Cube',   ARRAY['SMS','RCS']);

-- ============================================================
-- CUSTOMERS (Master Record)
-- ============================================================
CREATE SEQUENCE customer_seq START 1;

CREATE TABLE customers (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id         VARCHAR(20) UNIQUE NOT NULL,   -- OJV-0001
  company_name        VARCHAR(200) NOT NULL,
  contact_person      VARCHAR(100),
  email               VARCHAR(150),
  mobile              VARCHAR(20),
  billing_type        VARCHAR(20) DEFAULT 'prepaid' CHECK (billing_type IN ('prepaid','postpaid','mixed')),
  status              VARCHAR(30) DEFAULT 'onboarding' CHECK (status IN ('onboarding','active','inactive','suspended')),
  balance_threshold   NUMERIC(12,2) DEFAULT 500.00,  -- alert when balance < this
  current_balance     NUMERIC(12,2) DEFAULT 0.00,
  assigned_sales_rep  UUID REFERENCES users(id) ON DELETE SET NULL,
  created_by          UUID REFERENCES users(id) ON DELETE SET NULL,
  notes               TEXT,
  created_at          TIMESTAMPTZ DEFAULT NOW(),
  updated_at          TIMESTAMPTZ DEFAULT NOW()
);

-- Auto-generate OJV-XXXX customer ID
CREATE OR REPLACE FUNCTION generate_customer_id() RETURNS TRIGGER AS $$
BEGIN
  NEW.customer_id := 'OJV-' || LPAD(nextval('customer_seq')::TEXT, 4, '0');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_customer_id
  BEFORE INSERT ON customers
  FOR EACH ROW
  WHEN (NEW.customer_id IS NULL OR NEW.customer_id = '')
  EXECUTE FUNCTION generate_customer_id();

-- ============================================================
-- CUSTOMER SERVICES (which products each customer uses)
-- ============================================================
CREATE TABLE customer_services (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id  UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  service_type VARCHAR(30) NOT NULL CHECK (service_type IN ('SMS','RCS','WABA','Voice','Chatbot','AI_Agent')),
  status       VARCHAR(20) DEFAULT 'onboarding' CHECK (status IN ('onboarding','active','inactive')),
  activated_at TIMESTAMPTZ,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(customer_id, service_type)
);

-- ============================================================
-- TRANSACTIONS (Financial Log — prepaid top-ups, payments, deductions)
-- ============================================================
CREATE TABLE transactions (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id      UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  type             VARCHAR(30) NOT NULL CHECK (type IN ('top_up','deduction','adjustment','invoice_payment','partial_payment','refund')),
  amount           NUMERIC(12,2) NOT NULL,
  payment_mode     VARCHAR(30) CHECK (payment_mode IN ('cash','bank_transfer','upi','cheque','neft','rtgs','other')),
  reference_number VARCHAR(100),
  notes            TEXT,
  created_by       UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

-- Trigger to update customer balance on every transaction
CREATE OR REPLACE FUNCTION update_customer_balance() RETURNS TRIGGER AS $$
BEGIN
  IF NEW.type IN ('top_up','invoice_payment','partial_payment','refund') THEN
    UPDATE customers SET current_balance = current_balance + NEW.amount,
                         updated_at = NOW()
    WHERE id = NEW.customer_id;
  ELSIF NEW.type IN ('deduction','adjustment') THEN
    UPDATE customers SET current_balance = current_balance - NEW.amount,
                         updated_at = NOW()
    WHERE id = NEW.customer_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_update_balance
  AFTER INSERT ON transactions
  FOR EACH ROW EXECUTE FUNCTION update_customer_balance();

-- ============================================================
-- INVOICES
-- ============================================================
CREATE TABLE invoices (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id    UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  invoice_number VARCHAR(50) UNIQUE NOT NULL,
  amount         NUMERIC(12,2) NOT NULL,
  paid_amount    NUMERIC(12,2) DEFAULT 0.00,
  due_date       DATE,
  status         VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending','partial','paid','overdue')),
  notes          TEXT,
  created_by     UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at     TIMESTAMPTZ DEFAULT NOW(),
  updated_at     TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- ONBOARDING RECORDS (per customer per service)
-- ============================================================
CREATE TABLE onboarding_records (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id  UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  service_type VARCHAR(30) NOT NULL CHECK (service_type IN ('SMS','RCS','WABA','Voice','Chatbot','AI_Agent')),
  stage        VARCHAR(50) DEFAULT 'documents_requested' CHECK (stage IN (
    'documents_requested',
    'documents_received',
    'submitted',
    'approved',
    'account_created',
    'trained',
    'active'
  )),
  assigned_to  UUID REFERENCES users(id) ON DELETE SET NULL,
  notes        TEXT,
  started_at   TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(customer_id, service_type)
);

-- ============================================================
-- ONBOARDING CHECKLIST ITEMS
-- ============================================================
CREATE TABLE onboarding_checklist (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  onboarding_id       UUID NOT NULL REFERENCES onboarding_records(id) ON DELETE CASCADE,
  item_name           VARCHAR(200) NOT NULL,
  is_completed        BOOLEAN DEFAULT FALSE,
  completed_at        TIMESTAMPTZ,
  completed_by        UUID REFERENCES users(id) ON DELETE SET NULL,
  sort_order          INTEGER DEFAULT 0,
  created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- MIGRATION RECORDS (per customer per service)
-- ============================================================
CREATE TABLE migration_records (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id      UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  service_type     VARCHAR(10) NOT NULL CHECK (service_type IN ('SMS','RCS','WABA')),
  source_vendor_id UUID REFERENCES vendors(id) ON DELETE SET NULL,
  stage            VARCHAR(50) DEFAULT 'not_started' CHECK (stage IN (
    'not_started',
    'documents_requested',
    'documents_received',
    'details_loaded',
    'testing',
    'migrated_active'
  )),
  assigned_to      UUID REFERENCES users(id) ON DELETE SET NULL,

  -- SMS / DLT specific
  dlt_pe_id        VARCHAR(50),
  dlt_platform     VARCHAR(30) CHECK (dlt_platform IN ('Airtel','Jio','Vi','BSNL','Tata','Other')),

  -- WABA specific
  waba_id          VARCHAR(100),
  waba_phone       VARCHAR(20),
  meta_business_id VARCHAR(100),
  waba_display_name VARCHAR(200),
  waba_quality_rating VARCHAR(10) CHECK (waba_quality_rating IN ('Green','Yellow','Red')),

  -- RCS specific
  rcs_agent_id     VARCHAR(100),
  rcs_brand_name   VARCHAR(200),
  rcs_operator     VARCHAR(30),

  notes            TEXT,
  last_followup_at TIMESTAMPTZ,
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(customer_id, service_type)
);

-- ============================================================
-- DLT HEADERS (SMS migration sub-records)
-- ============================================================
CREATE TABLE dlt_headers (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  migration_id        UUID NOT NULL REFERENCES migration_records(id) ON DELETE CASCADE,
  header_name         VARCHAR(10) NOT NULL,
  header_type         VARCHAR(20) CHECK (header_type IN ('Transactional','Promotional','Service')),
  approval_status     VARCHAR(20) DEFAULT 'Pending' CHECK (approval_status IN ('Pending','Approved','Rejected')),
  loaded_in_new_panel BOOLEAN DEFAULT FALSE,
  created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- DLT TEMPLATES (SMS migration — template hash keys)
-- ============================================================
CREATE TABLE dlt_templates (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  migration_id        UUID NOT NULL REFERENCES migration_records(id) ON DELETE CASCADE,
  template_name       VARCHAR(200),
  template_type       VARCHAR(20) CHECK (template_type IN ('Transactional','Promotional','Service')),
  template_content    TEXT,
  template_id         VARCHAR(50),   -- the DLT hash key (19-digit)
  status              VARCHAR(20) DEFAULT 'Pending' CHECK (status IN ('Pending','Approved','Rejected')),
  loaded_in_new_panel BOOLEAN DEFAULT FALSE,
  created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- RCS TEMPLATES
-- ============================================================
CREATE TABLE rcs_templates (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  migration_id        UUID NOT NULL REFERENCES migration_records(id) ON DELETE CASCADE,
  template_name       VARCHAR(200),
  template_content    TEXT,
  template_id         VARCHAR(100),
  status              VARCHAR(20) DEFAULT 'Pending' CHECK (status IN ('Pending','Approved','Rejected')),
  loaded_in_new_panel BOOLEAN DEFAULT FALSE,
  created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- WABA TEMPLATES
-- ============================================================
CREATE TABLE waba_templates (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  migration_id        UUID NOT NULL REFERENCES migration_records(id) ON DELETE CASCADE,
  template_name       VARCHAR(200),
  category            VARCHAR(20) CHECK (category IN ('Utility','Marketing','Authentication')),
  language            VARCHAR(10) DEFAULT 'en',
  template_id         VARCHAR(100),
  status              VARCHAR(20) DEFAULT 'Pending' CHECK (status IN ('Pending','Approved','Rejected')),
  loaded_in_new_panel BOOLEAN DEFAULT FALSE,
  created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- ALERTS & NOTIFICATIONS
-- ============================================================
CREATE TABLE alerts (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  type            VARCHAR(50) NOT NULL CHECK (type IN (
    'low_balance',
    'new_customer',
    'onboarding_stuck',
    'migration_stuck',
    'customer_inactive',
    'payment_due',
    'payment_overdue',
    'new_onboarding_request'
  )),
  customer_id     UUID REFERENCES customers(id) ON DELETE CASCADE,
  target_user_id  UUID REFERENCES users(id) ON DELETE CASCADE,  -- NULL = all admins
  message         TEXT NOT NULL,
  is_read         BOOLEAN DEFAULT FALSE,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- ONBOARDING REQUESTS (submitted by sales reps)
-- ============================================================
CREATE TABLE onboarding_requests (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_name        VARCHAR(200) NOT NULL,
  contact_person      VARCHAR(100),
  mobile              VARCHAR(20),
  email               VARCHAR(150),
  services_interested TEXT[] DEFAULT '{}',   -- {SMS,RCS,WABA,...}
  estimated_volume    VARCHAR(200),
  notes               TEXT,
  submitted_by        UUID REFERENCES users(id) ON DELETE SET NULL,
  status              VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending','processing','completed','rejected')),
  processed_by        UUID REFERENCES users(id) ON DELETE SET NULL,
  processed_at        TIMESTAMPTZ,
  created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- INDEXES for performance
-- ============================================================
CREATE INDEX idx_customers_status       ON customers(status);
CREATE INDEX idx_customers_sales_rep    ON customers(assigned_sales_rep);
CREATE INDEX idx_transactions_customer  ON transactions(customer_id);
CREATE INDEX idx_transactions_created   ON transactions(created_at);
CREATE INDEX idx_invoices_customer      ON invoices(customer_id);
CREATE INDEX idx_invoices_status        ON invoices(status);
CREATE INDEX idx_invoices_due           ON invoices(due_date);
CREATE INDEX idx_onboarding_customer    ON onboarding_records(customer_id);
CREATE INDEX idx_migration_customer     ON migration_records(customer_id);
CREATE INDEX idx_alerts_user            ON alerts(target_user_id);
CREATE INDEX idx_alerts_unread          ON alerts(is_read) WHERE is_read = FALSE;
CREATE INDEX idx_requests_status        ON onboarding_requests(status);

-- ============================================================
-- DEFAULT ADMIN USER (change password after first login)
-- password: Admin@123 (bcrypt hash below)
-- ============================================================
INSERT INTO users (name, email, password_hash, role) VALUES
  ('Vinay Reddy', 'vinay@ojiva.ai', '$2b$10$placeholder_change_on_first_run', 'admin');
