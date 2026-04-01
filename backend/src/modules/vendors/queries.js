module.exports = {
  listVendors: `
    SELECT * FROM vendors ORDER BY is_active DESC, name
  `,
  getVendor: `SELECT * FROM vendors WHERE id = $1`,
  createVendor: `
    INSERT INTO vendors (name, company_name, contact_person, phone, email, gstin, address, city, state, website, notes, services)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
    RETURNING *
  `,
  updateVendor: `
    UPDATE vendors SET
      name           = COALESCE($1,  name),
      company_name   = COALESCE($2,  company_name),
      contact_person = COALESCE($3,  contact_person),
      phone          = COALESCE($4,  phone),
      email          = COALESCE($5,  email),
      gstin          = COALESCE($6,  gstin),
      address        = COALESCE($7,  address),
      city           = COALESCE($8,  city),
      state          = COALESCE($9,  state),
      website        = COALESCE($10, website),
      notes          = COALESCE($11, notes),
      services       = COALESCE($12, services),
      is_active      = COALESCE($13, is_active)
    WHERE id = $14
    RETURNING *
  `,
  deleteVendor: `UPDATE vendors SET is_active = FALSE WHERE id = $1 AND is_active = TRUE RETURNING *`,
};
