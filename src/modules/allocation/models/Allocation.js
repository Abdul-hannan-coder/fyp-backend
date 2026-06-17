'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const Allocation = sequelize.define('Allocation', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  student_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'students', key: 'id' },
  },
  room_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'rooms', key: 'id' },
  },
  bed_number: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: 'Specific bed in shared rooms',
  },
  academic_year: {
    type: DataTypes.STRING(20),
    allowNull: false,
    comment: 'e.g. 2024-2025',
  },
  semester: {
    type: DataTypes.STRING(20),
    allowNull: false,
    comment: 'e.g. Fall 2024',
  },
  allocated_by: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'users', key: 'id' },
    comment: 'Admin/warden who approved the allocation',
  },
  allocation_date: {
    type: DataTypes.DATEONLY,
    allowNull: false,
    defaultValue: DataTypes.NOW,
  },
  check_in_date: {
    type: DataTypes.DATEONLY,
    allowNull: true,
  },
  expected_checkout_date: {
    type: DataTypes.DATEONLY,
    allowNull: true,
    comment: 'Expected semester end date',
  },
  actual_checkout_date: {
    type: DataTypes.DATEONLY,
    allowNull: true,
  },
  status: {
    type: DataTypes.ENUM('pending_payment', 'active', 'checked_out', 'cancelled', 'transferred'),
    allowNull: false,
    defaultValue: 'pending_payment',
    comment: 'pending_payment = room reserved, awaiting payment; active = paid & moved in',
  },
  checkout_reason: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  checkout_condition_rating: {
    type: DataTypes.INTEGER,
    allowNull: true,
    validate: {
      min: { args: [1], msg: 'Condition rating must be between 1 and 5' },
      max: { args: [5], msg: 'Condition rating must be between 1 and 5' },
    },
  },
  checkout_notes: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  tableName: 'allocations',
  timestamps: true,
  underscored: true,
  indexes: [
    { fields: ['student_id', 'status'] },
    { fields: ['room_id', 'status'] },
    { fields: ['academic_year', 'semester'] },
    { fields: ['status'] },
    { fields: ['allocation_date'] },
    { fields: ['is_active'] },
  ],
});

module.exports = Allocation;
