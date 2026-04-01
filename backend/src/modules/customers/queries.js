const BASE_LIST_QUERY = `
  SELECT c.*,
    u.name AS sales_rep_name,
    ARRAY_AGG(DISTINCT cs.service_type) FILTER (WHERE cs.service_type IS NOT NULL) AS services,
    LEAST(
      GREATEST(
        (CASE
          WHEN c.balance_threshold > 0
          THEN LEAST((c.current_balance / c.balance_threshold) * 50, 50)
          ELSE 50
        END)
        + (CASE
          WHEN (SELECT MAX(t2.created_at) FROM transactions t2
                WHERE t2.customer_id = c.id AND t2.type = 'top_up') > NOW() - INTERVAL '30 days' THEN 30
          WHEN (SELECT MAX(t2.created_at) FROM transactions t2
                WHERE t2.customer_id = c.id AND t2.type = 'top_up') > NOW() - INTERVAL '90 days' THEN 15
          ELSE 0
        END)
        + (CASE c.status
          WHEN 'active'     THEN 20
          WHEN 'onboarding' THEN 10
          WHEN 'inactive'   THEN 5
          ELSE 0
        END),
      0),
    100)::INT AS health_score
  FROM customers c
  LEFT JOIN users u ON u.id = c.assigned_sales_rep
  LEFT JOIN customer_services cs ON cs.customer_id = c.id
`;

function buildListQuery({ user, statuses, services, billingTypes, sales_rep, balance_min, balance_max, created_from, created_to, search }) {
  const params = [];
  const conditions = [];

  if (user.role === 'sales_rep') {
    conditions.push(`c.assigned_sales_rep = $${params.length + 1}`);
    params.push(user.id);
  }
  if (statuses.length) {
    conditions.push(`c.status = ANY($${params.length + 1})`);
    params.push(statuses);
  }
  if (billingTypes.length) {
    conditions.push(`c.billing_type = ANY($${params.length + 1})`);
    params.push(billingTypes);
  }
  if (sales_rep) {
    conditions.push(`c.assigned_sales_rep = $${params.length + 1}`);
    params.push(sales_rep);
  }
  if (balance_min !== undefined && balance_min !== '') {
    conditions.push(`c.current_balance >= $${params.length + 1}`);
    params.push(parseFloat(balance_min));
  }
  if (balance_max !== undefined && balance_max !== '') {
    conditions.push(`c.current_balance <= $${params.length + 1}`);
    params.push(parseFloat(balance_max));
  }
  if (created_from) {
    conditions.push(`DATE(c.created_at) >= $${params.length + 1}`);
    params.push(created_from);
  }
  if (created_to) {
    conditions.push(`DATE(c.created_at) <= $${params.length + 1}`);
    params.push(created_to);
  }
  if (search) {
    conditions.push(`(c.company_name ILIKE $${params.length + 1} OR c.contact_person ILIKE $${params.length + 1} OR c.customer_id ILIKE $${params.length + 1} OR c.email ILIKE $${params.length + 1} OR c.mobile ILIKE $${params.length + 1})`);
    params.push(`%${search}%`);
  }

  let query = BASE_LIST_QUERY;
  if (conditions.length) query += ' WHERE ' + conditions.join(' AND ');
  query += ' GROUP BY c.id, u.name ORDER BY c.created_at DESC';

  // Service filter applied after aggregation
  if (services.length) {
    query = `SELECT * FROM (${query}) t WHERE t.services && $${params.length + 1}`;
    params.push(services);
  }

  return { text: query, values: params };
}

const getById = `
  SELECT c.*, u.name AS sales_rep_name
  FROM customers c
  LEFT JOIN users u ON u.id = c.assigned_sales_rep
  WHERE c.id = $1
`;

const getServices = 'SELECT * FROM customer_services WHERE customer_id = $1';

const create = `
  INSERT INTO customers
    (company_name, contact_person, email, mobile, billing_type, assigned_sales_rep,
     balance_threshold, notes, created_by,
     gstin, address, city, state, industry, website)
  VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
  RETURNING *
`;

const insertService = 'INSERT INTO customer_services (customer_id, service_type) VALUES ($1, $2)';

const insertServiceWithStatus = 'INSERT INTO customer_services (customer_id, service_type, status) VALUES ($1, $2, $3)';

const insertNewCustomerAlert = `
  INSERT INTO alerts (type, customer_id, target_user_id, message)
  VALUES ('new_customer', $1, NULL, $2)
`;

const update = `
  UPDATE customers SET
    company_name       = COALESCE($1,  company_name),
    contact_person     = COALESCE($2,  contact_person),
    email              = COALESCE($3,  email),
    mobile             = COALESCE($4,  mobile),
    billing_type       = COALESCE($5,  billing_type),
    status             = COALESCE($6,  status),
    assigned_sales_rep = COALESCE($7,  assigned_sales_rep),
    balance_threshold  = COALESCE($8,  balance_threshold),
    notes              = COALESCE($9,  notes),
    gstin              = COALESCE($10, gstin),
    address            = COALESCE($11, address),
    city               = COALESCE($12, city),
    state              = COALESCE($13, state),
    industry           = COALESCE($14, industry),
    website            = COALESCE($15, website),
    updated_at         = NOW()
  WHERE id = $16 RETURNING *
`;

const deleteServices = 'DELETE FROM customer_services WHERE customer_id = $1';

const remove = `
  UPDATE customers SET status = 'inactive', updated_at = NOW()
  WHERE id = $1 AND status != 'inactive' RETURNING *
`;

// ─── ACTIVITY LOG ────────────────────────────────────────────
const insertActivity = `
  INSERT INTO customer_activity_log
    (customer_id, actor_id, actor_name, event_type, title, body, meta)
  VALUES ($1,$2,$3,$4,$5,$6,$7)
  RETURNING *
`;

const getActivity = `
  SELECT * FROM customer_activity_log
  WHERE customer_id = $1
  ORDER BY created_at DESC
  LIMIT 100
`;

// ─── BULK ACTIONS ────────────────────────────────────────────
const bulkUpdateStatus = `
  UPDATE customers SET status = $1, updated_at = NOW()
  WHERE id = ANY($2::uuid[]) RETURNING id, company_name, status
`;

const bulkAssignRep = `
  UPDATE customers SET assigned_sales_rep = $1, updated_at = NOW()
  WHERE id = ANY($2::uuid[]) RETURNING id, company_name, assigned_sales_rep
`;

const bulkExport = `
  SELECT c.customer_id, c.company_name, c.contact_person, c.email, c.mobile,
         c.billing_type, c.status, c.current_balance, c.balance_threshold,
         c.gstin, c.address, c.city, c.state, c.industry, c.website,
         u.name AS sales_rep_name,
         ARRAY_AGG(DISTINCT cs.service_type) FILTER (WHERE cs.service_type IS NOT NULL) AS services,
         c.created_at
  FROM customers c
  LEFT JOIN users u ON u.id = c.assigned_sales_rep
  LEFT JOIN customer_services cs ON cs.customer_id = c.id
  WHERE c.id = ANY($1::uuid[])
  GROUP BY c.id, u.name
  ORDER BY c.company_name
`;

module.exports = {
  buildListQuery,
  getById,
  getServices,
  create,
  insertService,
  insertServiceWithStatus,
  insertNewCustomerAlert,
  update,
  deleteServices,
  remove,
  insertActivity,
  getActivity,
  bulkUpdateStatus,
  bulkAssignRep,
  bulkExport,
};
