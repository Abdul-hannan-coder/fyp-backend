'use strict';
const express = require('express');
const router = express.Router();
const controller = require('../controllers/amenity.controller');
const { authenticate, authorize } = require('../../auth/middleware/auth.middleware');
const validate = require('../../../shared/middleware/validate');
const {
  createAmenityValidation,
  updateAmenityValidation,
  amenityIdValidation,
} = require('../validations/amenity.validation');

// List amenities — any authenticated user (powers the dropdown).
router.get('/', authenticate, controller.list);

// Get one — any authenticated user.
router.get('/:id', authenticate, amenityIdValidation, validate, controller.getById);

// Create / update / delete — Admin only.
router.post('/', authenticate, authorize('admin'), createAmenityValidation, validate, controller.create);
router.put('/:id', authenticate, authorize('admin'), updateAmenityValidation, validate, controller.update);
router.delete('/:id', authenticate, authorize('admin'), amenityIdValidation, validate, controller.remove);

module.exports = router;
