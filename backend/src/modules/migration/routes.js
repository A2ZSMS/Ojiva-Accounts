const router = require('express').Router();
const { authenticate, authorize } = require('../../middleware/auth');
const ctrl = require('./controller');

router.use(authenticate, authorize('admin','support_staff','accounts_staff'));

router.get('/', ctrl.list);
router.get('/:id', ctrl.getById);
router.post('/', ctrl.create);
router.put('/:id', ctrl.update);
router.post('/:id/headers', ctrl.createHeader);
router.put('/headers/:headerId', ctrl.updateHeader);
router.post('/:id/dlt-templates', ctrl.createDltTemplate);
router.put('/dlt-templates/:tplId', ctrl.updateDltTemplate);
router.post('/:id/rcs-templates', ctrl.createRcsTemplate);
router.post('/:id/waba-templates', ctrl.createWabaTemplate);

module.exports = router;
