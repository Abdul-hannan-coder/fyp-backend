const { Op } = require('sequelize');
const { MessPlan, MealMenu, MessSubscription, MessBilling } = require('../models');
const { Student } = require('../../student/models');
const { User } = require('../../auth/models');
const NotFoundError = require('../../../shared/errors/NotFoundError');
const ValidationError = require('../../../shared/errors/ValidationError');
const AppError = require('../../../shared/errors/AppError');

// Round money to 2 decimals to avoid floating-point drift
const roundMoney = (value) => Math.round((Number(value) || 0) * 100) / 100;

const userSummaryAttributes = ['id', 'full_name', 'email'];
const studentInclude = {
  model: Student,
  as: 'student',
  attributes: ['id', 'student_id', 'user_id', 'department', 'year_of_study'],
  include: [{ model: User, as: 'user', attributes: userSummaryAttributes }],
};

const toMonthStart = (value = new Date()) => {
  const date = new Date(value);
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1)).toISOString().slice(0, 10);
};

const toDateString = (value) => {
  const date = new Date(value);
  return date.toISOString().slice(0, 10);
};

const addDays = (value, days) => {
  const date = new Date(value);
  date.setDate(date.getDate() + days);
  return toDateString(date);
};

const getMessPlans = async (filters = {}, page = 1, limit = 10) => {
  const where = {};
  if (filters.status) where.status = filters.status;
  if (filters.plan_type) where.plan_type = filters.plan_type;

  const offset = (page - 1) * limit;
  const { count, rows } = await MessPlan.findAndCountAll({
    where,
    offset,
    limit,
    order: [['created_at', 'DESC']],
  });

  return {
    total: count,
    page,
    limit,
    pages: Math.ceil(count / limit),
    plans: rows,
  };
};

const getMessPlanById = async (planId) => {
  const plan = await MessPlan.findByPk(planId);
  if (!plan) throw new NotFoundError('MessPlan', 'id', planId);
  return plan;
};

const createMessPlan = async (planData) => {
  return MessPlan.create(planData);
};

const updateMessPlan = async (planId, planData) => {
  const plan = await getMessPlanById(planId);
  await plan.update(planData);
  return plan;
};

const deleteMessPlan = async (planId) => {
  const plan = await getMessPlanById(planId);
  await plan.destroy();
  return { success: true };
};

const subscribePlan = async (studentId, planId, subscriptionData = {}) => {
  const plan = await getMessPlanById(planId);
  if (plan.status !== 'active') {
    throw new Error('Selected mess plan is not active');
  }

  const startDate = subscriptionData.start_date || toDateString(new Date());
  const existingActive = await MessSubscription.findOne({
    where: { student_id: studentId, status: 'active' },
  });

  if (existingActive) {
    existingActive.status = 'ended';
    existingActive.end_date = startDate;
    await existingActive.save();
  }

  return MessSubscription.create({
    student_id: studentId,
    mess_plan_id: planId,
    start_date: startDate,
    end_date: subscriptionData.end_date || null,
    status: subscriptionData.status || 'active',
  });
};

const getMyPlan = async (studentId) => {
  const subscription = await MessSubscription.findOne({
    where: { student_id: studentId },
    include: [
      { model: MessPlan, as: 'messPlan' },
    ],
    order: [['created_at', 'DESC']],
  });

  if (!subscription) return null;
  return subscription;
};

const changeMyPlan = async (studentId, payload) => {
  const subscription = await MessSubscription.findOne({
    where: { student_id: studentId, status: { [Op.in]: ['active', 'paused'] } },
    order: [['created_at', 'DESC']],
  });

  if (!subscription) {
    throw new NotFoundError('MessSubscription', 'student_id', studentId);
  }

  if (payload.status && payload.status !== subscription.status) {
    subscription.status = payload.status;
    if (payload.status === 'paused') subscription.paused_at = new Date();
    if (payload.status === 'active') subscription.resumed_at = new Date();
    if (payload.status === 'ended') subscription.end_date = payload.end_date || toDateString(new Date());
  }

  if (payload.mess_plan_id) {
    const newPlan = await getMessPlanById(payload.mess_plan_id);
    if (newPlan.status !== 'active') {
      throw new Error('Selected mess plan is not active');
    }
    subscription.mess_plan_id = payload.mess_plan_id;
    subscription.status = payload.status || 'active';
    subscription.resumed_at = new Date();
  }

  if (payload.start_date) subscription.start_date = payload.start_date;
  if (payload.end_date && payload.status !== 'active') subscription.end_date = payload.end_date;

  await subscription.save();
  return subscription;
};

const addMealMenu = async (menuData, userId) => {
  return MealMenu.create({
    ...menuData,
    created_by: userId,
  });
};

const getMealMenu = async (filters = {}, page = 1, limit = 10) => {
  const where = {};
  if (filters.menu_date) where.menu_date = filters.menu_date;
  if (filters.meal_type) where.meal_type = filters.meal_type;

  if (filters.start_date || filters.end_date) {
    where.menu_date = where.menu_date || {};
    if (filters.start_date) where.menu_date[Op.gte] = filters.start_date;
    if (filters.end_date) where.menu_date[Op.lte] = filters.end_date;
  }

  const offset = (page - 1) * limit;
  const { count, rows } = await MealMenu.findAndCountAll({
    where,
    include: [{ model: User, as: 'creator', attributes: userSummaryAttributes }],
    order: [['menu_date', 'DESC'], ['meal_type', 'ASC']],
    offset,
    limit,
  });

  return {
    total: count,
    page,
    limit,
    pages: Math.ceil(count / limit),
    menus: rows,
  };
};

const getMealMenuByDate = async (date) => {
  return MealMenu.findAll({
    where: { menu_date: date },
    include: [{ model: User, as: 'creator', attributes: userSummaryAttributes }],
    order: [['meal_type', 'ASC']],
  });
};

const getStudentBilling = async (studentId, filters = {}, page = 1, limit = 10) => {
  const where = { student_id: studentId };
  if (filters.status) where.status = filters.status;
  if (filters.month) where.month = filters.month;

  const offset = (page - 1) * limit;
  const { count, rows } = await MessBilling.findAndCountAll({
    where,
    include: [
      { model: MessSubscription, as: 'subscription', include: [{ model: MessPlan, as: 'messPlan' }] },
    ],
    order: [['month', 'DESC']],
    offset,
    limit,
  });

  return {
    total: count,
    page,
    limit,
    pages: Math.ceil(count / limit),
    bills: rows,
  };
};

const getBillingById = async (billingId) => {
  const bill = await MessBilling.findByPk(billingId, {
    include: [
      studentInclude,
      { model: MessSubscription, as: 'subscription', include: [{ model: MessPlan, as: 'messPlan' }] },
      { model: User, as: 'generator', attributes: userSummaryAttributes },
    ],
  });
  if (!bill) throw new NotFoundError('MessBilling', 'id', billingId);
  return bill;
};

const generateMessBilling = async (payload, userId) => {
  const month = payload.month ? toMonthStart(payload.month) : toMonthStart(new Date());
  const dueDate = payload.due_date || addDays(month, 10);
  const subscriptions = await MessSubscription.findAll({
    where: { status: 'active' },
    include: [{ model: MessPlan, as: 'messPlan' }],
  });

  const bills = [];
  for (const subscription of subscriptions) {
    const existing = await MessBilling.findOne({
      where: { student_id: subscription.student_id, month },
    });

    if (existing) {
      bills.push(existing);
      continue;
    }

    const bill = await MessBilling.create({
      student_id: subscription.student_id,
      mess_subscription_id: subscription.id,
      month,
      amount_due: subscription.messPlan?.price_per_month || 0,
      amount_paid: 0,
      status: 'pending',
      due_date: dueDate,
      generated_by: userId,
      notes: payload.notes || null,
    });

    bills.push(bill);
  }

  return bills;
};

const payBilling = async (billingId, studentId, payload = {}) => {
  const bill = await MessBilling.findByPk(billingId);
  if (!bill) throw new NotFoundError('MessBilling', 'id', billingId);

  // Ownership: a student can only pay their own bill
  if (bill.student_id !== studentId) {
    throw new AppError('You do not have permission to pay this bill', 403, 'FORBIDDEN');
  }

  if (['paid', 'waived'].includes(bill.status)) {
    throw new ValidationError(`Bill is already ${bill.status}`, 'status');
  }

  const amount = roundMoney(parseFloat(payload.amount_paid));
  if (!(amount > 0)) {
    throw new ValidationError('amount_paid must be greater than 0', 'amount_paid');
  }

  const amountDue = roundMoney(bill.amount_due);
  bill.amount_paid = roundMoney(parseFloat(bill.amount_paid) + amount);
  bill.status = bill.amount_paid >= amountDue ? 'paid' : 'partial';
  bill.paid_date = toDateString(new Date());

  await bill.save();
  return bill;
};

const getBillingReport = async (filters = {}) => {
  const where = {};
  if (filters.month) where.month = filters.month;
  if (filters.status) where.status = filters.status;

  const bills = await MessBilling.findAll({
    where,
    include: [
      studentInclude,
      { model: MessSubscription, as: 'subscription', include: [{ model: MessPlan, as: 'messPlan' }] },
      { model: User, as: 'generator', attributes: userSummaryAttributes },
    ],
  });

  const totals = bills.reduce((acc, bill) => {
    const amountDue = Number(bill.amount_due || 0);
    const amountPaid = Number(bill.amount_paid || 0);
    acc.total_due += amountDue;
    acc.total_paid += amountPaid;
    acc.total_outstanding += Math.max(amountDue - amountPaid, 0);
    acc.status_counts[bill.status] = (acc.status_counts[bill.status] || 0) + 1;
    return acc;
  }, { total_due: 0, total_paid: 0, total_outstanding: 0, status_counts: {} });

  return { filters, totals, bills };
};

const getSubscriptions = async (filters = {}, page = 1, limit = 10) => {
  const where = {};
  if (filters.status) where.status = filters.status;
  if (filters.student_id) where.student_id = filters.student_id;

  const offset = (page - 1) * limit;
  const { count, rows } = await MessSubscription.findAndCountAll({
    where,
    include: [
      studentInclude,
      { model: MessPlan, as: 'messPlan' },
    ],
    order: [['created_at', 'DESC']],
    offset,
    limit,
  });

  return {
    total: count,
    page,
    limit,
    pages: Math.ceil(count / limit),
    subscriptions: rows,
  };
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
  getStudentBilling,
  getBillingById,
  payBilling,
  generateMessBilling,
  getBillingReport,
  getSubscriptions,
};
