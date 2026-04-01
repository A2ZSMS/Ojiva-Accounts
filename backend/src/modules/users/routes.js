const router = require('express').Router();
const { authenticate, authorize } = require('../../middleware/auth');
const ctrl = require('./controller');

// All user management routes — admin only
router.use(authenticate, authorize('admin'));

router.get('/',    ctrl.list);
router.post('/',   ctrl.create);
router.put('/:id', ctrl.update);
router.delete('/:id', ctrl.remove);

// Module permissions
router.get('/:id/permissions',        ctrl.getPermissions);
router.put('/:id/permissions',        ctrl.updatePermissions);
router.post('/:id/permissions/reset', ctrl.resetPermissions);

module.exports = router;
