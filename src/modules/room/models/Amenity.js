'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

// Priced amenity / add-on catalog. Admin manages these; they attach to room
// types (defaults) and individual rooms (overrides) and raise the price.
const Amenity = sequelize.define('Amenity', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    unique: true,
    validate: { notEmpty: { msg: 'Amenity name is required' } },
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0,
    validate: { min: { args: [0], msg: 'Price must be 0 or greater' } },
  },
  icon: {
    type: DataTypes.STRING(50),
    allowNull: true,
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  tableName: 'amenities',
  timestamps: true,
  underscored: true,
  indexes: [
    { unique: true, fields: ['name'] },
    { fields: ['is_active'] },
  ],
});

module.exports = Amenity;
