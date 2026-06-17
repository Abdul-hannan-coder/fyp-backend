/**
 * StaffSchedule Model
 * Represents staff working schedules and shifts
 */

'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const StaffSchedule = sequelize.define(
  'StaffSchedule',
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    staff_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: 'staff', key: 'id' },
    },
    day_of_week: {
      type: DataTypes.ENUM('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'),
      allowNull: false,
    },
    shift_start: {
      type: DataTypes.TIME,
      allowNull: false,
    },
    shift_end: {
      type: DataTypes.TIME,
      allowNull: false,
    },
    shift_type: {
      type: DataTypes.ENUM('morning', 'afternoon', 'evening', 'night', 'full_day'),
      allowNull: false,
    },
    is_off_day: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    effective_from: {
      type: DataTypes.DATEONLY,
      allowNull: true,
    },
    effective_until: {
      type: DataTypes.DATEONLY,
      allowNull: true,
      comment: 'When this schedule ends; null means ongoing',
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    tableName: 'staff_schedules',
    paranoid: true,
    timestamps: true,
    indexes: [
      { fields: ['staff_id'] },
      { fields: ['day_of_week'] },
      { fields: ['shift_type'] },
      { fields: ['is_off_day'] },
    ],
  }
);

module.exports = StaffSchedule;
