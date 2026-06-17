/**
 * Staff Module Services
 * Business logic for staff management
 */

const { Op } = require('sequelize');

const getStaffService = (models) => {
  const { StaffRole, Staff, StaffDuty, StaffSchedule, User, Floor, Block } = models;

  // ════════════════════════════════════════════════════════════
  // STAFF ROLE SERVICES
  // ════════════════════════════════════════════════════════════

  const createStaffRole = async (data) => {
    return await StaffRole.create(data);
  };

  const updateStaffRole = async (roleId, data) => {
    const role = await StaffRole.findByPk(roleId);
    if (!role) throw new Error('Staff role not found');
    return await role.update(data);
  };

  const deleteStaffRole = async (roleId) => {
    const role = await StaffRole.findByPk(roleId);
    if (!role) throw new Error('Staff role not found');
    return await role.destroy();
  };

  const listStaffRoles = async (filters = {}, page = 1, limit = 10) => {
    const where = {};
    if (filters.search) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${filters.search}%` } },
        { description: { [Op.iLike]: `%${filters.search}%` } },
      ];
    }
    if (typeof filters.is_active !== 'undefined') where.is_active = filters.is_active;

    const { count, rows } = await StaffRole.findAndCountAll({
      where,
      offset: (page - 1) * limit,
      limit,
      order: [['createdAt', 'DESC']],
    });

    return {
      total: count,
      page,
      limit,
      pages: Math.ceil(count / limit),
      roles: rows,
    };
  };

  const getStaffRoleById = async (roleId) => {
    const role = await StaffRole.findByPk(roleId);
    if (!role) throw new Error('Staff role not found');
    return role;
  };

  // ════════════════════════════════════════════════════════════
  // STAFF SERVICES
  // ════════════════════════════════════════════════════════════

  const createStaffMember = async (data) => {
    // Verify role exists
    const role = await StaffRole.findByPk(data.staff_role_id);
    if (!role) throw new Error('Invalid staff role');

    // Verify user exists
    const user = await User.findByPk(data.user_id);
    if (!user) throw new Error('Invalid user');

    return await Staff.create(data);
  };

  const updateStaffMember = async (staffId, data) => {
    const staff = await Staff.findByPk(staffId);
    if (!staff) throw new Error('Staff member not found');

    if (data.staff_role_id) {
      const role = await StaffRole.findByPk(data.staff_role_id);
      if (!role) throw new Error('Invalid staff role');
    }

    return await staff.update(data);
  };

  const deleteStaffMember = async (staffId) => {
    const staff = await Staff.findByPk(staffId);
    if (!staff) throw new Error('Staff member not found');
    return await staff.destroy();
  };

  const listStaffMembers = async (filters = {}, page = 1, limit = 10) => {
    const where = {};
    if (filters.search) {
      where[Op.or] = [
        { '$user.full_name$': { [Op.iLike]: `%${filters.search}%` } },
        { phone: { [Op.iLike]: `%${filters.search}%` } },
      ];
    }
    if (filters.employment_status) where.employment_status = filters.employment_status;
    if (typeof filters.is_active !== 'undefined') where.is_active = filters.is_active;
    if (filters.staff_role_id) where.staff_role_id = filters.staff_role_id;
    if (filters.assigned_floor_id) where.assigned_floor_id = filters.assigned_floor_id;
    if (filters.assigned_block_id) where.assigned_block_id = filters.assigned_block_id;

    const { count, rows } = await Staff.findAndCountAll({
      where,
      include: [
        { model: User, as: 'user', attributes: ['id', 'full_name', 'email'] },
        { model: StaffRole, as: 'role', attributes: ['id', 'name'] },
        { model: Floor, as: 'assignedFloor', attributes: ['id', 'floor_number'], required: false },
        { model: Block, as: 'assignedBlock', attributes: ['id', 'name'], required: false },
      ],
      offset: (page - 1) * limit,
      limit,
      order: [['createdAt', 'DESC']],
      subQuery: false,
    });

    return {
      total: count,
      page,
      limit,
      pages: Math.ceil(count / limit),
      staff: rows,
    };
  };

  const getStaffMemberById = async (staffId) => {
    const staff = await Staff.findByPk(staffId, {
      include: [
        { model: User, as: 'user', attributes: ['id', 'full_name', 'email', 'phone'] },
        { model: StaffRole, as: 'role', attributes: ['id', 'name', 'permissions'] },
        { model: Floor, as: 'assignedFloor', attributes: ['id', 'floor_number'], required: false },
        { model: Block, as: 'assignedBlock', attributes: ['id', 'name'], required: false },
        { model: StaffDuty, as: 'duties', attributes: ['id', 'duty_type', 'status'] },
        { model: StaffSchedule, as: 'schedules', attributes: ['id', 'day_of_week', 'shift_start', 'shift_end'] },
      ],
    });
    if (!staff) throw new Error('Staff member not found');
    return staff;
  };

  const getStaffByUserId = async (userId) => {
    const staff = await Staff.findOne({
      where: { user_id: userId },
      include: [
        { model: User, as: 'user', attributes: ['id', 'full_name', 'email'] },
        { model: StaffRole, as: 'role', attributes: ['id', 'name'] },
      ],
    });
    return staff;
  };

  // ════════════════════════════════════════════════════════════
  // STAFF DUTY SERVICES
  // ════════════════════════════════════════════════════════════

  const createDuty = async (data) => {
    const staff = await Staff.findByPk(data.staff_id);
    if (!staff) throw new Error('Staff member not found');
    return await StaffDuty.create(data);
  };

  const updateDuty = async (dutyId, data) => {
    const duty = await StaffDuty.findByPk(dutyId);
    if (!duty) throw new Error('Duty not found');
    return await duty.update(data);
  };

  const deleteDuty = async (dutyId) => {
    const duty = await StaffDuty.findByPk(dutyId);
    if (!duty) throw new Error('Duty not found');
    return await duty.destroy();
  };

  const listDuties = async (filters = {}, page = 1, limit = 10) => {
    const where = {};
    if (filters.staff_id) where.staff_id = filters.staff_id;
    if (filters.duty_type) where.duty_type = filters.duty_type;
    if (filters.status) where.status = filters.status;
    if (filters.priority) where.priority = filters.priority;

    const { count, rows } = await StaffDuty.findAndCountAll({
      where,
      include: [{ model: Staff, as: 'staff', include: [{ model: User, as: 'user', attributes: ['id', 'full_name', 'email'] }] }],
      offset: (page - 1) * limit,
      limit,
      order: [['createdAt', 'DESC']],
    });

    return {
      total: count,
      page,
      limit,
      pages: Math.ceil(count / limit),
      duties: rows,
    };
  };

  const getDutyById = async (dutyId) => {
    const duty = await StaffDuty.findByPk(dutyId, {
      include: [{ model: Staff, as: 'staff', include: [{ model: User, as: 'user', attributes: ['id', 'full_name', 'email'] }] }],
    });
    if (!duty) throw new Error('Duty not found');
    return duty;
  };

  // ════════════════════════════════════════════════════════════
  // STAFF SCHEDULE SERVICES
  // ════════════════════════════════════════════════════════════

  const createSchedule = async (data) => {
    const staff = await Staff.findByPk(data.staff_id);
    if (!staff) throw new Error('Staff member not found');
    return await StaffSchedule.create(data);
  };

  const updateSchedule = async (scheduleId, data) => {
    const schedule = await StaffSchedule.findByPk(scheduleId);
    if (!schedule) throw new Error('Schedule not found');
    return await schedule.update(data);
  };

  const deleteSchedule = async (scheduleId) => {
    const schedule = await StaffSchedule.findByPk(scheduleId);
    if (!schedule) throw new Error('Schedule not found');
    return await schedule.destroy();
  };

  const listSchedules = async (filters = {}, page = 1, limit = 10) => {
    const where = {};
    if (filters.staff_id) where.staff_id = filters.staff_id;
    if (filters.day_of_week) where.day_of_week = filters.day_of_week;
    if (filters.shift_type) where.shift_type = filters.shift_type;

    const { count, rows } = await StaffSchedule.findAndCountAll({
      where,
      include: [{ model: Staff, as: 'staff', include: [{ model: User, as: 'user', attributes: ['id', 'full_name', 'email'] }] }],
      offset: (page - 1) * limit,
      limit,
      order: [['day_of_week', 'ASC'], ['shift_start', 'ASC']],
    });

    return {
      total: count,
      page,
      limit,
      pages: Math.ceil(count / limit),
      schedules: rows,
    };
  };

  const getScheduleById = async (scheduleId) => {
    const schedule = await StaffSchedule.findByPk(scheduleId, {
      include: [{ model: Staff, as: 'staff', include: [{ model: User, as: 'user', attributes: ['id', 'full_name', 'email'] }] }],
    });
    if (!schedule) throw new Error('Schedule not found');
    return schedule;
  };

  const getStaffScheduleByDay = async (staffId, day) => {
    const schedules = await StaffSchedule.findAll({
      where: { staff_id: staffId, day_of_week: day },
      order: [['shift_start', 'ASC']],
    });
    return schedules;
  };

  return {
    createStaffRole,
    updateStaffRole,
    deleteStaffRole,
    listStaffRoles,
    getStaffRoleById,
    createStaffMember,
    updateStaffMember,
    deleteStaffMember,
    listStaffMembers,
    getStaffMemberById,
    getStaffByUserId,
    createDuty,
    updateDuty,
    deleteDuty,
    listDuties,
    getDutyById,
    createSchedule,
    updateSchedule,
    deleteSchedule,
    listSchedules,
    getScheduleById,
    getStaffScheduleByDay,
  };
};

module.exports = { getStaffService };
