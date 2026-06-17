const router = require('express').Router();
const { authenticate, authorize } = require('../../../modules/auth/middleware/auth.middleware');
const validate = require('../../../shared/middleware/validate');
const assetController = require('../controllers/asset.controller');
const {
  idValidation,
  categoryIdValidation,
  createCategoryValidation,
  updateCategoryValidation,
  createAssetValidation,
  updateAssetValidation,
  allocationValidation,
  maintenanceValidation,
  queryFiltersValidation,
} = require('../validations/asset.validation');

// Categories
router.get('/asset-categories', authenticate, authorize('admin', 'warden'), assetController.listCategories);
router.post('/asset-categories', authenticate, authorize('admin', 'warden'), createCategoryValidation, validate, assetController.createCategory);
router.put('/asset-categories/:categoryId', authenticate, authorize('admin', 'warden'), categoryIdValidation, updateCategoryValidation, validate, assetController.updateCategory);
router.delete('/asset-categories/:categoryId', authenticate, authorize('admin', 'warden'), categoryIdValidation, validate, assetController.deleteCategory);

// Assets
router.get('/assets', authenticate, authorize('admin', 'warden', 'staff'), queryFiltersValidation, validate, assetController.listAssets);
router.post('/assets', authenticate, authorize('admin', 'warden'), createAssetValidation, validate, assetController.createAsset);
router.get('/assets/:id', authenticate, authorize('admin', 'warden', 'staff'), idValidation, validate, assetController.getAssetById);
router.put('/assets/:id', authenticate, authorize('admin', 'warden'), idValidation, updateAssetValidation, validate, assetController.updateAsset);
router.delete('/assets/:id', authenticate, authorize('admin', 'warden'), idValidation, validate, assetController.deleteAsset);
router.get('/assets/:id/history', authenticate, authorize('admin', 'warden', 'staff'), idValidation, validate, assetController.getAssetHistory);

// Allocations
router.get('/asset-allocations', authenticate, authorize('admin', 'warden', 'staff'), assetController.listAllocations);
router.post('/asset-allocations', authenticate, authorize('admin', 'warden'), allocationValidation, validate, assetController.allocateAsset);

// Maintenance
router.get('/asset-maintenance', authenticate, authorize('admin', 'warden', 'staff'), assetController.listMaintenance);
router.post('/asset-maintenance', authenticate, authorize('admin', 'warden', 'staff'), maintenanceValidation, validate, assetController.reportMaintenance);

module.exports = router;
