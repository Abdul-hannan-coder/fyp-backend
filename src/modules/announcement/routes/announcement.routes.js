const router = require('express').Router();
const { authenticate, authorize } = require('../../../modules/auth/middleware/auth.middleware');
const validate = require('../../../shared/middleware/validate');
const { uploadAttachment, handleMulterError } = require('../../../shared/middleware/upload');
const announcementController = require('../controllers/announcement.controller');
const {
  idValidation,
  categoryParamValidation,
  createAnnouncementValidation,
  updateAnnouncementValidation,
  publishAnnouncementValidation,
  queryFiltersValidation,
} = require('../validations/announcement.validation');

// Admin routes
router.post(
  '/',
  authenticate,
  authorize('admin', 'warden'),
  uploadAttachment,
  handleMulterError,
  createAnnouncementValidation,
  validate,
  announcementController.createAnnouncement
);

router.get(
  '/admin',
  authenticate,
  authorize('admin', 'warden'),
  queryFiltersValidation,
  validate,
  announcementController.getAllAnnouncements
);

router.put(
  '/:id',
  authenticate,
  authorize('admin', 'warden'),
  uploadAttachment,
  handleMulterError,
  idValidation,
  updateAnnouncementValidation,
  validate,
  announcementController.updateAnnouncement
);

router.patch(
  '/:id/publish',
  authenticate,
  authorize('admin', 'warden'),
  idValidation,
  publishAnnouncementValidation,
  validate,
  announcementController.publishAnnouncement
);

router.delete(
  '/:id',
  authenticate,
  authorize('admin', 'warden'),
  idValidation,
  validate,
  announcementController.deleteAnnouncement
);

router.get(
  '/admin/analytics',
  authenticate,
  authorize('admin', 'warden'),
  announcementController.getAnalytics
);

// Public / Student routes
router.get('/', queryFiltersValidation, validate, announcementController.getActiveAnnouncements);
router.get('/my-floor', authenticate, announcementController.getTargetedAnnouncements);
router.get('/by-category/:category', categoryParamValidation, validate, announcementController.getAnnouncementsByCategory);
router.post('/:id/mark-read', authenticate, idValidation, validate, announcementController.markAnnouncementRead);
router.get('/:id', idValidation, validate, announcementController.getAnnouncementById);

module.exports = router;
