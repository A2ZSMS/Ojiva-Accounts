const pool = require('../../config/database');
const queries = require('./queries');

exports.list = async (req, res) => {
  try {
    const { rows } = await pool.query(queries.listVendors);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.create = async (req, res) => {
  const { name, company_name, contact_person, phone, email, gstin, address, city, state, website, notes, services } = req.body;
  if (!name) return res.status(400).json({ error: 'Vendor name required' });
  try {
    const { rows } = await pool.query(queries.createVendor, [
      name, company_name || null, contact_person || null, phone || null,
      email || null, gstin || null, address || null, city || null,
      state || null, website || null, notes || null, services || [],
    ]);
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.update = async (req, res) => {
  const { name, company_name, contact_person, phone, email, gstin, address, city, state, website, notes, services, is_active } = req.body;
  try {
    const { rows } = await pool.query(queries.updateVendor, [
      name, company_name, contact_person, phone,
      email, gstin, address, city,
      state, website, notes, services,
      is_active, req.params.id,
    ]);
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.remove = async (req, res) => {
  try {
    const { rows } = await pool.query(queries.deleteVendor, [req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Vendor not found or already inactive' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
