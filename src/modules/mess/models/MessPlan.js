'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const MessPlan = sequelize.define('MessPlan', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },
  plan_type: {
    type: DataTypes.ENUM('breakfast', 'lunch', 'dinner', 'combined', 'breakfast_lunch', 'lunch_dinner', 'full'),
    allowNull: false,
  },
  price_per_month: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  status: {
    type: DataTypes.ENUM('active', 'inactive'),
    allowNull: false,
    defaultValue: 'active',
  },
}, {
  tableName: 'mess_plans',
  timestamps: true,
  underscored: true,
  indexes: [
    { fields: ['plan_type'] },
    { fields: ['status'] },
    { fields: ['name'] },
  ],
});

module.exports = MessPlan;
