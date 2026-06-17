const messService = require('../services/mess.service');
const { successResponse, errorResponse } = require('../../../shared/utils/response');

const getMessPlans = async (req, res) => {
  try {
    const page = parseInt(req.query.page || '1', 10);
    const limit = parseInt(req.query.limit || '10', 10);
    const filters = { status: req.query.status, plan_type: req.query.plan_type };
    const result = await messService.getMessPlans(filters, page, limit);
    return successResponse(res, result, 'Mess plans retrieved successfully');
  } catch (err) {
    console.error('[getMessPlans] Error:', err.message);
    return errorResponse(res, err);
  }
};

const getMessPlanById = async (req, res) => {
  try {
    const plan = await messService.getMessPlanById(req.params.id);
    return successResponse(res, plan, 'Mess plan retrieved successfully');
  } catch (err) {
    console.error('[getMessPlanById] Error:', err.message);
    return errorResponse(res, err);
  }
};

const createMessPlan = async (req, res) => {
  try {
    const plan = await messService.createMessPlan(req.body);
    return successResponse(res, plan, 'Mess plan created successfully', 201);
  } catch (err) {
    console.error('[createMessPlan] Error:', err.message);
    return errorResponse(res, err);
  }
};

const updateMessPlan = async (req, res) => {
  try {
    const plan = await messService.updateMessPlan(req.params.id, req.body);
    return successResponse(res, plan, 'Mess plan updated successfully');
  } catch (err) {
    console.error('[updateMessPlan] Error:', err.message);
    return errorResponse(res, err);
  }
};

const deleteMessPlan = async (req, res) => {
  try {
    const result = await messService.deleteMessPlan(req.params.id);
    return successResponse(res, result, 'Mess plan deleted successfully');
  } catch (err) {
    console.error('[deleteMessPlan] Error:', err.message);
    return errorResponse(res, err);
  }
};

const subscribePlan = async (req, res) => {
  try {
    const subscription = await messService.subscribePlan(req.user.student_id, req.params.planId, req.body);
    return successResponse(res, subscription, 'Mess plan subscribed successfully', 201);
  } catch (err) {
    console.error('[subscribePlan] Error:', err.message);
    return errorResponse(res, err);
  }
};

const getMyPlan = async (req, res) => {
  try {
    const subscription = await messService.getMyPlan(req.user.student_id);
    return successResponse(res, subscription, 'My mess plan retrieved successfully');
  } catch (err) {
    console.error('[getMyPlan] Error:', err.message);
    return errorResponse(res, err);
  }
};

const changeMyPlan = async (req, res) => {
  try {
    const subscription = await messService.changeMyPlan(req.user.student_id, req.body);
    return successResponse(res, subscription, 'Mess plan updated successfully');
  } catch (err) {
    console.error('[changeMyPlan] Error:', err.message);
    return errorResponse(res, err);
  }
};

const addMealMenu = async (req, res) => {
  try {
    const menu = await messService.addMealMenu(req.body, req.user.id);
    return successResponse(res, menu, 'Meal menu added successfully', 201);
  } catch (err) {
    console.error('[addMealMenu] Error:', err.message);
    return errorResponse(res, err);
  }
};

const getMealMenu = async (req, res) => {
  try {
    const page = parseInt(req.query.page || '1', 10);
    const limit = parseInt(req.query.limit || '10', 10);
    const filters = {
      menu_date: req.query.menu_date,
      meal_type: req.query.meal_type,
      start_date: req.query.start_date,
      end_date: req.query.end_date,
    };
    const result = await messService.getMealMenu(filters, page, limit);
    return successResponse(res, result, 'Meal menus retrieved successfully');
  } catch (err) {
    console.error('[getMealMenu] Error:', err.message);
    return errorResponse(res, err);
  }
};

const getMealMenuByDate = async (req, res) => {
  try {
    const menus = await messService.getMealMenuByDate(req.params.date);
    return successResponse(res, menus, 'Meal menu retrieved successfully');
  } catch (err) {
    console.error('[getMealMenuByDate] Error:', err.message);
    return errorResponse(res, err);
  }
};

const getMyBilling = async (req, res) => {
  try {
    const page = parseInt(req.query.page || '1', 10);
    const limit = parseInt(req.query.limit || '10', 10);
    const filters = { status: req.query.status, month: req.query.month };
    const result = await messService.getStudentBilling(req.user.student_id, filters, page, limit);
    return successResponse(res, result, 'Mess billing retrieved successfully');
  } catch (err) {
    console.error('[getMyBilling] Error:', err.message);
    return errorResponse(res, err);
  }
};

const getBillingById = async (req, res) => {
  try {
    const bill = await messService.getBillingById(req.params.id);
    return successResponse(res, bill, 'Mess billing retrieved successfully');
  } catch (err) {
    console.error('[getBillingById] Error:', err.message);
    return errorResponse(res, err);
  }
};

const payBilling = async (req, res) => {
  try {
    const payload = {
      amount_paid: req.body.amount_paid,
      payment_method: req.body.payment_method,
    };
    const bill = await messService.payBilling(req.params.id, req.user.student_id, payload);
    return successResponse(res, bill, 'Mess bill payment recorded successfully');
  } catch (err) {
    console.error('[payBilling] Error:', err.message);
    return errorResponse(res, err);
  }
};

const generateBilling = async (req, res) => {
  try {
    const bills = await messService.generateMessBilling(req.body, req.user.id);
    return successResponse(res, bills, 'Mess billing generated successfully', 201);
  } catch (err) {
    console.error('[generateBilling] Error:', err.message);
    return errorResponse(res, err);
  }
};

const getBillingReport = async (req, res) => {
  try {
    const report = await messService.getBillingReport({ month: req.query.month, status: req.query.status });
    return successResponse(res, report, 'Billing report retrieved successfully');
  } catch (err) {
    console.error('[getBillingReport] Error:', err.message);
    return errorResponse(res, err);
  }
};

const getSubscriptions = async (req, res) => {
  try {
    const page = parseInt(req.query.page || '1', 10);
    const limit = parseInt(req.query.limit || '10', 10);
    const filters = { status: req.query.status, student_id: req.query.student_id };
    const result = await messService.getSubscriptions(filters, page, limit);
    return successResponse(res, result, 'Subscriptions retrieved successfully');
  } catch (err) {
    console.error('[getSubscriptions] Error:', err.message);
    return errorResponse(res, err);
  }
};

module.exports = {
  getMessPlans,
  getMessPlanById,
  createMessPlan,
  updateMessPlan,
  deleteMessPlan,
  subscribePlan,
  getMyPlan,
  changeMyPlan,
  addMealMenu,
  getMealMenu,
  getMealMenuByDate,
  getMyBilling,
  getBillingById,
  payBilling,
  generateBilling,
  getBillingReport,
  getSubscriptions,
};
