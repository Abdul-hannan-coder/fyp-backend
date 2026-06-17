'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const Asset = sequelize.define('Asset', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  category_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'asset_categories', key: 'id' },
  },
  room_id: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'rooms', key: 'id' },
  },
  name: {
    type: DataTypes.STRING(150),
    allowNull: false,
  },
  asset_code: {
    type: DataTypes.STRING(100),
    allowNull: false,
    unique: true,
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  purchase_date: {
    type: DataTypes.DATEONLY,
    allowNull: true,
  },
  purchase_price: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true,
  },
  depreciation_rate: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: true,
    defaultValue: 0,
  },
  current_value: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true,
  },
  condition: {
    type: DataTypes.ENUM('excellent', 'good', 'fair', 'poor', 'damaged'),
    allowNull: false,
    defaultValue: 'good',
  },
  status: {
    type: DataTypes.ENUM('available', 'allocated', 'maintenance', 'retired', 'lost'),
    allowNull: false,
    defaultValue: 'available',
  },
  qr_code_data: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  image_url: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  retired_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
}, {
  tableName: 'assets',
  timestamps: true,
  underscored: true,
  paranoid: true,
  indexes: [
    { unique: true, fields: ['asset_code'] },
    { fields: ['category_id'] },
    { fields: ['room_id'] },
    { fields: ['status'] },
    { fields: ['condition'] },
  ],
});

module.exports = Asset;
