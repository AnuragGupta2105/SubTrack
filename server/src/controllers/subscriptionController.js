
const Subscription = require('../models/Subscription');
const asyncHandler = require('../utils/asyncHandler');

// Sum in annual paise before rounding monthly amounts.
const annualPaise = (amount, cycle) =>
  Math.round(amount * 100) * (cycle === 'monthly' ? 12 : 1);

const monthlyINR = paise => Math.round(paise / 12) / 100;

const getMonthlyEquivalent = (amount, cycle) =>
  monthlyINR(annualPaise(amount, cycle));

const getAnnualEquivalent = (amount, cycle) =>
  annualPaise(amount, cycle) / 100;

/**
 * GET /api/subscriptions
 * List user's subscriptions with filtering, search, and sorting
 * Query params: search, category, billingCycle, isActive, sort
 */
const getSubscriptions = asyncHandler(async (req, res) => {
  const { search, category, billingCycle, isActive, sort } = req.query;
  const userId = req.user._id;

  // Build filter
  const filter = { user: userId };

  if (search) {
    filter.name = {
      $regex: search.replace(/[.*+?^$()|[\]\\]/g, '\\$&'),
      $options: 'i'
    };
  }

  if (category) {
    filter.category = category;
  }

  if (billingCycle) {
    filter.billingCycle =
      billingCycle === 'yearly' ? 'annual' : billingCycle;
  }

  if (isActive !== undefined) {
    filter.isActive = isActive === 'true';
  }

  // Build sort
  let sortOption = { createdAt: -1 };

  if (sort) {
    const [field, order] = sort.split(':');
    sortOption = { [field]: order === 'asc' ? 1 : -1 };
  }

  const subscriptions = await Subscription.find(filter).sort(sortOption);

  // Add computed fields
  const subscriptionsWithComputed = subscriptions.map(sub => ({
    ...sub.toObject(),
    monthlyEquivalent: getMonthlyEquivalent(sub.amount, sub.billingCycle),
    annualEquivalent: getAnnualEquivalent(sub.amount, sub.billingCycle)
  }));

  res.json(subscriptionsWithComputed);
});

/**
 * POST /api/subscriptions
 * Create a new subscription
 * Body: { name, category, amount, billingCycle, nextRenewalDate, notes? }
 */
const createSubscription = asyncHandler(async (req, res) => {
  const {
    name,
    category,
    amount,
    billingCycle,
    nextRenewalDate,
    notes
  } = req.body;

  const subscription = new Subscription({
    user: req.user._id,
    name,
    category,
    amount,
    billingCycle,
    nextRenewalDate,
    isActive: req.body.isActive,
    notes: notes || ''
  });

  await subscription.save();

  const saved = subscription.toObject();

  saved.monthlyEquivalent = getMonthlyEquivalent(
    saved.amount,
    saved.billingCycle
  );

  saved.annualEquivalent = getAnnualEquivalent(
    saved.amount,
    saved.billingCycle
  );

  res.status(201).json(saved);
});

/**
 * GET /api/subscriptions/:id
 * Get a single subscription by ID (only if owned by user)
 */
const getSubscriptionById = asyncHandler(async (req, res) => {
  const subscription = await Subscription.findOne({
    _id: req.params.id,
    user: req.user._id
  });

  if (!subscription) {
    return res.status(404).json({
      error: 'Subscription not found'
    });
  }

  const result = subscription.toObject();

  result.monthlyEquivalent = getMonthlyEquivalent(
    result.amount,
    result.billingCycle
  );

  result.annualEquivalent = getAnnualEquivalent(
    result.amount,
    result.billingCycle
  );

  res.json(result);
});

/**
 * PUT /api/subscriptions/:id
 * Update a subscription (partial update allowed)
 */
const updateSubscription = asyncHandler(async (req, res) => {
  const updates = {
    ...req.body,
    updatedAt: new Date()
  };

  const subscription = await Subscription.findOneAndUpdate(
    {
      _id: req.params.id,
      user: req.user._id
    },
    {
      $set: updates
    },
    {
      returnDocument: 'after',
      runValidators: true
    }
  );

  if (!subscription) {
    return res.status(404).json({
      error: 'Subscription not found'
    });
  }

  const result = subscription.toObject();

  result.monthlyEquivalent = getMonthlyEquivalent(
    result.amount,
    result.billingCycle
  );

  result.annualEquivalent = getAnnualEquivalent(
    result.amount,
    result.billingCycle
  );

  res.json(result);
});

/**
 * DELETE /api/subscriptions/:id
 * Delete a subscription
 */
const deleteSubscription = asyncHandler(async (req, res) => {
  const subscription = await Subscription.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id
  });

  if (!subscription) {
    return res.status(404).json({
      error: 'Subscription not found'
    });
  }

  res.json({
    message: 'Subscription deleted successfully'
  });
});

/**
 * GET /api/subscriptions/stats
 * Get monthly/annual spending totals and category breakdown
 */
const getStats = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const subscriptions = await Subscription.find({
    user: userId,
    isActive: true
  });

  let total = 0;
  const categoryBreakdown = Object.create(null);

  for (const sub of subscriptions) {
    const cost = annualPaise(sub.amount, sub.billingCycle);

    total += cost;

    const group = categoryBreakdown[sub.category] ??= {
      annual: 0,
      count: 0
    };

    group.annual += cost;
    group.count++;
  }

  for (const group of Object.values(categoryBreakdown)) {
    group.monthly = monthlyINR(group.annual);
    group.annual /= 100;
  }

  res.json({
    monthlyTotal: monthlyINR(total),
    annualTotal: total / 100,
    categoryBreakdown,
    totalSubscriptions: subscriptions.length
  });
});

/**
 * GET /api/subscriptions/upcoming
 * Get upcoming renewals within N days (default 30)
 * Query param: days
 */
const getUpcomingRenewals = asyncHandler(async (req, res) => {
  const days = Number(req.query.days ?? 30);
  const userId = req.user._id;

  const now = new Date();
  now.setUTCHours(0, 0, 0, 0);

  const dayMs = 86400000;
  const future = new Date(now.getTime() + (days + 1) * dayMs);

  const subscriptions = await Subscription.find({
    user: userId,
    isActive: true,
    nextRenewalDate: {
      $gte: now,
      $lt: future
    }
  }).sort({ nextRenewalDate: 1 });

  const renewals = subscriptions.map(sub => ({
    ...sub.toObject(),
    monthlyEquivalent: getMonthlyEquivalent(
      sub.amount,
      sub.billingCycle
    ),
    annualEquivalent: getAnnualEquivalent(
      sub.amount,
      sub.billingCycle
    ),
    daysUntilRenewal: Math.floor(
      (sub.nextRenewalDate - now) / dayMs
    )
  }));

  res.json(renewals);
});

module.exports = {
  getSubscriptions,
  createSubscription,
  getSubscriptionById,
  updateSubscription,
  deleteSubscription,
  getStats,
  getUpcomingRenewals
};
