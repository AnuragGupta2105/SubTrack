const express = require('express');
const router = express.Router();
const { listValidation, upcomingValidation, createSubscriptionValidation, updateSubscriptionValidation, idValidator } = require('../middleware/validateMiddleware');
const { getSubscriptions, createSubscription, getSubscriptionById, updateSubscription, deleteSubscription, getStats, getUpcomingRenewals } = require('../controllers/subscriptionController');
const { authenticate } = require('../middleware/authMiddleware');

// Subscription routes (all require authentication)
router.use(authenticate);
router.get('/', listValidation, getSubscriptions);
router.post('/', createSubscriptionValidation, createSubscription);
router.get('/stats', getStats);
router.get('/upcoming', upcomingValidation, getUpcomingRenewals);
router.get('/:id', idValidator, getSubscriptionById);
router.put('/:id', updateSubscriptionValidation, updateSubscription);
router.delete('/:id', idValidator, deleteSubscription);

module.exports = router;
