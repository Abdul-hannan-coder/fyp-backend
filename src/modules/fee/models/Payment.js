'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const Payment = sequelize.define('Payment', {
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
  allocation_id: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'allocations', key: 'id' },
  },
  fee_structure_id: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'fee_structures', key: 'id' },
    comment: 'Null for package-based dues (spec 002), which derive the amount from the room package total',
  },
  package_id: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'room_packages', key: 'id' },
    comment: 'spec 002: set when this due is for a room package rather than a fee structure',
  },
  amount_due: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    validate: {
      min: { args: [0], msg: 'Amount due must be 0 or greater' },
    },
  },
  amount_paid: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
    validate: {
      min: { args: [0], msg: 'Amount paid must be 0 or greater' },
    },
  },
  late_fee: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
  },
  total_amount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    comment: 'amount_due + late_fee',
  },
  payment_date: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'When payment was actually made',
  },
  due_date: {
    type: DataTypes.DATEONLY,
    allowNull: false,
  },
  payment_method: {
    type: DataTypes.ENUM('cash', 'bank_transfer', 'online', 'cheque', 'other'),
    allowNull: true,
  },
  transaction_reference: {
    type: DataTypes.STRING(100),
    allowNull: true,
    comment: 'Bank transaction or online payment reference',
  },
  receipt_number: {
    type: DataTypes.STRING(50),
    allowNull: true,
    unique: true,
    comment: 'Auto-generated: RCP-YYYYMMDD-XXXXX',
  },
  status: {
    type: DataTypes.ENUM('pending', 'partial', 'paid', 'overdue', 'waived', 'refunded'),
    allowNull: false,
    defaultValue: 'pending',
  },
  remarks: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  verified_by: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'users', key: 'id' },
  },
  verified_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  tableName: 'payments',
  timestamps: true,
  underscored: true,
  indexes: [
    { fields: ['student_id', 'status'] },
    { fields: ['allocation_id'] },
    { fields: ['fee_structure_id'] },
    { fields: ['status'] },
    { unique: true, fields: ['receipt_number'] },
    { fields: ['due_date'] },
  ],
});

module.exports = Payment;
