'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const AnnouncementRead = sequelize.define('AnnouncementRead', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  announcement_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'announcements', key: 'id' },
    onDelete: 'CASCADE',
  },
  user_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'users', key: 'id' },
  },
  read_at: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
  },
}, {
  tableName: 'announcement_reads',
  timestamps: true,
  underscored: true,
  indexes: [
    { unique: true, fields: ['announcement_id', 'user_id'] },
    { fields: ['announcement_id'] },
    { fields: ['user_id'] },
  ],
});

module.exports = AnnouncementRead;
