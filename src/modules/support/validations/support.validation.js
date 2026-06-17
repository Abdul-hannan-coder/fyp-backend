const { body, param, query } = require('express-validator');
const SUPPORT_CONSTANTS = require('../constants/support.constants');

const createTicketValidation = [
  body('category')
    .isIn(SUPPORT_CONSTANTS.CATEGORIES)
    .withMessage('Invalid category'),
  body('subject')
    .notEmpty().withMessage('Subject required')
    .isLength({ max: 255 }).withMessage('Subject too long'),
  body('description')
    .notEmpty().withMessage('Description required')
    .isLength({ min: 10 }).withMessage('Description too short'),
  body('priority')
    .isIn(SUPPORT_CONSTANTS.PRIORITIES)
    .withMessage('Invalid priority'),
];

const updateStatusValidation = [
  body('status')
    .isIn(SUPPORT_CONSTANTS.STATUSES)
    .withMessage('Invalid status'),
  body('admin_remarks')
    .optional()
    .isLength({ max: 500 }).withMessage('Remarks too long'),
];

const addCommentValidation = [
  body('comment')
    .notEmpty().withMessage('Comment required')
    .isLength({ min: 1, max: 2000 }).withMessage('Invalid comment length'),
];

const idValidation = [
  param('id')
    .isUUID(4).withMessage('Invalid ticket ID'),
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
    .isIn(SUPPORT_CONSTANTS.STATUSES).withMessage('Invalid status'),
  query('category')
    .optional()
    .isIn(SUPPORT_CONSTANTS.CATEGORIES).withMessage('Invalid category'),
];

module.exports = {
  createTicketValidation,
  updateStatusValidation,
  addCommentValidation,
  idValidation,
  queryFiltersValidation,
};
