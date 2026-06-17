'use strict';

// Import local student models
const { Student, StudentDocument, EmergencyContact } = require('../models');
// Import related models from their respective modules  
const { User, Role } = require('../../auth/models');
const NotFoundError = require('../../../shared/errors/NotFoundError');
const DuplicateError = require('../../../shared/errors/DuplicateError');
const UnauthorizedError = require('../../../shared/errors/UnauthorizedError');
const STUDENT_CONSTANTS = require('../constants/student.constants');
const { Op } = require('sequelize');

const createStudent = async (targetUserId, studentData) => {
  const user = await User.findByPk(targetUserId);
  if (!user) throw new NotFoundError('User', targetUserId);

  const existingStudent = await Student.findOne({ where: { user_id: targetUserId } });
  if (existingStudent) throw new DuplicateError('Student profile', 'user_id', targetUserId);

  const existingStudentId = await Student.findOne({ where: { student_id: studentData.student_id } });
  if (existingStudentId) throw new DuplicateError('Student', 'student_id', studentData.student_id);

  const student = await Student.create({
    user_id: targetUserId,
    ...studentData,
    country: studentData.country || 'Pakistan',
  });

  return Student.findByPk(student.id, {
    include: [{
      model: User,
      as: 'user',
      attributes: ['id', 'email', 'full_name', 'phone', 'is_active'],
      include: [{ model: Role, as: 'role', attributes: ['id', 'name'] }],
    }],
  });
};

const getAllStudents = async (page, limit, filters, userRole, userId) => {
  const offset = (parseInt(page) - 1) * parseInt(limit);
  const where = {};

  if (userRole === 'student') {
    where.user_id = userId;
  }

  if (filters.department) where.department = filters.department;
  if (filters.year_of_study) where.year_of_study = parseInt(filters.year_of_study);
  if (filters.semester) where.semester = parseInt(filters.semester);
  if (filters.gender) where.gender = filters.gender;
  if (filters.is_active !== undefined) where.is_active = filters.is_active === 'true';

  const userWhere = {};
  if (filters.search) {
    userWhere[Op.or] = [
      { full_name: { [Op.iLike]: `%${filters.search}%` } },
      { email: { [Op.iLike]: `%${filters.search}%` } },
    ];
    where[Op.or] = [{ student_id: { [Op.iLike]: `%${filters.search}%` } }];
  }

  let orderClause = [[filters.sortBy || 'created_at', (filters.order || 'DESC').toUpperCase()]];
  if (filters.sortBy === 'full_name') {
    orderClause = [[{ model: User, as: 'user' }, 'full_name', (filters.order || 'DESC').toUpperCase()]];
  }

  const { count, rows: students } = await Student.findAndCountAll({
    where,
    include: [{
      model: User,
      as: 'user',
      attributes: ['id', 'email', 'full_name', 'phone', 'is_active'],
      where: Object.keys(userWhere).length > 0 ? userWhere : undefined,
      include: [{ model: Role, as: 'role', attributes: ['id', 'name'] }],
    }],
    limit: parseInt(limit),
    offset,
    order: orderClause,
    distinct: true,
  });

  return {
    students,
    pagination: {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(count / parseInt(limit)),
    },
  };
};

const getStudentById = async (studentId, userRole, userId) => {
  const student = await Student.findByPk(studentId, {
    include: [
      {
        model: User,
        as: 'user',
        attributes: ['id', 'email', 'full_name', 'phone', 'is_active'],
        include: [{ model: Role, as: 'role', attributes: ['id', 'name'] }],
      },
      { model: StudentDocument, as: 'documents' },
      { model: EmergencyContact, as: 'emergencyContacts', order: [['is_primary', 'DESC']] },
    ],
  });

  if (!student) throw new NotFoundError('Student', studentId);

  if (userRole === 'student' && student.user_id !== userId) {
    throw new UnauthorizedError('Access denied', 'FORBIDDEN');
  }

  return student;
};

const updateStudent = async (studentId, updateData, userRole, userId) => {
  const student = await Student.findByPk(studentId);
  if (!student) throw new NotFoundError('Student', studentId);

  if (userRole === 'student' && student.user_id !== userId) {
    throw new UnauthorizedError('Access denied', 'FORBIDDEN');
  }

  await student.update(updateData);

  return Student.findByPk(studentId, {
    include: [{
      model: User,
      as: 'user',
      attributes: ['id', 'email', 'full_name', 'phone', 'is_active'],
      include: [{ model: Role, as: 'role', attributes: ['id', 'name'] }],
    }],
  });
};

const deleteStudent = async (studentId, userRole) => {
  if (userRole !== 'admin') {
    throw new UnauthorizedError('Only admins can delete student profiles', 'FORBIDDEN');
  }

  const student = await Student.findByPk(studentId);
  if (!student) throw new NotFoundError('Student', studentId);

  await student.update({ is_active: false });
  await User.update({ is_active: false }, { where: { id: student.user_id } });

  return student;
};

const createEmergencyContact = async (studentId, contactData, userRole, userId) => {
  const student = await Student.findByPk(studentId);
  if (!student) throw new NotFoundError('Student', studentId);

  if (userRole === 'student' && student.user_id !== userId) {
    throw new UnauthorizedError('Access denied', 'FORBIDDEN');
  }

  if (contactData.is_primary) {
    await EmergencyContact.update({ is_primary: false }, { where: { student_id: studentId } });
  }

  const contact = await EmergencyContact.create({
    student_id: studentId,
    ...contactData,
    is_primary: contactData.is_primary || false,
  });

  return contact;
};

const getEmergencyContacts = async (studentId, userRole, userId) => {
  const student = await Student.findByPk(studentId);
  if (!student) throw new NotFoundError('Student', studentId);

  if (userRole === 'student' && student.user_id !== userId) {
    throw new UnauthorizedError('Access denied', 'FORBIDDEN');
  }

  return EmergencyContact.findAll({
    where: { student_id: studentId },
    order: [['is_primary', 'DESC'], ['created_at', 'ASC']],
  });
};

const updateEmergencyContact = async (studentId, contactId, updateData, userRole, userId) => {
  const student = await Student.findByPk(studentId);
  if (!student) throw new NotFoundError('Student', studentId);

  if (userRole === 'student' && student.user_id !== userId) {
    throw new UnauthorizedError('Access denied', 'FORBIDDEN');
  }

  const contact = await EmergencyContact.findOne({
    where: { id: contactId, student_id: studentId },
  });

  if (!contact) throw new NotFoundError('Emergency contact', contactId);

  if (updateData.is_primary) {
    await EmergencyContact.update(
      { is_primary: false },
      { where: { student_id: studentId, id: { [Op.ne]: contactId } } }
    );
  }

  await contact.update(updateData);
  return contact;
};

const deleteEmergencyContact = async (studentId, contactId, userRole, userId) => {
  const student = await Student.findByPk(studentId);
  if (!student) throw new NotFoundError('Student', studentId);

  if (userRole === 'student' && student.user_id !== userId) {
    throw new UnauthorizedError('Access denied', 'FORBIDDEN');
  }

  const contact = await EmergencyContact.findOne({
    where: { id: contactId, student_id: studentId },
  });

  if (!contact) throw new NotFoundError('Emergency contact', contactId);

  await contact.destroy();
  return contact;
};

module.exports = {
  createStudent,
  getAllStudents,
  getStudentById,
  updateStudent,
  deleteStudent,
  createEmergencyContact,
  getEmergencyContacts,
  updateEmergencyContact,
  deleteEmergencyContact,
};
