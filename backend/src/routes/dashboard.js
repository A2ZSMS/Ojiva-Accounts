const router = require('express').Router();
const db     = require('../config/database');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);

// GET /api/dashboard/stats — main dashboard numbers
router.get('/stats', async (req, res) => {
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
      // Total customers by status
      db.query(`
        SELECT
          COUNT(*) AS total,
          COUNT(*) FILTER (WHERE status = 'active')     AS active,
          COUNT(*) FILTER (WHERE status = 'onboarding') AS onboarding,
          COUNT(*) FILTER (WHERE status = 'inactive')   AS inactive
        FROM customers
      `),

      // Customers per service
      db.query(`
        SELECT service_type, COUNT(DISTINCT customer_id) AS count
        FROM customer_services WHERE status = 'active'
        GROUP BY service_type ORDER BY count DESC
      `),

      // Financial overview
      db.query(`
        SELECT
          COALESCE(SUM(current_balance), 0)                                        AS total_wallet_balance,
          COUNT(*) FILTER (WHERE current_balance < balance_threshold)              AS low_balance_count,
          (SELECT COALESCE(SUM(amount - paid_amount),0) FROM invoices WHERE status != 'paid') AS total_pending_dues,
          (SELECT COUNT(*) FROM invoices WHERE status = 'overdue')                 AS overdue_invoices
        FROM customers WHERE status = 'active'
      `),

      // Onboarding pipeline
      db.query(`
        SELECT stage, COUNT(*) AS count
        FROM onboarding_records WHERE completed_at IS NULL
        GROUP BY stage
      `),

      // Migration progress
      db.query(`
        SELECT service_type,
               COUNT(*) AS total,
               COUNT(*) FILTER (WHERE stage = 'migrated_active') AS done,
               COUNT(*) FILTER (WHERE stage = 'not_started')     AS not_started
        FROM migration_records
        GROUP BY service_type
      `),

      // New customers: today, this week, this month
      db.query(`
        SELECT
          COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE)                          AS today,
          COUNT(*) FILTER (WHERE created_at >= date_trunc('week', NOW()))              AS this_week,
          COUNT(*) FILTER (WHERE created_at >= date_trunc('month', NOW()))             AS this_month
        FROM customers
      `),

      // Recent unread alerts
      db.query(`
        SELECT a.*, c.company_name FROM alerts a
        LEFT JOIN customers c ON c.id = a.customer_id
        WHERE a.is_read = FALSE
          AND (a.target_user_id = $1 OR (a.target_user_id IS NULL AND $2 = 'admin'))
        ORDER BY a.created_at DESC LIMIT 5
      `, [req.user.id, req.user.role]),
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
});

module.exports = router;
