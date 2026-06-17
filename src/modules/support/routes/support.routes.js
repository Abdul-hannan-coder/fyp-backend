const router = require('express').Router();
const { authenticate, authorize } = require('../../../modules/auth/middleware/auth.middleware');
const validate = require('../../../shared/middleware/validate');
const { uploadAttachment, handleMulterError } = require('../../../shared/middleware/upload');
const supportController = require('../controllers/support.controller');
const {
  createTicketValidation,
  updateStatusValidation,
  addCommentValidation,
  idValidation,
  queryFiltersValidation,
} = require('../validations/support.validation');

// Student
router.post('/tickets',
  authenticate,
  uploadAttachment,
  handleMulterError,
  createTicketValidation,
  validate,
  supportController.createTicket
);

router.get('/tickets/my',
  authenticate,
  queryFiltersValidation,
  validate,
  supportController.getMyTickets
);

router.get('/tickets/:id',
  authenticate,
  idValidation,
  validate,
  supportController.getTicketById
);

router.post('/tickets/:id/comments',
  authenticate,
  uploadAttachment,
  handleMulterError,
  idValidation,
  addCommentValidation,
  validate,
  supportController.addComment
);

router.get('/tickets/:id/comments',
  authenticate,
  idValidation,
  validate,
  supportController.getComments
);

// Admin
router.get('/tickets',
  authenticate,
  authorize('admin', 'warden'),
  queryFiltersValidation,
  validate,
  supportController.getAllTickets
);

router.patch('/tickets/:id/status',
  authenticate,
  authorize('admin', 'warden'),
  idValidation,
  updateStatusValidation,
  validate,
  supportController.updateStatus
);

router.patch('/tickets/:id/assign',
  authenticate,
  authorize('admin', 'warden'),
  idValidation,
  validate,
  supportController.assignTicket
);

router.get('/dashboard',
  authenticate,
  authorize('admin', 'warden'),
  supportController.getDashboard
);

module.exports = router;
