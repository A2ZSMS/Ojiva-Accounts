module.exports = {
  findUserByEmail: `SELECT * FROM users WHERE email = $1 AND is_active = TRUE`,
  findUserById: `SELECT id, name, email, role, created_at FROM users WHERE id = $1`,
  findFullUserById: `SELECT * FROM users WHERE id = $1`,
  updatePassword: `UPDATE users SET password_hash = $1 WHERE id = $2`,
};
