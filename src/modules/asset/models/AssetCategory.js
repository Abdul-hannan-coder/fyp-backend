'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const AssetCategory = sequelize.define('AssetCategory', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    unique: true,
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  tableName: 'asset_categories',
  timestamps: true,
  underscored: true,
  indexes: [{ unique: true, fields: ['name'] }],
});

module.exports = AssetCategory;
