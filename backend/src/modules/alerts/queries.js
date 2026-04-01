function buildListQuery({ user, types, is_read, date_from, date_to, search }) {
  const params = [user.id, user.role];
  const conditions = [`(a.target_user_id = $1 OR (a.target_user_id IS NULL AND $2 = 'admin'))`];

  if (types.length) {
    conditions.push(`a.type = ANY($${params.length + 1})`);
    params.push(types);
  }
  if (is_read !== undefined && is_read !== '') {
    conditions.push(`a.is_read = $${params.length + 1}`);
    params.push(is_read === 'true');
  }
  if (date_from) {
    conditions.push(`DATE(a.created_at) >= $${params.length + 1}`);
    params.push(date_from);
  }
  if (date_to) {
    conditions.push(`DATE(a.created_at) <= $${params.length + 1}`);
    params.push(date_to);
  }
  if (search) {
    conditions.push(`(a.message ILIKE $${params.length + 1} OR c.company_name ILIKE $${params.length + 1})`);
    params.push(`%${search}%`);
  }

  const text = `
      SELECT a.*, c.company_name, c.customer_id AS cust_id
      FROM alerts a
      LEFT JOIN customers c ON c.id = a.customer_id
      WHERE ${conditions.join(' AND ')}
      ORDER BY a.created_at DESC LIMIT 200
    `;

  return { text, values: params };
}

const unreadCount = `
      SELECT COUNT(*) AS count FROM alerts
      WHERE is_read = FALSE
        AND (target_user_id = $1 OR (target_user_id IS NULL AND $2 = 'admin'))
    `;

const markRead = 'UPDATE alerts SET is_read = TRUE WHERE id = $1';

const markAllRead = `
      UPDATE alerts SET is_read = TRUE
      WHERE (target_user_id = $1 OR (target_user_id IS NULL AND $2 = 'admin'))
    `;

const clearRead = `
      DELETE FROM alerts
      WHERE is_read = TRUE
        AND (target_user_id = $1 OR (target_user_id IS NULL AND $2 = 'admin'))
    `;

const deleteAlert = 'DELETE FROM alerts WHERE id = $1 RETURNING *';

module.exports = {
  buildListQuery,
  unreadCount,
  markRead,
  markAllRead,
  clearRead,
  deleteAlert,
};
