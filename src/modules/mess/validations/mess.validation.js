const { body, param, query } = require('express-validator');
const MESS_CONSTANTS = require('../constants/mess.constants');

const idValidation = [
  param('id').isUUID().withMessage('Valid ID is required'),
];

const planIdValidation = [
  param('planId').isUUID().withMessage('Valid plan ID is required'),
];

const createPlanValidation = [
  body('name').notEmpty().withMessage('Plan name is required').isLength({ max: 100 }),
  body('plan_type').isIn(MESS_CONSTANTS.PLAN_TYPES).withMessage('Invalid plan type'),
  body('price_per_month').isFloat({ min: 0 }).withMessage('Valid price is required'),
  body('description').optional().isString(),
  body('status').optional().isIn(MESS_CONSTANTS.PLAN_STATUSES).withMessage('Invalid status'),
];

const planQueryValidation = [
  query('page').optional().isInt({ min: 1 }).withMessage('page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: MESS_CONSTANTS.MAX_LIMIT }).withMessage('limit must be between 1 and 100'),
  query('status').optional().isIn(MESS_CONSTANTS.PLAN_STATUSES).withMessage('Invalid status'),
  query('plan_type').optional().isIn(MESS_CONSTANTS.PLAN_TYPES).withMessage('Invalid plan type'),
];

const updatePlanValidation = [
  body('name').optional().isLength({ max: 100 }),
  body('plan_type').optional().isIn(MESS_CONSTANTS.PLAN_TYPES).withMessage('Invalid plan type'),
  body('price_per_month').optional().isFloat({ min: 0 }).withMessage('Valid price is required'),
  body('description').optional().isString(),
  body('status').optional().isIn(MESS_CONSTANTS.PLAN_STATUSES).withMessage('Invalid status'),
];

const subscribePlanValidation = [
  body('start_date').optional().isISO8601().withMessage('Valid start_date is required'),
  body('end_date').optional().isISO8601().withMessage('Valid end_date is required'),
];

const changePlanValidation = [
  body('mess_plan_id').isUUID().withMessage('Valid mess_plan_id is required'),
  body('start_date').optional().isISO8601().withMessage('Valid start_date is required'),
  body('status').optional().isIn(MESS_CONSTANTS.SUBSCRIPTION_STATUSES).withMessage('Invalid status'),
];

const createMenuValidation = [
  body('menu_date').isISO8601().withMessage('Valid menu_date is required'),
  body('meal_type').isIn(MESS_CONSTANTS.MENU_MEAL_TYPES).withMessage('Invalid meal type'),
  body('items').isArray({ min: 1 }).withMessage('items must be a non-empty array'),
  body('items.*.item').optional().isString(),
  body('items.*.calories').optional().isNumeric(),
  body('items.*.protein').optional().isNumeric(),
  body('notes').optional().isString(),
];

const menuQueryValidation = [
  query('page').optional().isInt({ min: 1 }).withMessage('page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: MESS_CONSTANTS.MAX_LIMIT }).withMessage('limit must be between 1 and 100'),
  query('menu_date').optional().isISO8601().withMessage('Valid menu_date is required'),
  query('meal_type').optional().isIn(MESS_CONSTANTS.MENU_MEAL_TYPES).withMessage('Invalid meal type'),
  query('start_date').optional().isISO8601().withMessage('Valid start_date is required'),
  query('end_date').optional().isISO8601().withMessage('Valid end_date is required'),
];

const menuByDateValidation = [
  param('date').isISO8601().withMessage('Valid date is required'),
];

const generateBillingValidation = [
  body('month').optional().isISO8601().withMessage('Valid month date is required'),
  body('due_date').optional().isISO8601().withMessage('Valid due_date is required'),
  body('notes').optional().isString(),
];

const payBillingValidation = [
  param('id').isUUID().withMessage('Valid ID is required'),
  body('amount_paid').isFloat({ gt: 0 }).withMessage('amount_paid must be greater than 0'),
  body('payment_method').optional().isString(),
];

const billingReportQueryValidation = [
  query('month').optional().isISO8601().withMessage('Valid month is required'),
  query('status').optional().isIn(MESS_CONSTANTS.BILLING_STATUSES).withMessage('Invalid billing status'),
];

const billingQueryValidation = [
  query('page').optional().isInt({ min: 1 }).withMessage('page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: MESS_CONSTANTS.MAX_LIMIT }).withMessage('limit must be between 1 and 100'),
  query('status').optional().isIn(MESS_CONSTANTS.BILLING_STATUSES).withMessage('Invalid billing status'),
  query('month').optional().isISO8601().withMessage('Valid month is required'),
  query('student_id').optional().isUUID().withMessage('Valid student_id is required'),
];

const subscriptionQueryValidation = [
  query('page').optional().isInt({ min: 1 }).withMessage('page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: MESS_CONSTANTS.MAX_LIMIT }).withMessage('limit must be between 1 and 100'),
  query('status').optional().isIn(MESS_CONSTANTS.SUBSCRIPTION_STATUSES).withMessage('Invalid subscription status'),
  query('student_id').optional().isUUID().withMessage('Valid student_id is required'),
];

module.exports = {
  idValidation,
  planIdValidation,
  createPlanValidation,
  updatePlanValidation,
  planQueryValidation,
  subscribePlanValidation,
  changePlanValidation,
  createMenuValidation,
  menuQueryValidation,
  menuByDateValidation,
  generateBillingValidation,
  payBillingValidation,
  billingReportQueryValidation,
  billingQueryValidation,
  subscriptionQueryValidation,
};
