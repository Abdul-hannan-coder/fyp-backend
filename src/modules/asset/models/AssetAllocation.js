'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const AssetAllocation = sequelize.define('AssetAllocation', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  asset_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'assets', key: 'id' },
  },
  room_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'rooms', key: 'id' },
  },
  allocated_by: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'users', key: 'id' },
  },
  allocated_at: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
  },
  returned_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  status: {
    type: DataTypes.ENUM('active', 'returned', 'transferred'),
    allowNull: false,
    defaultValue: 'active',
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
}, {
  tableName: 'asset_allocations',
  timestamps: true,
  underscored: true,
  indexes: [
    { fields: ['asset_id'] },
    { fields: ['room_id'] },
    { fields: ['status'] },
  ],
});

module.exports = AssetAllocation;
