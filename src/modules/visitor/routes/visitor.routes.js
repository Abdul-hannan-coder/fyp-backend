const router = require('express').Router();
const { authenticate, authorize } = require('../../../modules/auth/middleware/auth.middleware');
const validate = require('../../../shared/middleware/validate');
const visitorController = require('../controllers/visitor.controller');
const {
  registerVisitorValidation,
  checkoutVisitorValidation,
  updateVisitorValidation,
  idValidation,
  queryFiltersValidation,
  dateRangeValidation,
} = require('../validations/visitor.validation');

// Student Routes
router.post('/register',
  authenticate,
  registerVisitorValidation,
  validate,
  visitorController.registerVisitor
);

router.get('/my',
  authenticate,
  queryFiltersValidation,
  validate,
  visitorController.getMyVisitors
);

// Admin Routes
router.get('/today',
  authenticate,
  authorize('admin', 'warden'),
  queryFiltersValidation,
  validate,
  visitorController.getTodaysVisitors
);

router.get('/',
  authenticate,
  authorize('admin', 'warden'),
  queryFiltersValidation,
  validate,
  visitorController.getAllVisitors
);

router.get('/report',
  authenticate,
  authorize('admin', 'warden'),
  dateRangeValidation,
  validate,
  visitorController.generateReport
);

router.get('/:id',
  authenticate,
  authorize('admin', 'warden'),
  idValidation,
  validate,
  visitorController.getVisitorById
);

router.patch('/:id/checkout',
  authenticate,
  authorize('admin', 'warden'),
  idValidation,
  checkoutVisitorValidation,
  validate,
  visitorController.checkoutVisitor
);

router.patch('/:id/cancel',
  authenticate,
  authorize('admin', 'warden'),
  idValidation,
  validate,
  visitorController.cancelVisit
);

router.patch('/:id',
  authenticate,
  authorize('admin', 'warden'),
  idValidation,
  updateVisitorValidation,
  validate,
  visitorController.updateVisitor
);

router.delete('/:id',
  authenticate,
  authorize('admin', 'warden'),
  idValidation,
  validate,
  visitorController.deleteVisitor
);

module.exports = router;
