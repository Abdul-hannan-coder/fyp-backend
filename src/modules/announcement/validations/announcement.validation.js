const { body, param, query } = require('express-validator');
const ANNOUNCEMENT_CONSTANTS = require('../constants/announcement.constants');

const idValidation = [
  param('id').isUUID().withMessage('Valid announcement ID is required'),
];

const categoryParamValidation = [
  param('category').isIn(ANNOUNCEMENT_CONSTANTS.CATEGORIES).withMessage('Invalid category'),
];

const createAnnouncementValidation = [
  body('title').notEmpty().withMessage('Title is required').isLength({ max: 255 }),
  body('content').notEmpty().withMessage('Content is required'),
  body('description').optional().isString(),
  body('category').optional().isIn(ANNOUNCEMENT_CONSTANTS.CATEGORIES).withMessage('Invalid category'),
  body('priority').optional().isIn(ANNOUNCEMENT_CONSTANTS.PRIORITIES).withMessage('Invalid priority'),
  body('target_audience').optional().isIn(ANNOUNCEMENT_CONSTANTS.TARGET_AUDIENCES).withMessage('Invalid target audience'),
  body('target_floor_id').optional().isUUID().withMessage('Invalid target_floor_id'),
  body('target_year').optional().isInt({ min: 1, max: 20 }).withMessage('Invalid target year'),
  body('published_at').optional().isISO8601().withMessage('Invalid published_at date'),
  body('expires_at').optional().isISO8601().withMessage('Invalid expires_at date'),
];

const updateAnnouncementValidation = [
  body('title').optional().isLength({ max: 255 }),
  body('content').optional().isString(),
  body('description').optional().isString(),
  body('category').optional().isIn(ANNOUNCEMENT_CONSTANTS.CATEGORIES).withMessage('Invalid category'),
  body('priority').optional().isIn(ANNOUNCEMENT_CONSTANTS.PRIORITIES).withMessage('Invalid priority'),
  body('target_audience').optional().isIn(ANNOUNCEMENT_CONSTANTS.TARGET_AUDIENCES).withMessage('Invalid target audience'),
  body('target_floor_id').optional().isUUID().withMessage('Invalid target_floor_id'),
  body('target_year').optional().isInt({ min: 1, max: 20 }).withMessage('Invalid target year'),
  body('published_at').optional().isISO8601().withMessage('Invalid published_at date'),
  body('expires_at').optional().isISO8601().withMessage('Invalid expires_at date'),
  body('status').optional().isIn(ANNOUNCEMENT_CONSTANTS.STATUSES).withMessage('Invalid status'),
];

const publishAnnouncementValidation = [
  body('status').isIn(['scheduled', 'published']).withMessage('Status must be scheduled or published'),
  body('published_at').optional().isISO8601().withMessage('Invalid published_at date'),
  body('expires_at').optional().isISO8601().withMessage('Invalid expires_at date'),
];

const markReadValidation = [
  idValidation[0],
];

const queryFiltersValidation = [
  query('page').optional().isInt({ min: 1 }).withMessage('page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: ANNOUNCEMENT_CONSTANTS.MAX_LIMIT }).withMessage('limit must be between 1 and 100'),
  query('category').optional().isIn(ANNOUNCEMENT_CONSTANTS.CATEGORIES).withMessage('Invalid category'),
  query('priority').optional().isIn(ANNOUNCEMENT_CONSTANTS.PRIORITIES).withMessage('Invalid priority'),
  query('status').optional().isIn(ANNOUNCEMENT_CONSTANTS.STATUSES).withMessage('Invalid status'),
  query('target_audience').optional().isIn(ANNOUNCEMENT_CONSTANTS.TARGET_AUDIENCES).withMessage('Invalid target audience'),
  query('search').optional().isString(),
];

module.exports = {
  idValidation,
  categoryParamValidation,
  createAnnouncementValidation,
  updateAnnouncementValidation,
  publishAnnouncementValidation,
  markReadValidation,
  queryFiltersValidation,
};
