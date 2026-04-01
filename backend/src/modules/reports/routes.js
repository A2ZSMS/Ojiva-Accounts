const router = require('express').Router();
const { authenticate, authorize } = require('../../middleware/auth');
const ctrl = require('./controller');

router.use(authenticate, authorize('admin'));

router.get('/daily', ctrl.daily);
router.get('/monthly', ctrl.monthly);
router.get('/executive', ctrl.executive);
router.get('/customers', ctrl.customers);
router.get('/financial', ctrl.financial);
router.get('/onboarding', ctrl.onboarding);
router.get('/migration', ctrl.migration);
router.get('/alerts', ctrl.alerts);
router.get('/accounting-summary', ctrl.accountingSummary);
router.post('/trigger-make', ctrl.triggerMake);

module.exports = router;
