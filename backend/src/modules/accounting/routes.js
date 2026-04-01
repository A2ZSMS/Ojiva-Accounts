const router = require('express').Router();
const { authenticate, authorize } = require('../../middleware/auth');
const ctrl = require('./controller');

router.use(authenticate, authorize('admin','accounts_staff'));

// Chart of Accounts
router.get('/accounts', ctrl.listAccounts);
router.post('/accounts', ctrl.createAccount);
router.put('/accounts/:id', ctrl.updateAccount);

// Journal Entries
router.get('/journal-entries', ctrl.listJournalEntries);
router.get('/journal-entries/:id', ctrl.getJournalEntry);
router.post('/journal-entries', ctrl.createJournalEntry);
router.put('/journal-entries/:id/reverse', ctrl.reverseJournalEntry);

// Ledger & Reports
router.get('/ledger/:accountId', ctrl.getLedger);
router.get('/trial-balance', ctrl.getTrialBalance);
router.get('/profit-loss', ctrl.getProfitLoss);
router.get('/balance-sheet', ctrl.getBalanceSheet);

// Sales & Invoicing
router.get('/sales-invoices', ctrl.listSalesInvoices);
router.get('/sales-invoices/:id', ctrl.getSalesInvoice);
router.post('/sales-invoices', ctrl.createSalesInvoice);
router.get('/sales-report', ctrl.getSalesReport);
router.post('/sales-invoices/:id/send-email', ctrl.sendInvoiceEmail);

// Bank Reconciliation
router.get('/bank-accounts', ctrl.listBankAccounts);
router.get('/bank-transactions', ctrl.listBankTransactions);
router.post('/bank-transactions', ctrl.createBankTransaction);
router.put('/bank-transactions/:id/reconcile', ctrl.reconcileBankTransaction);
router.put('/bank-transactions/:id/unreconcile', ctrl.unreconcileBankTransaction);
router.get('/bank-reconciliation-summary', ctrl.getBankReconciliationSummary);

module.exports = router;
