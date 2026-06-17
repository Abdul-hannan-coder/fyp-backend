'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const Room = sequelize.define('Room', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  room_number: {
    type: DataTypes.STRING(20),
    allowNull: false,
    unique: true,
    validate: {
      notEmpty: { msg: 'Room number is required' },
    },
  },
  // ── Flatten (spec 002): pricing/capacity now live on the room itself ──
  capacity: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 1,
    validate: { min: { args: [1], msg: 'Capacity must be at least 1' } },
  },
  base_price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0,
    validate: { min: { args: [0], msg: 'Base price must be 0 or greater' } },
  },
  block_id: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'blocks', key: 'id' },
    comment: 'Optional location label (rooms are flat; blocks group them)',
  },
  // ── Legacy hierarchy FKs — kept nullable for backward compatibility ──
  floor_id: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'floors', key: 'id' },
  },
  room_type_id: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'room_types', key: 'id' },
  },
  status: {
    type: DataTypes.ENUM('available', 'occupied', 'maintenance', 'reserved'),
    allowNull: false,
    defaultValue: 'available',
  },
  current_occupancy: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    validate: {
      min: { args: [0], msg: 'Occupancy cannot be negative' },
    },
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  last_inspected_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  condition_rating: {
    type: DataTypes.INTEGER,
    allowNull: true,
    validate: {
      min: { args: [1], msg: 'Condition rating must be between 1 and 5' },
      max: { args: [5], msg: 'Condition rating must be between 1 and 5' },
    },
  },
  condition_notes: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  // When true, this room uses its own amenity set (room_amenities) instead of
  // inheriting its room type's default amenities.
  has_custom_amenities: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  tableName: 'rooms',
  timestamps: true,
  underscored: true,
  indexes: [
    { unique: true, fields: ['room_number'] },
    { fields: ['block_id'] },
    { fields: ['floor_id'] },
    { fields: ['room_type_id'] },
    { fields: ['status'] },
    { fields: ['base_price'] },
    { fields: ['last_inspected_at'] },
    { fields: ['condition_rating'] },
    { fields: ['is_active'] },
  ],
});

module.exports = Room;
