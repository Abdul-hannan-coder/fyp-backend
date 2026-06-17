/**
 * StaffDuty Model
 * Represents duty assignments to staff members
 */

'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const StaffDuty = sequelize.define(
  'StaffDuty',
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
    duty_type: {
      type: DataTypes.ENUM('floor_patrol', 'visitor_management', 'maintenance_supervision', 'complaint_handling', 'general'),
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    assigned_date: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    end_date: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: 'When duty ends; null means ongoing',
    },
    priority: {
      type: DataTypes.ENUM('low', 'medium', 'high', 'critical'),
      defaultValue: 'medium',
    },
    status: {
      type: DataTypes.ENUM('pending', 'assigned', 'in_progress', 'completed', 'cancelled'),
      defaultValue: 'assigned',
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    tableName: 'staff_duties',
    paranoid: true,
    timestamps: true,
    indexes: [
      { fields: ['staff_id'] },
      { fields: ['duty_type'] },
      { fields: ['status'] },
      { fields: ['priority'] },
      { fields: ['assigned_date'] },
    ],
  }
);

module.exports = StaffDuty;
