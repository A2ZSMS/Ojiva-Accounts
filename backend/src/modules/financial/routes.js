const router = require('express').Router();
const { authenticate, authorize } = require('../../middleware/auth');
const ctrl = require('./controller');

router.use(authenticate, authorize('admin','accounts_staff'));
router.get('/transactions/:customerId', ctrl.getTransactions);
router.post('/transactions', ctrl.createTransaction);
router.get('/invoices/:customerId', ctrl.getInvoices);
router.post('/invoices', ctrl.createInvoice);
router.put('/invoices/:id', ctrl.updateInvoice);
router.get('/summary', authorize('admin'), ctrl.getSummary);

module.exports = router;
