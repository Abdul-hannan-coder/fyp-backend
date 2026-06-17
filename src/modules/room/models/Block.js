'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const Block = sequelize.define('Block', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    unique: true,
    validate: {
      notEmpty: { msg: 'Block name is required' },
    },
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  total_floors: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      min: { args: [1], msg: 'Total floors must be at least 1' },
    },
  },
  gender: {
    type: DataTypes.STRING(20),
    allowNull: false,
    defaultValue: 'mixed',
    validate: { isIn: { args: [['boys', 'girls', 'mixed']], msg: 'Gender must be boys, girls or mixed' } },
  },
  location: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  tableName: 'blocks',
  timestamps: true,
  underscored: true,
  indexes: [
    { unique: true, fields: ['name'] },
    { fields: ['is_active'] },
  ],
});

module.exports = Block;
