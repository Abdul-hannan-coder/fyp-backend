const { body, param, query } = require('express-validator');
const { CATEGORIES, CONDITIONS, STATUSES, ALLOCATION_STATUSES, MAINTENANCE_STATUSES, MAINTENANCE_TYPES, MAX_LIMIT } = require('../constants/asset.constants');

const idValidation = [
  param('id').isUUID().withMessage('Valid asset ID is required'),
];

const categoryIdValidation = [
  param('categoryId').isUUID().withMessage('Valid asset category ID is required'),
];

const createCategoryValidation = [
  body('name').notEmpty().withMessage('Name is required').isLength({ max: 100 }),
  body('description').optional().isString(),
];

const updateCategoryValidation = [
  body('name').optional().isLength({ max: 100 }),
  body('description').optional().isString(),
  body('is_active').optional().isBoolean(),
];

const createAssetValidation = [
  body('category_id').isUUID().withMessage('Valid category_id is required'),
  body('room_id').optional({ nullable: true }).isUUID().withMessage('Invalid room_id'),
  body('name').notEmpty().withMessage('Name is required').isLength({ max: 150 }),
  body('asset_code').notEmpty().withMessage('Asset code is required').isLength({ max: 100 }),
  body('description').optional().isString(),
  body('purchase_date').optional().isISO8601().withMessage('Invalid purchase_date'),
  body('purchase_price').optional().isFloat({ min: 0 }).withMessage('Invalid purchase_price'),
  body('depreciation_rate').optional().isFloat({ min: 0, max: 100 }).withMessage('Invalid depreciation_rate'),
  body('current_value').optional().isFloat({ min: 0 }).withMessage('Invalid current_value'),
  body('condition').optional().isIn(CONDITIONS).withMessage('Invalid condition'),
  body('status').optional().isIn(STATUSES).withMessage('Invalid status'),
  body('notes').optional().isString(),
];

const updateAssetValidation = [
  body('category_id').optional().isUUID().withMessage('Invalid category_id'),
  body('room_id').optional({ nullable: true }).isUUID().withMessage('Invalid room_id'),
  body('name').optional().isLength({ max: 150 }),
  body('asset_code').optional().isLength({ max: 100 }),
  body('description').optional().isString(),
  body('purchase_date').optional().isISO8601().withMessage('Invalid purchase_date'),
  body('purchase_price').optional().isFloat({ min: 0 }).withMessage('Invalid purchase_price'),
  body('depreciation_rate').optional().isFloat({ min: 0, max: 100 }).withMessage('Invalid depreciation_rate'),
  body('current_value').optional().isFloat({ min: 0 }).withMessage('Invalid current_value'),
  body('condition').optional().isIn(CONDITIONS).withMessage('Invalid condition'),
  body('status').optional().isIn(STATUSES).withMessage('Invalid status'),
  body('notes').optional().isString(),
  body('retired_at').optional().isISO8601().withMessage('Invalid retired_at'),
];

const allocationValidation = [
  body('asset_id').isUUID().withMessage('Valid asset_id is required'),
  body('room_id').isUUID().withMessage('Valid room_id is required'),
  body('notes').optional().isString(),
  body('status').optional().isIn(ALLOCATION_STATUSES).withMessage('Invalid allocation status'),
];

const maintenanceValidation = [
  body('asset_id').isUUID().withMessage('Valid asset_id is required'),
  body('maintenance_type').optional().isIn(MAINTENANCE_TYPES).withMessage('Invalid maintenance type'),
  body('description').notEmpty().withMessage('Description is required'),
  body('estimated_cost').optional().isFloat({ min: 0 }).withMessage('Invalid estimated_cost'),
  body('actual_cost').optional().isFloat({ min: 0 }).withMessage('Invalid actual_cost'),
  body('status').optional().isIn(MAINTENANCE_STATUSES).withMessage('Invalid status'),
  body('assigned_to').optional().isUUID().withMessage('Invalid assigned_to'),
  body('notes').optional().isString(),
];

const queryFiltersValidation = [
  query('page').optional().isInt({ min: 1 }).withMessage('page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: MAX_LIMIT }).withMessage('limit must be between 1 and 100'),
  query('status').optional().isIn(STATUSES).withMessage('Invalid status'),
  query('condition').optional().isIn(CONDITIONS).withMessage('Invalid condition'),
  query('category_id').optional().isUUID().withMessage('Invalid category_id'),
  query('room_id').optional().isUUID().withMessage('Invalid room_id'),
  query('search').optional().isString(),
];

module.exports = {
  idValidation,
  categoryIdValidation,
  createCategoryValidation,
  updateCategoryValidation,
  createAssetValidation,
  updateAssetValidation,
  allocationValidation,
  maintenanceValidation,
  queryFiltersValidation,
};
