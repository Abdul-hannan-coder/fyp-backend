'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const MessSubscription = sequelize.define('MessSubscription', {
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
  mess_plan_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'mess_plans', key: 'id' },
  },
  start_date: {
    type: DataTypes.DATEONLY,
    allowNull: false,
  },
  end_date: {
    type: DataTypes.DATEONLY,
    allowNull: true,
  },
  status: {
    type: DataTypes.ENUM('active', 'paused', 'ended'),
    allowNull: false,
    defaultValue: 'active',
  },
  paused_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  resumed_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
}, {
  tableName: 'mess_subscriptions',
  timestamps: true,
  underscored: true,
  indexes: [
    { fields: ['student_id'] },
    { fields: ['mess_plan_id'] },
    { fields: ['status'] },
  ],
});

module.exports = MessSubscription;
