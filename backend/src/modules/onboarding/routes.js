const router = require('express').Router();
const { authenticate, authorize } = require('../../middleware/auth');
const ctrl = require('./controller');

// Static routes before parameterized ones
router.get('/analytics',         authenticate, ctrl.getAnalytics);
router.get('/customer/:customerId', authenticate, ctrl.getByCustomer);
router.get('/',                  authenticate, ctrl.list);
router.post('/',                 authenticate, authorize('admin','support_staff'), ctrl.create);
router.put('/checklist/:itemId', authenticate, ctrl.updateChecklist);
router.put('/:id',               authenticate, authorize('admin','support_staff'), ctrl.update);
router.get('/:id/notes',         authenticate, ctrl.getNotes);
router.post('/:id/notes',        authenticate, ctrl.addNote);

module.exports = router;
