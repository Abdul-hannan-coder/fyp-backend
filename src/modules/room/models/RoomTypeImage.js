'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const RoomTypeImage = sequelize.define('RoomTypeImage', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  room_type_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'room_types', key: 'id' },
  },
  image_url: {
    type: DataTypes.STRING(500),
    allowNull: false,
  },
  is_primary: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  uploaded_by: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'users', key: 'id' },
  },
}, {
  tableName: 'room_type_images',
  timestamps: true,
  underscored: true,
  indexes: [{ fields: ['room_type_id'] }],
});

module.exports = RoomTypeImage;
