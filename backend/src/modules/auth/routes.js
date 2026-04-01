const router = require('express').Router();
const { authenticate } = require('../../middleware/auth');
const ctrl = require('./controller');

router.post('/login', ctrl.login);
router.get('/me', authenticate, ctrl.me);
router.post('/change-password', authenticate, ctrl.changePassword);

module.exports = router;
