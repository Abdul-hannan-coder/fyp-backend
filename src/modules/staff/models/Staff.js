/**
 * Staff Model
 * Represents hostel staff members with role and schedule associations
 */

'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const Staff = sequelize.define(
  'Staff',
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    user_id: {
      type: DataTypes.UUID,
      allowNull: false,
      unique: true,
      references: { model: 'users', key: 'id' },
    },
    staff_role_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: 'staff_roles', key: 'id' },
    },
    phone: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    assigned_floor_id: {
      type: DataTypes.UUID,
      allowNull: true,
      comment: 'Floor this staff member is assigned to',
      references: { model: 'floors', key: 'id' },
    },
    assigned_block_id: {
      type: DataTypes.UUID,
      allowNull: true,
      comment: 'Block this staff member is assigned to',
      references: { model: 'blocks', key: 'id' },
    },
    employment_date: {
      type: DataTypes.DATEONLY,
      allowNull: true,
    },
    employment_status: {
      type: DataTypes.ENUM('active', 'inactive', 'on_leave', 'terminated'),
      defaultValue: 'active',
    },
    salary_grade: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    bio: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    profile_photo_url: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
  },
  {
    tableName: 'staff',
    paranoid: true,
    timestamps: true,
    indexes: [
      { fields: ['user_id'] },
      { fields: ['staff_role_id'] },
      { fields: ['employment_status'] },
      { fields: ['is_active'] },
      { fields: ['assigned_floor_id'] },
      { fields: ['assigned_block_id'] },
    ],
  }
);

module.exports = Staff;
