'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const AllocationRequest = sequelize.define('AllocationRequest', {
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
  preferred_room_type_id: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'room_types', key: 'id' },
  },
  preferred_block_id: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'blocks', key: 'id' },
  },
  package_id: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'room_packages', key: 'id' },
    comment: 'spec 002: package selected at signup that this request is for',
  },
  academic_year: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  semester: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  status: {
    type: DataTypes.ENUM('pending', 'approved', 'rejected', 'cancelled', 'allocated'),
    allowNull: false,
    defaultValue: 'pending',
  },
  priority: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: 'Higher value = higher priority',
  },
  reason: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Why the student needs hostel accommodation',
  },
  special_requirements: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Medical, disability, or other special needs',
  },
  reviewed_by: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'users', key: 'id' },
  },
  reviewed_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  admin_remarks: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Approval or rejection reason',
  },
  allocated_room_id: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'rooms', key: 'id' },
    comment: 'Room assigned after approval',
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  tableName: 'allocation_requests',
  timestamps: true,
  underscored: true,
  indexes: [
    { fields: ['student_id', 'academic_year', 'semester'] },
    { fields: ['status'] },
    { fields: ['priority'] },
    { fields: ['is_active'] },
  ],
});

module.exports = AllocationRequest;
