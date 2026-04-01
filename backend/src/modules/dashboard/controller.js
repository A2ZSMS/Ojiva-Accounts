const pool = require('../../config/database');
const queries = require('./queries');

exports.getStats = async (req, res) => {
  try {
    const [
      customerStats,
      serviceBreakdown,
      financialStats,
      onboardingStats,
      migrationStats,
      newCustomers,
      recentAlerts,
    ] = await Promise.all([
      pool.query(queries.customerStats),
      pool.query(queries.serviceBreakdown),
      pool.query(queries.financialStats),
      pool.query(queries.onboardingStats),
      pool.query(queries.migrationStats),
      pool.query(queries.newCustomers),
      pool.query(queries.recentAlerts, [req.user.id, req.user.role]),
    ]);

    res.json({
      customers:    customerStats.rows[0],
      services:     serviceBreakdown.rows,
      financial:    financialStats.rows[0],
      onboarding:   onboardingStats.rows,
      migration:    migrationStats.rows,
      new_customers: newCustomers.rows[0],
      alerts:       recentAlerts.rows,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
