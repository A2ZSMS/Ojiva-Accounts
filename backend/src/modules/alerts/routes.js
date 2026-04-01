const router = require('express').Router();
const { authenticate } = require('../../middleware/auth');
const ctrl = require('./controller');

router.use(authenticate);
router.get('/', ctrl.list);
router.get('/unread-count', ctrl.unreadCount);
router.put('/:id/read', ctrl.markRead);
router.put('/mark-all-read', ctrl.markAllRead);
router.delete('/clear-read', ctrl.clearRead);
router.delete('/:id', ctrl.remove);

module.exports = router;
