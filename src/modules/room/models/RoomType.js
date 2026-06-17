'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const RoomType = sequelize.define('RoomType', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  name: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true,
    validate: {
      notEmpty: { msg: 'Room type name is required' },
    },
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  capacity: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      min: { args: [1], msg: 'Capacity must be at least 1' },
    },
  },
  base_price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    validate: {
      min: { args: [0], msg: 'Base price must be 0 or greater' },
    },
  },
  // NOTE: the legacy free-form `amenities` JSONB column is no longer mapped here;
  // priced amenities now live in the `amenities` many-to-many association.
  bed_type: {
    type: DataTypes.STRING(50),
    allowNull: true,
  },
  size_sqft: {
    type: DataTypes.INTEGER,
    allowNull: true,
    validate: { min: { args: [0], msg: 'Size must be 0 or greater' } },
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  tableName: 'room_types',
  timestamps: true,
  underscored: true,
  indexes: [
    { unique: true, fields: ['name'] },
    { fields: ['is_active'] },
  ],
});

module.exports = RoomType;
