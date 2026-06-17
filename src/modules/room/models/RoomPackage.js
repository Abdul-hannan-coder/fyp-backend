'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

// A sellable bundle = one room + chosen priced incentives (amenities).
// total_price is a snapshot: base_price at build time + Σ incentive snapshots.
// Only published packages appear on the public landing page.
const RoomPackage = sequelize.define('RoomPackage', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  name: {
    type: DataTypes.STRING(120),
    allowNull: false,
    validate: { notEmpty: { msg: 'Package name is required' } },
  },
  room_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'rooms', key: 'id' },
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  base_price_snapshot: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0,
    comment: 'Room base_price captured when the package was built',
  },
  total_price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0,
    comment: 'base_price_snapshot + sum of incentive price snapshots',
  },
  is_published: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
  },
  created_by: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'users', key: 'id' },
  },
}, {
  tableName: 'room_packages',
  timestamps: true,
  underscored: true,
  indexes: [
    { fields: ['room_id'] },
    { fields: ['is_published'] },
    { fields: ['total_price'] },
  ],
});

module.exports = RoomPackage;
