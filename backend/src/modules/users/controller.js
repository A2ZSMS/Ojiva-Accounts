const bcrypt  = require('bcryptjs');
const pool    = require('../../config/database');
const queries = require('./queries');

const ALL_MODULES = ['dashboard','customers','financial','onboarding','migration','accounting','alerts','reports','users','vendors'];

/* Default CRUD permissions per role */
const DEFAULT_PERMISSIONS = {
  admin: {
    dashboard:  { can_view: true,  can_create: true,  can_edit: true,  can_delete: true  },
    customers:  { can_view: true,  can_create: true,  can_edit: true,  can_delete: true  },
    financial:  { can_view: true,  can_create: true,  can_edit: true,  can_delete: true  },
    onboarding: { can_view: true,  can_create: true,  can_edit: true,  can_delete: true  },
    migration:  { can_view: true,  can_create: true,  can_edit: true,  can_delete: true  },
    accounting: { can_view: true,  can_create: true,  can_edit: true,  can_delete: true  },
    alerts:     { can_view: true,  can_create: true,  can_edit: true,  can_delete: true  },
    reports:    { can_view: true,  can_create: true,  can_edit: true,  can_delete: true  },
    users:      { can_view: true,  can_create: true,  can_edit: true,  can_delete: true  },
    vendors:    { can_view: true,  can_create: true,  can_edit: true,  can_delete: true  },
  },
  accounts_staff: {
    dashboard:  { can_view: true,  can_create: false, can_edit: false, can_delete: false },
    customers:  { can_view: true,  can_create: true,  can_edit: true,  can_delete: false },
    financial:  { can_view: true,  can_create: true,  can_edit: true,  can_delete: false },
    onboarding: { can_view: true,  can_create: true,  can_edit: true,  can_delete: false },
    migration:  { can_view: true,  can_create: true,  can_edit: true,  can_delete: false },
    accounting: { can_view: true,  can_create: true,  can_edit: true,  can_delete: false },
    alerts:     { can_view: true,  can_create: false, can_edit: false, can_delete: false },
    reports:    { can_view: false, can_create: false, can_edit: false, can_delete: false },
    users:      { can_view: false, can_create: false, can_edit: false, can_delete: false },
    vendors:    { can_view: false, can_create: false, can_edit: false, can_delete: false },
  },
  support_staff: {
    dashboard:  { can_view: true,  can_create: false, can_edit: false, can_delete: false },
    customers:  { can_view: true,  can_create: false, can_edit: false, can_delete: false },
    financial:  { can_view: false, can_create: false, can_edit: false, can_delete: false },
    onboarding: { can_view: true,  can_create: true,  can_edit: true,  can_delete: false },
    migration:  { can_view: true,  can_create: true,  can_edit: true,  can_delete: false },
    accounting: { can_view: false, can_create: false, can_edit: false, can_delete: false },
    alerts:     { can_view: true,  can_create: false, can_edit: false, can_delete: false },
    reports:    { can_view: false, can_create: false, can_edit: false, can_delete: false },
    users:      { can_view: false, can_create: false, can_edit: false, can_delete: false },
    vendors:    { can_view: false, can_create: false, can_edit: false, can_delete: false },
  },
  sales_rep: {
    dashboard:  { can_view: true,  can_create: false, can_edit: false, can_delete: false },
    customers:  { can_view: true,  can_create: false, can_edit: false, can_delete: false },
    financial:  { can_view: false, can_create: false, can_edit: false, can_delete: false },
    onboarding: { can_view: false, can_create: false, can_edit: false, can_delete: false },
    migration:  { can_view: false, can_create: false, can_edit: false, can_delete: false },
    accounting: { can_view: false, can_create: false, can_edit: false, can_delete: false },
    alerts:     { can_view: true,  can_create: false, can_edit: false, can_delete: false },
    reports:    { can_view: false, can_create: false, can_edit: false, can_delete: false },
    users:      { can_view: false, can_create: false, can_edit: false, can_delete: false },
    vendors:    { can_view: false, can_create: false, can_edit: false, can_delete: false },
  },
};

async function seedDefaultPermissions(client, userId, role) {
  const defaults = DEFAULT_PERMISSIONS[role] || {};
  for (const mod of ALL_MODULES) {
    const p = defaults[mod] || { can_view: false, can_create: false, can_edit: false, can_delete: false };
    await client.query(queries.upsertPermission, [userId, mod, p.can_view, p.can_create, p.can_edit, p.can_delete]);
  }
}

/* GET /users */
exports.list = async (req, res) => {
  try {
    const { rows } = await pool.query(queries.listUsers);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

/* POST /users */
exports.create = async (req, res) => {
  const { name, email, password, role, department } = req.body;
  const validRoles = ['admin','accounts_staff','support_staff','sales_rep'];
  if (!name || !email || !password || !role) return res.status(400).json({ error: 'All fields required' });
  if (!validRoles.includes(role))            return res.status(400).json({ error: 'Invalid role' });
  if (password.length < 8)                   return res.status(400).json({ error: 'Password must be at least 8 characters' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const hash = await bcrypt.hash(password, 10);
    const dept = department || ({ admin:'Management', accounts_staff:'Finance', support_staff:'Operations', sales_rep:'Sales' }[role]);
    const { rows } = await client.query(queries.createUser, [name, email.toLowerCase(), hash, role, dept]);
    const newUser = rows[0];
    await seedDefaultPermissions(client, newUser.id, role);
    await client.query('COMMIT');
    res.status(201).json(newUser);
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') return res.status(409).json({ error: 'Email already exists' });
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
};

/* PUT /users/:id */
exports.update = async (req, res) => {
  const { name, role, department, is_active } = req.body;
  try {
    const { rows } = await pool.query(queries.updateUser, [name, role, department, is_active, req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'User not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

/* DELETE /users/:id */
exports.remove = async (req, res) => {
  try {
    await pool.query(queries.deleteUser, [req.params.id]);
    res.json({ message: 'User deactivated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

/* GET /users/:id/permissions */
exports.getPermissions = async (req, res) => {
  try {
    const { rows } = await pool.query(queries.getPermissions, [req.params.id]);
    const permissions = {};
    ALL_MODULES.forEach(mod => {
      permissions[mod] = { can_view: false, can_create: false, can_edit: false, can_delete: false };
    });
    rows.forEach(r => {
      permissions[r.module] = {
        can_view:   r.can_view,
        can_create: r.can_create,
        can_edit:   r.can_edit,
        can_delete: r.can_delete,
      };
    });
    res.json(permissions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

/* PUT /users/:id/permissions */
exports.updatePermissions = async (req, res) => {
  const { permissions } = req.body;
  if (!permissions || typeof permissions !== 'object') {
    return res.status(400).json({ error: 'permissions object required' });
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const [mod, p] of Object.entries(permissions)) {
      if (!ALL_MODULES.includes(mod)) continue;
      await client.query(queries.upsertPermission, [
        req.params.id, mod,
        !!p.can_view, !!p.can_create, !!p.can_edit, !!p.can_delete,
      ]);
    }
    await client.query('COMMIT');
    res.json({ message: 'Permissions updated' });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
};

/* POST /users/:id/permissions/reset */
exports.resetPermissions = async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query('SELECT role FROM users WHERE id = $1', [req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'User not found' });
    await seedDefaultPermissions(client, req.params.id, rows[0].role);
    await client.query('COMMIT');
    res.json({ message: 'Permissions reset to role defaults' });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
};
