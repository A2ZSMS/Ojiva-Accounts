const router = require('express').Router();
const { authenticate } = require('../../middleware/auth');
const ctrl = require('./controller');

router.use(authenticate);

router.get('/stats', ctrl.getStats);

module.exports = router;
