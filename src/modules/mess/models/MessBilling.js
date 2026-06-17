'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const MessBilling = sequelize.define('MessBilling', {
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
  mess_subscription_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'mess_subscriptions', key: 'id' },
  },
  month: {
    type: DataTypes.DATEONLY,
    allowNull: false,
    comment: 'First day of the billing month',
  },
  amount_due: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
  },
  amount_paid: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
    defaultValue: 0,
  },
  status: {
    type: DataTypes.ENUM('pending', 'paid', 'partial', 'waived'),
    allowNull: false,
    defaultValue: 'pending',
  },
  due_date: {
    type: DataTypes.DATEONLY,
    allowNull: false,
  },
  paid_date: {
    type: DataTypes.DATEONLY,
    allowNull: true,
  },
  generated_by: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'users', key: 'id' },
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
}, {
  tableName: 'mess_billing',
  timestamps: true,
  underscored: true,
  indexes: [
    { fields: ['student_id'] },
    { fields: ['mess_subscription_id'] },
    { fields: ['month'] },
    { fields: ['status'] },
  ],
});

module.exports = MessBilling;
