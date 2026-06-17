'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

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
  semester: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  academic_year: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  status: {
    type: DataTypes.ENUM('pending', 'approved', 'rejected', 'cancelled'),
    allowNull: false,
    defaultValue: 'pending',
  },
  remarks: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  admin_remarks: {
    type: DataTypes.TEXT,
    allowNull: true,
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
}, {
  tableName: 'allocation_requests',
  timestamps: true,
  underscored: true,
  indexes: [
    { fields: ['student_id'] },
    { fields: ['status'] },
    { fields: ['semester', 'academic_year'] },
  ],
});

module.exports = AllocationRequest;
