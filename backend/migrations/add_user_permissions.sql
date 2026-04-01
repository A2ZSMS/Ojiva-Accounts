-- ============================================================
-- user_permissions: Per-user, per-module access control
-- Modules: dashboard, customers, financial, onboarding,
--          migration, accounting, alerts, reports, users, vendors
-- Access:  none | view | edit | manage
-- ============================================================

CREATE TABLE IF NOT EXISTS user_permissions (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  module     VARCHAR(50) NOT NULL,
  access     VARCHAR(20) NOT NULL DEFAULT 'none'
             CHECK (access IN ('none','view','edit','manage')),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, module)
);

CREATE INDEX IF NOT EXISTS idx_user_permissions_user_id ON user_permissions(user_id);

-- Seed default permissions for all existing users based on their role
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN SELECT id, role FROM users LOOP
    INSERT INTO user_permissions (user_id, module, access)
    SELECT r.id, m.module,
      CASE
        WHEN r.role = 'admin' THEN 'manage'
        WHEN r.role = 'accounts_staff' THEN
          CASE m.module
            WHEN 'dashboard'  THEN 'view'
            WHEN 'customers'  THEN 'edit'
            WHEN 'financial'  THEN 'edit'
            WHEN 'onboarding' THEN 'edit'
            WHEN 'migration'  THEN 'edit'
            WHEN 'accounting' THEN 'edit'
            WHEN 'alerts'     THEN 'view'
            ELSE 'none'
          END
        WHEN r.role = 'support_staff' THEN
          CASE m.module
            WHEN 'dashboard'  THEN 'view'
            WHEN 'customers'  THEN 'view'
            WHEN 'onboarding' THEN 'edit'
            WHEN 'migration'  THEN 'edit'
            WHEN 'alerts'     THEN 'view'
            ELSE 'none'
          END
        WHEN r.role = 'sales_rep' THEN
          CASE m.module
            WHEN 'dashboard' THEN 'view'
            WHEN 'customers' THEN 'view'
            WHEN 'alerts'    THEN 'view'
            ELSE 'none'
          END
        ELSE 'none'
      END
    FROM (VALUES
      ('dashboard'), ('customers'), ('financial'), ('onboarding'),
      ('migration'), ('accounting'), ('alerts'), ('reports'),
      ('users'), ('vendors')
    ) AS m(module)
    ON CONFLICT (user_id, module) DO NOTHING;
  END LOOP;
END$$;
