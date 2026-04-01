const pool = require('../../config/database');
const Q = require('./queries');

const list = async (req, res) => {
  const { type, is_read, date_from, date_to, search } = req.query;
  const types = type ? type.split(',').filter(Boolean) : [];
  try {
    const { text, values } = Q.buildListQuery({
      user: req.user, types, is_read, date_from, date_to, search,
    });
    const { rows } = await pool.query(text, values);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const unreadCount = async (req, res) => {
  try {
    const { rows } = await pool.query(Q.unreadCount, [req.user.id, req.user.role]);
    res.json({ count: parseInt(rows[0].count) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const markRead = async (req, res) => {
  try {
    await pool.query(Q.markRead, [req.params.id]);
    res.json({ message: 'Marked as read' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const markAllRead = async (req, res) => {
  try {
    await pool.query(Q.markAllRead, [req.user.id, req.user.role]);
    res.json({ message: 'All marked as read' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const clearRead = async (req, res) => {
  try {
    await pool.query(Q.clearRead, [req.user.id, req.user.role]);
    res.json({ message: 'Read alerts cleared' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const remove = async (req, res) => {
  try {
    const { rows } = await pool.query(Q.deleteAlert, [req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Alert not found' });
    res.json({ message: 'Alert deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { list, unreadCount, markRead, markAllRead, clearRead, remove };
