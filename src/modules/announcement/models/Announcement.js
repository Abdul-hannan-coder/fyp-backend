'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const Announcement = sequelize.define('Announcement', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  title: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  content: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  category: {
    type: DataTypes.ENUM('general', 'maintenance', 'event', 'rule_change', 'emergency', 'important'),
    allowNull: false,
    defaultValue: 'general',
  },
  priority: {
    type: DataTypes.ENUM('low', 'medium', 'high'),
    allowNull: false,
    defaultValue: 'medium',
  },
  image_url: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  created_by: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'users', key: 'id' },
  },
  target_audience: {
    type: DataTypes.ENUM('all_students', 'all_staff', 'specific_year', 'specific_floor', 'all'),
    allowNull: false,
    defaultValue: 'all',
  },
  target_floor_id: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'floors', key: 'id' },
  },
  target_year: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  status: {
    type: DataTypes.ENUM('draft', 'scheduled', 'published', 'archived'),
    allowNull: false,
    defaultValue: 'draft',
  },
  published_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  expires_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
}, {
  tableName: 'announcements',
  timestamps: true,
  underscored: true,
  paranoid: true,
  indexes: [
    { fields: ['category'] },
    { fields: ['priority'] },
    { fields: ['status'] },
    { fields: ['target_audience'] },
    { fields: ['published_at'] },
    { fields: ['expires_at'] },
    { fields: ['created_by'] },
    { fields: ['target_floor_id'] },
    { fields: ['target_year'] },
  ],
});

module.exports = Announcement;
