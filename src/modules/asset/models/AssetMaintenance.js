'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const AssetMaintenance = sequelize.define('AssetMaintenance', {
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
  reported_by: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'users', key: 'id' },
  },
  assigned_to: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'users', key: 'id' },
  },
  maintenance_type: {
    type: DataTypes.ENUM('maintenance', 'damage', 'lost'),
    allowNull: false,
    defaultValue: 'maintenance',
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  estimated_cost: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true,
  },
  actual_cost: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true,
  },
  status: {
    type: DataTypes.ENUM('reported', 'in_progress', 'resolved'),
    allowNull: false,
    defaultValue: 'reported',
  },
  reported_at: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
  },
  resolved_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
}, {
  tableName: 'asset_maintenance',
  timestamps: true,
  underscored: true,
  indexes: [
    { fields: ['asset_id'] },
    { fields: ['reported_by'] },
    { fields: ['assigned_to'] },
    { fields: ['status'] },
    { fields: ['maintenance_type'] },
  ],
});

module.exports = AssetMaintenance;
