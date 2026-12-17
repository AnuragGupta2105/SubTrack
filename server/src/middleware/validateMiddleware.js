const Subscription = require('../models/Subscription');
const categories = Subscription.schema.path('category').enumValues;
const cycles = ['monthly', 'annual', 'yearly'];
const nonempty = value => typeof value === 'string' && value.trim().length > 0;
const invalid = (res, field) => res.status(400).json({ error: 'Invalid ' + field });

const authValidation = register => (req, res, next) => {
  const { email, password, name } = req.body || {};
  if (register && !nonempty(name)) return invalid(res, 'name');
  if (!nonempty(email) || email.length > 254 ||
      !/^[^\s@.]+(?:\.[^\s@.]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(email.trim())) {
    return invalid(res, 'email');
  }
  if (!nonempty(password) || password.length < 6 || Buffer.byteLength(password) > 72) {
    return invalid(res, 'password');
  }
  req.body.email = email.trim().toLowerCase();
  next();
};

const validDate = value => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}(T\d\d:\d\d(:\d\d(\.\d+)?)?(Z|[+-]\d\d:\d\d))?$/.test(value)) return false;
  const day = value.slice(0, 10);
  return Number.isFinite(Date.parse(value)) && new Date(day).toISOString().startsWith(day);
};

const rules = {
  name: nonempty,
  category: value => categories.includes(value),
  amount: value => typeof value === 'number' && value >= 0 && value <= 1e12 &&
    Number(value.toFixed(2)) === value,
  billingCycle: value => cycles.includes(value),
  nextRenewalDate: validDate,
  notes: value => typeof value === 'string',
  isActive: value => typeof value === 'boolean'
};

const subscriptionValidation = partial => (req, res, next) => {
  const data = req.body;
  if (!data || Array.isArray(data) || !Object.keys(data).length) return invalid(res, 'body');
  for (const key of Object.keys(data)) {
    if (!Object.hasOwn(rules, key) || !rules[key](data[key])) return invalid(res, 'subscription field');
  }
  if (!partial) {
    for (const key of ['name', 'category', 'amount', 'billingCycle', 'nextRenewalDate']) {
      if (!Object.hasOwn(data, key)) return invalid(res, key);
    }
  }
  if (data.billingCycle === 'yearly') data.billingCycle = 'annual';
  next();
};

const idValidator = (req, res, next) =>
  /^[a-f\d]{24}$/i.test(req.params.id) ? next() : invalid(res, 'subscription ID');

const listValidation = (req, res, next) => {
  const { search, category, billingCycle, isActive, sort } = req.query;
  if (Object.values(req.query).some(v => typeof v !== 'string') ||
      search?.length > 100 ||
      (category !== undefined && !categories.includes(category)) ||
      (billingCycle !== undefined && !cycles.includes(billingCycle)) ||
      (isActive !== undefined && !['true', 'false'].includes(isActive)) ||
      (sort !== undefined && !/^(name|category|amount|nextRenewalDate|createdAt|updatedAt|billingCycle|isActive)(:(asc|desc))?$/.test(sort))) {
    return invalid(res, 'filters');
  }
  next();
};

const upcomingValidation = (req, res, next) => {
  const { days } = req.query;
  if (days !== undefined && (typeof days !== 'string' || !/^\d{1,4}$/.test(days))) return invalid(res, 'days');
  next();
};

module.exports = {
  registerValidation: authValidation(true),
  loginValidation: authValidation(false),
  createSubscriptionValidation: subscriptionValidation(false),
  updateSubscriptionValidation: [idValidator, subscriptionValidation(true)],
  idValidator,
  listValidation,
  upcomingValidation
};
