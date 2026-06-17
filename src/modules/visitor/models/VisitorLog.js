'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const VisitorLog = sequelize.define('VisitorLog', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  visitor_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'visitors', key: 'id' },
    onDelete: 'CASCADE',
  },
  action: {
    type: DataTypes.ENUM('check_in', 'check_out', 'cancelled', 'updated'),
    allowNull: false,
  },
  performed_by: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'users', key: 'id' },
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
}, {
  tableName: 'visitor_logs',
  timestamps: true,
  underscored: true,
  indexes: [
    { fields: ['visitor_id'] },
    { fields: ['performed_by'] },
    { fields: ['action'] },
  ],
});

module.exports = VisitorLog;
