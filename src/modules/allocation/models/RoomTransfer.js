'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const RoomTransfer = sequelize.define('RoomTransfer', {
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
  current_allocation_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'allocations', key: 'id' },
  },
  from_room_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'rooms', key: 'id' },
  },
  to_room_id: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'rooms', key: 'id' },
    comment: 'Null means any available room',
  },
  preferred_room_type_id: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'room_types', key: 'id' },
  },
  reason: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  status: {
    type: DataTypes.ENUM('pending', 'approved', 'rejected', 'completed', 'cancelled'),
    allowNull: false,
    defaultValue: 'pending',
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
  },
  transfer_date: {
    type: DataTypes.DATEONLY,
    allowNull: true,
    comment: 'When the transfer was actually executed',
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  tableName: 'room_transfers',
  timestamps: true,
  underscored: true,
  indexes: [
    { fields: ['student_id'] },
    { fields: ['status'] },
    { fields: ['current_allocation_id'] },
    { fields: ['is_active'] },
  ],
});

module.exports = RoomTransfer;
