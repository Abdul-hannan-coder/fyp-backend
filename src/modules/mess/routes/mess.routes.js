const router = require('express').Router();
const { authenticate, authorize } = require('../../../modules/auth/middleware/auth.middleware');
const validate = require('../../../shared/middleware/validate');
const messController = require('../controllers/mess.controller');
const {
  idValidation,
  planIdValidation,
  createPlanValidation,
  updatePlanValidation,
  planQueryValidation,
  subscribePlanValidation,
  changePlanValidation,
  createMenuValidation,
  menuQueryValidation,
  menuByDateValidation,
  generateBillingValidation,
  payBillingValidation,
  billingReportQueryValidation,
  billingQueryValidation,
  subscriptionQueryValidation,
} = require('../validations/mess.validation');

// Student routes
router.get('/plans', authenticate, planQueryValidation, validate, messController.getMessPlans);
router.get('/plans/:id', authenticate, idValidation, validate, messController.getMessPlanById);
router.post('/subscribe/:planId', authenticate, planIdValidation, subscribePlanValidation, validate, messController.subscribePlan);
router.get('/my-plan', authenticate, messController.getMyPlan);
router.patch('/my-plan', authenticate, changePlanValidation, validate, messController.changeMyPlan);
router.get('/menu', authenticate, menuQueryValidation, validate, messController.getMealMenu);
router.get('/menu/by-date/:date', authenticate, menuByDateValidation, validate, messController.getMealMenuByDate);
router.get('/billing', authenticate, billingQueryValidation, validate, messController.getMyBilling);
router.get('/billing/:id', authenticate, idValidation, validate, messController.getBillingById);
router.patch('/billing/:id/pay', authenticate, payBillingValidation, validate, messController.payBilling);

// Admin/Warden routes
router.post('/admin/plans', authenticate, authorize('admin', 'warden'), createPlanValidation, validate, messController.createMessPlan);
router.get('/admin/plans', authenticate, authorize('admin', 'warden'), planQueryValidation, validate, messController.getMessPlans);
router.put('/admin/plans/:id', authenticate, authorize('admin', 'warden'), idValidation, updatePlanValidation, validate, messController.updateMessPlan);
router.delete('/admin/plans/:id', authenticate, authorize('admin', 'warden'), idValidation, validate, messController.deleteMessPlan);
router.post('/admin/menu', authenticate, authorize('admin', 'warden'), createMenuValidation, validate, messController.addMealMenu);
router.get('/admin/menu', authenticate, authorize('admin', 'warden'), menuQueryValidation, validate, messController.getMealMenu);
router.post('/admin/billing/generate', authenticate, authorize('admin', 'warden'), generateBillingValidation, validate, messController.generateBilling);
router.get('/admin/billing/report', authenticate, authorize('admin', 'warden'), billingReportQueryValidation, validate, messController.getBillingReport);
router.get('/admin/subscriptions', authenticate, authorize('admin', 'warden'), subscriptionQueryValidation, validate, messController.getSubscriptions);

module.exports = router;
