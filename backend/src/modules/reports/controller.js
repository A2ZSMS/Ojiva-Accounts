const pool  = require('../../config/database');
const https = require('https');
const Q     = require('./queries');

/* ─── HELPERS ─────────────────────────────────────────────── */
const safe = v => parseFloat(v) || 0;

/* ─── DAILY ───────────────────────────────────────────────── */
const daily = async (req, res) => {
  const date = req.query.date || new Date().toISOString().split('T')[0];
  try {
    const [payments, newCustomers, lowBalance, overdueInvoices] = await Promise.all([
      pool.query(Q.dailyPayments, [date]),
      pool.query(Q.dailyNewCustomers, [date]),
      pool.query(Q.dailyLowBalance),
      pool.query(Q.dailyOverdueInvoices),
    ]);

    const report = {
      date,
      payments_received: {
        count: payments.rows.filter(r => ['top_up','invoice_payment','partial_payment'].includes(r.type)).length,
        total: payments.rows.filter(r => ['top_up','invoice_payment','partial_payment'].includes(r.type))
                            .reduce((s, r) => s + parseFloat(r.amount), 0),
        records: payments.rows,
      },
      new_customers: { count: newCustomers.rows.length, records: newCustomers.rows },
      low_balance:   { count: lowBalance.rows.length, records: lowBalance.rows },
      overdue_invoices: { count: overdueInvoices.rows.length, records: overdueInvoices.rows },
    };
    res.json(report);
  } catch (err) { res.status(500).json({ error: err.message }); }
};

/* ─── MONTHLY ─────────────────────────────────────────────── */
const monthly = async (req, res) => {
  const year  = req.query.year  || new Date().getFullYear();
  const month = req.query.month || (new Date().getMonth() + 1);
  try {
    const [revenue, newCustomers, serviceStats] = await Promise.all([
      pool.query(Q.monthlyRevenue, [year, month]),
      pool.query(Q.monthlyNewCustomers, [year, month]),
      pool.query(Q.monthlyServiceStats),
    ]);
    res.json({
      period: `${year}-${String(month).padStart(2,'0')}`,
      revenue: revenue.rows[0],
      new_customers: newCustomers.rows[0].count,
      service_breakdown: serviceStats.rows,
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

/* ─── EXECUTIVE SUMMARY ──────────────────────────────────── */
const executive = async (req, res) => {
  try {
    const [
      custStats, walletStats, invoiceStats, txnStats,
      onboardingStats, migrationStats, alertStats, acctStats
    ] = await Promise.all([
      pool.query(Q.executiveCustStats),
      pool.query(Q.executiveWalletStats),
      pool.query(Q.executiveInvoiceStats),
      pool.query(Q.executiveTxnStats),
      pool.query(Q.executiveOnboardingStats),
      pool.query(Q.executiveMigrationStats),
      pool.query(Q.executiveAlertStats),
      pool.query(Q.executiveAcctStats).catch(() => ({ rows: [{ sales_mtd: 0, invoices_mtd: 0 }] })),
    ]);

    res.json({
      customers: custStats.rows[0],
      wallet: walletStats.rows[0],
      invoices: invoiceStats.rows[0],
      transactions: txnStats.rows[0],
      onboarding: onboardingStats.rows[0],
      migration: migrationStats.rows[0],
      alerts: alertStats.rows[0],
      accounting: acctStats.rows[0],
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

/* ─── CUSTOMERS REPORT ───────────────────────────────────── */
const customers = async (req, res) => {
  const { from, to } = req.query;
  const dateFrom = from || '2024-01-01';
  const dateTo   = to   || new Date().toISOString().split('T')[0];

  try {
    const [
      statusBreakdown, serviceBreakdown, salesRepPerf,
      monthlyAcquisition, topByBalance, stateBreakdown
    ] = await Promise.all([
      pool.query(Q.customersStatusBreakdown),
      pool.query(Q.customersServiceBreakdown),
      pool.query(Q.customersSalesRepPerf),
      pool.query(Q.customersMonthlyAcquisition),
      pool.query(Q.customersTopByBalance),
      pool.query(Q.customersBillingTypeBreakdown),
    ]);

    res.json({
      period: { from: dateFrom, to: dateTo },
      status_breakdown: statusBreakdown.rows,
      service_breakdown: serviceBreakdown.rows,
      sales_rep_performance: salesRepPerf.rows,
      monthly_acquisition: monthlyAcquisition.rows,
      top_by_balance: topByBalance.rows,
      state_breakdown: stateBreakdown.rows,
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

/* ─── FINANCIAL REPORT ───────────────────────────────────── */
const financial = async (req, res) => {
  const { from, to } = req.query;
  const dateFrom = from || new Date(new Date().getFullYear(), 3, 1).toISOString().split('T')[0]; // Apr 1
  const dateTo   = to   || new Date().toISOString().split('T')[0];

  try {
    const [
      summary, monthlyTxn, txnTypeBreakdown,
      agingBuckets, topPayers, lowBalanceList,
      overdueList, paymentModes
    ] = await Promise.all([
      pool.query(Q.financialSummary, [dateFrom, dateTo]),
      pool.query(Q.financialMonthlyCollections),
      pool.query(Q.financialTxnTypeBreakdown, [dateFrom, dateTo]),
      pool.query(Q.financialAgingBuckets),
      pool.query(Q.financialTopPayers, [dateFrom, dateTo]),
      pool.query(Q.financialLowBalance),
      pool.query(Q.financialOverdueInvoices),
      pool.query(Q.financialPaymentModes, [dateFrom, dateTo]),
    ]);

    res.json({
      period: { from: dateFrom, to: dateTo },
      summary: summary.rows[0],
      monthly_collections: monthlyTxn.rows,
      txn_type_breakdown: txnTypeBreakdown.rows,
      aging_buckets: agingBuckets.rows[0],
      top_payers: topPayers.rows,
      low_balance_customers: lowBalanceList.rows,
      overdue_invoices: overdueList.rows,
      payment_modes: paymentModes.rows,
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

/* ─── ONBOARDING REPORT ──────────────────────────────────── */
const onboarding = async (req, res) => {
  try {
    const [
      stageFunnel, serviceBreakdown, assigneeLoad,
      avgDaysPerStage, recentCompletions, stuckRecords
    ] = await Promise.all([
      pool.query(Q.onboardingStageFunnel),
      pool.query(Q.onboardingServiceBreakdown),
      pool.query(Q.onboardingAssigneeLoad),
      pool.query(Q.onboardingAvgDaysPerStage),
      pool.query(Q.onboardingRecentCompletions),
      pool.query(Q.onboardingStuckRecords),
    ]);

    // Compute totals for completion rate
    const totalCount = stageFunnel.rows.reduce((s, r) => s + parseInt(r.count), 0);
    const completedCount = (stageFunnel.rows.find(r => r.stage === 'completed')?.count) || 0;

    res.json({
      totals: {
        total: totalCount,
        completed: completedCount,
        completion_rate: totalCount ? Math.round(completedCount * 100 / totalCount) : 0,
      },
      stage_funnel: stageFunnel.rows,
      service_breakdown: serviceBreakdown.rows,
      assignee_workload: assigneeLoad.rows,
      avg_days_per_stage: avgDaysPerStage.rows,
      recent_completions: recentCompletions.rows,
      stuck_records: stuckRecords.rows,
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

/* ─── MIGRATION REPORT ───────────────────────────────────── */
const migration = async (req, res) => {
  try {
    const [
      stageFunnel, serviceBreakdown, vendorBreakdown,
      assigneeLoad, recentCompletions, stuckRecords, monthlyTrend
    ] = await Promise.all([
      pool.query(Q.migrationStageFunnel),
      pool.query(Q.migrationServiceBreakdown),
      pool.query(Q.migrationVendorBreakdown),
      pool.query(Q.migrationAssigneeLoad),
      pool.query(Q.migrationRecentCompletions),
      pool.query(Q.migrationStuckRecords),
      pool.query(Q.migrationMonthlyTrend),
    ]);

    const totalCount = stageFunnel.rows.reduce((s, r) => s + parseInt(r.count), 0);
    const completedCount = parseInt(stageFunnel.rows.find(r => r.stage === 'completed')?.count || 0);

    res.json({
      totals: {
        total: totalCount,
        completed: completedCount,
        in_progress: totalCount - completedCount,
        completion_rate: totalCount ? Math.round(completedCount * 100 / totalCount) : 0,
      },
      stage_funnel: stageFunnel.rows,
      service_breakdown: serviceBreakdown.rows,
      vendor_breakdown: vendorBreakdown.rows,
      assignee_workload: assigneeLoad.rows,
      recent_completions: recentCompletions.rows,
      stuck_records: stuckRecords.rows,
      monthly_trend: monthlyTrend.rows,
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

/* ─── ALERTS REPORT ──────────────────────────────────────── */
const alerts = async (req, res) => {
  const { from, to } = req.query;
  const dateFrom = from || new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().split('T')[0];
  const dateTo   = to   || new Date().toISOString().split('T')[0];

  try {
    const [
      summary, typeBreakdown, dailyTrend,
      topCustomers, unreadByUser, recentAlerts
    ] = await Promise.all([
      pool.query(Q.alertsSummary, [dateFrom, dateTo]),
      pool.query(Q.alertsTypeBreakdown, [dateFrom, dateTo]),
      pool.query(Q.alertsDailyTrend, [dateFrom, dateTo]),
      pool.query(Q.alertsTopCustomers, [dateFrom, dateTo]),
      pool.query(Q.alertsUnreadByUser, [dateFrom, dateTo]),
      pool.query(Q.alertsRecentAlerts, [dateFrom, dateTo]),
    ]);

    res.json({
      period: { from: dateFrom, to: dateTo },
      summary: summary.rows[0],
      type_breakdown: typeBreakdown.rows,
      daily_trend: dailyTrend.rows,
      top_customers: topCustomers.rows,
      unread_by_user: unreadByUser.rows,
      recent_alerts: recentAlerts.rows,
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

/* ─── ACCOUNTING SUMMARY ─────────────────────────────────── */
const accountingSummary = async (req, res) => {
  const { from, to } = req.query;
  const dateFrom = from || new Date(new Date().getFullYear(), 3, 1).toISOString().split('T')[0];
  const dateTo   = to   || new Date().toISOString().split('T')[0];

  try {
    const [
      salesSummary, gstSummary, monthlySales,
      topCustomers, serviceBreakdown, invoiceStatus
    ] = await Promise.all([
      pool.query(Q.acctSalesSummary, [dateFrom, dateTo]),
      pool.query(Q.acctGstSummary, [dateFrom, dateTo]),
      pool.query(Q.acctMonthlySales),
      pool.query(Q.acctTopCustomers, [dateFrom, dateTo]),
      pool.query(Q.acctServiceBreakdown, [dateFrom, dateTo]),
      pool.query(Q.acctInvoiceStatus, [dateFrom, dateTo]),
    ]);

    // P&L summary from journal
    const [revenue, expenses] = await Promise.all([
      pool.query(Q.acctPlRevenue, [dateFrom, dateTo]),
      pool.query(Q.acctPlExpenses, [dateFrom, dateTo]),
    ]).catch(() => [{ rows: [{ net: 0 }] }, { rows: [{ net: 0 }] }]);

    res.json({
      period: { from: dateFrom, to: dateTo },
      sales_summary: salesSummary.rows[0],
      gst_summary: gstSummary.rows[0],
      monthly_sales: monthlySales.rows,
      top_customers: topCustomers.rows,
      service_breakdown: serviceBreakdown.rows,
      invoice_status: invoiceStatus.rows,
      pl: {
        revenue: safe(revenue.rows[0].net),
        expenses: safe(expenses.rows[0].net),
        net_profit: safe(revenue.rows[0].net) - safe(expenses.rows[0].net),
      },
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

/* ─── TRIGGER MAKE.COM ───────────────────────────────────── */
const triggerMake = async (req, res) => {
  const webhookUrl = process.env.MAKE_WEBHOOK_URL;
  if (!webhookUrl) return res.status(400).json({ error: 'Make.com webhook URL not configured' });

  try {
    const date = new Date().toISOString().split('T')[0];
    const [payments, newCust, lowBal, overdue] = await Promise.all([
      pool.query(Q.triggerMakePayments, [date]),
      pool.query(Q.triggerMakeNewCust, [date]),
      pool.query(Q.triggerMakeLowBal),
      pool.query(Q.triggerMakeOverdue),
    ]);

    const payload = JSON.stringify({
      date,
      payments_collected: { total: payments.rows[0].total, count: payments.rows[0].count },
      new_customers_today: newCust.rows[0].count,
      low_balance_count: lowBal.rows[0].count,
      overdue_invoice_count: overdue.rows[0].count,
      generated_by: req.user.name,
      generated_at: new Date().toISOString(),
    });

    const url = new URL(webhookUrl);
    const options = {
      hostname: url.hostname, path: url.pathname + url.search,
      method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }
    };
    const makeReq = https.request(options, (makeRes) => {
      res.json({ message: 'Report sent to Make.com', status: makeRes.statusCode });
    });
    makeReq.on('error', (e) => res.status(500).json({ error: e.message }));
    makeReq.write(payload);
    makeReq.end();
  } catch (err) { res.status(500).json({ error: err.message }); }
};

module.exports = {
  daily, monthly, executive, customers, financial,
  onboarding, migration, alerts, accountingSummary, triggerMake,
};
