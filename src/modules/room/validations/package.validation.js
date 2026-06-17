'use strict';
const { body, param, query } = require('express-validator');

const createPackageValidation = [
  body('name').trim().notEmpty().withMessage('Package name is required').isLength({ max: 120 }),
  body('room_id').notEmpty().withMessage('room_id is required').isUUID().withMessage('Invalid room id'),
  body('description').optional().trim(),
  body('incentive_ids').optional().isArray().withMessage('incentive_ids must be an array'),
  body('incentive_ids.*').optional().isUUID().withMessage('Each incentive id must be a UUID'),
  body('is_published').optional().isBoolean().withMessage('is_published must be a boolean'),
];

const updatePackageValidation = [
  param('id').isUUID().withMessage('Invalid package id'),
  body('name').optional().trim().isLength({ max: 120 }),
  body('room_id').optional().isUUID().withMessage('Invalid room id'),
  body('description').optional().trim(),
  body('incentive_ids').optional().isArray().withMessage('incentive_ids must be an array'),
  body('incentive_ids.*').optional().isUUID().withMessage('Each incentive id must be a UUID'),
  body('is_published').optional().isBoolean().withMessage('is_published must be a boolean'),
];

const publishValidation = [
  param('id').isUUID().withMessage('Invalid package id'),
  body('is_published').notEmpty().withMessage('is_published is required').isBoolean().withMessage('is_published must be a boolean'),
];

const idValidation = [param('id').isUUID().withMessage('Invalid package id')];

const listValidation = [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 1000 }),
  query('isPublished').optional().isIn(['true', 'false']),
  query('order').optional().isIn(['ASC', 'DESC', 'asc', 'desc']),
];

module.exports = {
  createPackageValidation,
  updatePackageValidation,
  publishValidation,
  idValidation,
  listValidation,
};
