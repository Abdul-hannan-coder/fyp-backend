'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const Floor = sequelize.define('Floor', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  block_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'blocks', key: 'id' },
  },
  floor_number: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      min: { args: [0], msg: 'Floor number must be 0 or greater' },
    },
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  total_rooms: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    validate: {
      min: { args: [0], msg: 'Total rooms must be 0 or greater' },
    },
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  tableName: 'floors',
  timestamps: true,
  underscored: true,
  indexes: [
    { unique: true, fields: ['block_id', 'floor_number'] },
    { fields: ['block_id'] },
    { fields: ['is_active'] },
  ],
});

module.exports = Floor;
