'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const Visitor = sequelize.define('Visitor', {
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
  name: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  phone: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  email: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  purpose: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  visit_date: {
    type: DataTypes.DATEONLY,
    allowNull: false,
  },
  check_in_time: {
    type: DataTypes.TIME,
    allowNull: true,
  },
  check_out_time: {
    type: DataTypes.TIME,
    allowNull: true,
  },
  room_number: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  documented_by: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'users', key: 'id' },
  },
  status: {
    type: DataTypes.ENUM('checked_in', 'checked_out', 'cancelled'),
    allowNull: false,
    defaultValue: 'checked_in',
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
}, {
  tableName: 'visitors',
  timestamps: true,
  underscored: true,
  indexes: [
    { fields: ['student_id'] },
    { fields: ['visit_date'] },
    { fields: ['status'] },
    { fields: ['created_at'] },
  ],
});

module.exports = Visitor;
