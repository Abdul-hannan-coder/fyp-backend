/**
 * StaffRole Model
 * Defines staff roles/designations (Warden, Clerk, Security, etc.)
 */

'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const StaffRole = sequelize.define(
  'StaffRole',
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    permissions: {
      type: DataTypes.JSONB,
      defaultValue: [],
      allowNull: true,
      comment: 'JSON array of permission codes',
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
  },
  {
    tableName: 'staff_roles',
    paranoid: true,
    timestamps: true,
    indexes: [
      { fields: ['name'] },
      { fields: ['is_active'] },
    ],
  }
);

module.exports = StaffRole;
