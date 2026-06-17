'use strict';
const { body, param } = require('express-validator');

const createAmenityValidation = [
  body('name').notEmpty().withMessage('Name is required').isLength({ max: 100 }),
  body('description').optional().isString(),
  body('price').notEmpty().withMessage('Price is required').isFloat({ min: 0 }).withMessage('Price must be 0 or greater'),
  body('icon').optional().isString().isLength({ max: 50 }),
  body('is_active').optional().isBoolean(),
];

const updateAmenityValidation = [
  param('id').isUUID().withMessage('Invalid amenity id'),
  body('name').optional().isLength({ max: 100 }),
  body('description').optional().isString(),
  body('price').optional().isFloat({ min: 0 }),
  body('icon').optional().isString().isLength({ max: 50 }),
  body('is_active').optional().isBoolean(),
];

const amenityIdValidation = [param('id').isUUID().withMessage('Invalid amenity id')];

module.exports = { createAmenityValidation, updateAmenityValidation, amenityIdValidation };
