'use strict';
const express = require('express');
const router = express.Router();
const controller = require('../controllers/package.controller');
const { authenticate, authorize } = require('../../auth/middleware/auth.middleware');
const validate = require('../../../shared/middleware/validate');
const {
  createPackageValidation,
  updatePackageValidation,
  publishValidation,
  idValidation,
  listValidation,
} = require('../validations/package.validation');

// Admin/Warden package management. Public landing uses /public/packages.
router.post('/', authenticate, authorize('admin', 'warden'), createPackageValidation, validate, controller.createPackage);
router.get('/', authenticate, authorize('admin', 'warden'), listValidation, validate, controller.listPackages);
router.get('/:id', authenticate, authorize('admin', 'warden'), idValidation, validate, controller.getPackageById);
router.put('/:id', authenticate, authorize('admin', 'warden'), updatePackageValidation, validate, controller.updatePackage);
router.patch('/:id/publish', authenticate, authorize('admin', 'warden'), publishValidation, validate, controller.publishPackage);
router.delete('/:id', authenticate, authorize('admin'), idValidation, validate, controller.deletePackage);

module.exports = router;
