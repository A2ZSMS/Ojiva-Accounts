module.exports = {
  /* ── Users ── */
  listUsers: `
    SELECT
      u.id,
      u.name,
      u.email,
      u.role,
      u.department,
      u.is_active,
      u.last_login,
      u.created_at,
      COALESCE(SUM(
        p.can_view::int + p.can_create::int + p.can_edit::int + p.can_delete::int
      ), 0) AS permissions_count
    FROM users u
    LEFT JOIN user_permissions p ON p.user_id = u.id
    GROUP BY u.id
    ORDER BY u.name
  `,

  createUser: `
    INSERT INTO users (name, email, password_hash, role, department)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING id, name, email, role, department
  `,

  updateUser: `
    UPDATE users
    SET
      name       = COALESCE($1, name),
      role       = COALESCE($2, role),
      department = COALESCE($3, department),
      is_active  = COALESCE($4, is_active)
    WHERE id = $5
    RETURNING id, name, email, role, department, is_active
  `,

  deleteUser: `UPDATE users SET is_active = FALSE WHERE id = $1`,

  updateLastLogin: `UPDATE users SET last_login = NOW() WHERE id = $1`,

  /* ── Permissions ── */
  getPermissions: `
    SELECT module, can_view, can_create, can_edit, can_delete
    FROM user_permissions
    WHERE user_id = $1
    ORDER BY module
  `,

  upsertPermission: `
    INSERT INTO user_permissions (user_id, module, can_view, can_create, can_edit, can_delete)
    VALUES ($1, $2, $3, $4, $5, $6)
    ON CONFLICT (user_id, module)
    DO UPDATE SET
      can_view   = $3,
      can_create = $4,
      can_edit   = $5,
      can_delete = $6,
      updated_at = NOW()
  `,
};
