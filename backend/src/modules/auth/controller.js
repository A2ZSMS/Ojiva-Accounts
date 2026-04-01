const bcrypt  = require('bcryptjs');
const jwt     = require('jsonwebtoken');
const pool    = require('../../config/database');
const queries = require('./queries');

const ALL_MODULES = ['dashboard','customers','financial','onboarding','migration','accounting','alerts','reports','users','vendors'];

function emptyPerms() {
  const p = {};
  ALL_MODULES.forEach(m => { p[m] = { can_view: false, can_create: false, can_edit: false, can_delete: false }; });
  return p;
}

async function loadPermissions(userId) {
  const { rows } = await pool.query(
    'SELECT module, can_view, can_create, can_edit, can_delete FROM user_permissions WHERE user_id = $1',
    [userId]
  );
  const permissions = emptyPerms();
  rows.forEach(r => {
    permissions[r.module] = { can_view: r.can_view, can_create: r.can_create, can_edit: r.can_edit, can_delete: r.can_delete };
  });
  return permissions;
}

exports.login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

  try {
    const { rows } = await pool.query(queries.findUserByEmail, [email.toLowerCase()]);
    const user = rows[0];
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

    // Update last_login timestamp
    await pool.query('UPDATE users SET last_login = NOW() WHERE id = $1', [user.id]);

    const token = jwt.sign(
      { id: user.id, name: user.name, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    const permissions = await loadPermissions(user.id);

    res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role, department: user.department, permissions },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.me = async (req, res) => {
  try {
    const { rows } = await pool.query(queries.findUserById, [req.user.id]);
    const user = rows[0];
    const permissions = await loadPermissions(req.user.id);
    res.json({ ...user, permissions });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.changePassword = async (req, res) => {
  const { current_password, new_password } = req.body;
  if (!current_password || !new_password) return res.status(400).json({ error: 'Both passwords required' });
  if (new_password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters' });

  try {
    const { rows } = await pool.query(queries.findFullUserById, [req.user.id]);
    const valid = await bcrypt.compare(current_password, rows[0].password_hash);
    if (!valid) return res.status(401).json({ error: 'Current password is incorrect' });

    const hash = await bcrypt.hash(new_password, 10);
    await pool.query(queries.updatePassword, [hash, req.user.id]);
    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
