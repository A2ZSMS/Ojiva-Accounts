const LIST = `
  SELECT o.*, c.company_name, c.customer_id AS cust_id, u.name AS assigned_to_name,
         EXTRACT(DAY FROM NOW() - o.started_at)::INT AS days_in_stage
  FROM onboarding_records o
  JOIN customers c ON c.id = o.customer_id
  LEFT JOIN users u ON u.id = o.assigned_to
`;

const GET_BY_CUSTOMER = `
  SELECT o.*, u.name AS assigned_to_name,
         EXTRACT(DAY FROM NOW() - o.started_at)::INT AS days_in_stage
  FROM onboarding_records o
  LEFT JOIN users u ON u.id = o.assigned_to
  WHERE o.customer_id = $1
  ORDER BY o.created_at DESC
`;

const GET_CHECKLIST = 'SELECT * FROM onboarding_checklist WHERE onboarding_id = $1 ORDER BY sort_order';

const CREATE_RECORD = `
  INSERT INTO onboarding_records (customer_id, service_type, assigned_to, notes)
  VALUES ($1, $2, $3, $4) RETURNING *
`;

const CREATE_CHECKLIST_ITEM = 'INSERT INTO onboarding_checklist (onboarding_id, item_name, sort_order) VALUES ($1, $2, $3)';

const UPDATE_RECORD = `
  UPDATE onboarding_records SET
    stage        = COALESCE($1, stage),
    assigned_to  = COALESCE($2, assigned_to),
    notes        = COALESCE($3, notes),
    completed_at = COALESCE($4, completed_at),
    started_at   = CASE WHEN $1 IS NOT NULL AND $1 != stage THEN NOW() ELSE started_at END,
    updated_at   = NOW()
  WHERE id = $5 RETURNING *
`;

const UPDATE_CHECKLIST_ITEM = `
  UPDATE onboarding_checklist SET
    is_completed = $1,
    completed_at = $2,
    completed_by = $3
  WHERE id = $4 RETURNING *
`;

// ─── ONBOARDING NOTES ───────────────────────────────────────
const CREATE_NOTE = `
  INSERT INTO onboarding_notes (onboarding_id, author_id, author_name, body)
  VALUES ($1, $2, $3, $4) RETURNING *
`;

const GET_NOTES = `
  SELECT * FROM onboarding_notes
  WHERE onboarding_id = $1
  ORDER BY created_at ASC
`;

// ─── ANALYTICS ──────────────────────────────────────────────
const STAGE_FUNNEL = `
  SELECT stage,
    COUNT(*) AS count,
    ROUND(AVG(EXTRACT(DAY FROM COALESCE(updated_at, NOW()) - started_at)), 1) AS avg_days
  FROM onboarding_records
  GROUP BY stage
  ORDER BY ARRAY_POSITION(
    ARRAY['documents_requested','documents_received','submitted','approved','account_created','trained','active'],
    stage
  )
`;

const COMPLETION_STATS = `
  SELECT
    COUNT(*) FILTER (WHERE stage = 'active') AS completed,
    COUNT(*) AS total,
    COUNT(*) FILTER (WHERE stage != 'active') AS in_progress,
    ROUND(
      COUNT(*) FILTER (WHERE stage = 'active')::NUMERIC / NULLIF(COUNT(*), 0) * 100, 1
    ) AS completion_rate,
    ROUND(AVG(EXTRACT(DAY FROM NOW() - created_at)), 1) AS avg_age_days
  FROM onboarding_records
`;

const AVG_DAYS_BY_SERVICE = `
  SELECT
    service_type,
    COUNT(*) AS total,
    COUNT(*) FILTER (WHERE stage = 'active') AS completed,
    ROUND(AVG(EXTRACT(DAY FROM COALESCE(completed_at, NOW()) - created_at)), 1) AS avg_days
  FROM onboarding_records
  GROUP BY service_type
  ORDER BY service_type
`;

const STUCK_COUNTS = `
  SELECT
    COUNT(*) FILTER (WHERE EXTRACT(DAY FROM NOW() - started_at) > 7 AND stage != 'active') AS stuck_7d,
    COUNT(*) FILTER (WHERE EXTRACT(DAY FROM NOW() - started_at) > 14 AND stage != 'active') AS stuck_14d,
    COUNT(*) FILTER (WHERE EXTRACT(DAY FROM NOW() - started_at) > 30 AND stage != 'active') AS stuck_30d
  FROM onboarding_records
`;

module.exports = {
  LIST,
  GET_BY_CUSTOMER,
  GET_CHECKLIST,
  CREATE_RECORD,
  CREATE_CHECKLIST_ITEM,
  UPDATE_RECORD,
  UPDATE_CHECKLIST_ITEM,
  CREATE_NOTE,
  GET_NOTES,
  STAGE_FUNNEL,
  COMPLETION_STATS,
  AVG_DAYS_BY_SERVICE,
  STUCK_COUNTS,
};
