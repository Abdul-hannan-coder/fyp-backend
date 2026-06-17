'use strict';
const { body, param, query } = require('express-validator');

// ─────────────────────────────────────────────────────────────────────────────
// BLOCK VALIDATIONS
// ─────────────────────────────────────────────────────────────────────────────

const createBlockValidation = [
  body('name')
    .trim()
    .notEmpty().withMessage('Block name is required')
    .isLength({ max: 100 }).withMessage('Block name must be 100 characters or less'),
  body('description')
    .optional()
    .trim(),
  body('total_floors')
    .notEmpty().withMessage('Total floors is required')
    .isInt({ min: 1 }).withMessage('Total floors must be at least 1'),
  body('gender')
    .optional()
    .isIn(['boys', 'girls', 'mixed']).withMessage('Gender must be boys, girls or mixed'),
  body('location')
    .optional()
    .trim(),
];

const updateBlockValidation = [
  param('id').isUUID().withMessage('Invalid block ID'),
  body('name')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('Block name must be 100 characters or less'),
  body('description')
    .optional()
    .trim(),
  body('total_floors')
    .optional()
    .isInt({ min: 1 }).withMessage('Total floors must be at least 1'),
  body('gender')
    .optional()
    .isIn(['boys', 'girls', 'mixed']).withMessage('Gender must be boys, girls or mixed'),
  body('location')
    .optional()
    .trim(),
  body('is_active')
    .optional()
    .isBoolean().withMessage('is_active must be a boolean'),
];

// ─────────────────────────────────────────────────────────────────────────────
// FLOOR VALIDATIONS
// ─────────────────────────────────────────────────────────────────────────────

const createFloorValidation = [
  body('block_id')
    .notEmpty().withMessage('Block ID is required')
    .isUUID().withMessage('Invalid block ID'),
  body('floor_number')
    .notEmpty().withMessage('Floor number is required')
    .isInt({ min: 0 }).withMessage('Floor number must be 0 or greater'),
  body('description')
    .optional()
    .trim(),
  body('total_rooms')
    .optional()
    .isInt({ min: 0 }).withMessage('Total rooms must be 0 or greater'),
];

const updateFloorValidation = [
  param('id').isUUID().withMessage('Invalid floor ID'),
  body('floor_number')
    .optional()
    .isInt({ min: 0 }).withMessage('Floor number must be 0 or greater'),
  body('description')
    .optional()
    .trim(),
  body('total_rooms')
    .optional()
    .isInt({ min: 0 }).withMessage('Total rooms must be 0 or greater'),
  body('is_active')
    .optional()
    .isBoolean().withMessage('is_active must be a boolean'),
];

// ─────────────────────────────────────────────────────────────────────────────
// ROOM TYPE VALIDATIONS
// ─────────────────────────────────────────────────────────────────────────────

const createRoomTypeValidation = [
  body('name')
    .trim()
    .notEmpty().withMessage('Room type name is required')
    .isLength({ max: 50 }).withMessage('Room type name must be 50 characters or less'),
  body('description')
    .optional()
    .trim(),
  body('capacity')
    .notEmpty().withMessage('Capacity is required')
    .isInt({ min: 1 }).withMessage('Capacity must be at least 1'),
  body('base_price')
    .notEmpty().withMessage('Base price is required')
    .isFloat({ min: 0 }).withMessage('Base price must be 0 or greater'),
  body('bed_type').optional().trim().isLength({ max: 50 }),
  body('size_sqft').optional().isInt({ min: 0 }).withMessage('Size must be 0 or greater'),
  body('amenity_ids').optional().isArray().withMessage('amenity_ids must be an array'),
  body('amenity_ids.*').optional().isUUID().withMessage('Each amenity id must be a UUID'),
];

const updateRoomTypeValidation = [
  param('id').isUUID().withMessage('Invalid room type ID'),
  body('name')
    .optional()
    .trim()
    .isLength({ max: 50 }).withMessage('Room type name must be 50 characters or less'),
  body('description')
    .optional()
    .trim(),
  body('capacity')
    .optional()
    .isInt({ min: 1 }).withMessage('Capacity must be at least 1'),
  body('base_price')
    .optional()
    .isFloat({ min: 0 }).withMessage('Base price must be 0 or greater'),
  body('bed_type').optional().trim().isLength({ max: 50 }),
  body('size_sqft').optional().isInt({ min: 0 }).withMessage('Size must be 0 or greater'),
  body('amenity_ids').optional().isArray().withMessage('amenity_ids must be an array'),
  body('amenity_ids.*').optional().isUUID().withMessage('Each amenity id must be a UUID'),
  body('is_active')
    .optional()
    .isBoolean().withMessage('is_active must be a boolean'),
];

// ─────────────────────────────────────────────────────────────────────────────
// ROOM VALIDATIONS
// ─────────────────────────────────────────────────────────────────────────────

const createRoomValidation = [
  body('room_number')
    .trim()
    .notEmpty().withMessage('Room number is required')
    .isLength({ max: 20 }).withMessage('Room number must be 20 characters or less'),
  body('capacity')
    .notEmpty().withMessage('Capacity is required')
    .isInt({ min: 1 }).withMessage('Capacity must be at least 1'),
  body('base_price')
    .notEmpty().withMessage('Base price is required')
    .isFloat({ min: 0 }).withMessage('Base price must be 0 or greater'),
  body('block_id')
    .optional({ nullable: true })
    .isUUID().withMessage('Invalid block ID'),
  // Legacy hierarchy links — optional under the flat model (spec 002)
  body('floor_id')
    .optional({ nullable: true })
    .isUUID().withMessage('Invalid floor ID'),
  body('room_type_id')
    .optional({ nullable: true })
    .isUUID().withMessage('Invalid room type ID'),
  body('status')
    .optional()
    .isIn(['available', 'occupied', 'maintenance', 'reserved'])
    .withMessage('Status must be: available, occupied, maintenance, or reserved'),
  body('notes')
    .optional()
    .trim(),
  body('amenity_ids').optional().isArray().withMessage('amenity_ids must be an array'),
  body('amenity_ids.*').optional().isUUID().withMessage('Each amenity id must be a UUID'),
];

const updateRoomValidation = [
  param('id').isUUID().withMessage('Invalid room ID'),
  body('room_number')
    .optional()
    .trim()
    .isLength({ max: 20 }).withMessage('Room number must be 20 characters or less'),
  body('capacity')
    .optional()
    .isInt({ min: 1 }).withMessage('Capacity must be at least 1'),
  body('base_price')
    .optional()
    .isFloat({ min: 0 }).withMessage('Base price must be 0 or greater'),
  body('block_id')
    .optional({ nullable: true })
    .isUUID().withMessage('Invalid block ID'),
  body('floor_id')
    .optional({ nullable: true })
    .isUUID().withMessage('Invalid floor ID'),
  body('room_type_id')
    .optional({ nullable: true })
    .isUUID().withMessage('Invalid room type ID'),
  body('status')
    .optional()
    .isIn(['available', 'occupied', 'maintenance', 'reserved'])
    .withMessage('Status must be: available, occupied, maintenance, or reserved'),
  body('notes')
    .optional()
    .trim(),
  body('amenity_ids').optional({ nullable: true }).isArray().withMessage('amenity_ids must be an array'),
  body('amenity_ids.*').optional().isUUID().withMessage('Each amenity id must be a UUID'),
  body('is_active')
    .optional()
    .isBoolean().withMessage('is_active must be a boolean'),
];

const updateRoomStatusValidation = [
  param('id').isUUID().withMessage('Invalid room ID'),
  body('status')
    .notEmpty().withMessage('Status is required')
    .isIn(['available', 'occupied', 'maintenance', 'reserved'])
    .withMessage('Status must be: available, occupied, maintenance, or reserved'),
];

const roomImageParamValidation = [
  param('id').isUUID().withMessage('Invalid room ID'),
  param('imageId').isUUID().withMessage('Invalid room image ID'),
];

const createRoomInspectionValidation = [
  param('id').isUUID().withMessage('Invalid room ID'),
  body('condition_rating')
    .notEmpty().withMessage('Condition rating is required')
    .isInt({ min: 1, max: 5 }).withMessage('Condition rating must be between 1 and 5'),
  body('inspected_at')
    .optional()
    .isISO8601().withMessage('inspected_at must be a valid ISO 8601 date'),
  body('condition_notes')
    .optional()
    .trim(),
  body('notes')
    .optional()
    .trim(),
  body('maintenance_required')
    .optional()
    .isBoolean().withMessage('maintenance_required must be a boolean'),
];

const listRoomInspectionsValidation = [
  param('id').isUUID().withMessage('Invalid room ID'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 1000 }).withMessage('Limit must be between 1 and 1000'),
  query('condition_rating')
    .optional()
    .isInt({ min: 1, max: 5 }).withMessage('Condition rating must be between 1 and 5'),
  query('maintenance_required')
    .optional()
    .isIn(['true', 'false']).withMessage('maintenance_required must be true or false'),
  query('sortBy').optional().isIn(['inspected_at', 'condition_rating', 'created_at']).withMessage('Invalid sort field'),
  query('order').optional().isIn(['ASC', 'DESC', 'asc', 'desc']).withMessage('Order must be ASC or DESC'),
];

// ─────────────────────────────────────────────────────────────────────────────
// SHARED VALIDATIONS
// ─────────────────────────────────────────────────────────────────────────────

const paramIdValidation = [
  param('id').isUUID().withMessage('Invalid ID'),
];

const listQueryValidation = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 1000 }).withMessage('Limit must be between 1 and 1000'),
  query('sortBy').optional().isString(),
  query('order').optional().isIn(['ASC', 'DESC', 'asc', 'desc']).withMessage('Order must be ASC or DESC'),
];

module.exports = {
  createBlockValidation,
  updateBlockValidation,
  createFloorValidation,
  updateFloorValidation,
  createRoomTypeValidation,
  updateRoomTypeValidation,
  createRoomValidation,
  updateRoomValidation,
  updateRoomStatusValidation,
  roomImageParamValidation,
  createRoomInspectionValidation,
  listRoomInspectionsValidation,
  paramIdValidation,
  listQueryValidation,
};
