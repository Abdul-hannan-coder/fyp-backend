'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const RoomInspectionLog = sequelize.define('RoomInspectionLog', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  room_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'rooms', key: 'id' },
    onDelete: 'CASCADE',
  },
  inspected_by: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'users', key: 'id' },
    onDelete: 'SET NULL',
  },
  inspected_at: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
  },
  condition_rating: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      min: { args: [1], msg: 'Condition rating must be between 1 and 5' },
      max: { args: [5], msg: 'Condition rating must be between 1 and 5' },
    },
  },
  condition_notes: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  maintenance_required: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
}, {
  tableName: 'room_inspection_logs',
  timestamps: true,
  underscored: true,
  indexes: [
    { fields: ['room_id'] },
    { fields: ['inspected_by'] },
    { fields: ['inspected_at'] },
    { fields: ['condition_rating'] },
    { fields: ['maintenance_required'] },
  ],
});

module.exports = RoomInspectionLog;
