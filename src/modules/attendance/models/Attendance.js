'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const Attendance = sequelize.define('Attendance', {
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
  attendance_date: {
    type: DataTypes.DATEONLY,
    allowNull: false,
  },
  status: {
    type: DataTypes.ENUM('present', 'absent', 'leave', 'medical'),
    allowNull: false,
    defaultValue: 'present',
  },
  check_in_time: {
    type: DataTypes.TIME,
    allowNull: true,
  },
  check_out_time: {
    type: DataTypes.TIME,
    allowNull: true,
  },
  location: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  marked_by: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'users', key: 'id' },
  },
}, {
  tableName: 'attendance',
  timestamps: true,
  underscored: true,
  indexes: [
    { unique: true, fields: ['student_id', 'attendance_date'] },
    { fields: ['student_id'] },
    { fields: ['attendance_date'] },
    { fields: ['status'] },
  ],
});

module.exports = Attendance;
