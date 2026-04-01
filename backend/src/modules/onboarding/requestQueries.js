const LIST_REQUESTS = `
  SELECT r.*, u.name AS submitted_by_name, p.name AS processed_by_name
  FROM onboarding_requests r
  LEFT JOIN users u ON u.id = r.submitted_by
  LEFT JOIN users p ON p.id = r.processed_by
`;

const CREATE_REQUEST = `
  INSERT INTO onboarding_requests
    (company_name, contact_person, mobile, email, services_interested, estimated_volume, notes, submitted_by)
  VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *
`;

const ALERT_ADMINS = `
  INSERT INTO alerts (type, target_user_id, message)
  SELECT 'new_onboarding_request', id,
         $1
  FROM users WHERE role IN ('admin','support_staff') AND is_active = TRUE
`;

const UPDATE_STATUS = `
  UPDATE onboarding_requests SET
    status       = $1,
    processed_by = $2,
    processed_at = NOW()
  WHERE id = $3 RETURNING *
`;

module.exports = {
  LIST_REQUESTS,
  CREATE_REQUEST,
  ALERT_ADMINS,
  UPDATE_STATUS,
};
