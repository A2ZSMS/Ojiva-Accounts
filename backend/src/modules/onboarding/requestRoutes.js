const router = require('express').Router();
const { authenticate, authorize } = require('../../middleware/auth');
const ctrl = require('./requestController');

router.get('/', authenticate, ctrl.listRequests);
router.post('/', authenticate, ctrl.createRequest);
router.put('/:id/status', authenticate, authorize('admin','support_staff'), ctrl.updateStatus);

module.exports = router;
