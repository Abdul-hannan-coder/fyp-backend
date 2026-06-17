const { body, param, query } = require('express-validator');
const VISITOR_CONSTANTS = require('../constants/visitor.constants');

const registerVisitorValidation = [
  body('name')
    .notEmpty().withMessage('Visitor name required')
    .isLength({ max: 255 }).withMessage('Name too long'),
  body('phone')
    .optional()
    .matches(/^[0-9\-\+\(\)\s]+$/).withMessage('Invalid phone format'),
  body('email')
    .optional()
    .isEmail().withMessage('Invalid email'),
  body('purpose')
    .notEmpty().withMessage('Purpose required')
    .isLength({ min: 5, max: 500 }).withMessage('Purpose length invalid'),
  body('visit_date')
    .notEmpty().withMessage('Visit date required')
    .isISO8601().withMessage('Invalid date format'),
  body('room_number')
    .optional()
    .isLength({ max: 20 }).withMessage('Room number invalid'),
];

const checkoutVisitorValidation = [
  body('notes')
    .optional()
    .isLength({ max: 500 }).withMessage('Notes too long'),
];

const updateVisitorValidation = [
  body('name')
    .optional()
    .isLength({ max: 255 }).withMessage('Name too long'),
  body('phone')
    .optional()
    .matches(/^[0-9\-\+\(\)\s]+$/).withMessage('Invalid phone format'),
  body('purpose')
    .optional()
    .isLength({ min: 5, max: 500 }).withMessage('Purpose length invalid'),
];

const idValidation = [
  param('id')
    .isUUID(4).withMessage('Invalid visitor ID'),
];

const queryFiltersValidation = [
  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('Invalid page'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('Invalid limit'),
  query('status')
    .optional()
    .isIn(VISITOR_CONSTANTS.STATUSES).withMessage('Invalid status'),
  query('visit_date')
    .optional()
    .isISO8601().withMessage('Invalid date'),
];

const dateRangeValidation = [
  query('start_date')
    .optional()
    .isISO8601().withMessage('Invalid start date'),
  query('end_date')
    .optional()
    .isISO8601().withMessage('Invalid end date'),
];

module.exports = {
  registerVisitorValidation,
  checkoutVisitorValidation,
  updateVisitorValidation,
  idValidation,
  queryFiltersValidation,
  dateRangeValidation,
};
