const router = require('express').Router();
const { authenticate, authorize } = require('../../middleware/auth');
const ctrl = require('./controller');

// Bulk action must be before /:id routes
router.post('/bulk', authenticate, authorize('admin','accounts_staff'), ctrl.bulkAction);

router.get('/',    authenticate, ctrl.list);
router.get('/:id', authenticate, ctrl.getById);
router.post('/',   authenticate, authorize('admin','accounts_staff'), ctrl.create);
router.put('/:id', authenticate, authorize('admin','accounts_staff'), ctrl.update);
router.put('/:id/services', authenticate, authorize('admin','accounts_staff'), ctrl.updateServices);
router.delete('/:id', authenticate, authorize('admin'), ctrl.remove);

// Activity log
router.get('/:id/activity',  authenticate, ctrl.getActivity);
router.post('/:id/notes',    authenticate, ctrl.addNote);

module.exports = router;
