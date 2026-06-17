'use strict';
const express = require('express');
const router = express.Router();
const roomController = require('../controllers/room.controller');
const { authenticate, authorize, checkApproval } = require('../../auth/middleware/auth.middleware');
const validate = require('../../../shared/middleware/validate');
const { uploadRoomImages, handleMulterError } = require('../../../shared/middleware/upload');
const {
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
} = require('../validations/room.validation');

// ═══════════════════════════════════════════════════════════════════════════════
// BLOCK ROUTES
// ═══════════════════════════════════════════════════════════════════════════════

// Create block — Admin & Warden only
router.post(
  '/blocks',
  authenticate,
  authorize('admin', 'warden'),
  createBlockValidation,
  validate,
  roomController.createBlock
);

// Get all blocks — Any authenticated user
router.get(
  '/blocks',
  authenticate,
  listQueryValidation,
  validate,
  roomController.getAllBlocks
);

// Get block by ID — Any authenticated user
router.get(
  '/blocks/:id',
  authenticate,
  paramIdValidation,
  validate,
  roomController.getBlockById
);

// Update block — Admin & Warden only
router.put(
  '/blocks/:id',
  authenticate,
  authorize('admin', 'warden'),
  updateBlockValidation,
  validate,
  roomController.updateBlock
);

// Delete block — Admin only (destructive)
router.delete(
  '/blocks/:id',
  authenticate,
  authorize('admin'),
  paramIdValidation,
  validate,
  roomController.deleteBlock
);

// ═══════════════════════════════════════════════════════════════════════════════
// FLOOR ROUTES
// ═══════════════════════════════════════════════════════════════════════════════

// Create floor — Admin & Warden only
router.post(
  '/floors',
  authenticate,
  authorize('admin', 'warden'),
  createFloorValidation,
  validate,
  roomController.createFloor
);

// Get all floors — Any authenticated user
router.get(
  '/floors',
  authenticate,
  listQueryValidation,
  validate,
  roomController.getAllFloors
);

// Get floor by ID — Any authenticated user
router.get(
  '/floors/:id',
  authenticate,
  paramIdValidation,
  validate,
  roomController.getFloorById
);

// Update floor — Admin & Warden only
router.put(
  '/floors/:id',
  authenticate,
  authorize('admin', 'warden'),
  updateFloorValidation,
  validate,
  roomController.updateFloor
);

// Delete floor — Admin only (destructive)
router.delete(
  '/floors/:id',
  authenticate,
  authorize('admin'),
  paramIdValidation,
  validate,
  roomController.deleteFloor
);

// ═══════════════════════════════════════════════════════════════════════════════
// ROOM TYPE ROUTES
// ═══════════════════════════════════════════════════════════════════════════════

// Create room type with amenities — Admin only
router.post(
  '/room-types',
  authenticate,
  authorize('admin'),
  createRoomTypeValidation,
  validate,
  roomController.createRoomType
);

// Get all room types with amenities — Any authenticated user
router.get(
  '/room-types',
  authenticate,
  roomController.getAllRoomTypes
);

// Get room type by ID with amenities — Any authenticated user
router.get(
  '/room-types/:id',
  authenticate,
  paramIdValidation,
  validate,
  roomController.getRoomTypeById
);

// Update room type with amenities — Admin only
router.put(
  '/room-types/:id',
  authenticate,
  authorize('admin'),
  updateRoomTypeValidation,
  validate,
  roomController.updateRoomType
);

// Delete room type — Admin only (destructive)
router.delete(
  '/room-types/:id',
  authenticate,
  authorize('admin'),
  paramIdValidation,
  validate,
  roomController.deleteRoomType
);

// ═══════════════════════════════════════════════════════════════════════════════
// ROOM ROUTES
// ═══════════════════════════════════════════════════════════════════════════════

// Get available rooms — Any authenticated user
router.get(
  '/available',
  authenticate,
  roomController.getAvailableRooms
);

// Get room dashboard — Admin & Warden only
router.get(
  '/dashboard',
  authenticate,
  authorize('admin', 'warden'),
  roomController.getRoomDashboard
);

// Get room hierarchy — Any authenticated user
router.get(
  '/hierarchy',
  authenticate,
  roomController.getRoomHierarchy
);

// Create room — Admin & Warden only
router.post(
  '/',
  authenticate,
  authorize('admin', 'warden'),
  createRoomValidation,
  validate,
  roomController.createRoom
);

// Get all rooms — Any authenticated user
router.get(
  '/',
  authenticate,
  listQueryValidation,
  validate,
  roomController.getAllRooms
);

// Get room by ID — Any authenticated user
router.get(
  '/:id',
  authenticate,
  paramIdValidation,
  validate,
  roomController.getRoomById
);

// Get room images — Any authenticated user
router.get(
  '/:id/images',
  authenticate,
  paramIdValidation,
  validate,
  roomController.getRoomImages
);

// Upload room images — Admin & Warden only
router.post(
  '/:id/images',
  authenticate,
  authorize('admin', 'warden'),
  checkApproval,
  paramIdValidation,
  validate,
  uploadRoomImages,
  handleMulterError,
  roomController.uploadRoomImages
);

// Set primary room image — Admin & Warden only
router.put(
  '/:id/images/:imageId/primary',
  authenticate,
  authorize('admin', 'warden'),
  roomImageParamValidation,
  validate,
  roomController.setPrimaryRoomImage
);

// Delete room image — Admin & Warden only
router.delete(
  '/:id/images/:imageId',
  authenticate,
  authorize('admin', 'warden'),
  roomImageParamValidation,
  validate,
  roomController.deleteRoomImage
);

// Get room inspection logs — Any authenticated user
router.get(
  '/:id/inspections',
  authenticate,
  listRoomInspectionsValidation,
  validate,
  roomController.getRoomInspections
);

// Create room inspection log — Admin & Warden only
router.post(
  '/:id/inspections',
  authenticate,
  authorize('admin', 'warden'),
  createRoomInspectionValidation,
  validate,
  roomController.createRoomInspection
);

// Update room — Admin & Warden only
router.put(
  '/:id',
  authenticate,
  authorize('admin', 'warden'),
  updateRoomValidation,
  validate,
  roomController.updateRoom
);

// Update room status — Admin & Warden only (sensitive operation)
router.patch(
  '/:id/status',
  authenticate,
  authorize('admin', 'warden'),
  updateRoomStatusValidation,
  validate,
  roomController.updateRoomStatus
);

// Delete room — Admin only (destructive)
router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  paramIdValidation,
  validate,
  roomController.deleteRoom
);

module.exports = router;
