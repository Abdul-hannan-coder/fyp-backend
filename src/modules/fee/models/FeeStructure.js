'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const FeeStructure = sequelize.define('FeeStructure', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    validate: {
      notEmpty: { msg: 'Fee structure name is required' },
    },
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  fee_type: {
    type: DataTypes.ENUM('hostel_rent', 'security_deposit', 'mess_fee', 'maintenance', 'late_fee', 'other'),
    allowNull: false,
  },
  amount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    validate: {
      min: { args: [0], msg: 'Amount must be 0 or greater' },
    },
  },
  currency: {
    type: DataTypes.STRING(3),
    allowNull: false,
    defaultValue: 'PKR',
  },
  academic_year: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  semester: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  room_type_id: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'room_types', key: 'id' },
    comment: 'Null means fee applies to all room types',
  },
  due_date: {
    type: DataTypes.DATEONLY,
    allowNull: true,
  },
  late_fee_per_day: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
  },
  max_late_fee: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    comment: 'Cap on total late fee accumulation',
  },
  is_mandatory: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  created_by: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'users', key: 'id' },
  },
}, {
  tableName: 'fee_structures',
  timestamps: true,
  underscored: true,
  indexes: [
    { fields: ['fee_type', 'academic_year', 'semester'] },
    { fields: ['room_type_id'] },
    { fields: ['is_active'] },
    { fields: ['due_date'] },
  ],
});

module.exports = FeeStructure;
