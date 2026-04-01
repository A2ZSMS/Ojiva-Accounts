const LIST = `
  SELECT m.*, c.company_name, c.customer_id AS cust_id,
         v.name AS vendor_name, u.name AS assigned_to_name,
         EXTRACT(DAY FROM NOW() - m.created_at)::INT AS days_since_start
  FROM migration_records m
  JOIN customers c ON c.id = m.customer_id
  LEFT JOIN vendors v ON v.id = m.source_vendor_id
  LEFT JOIN users u ON u.id = m.assigned_to
`;

const GET_BY_ID = `
  SELECT m.*, c.company_name, v.name AS vendor_name, u.name AS assigned_to_name
  FROM migration_records m
  JOIN customers c ON c.id = m.customer_id
  LEFT JOIN vendors v ON v.id = m.source_vendor_id
  LEFT JOIN users u ON u.id = m.assigned_to
  WHERE m.id = $1
`;

const GET_DLT_HEADERS = 'SELECT * FROM dlt_headers WHERE migration_id = $1';
const GET_DLT_TEMPLATES = 'SELECT * FROM dlt_templates WHERE migration_id = $1';
const GET_RCS_TEMPLATES = 'SELECT * FROM rcs_templates WHERE migration_id = $1';
const GET_WABA_TEMPLATES = 'SELECT * FROM waba_templates WHERE migration_id = $1';

const CREATE = `
  INSERT INTO migration_records
    (customer_id, service_type, source_vendor_id, assigned_to, notes,
     dlt_pe_id, dlt_platform,
     waba_id, waba_phone, meta_business_id, waba_display_name,
     rcs_agent_id, rcs_brand_name, rcs_operator)
  VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
  RETURNING *
`;

const UPDATE = `
  UPDATE migration_records SET
    stage            = COALESCE($1, stage),
    assigned_to      = COALESCE($2, assigned_to),
    notes            = COALESCE($3, notes),
    last_followup_at = COALESCE($4, last_followup_at),
    dlt_pe_id        = COALESCE($5, dlt_pe_id),
    dlt_platform     = COALESCE($6, dlt_platform),
    waba_id          = COALESCE($7, waba_id),
    waba_phone       = COALESCE($8, waba_phone),
    meta_business_id = COALESCE($9, meta_business_id),
    waba_display_name= COALESCE($10, waba_display_name),
    waba_quality_rating = COALESCE($11, waba_quality_rating),
    rcs_agent_id     = COALESCE($12, rcs_agent_id),
    rcs_brand_name   = COALESCE($13, rcs_brand_name),
    updated_at       = NOW()
  WHERE id = $14 RETURNING *
`;

const CREATE_HEADER = 'INSERT INTO dlt_headers (migration_id, header_name, header_type, approval_status) VALUES ($1,$2,$3,$4) RETURNING *';

const UPDATE_HEADER = `
  UPDATE dlt_headers SET
    header_name = COALESCE($1, header_name),
    header_type = COALESCE($2, header_type),
    approval_status = COALESCE($3, approval_status),
    loaded_in_new_panel = COALESCE($4, loaded_in_new_panel)
  WHERE id = $5 RETURNING *
`;

const CREATE_DLT_TEMPLATE = 'INSERT INTO dlt_templates (migration_id, template_name, template_type, template_content, template_id, status) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *';

const UPDATE_DLT_TEMPLATE = `
  UPDATE dlt_templates SET
    template_name = COALESCE($1, template_name),
    template_type = COALESCE($2, template_type),
    template_content = COALESCE($3, template_content),
    template_id = COALESCE($4, template_id),
    status = COALESCE($5, status),
    loaded_in_new_panel = COALESCE($6, loaded_in_new_panel)
  WHERE id = $7 RETURNING *
`;

const CREATE_RCS_TEMPLATE = 'INSERT INTO rcs_templates (migration_id, template_name, template_content, template_id, status) VALUES ($1,$2,$3,$4,$5) RETURNING *';

const CREATE_WABA_TEMPLATE = 'INSERT INTO waba_templates (migration_id, template_name, category, language, template_id, status) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *';

module.exports = {
  LIST,
  GET_BY_ID,
  GET_DLT_HEADERS,
  GET_DLT_TEMPLATES,
  GET_RCS_TEMPLATES,
  GET_WABA_TEMPLATES,
  CREATE,
  UPDATE,
  CREATE_HEADER,
  UPDATE_HEADER,
  CREATE_DLT_TEMPLATE,
  UPDATE_DLT_TEMPLATE,
  CREATE_RCS_TEMPLATE,
  CREATE_WABA_TEMPLATE,
};
