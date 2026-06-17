'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const SupportTicket = sequelize.define('SupportTicket', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  student_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'students', key: 'id' },
  },
  admin_id: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'users', key: 'id' },
  },
  category: {
    type: DataTypes.ENUM('room_issue', 'payment_issue', 'allocation_issue', 'facility_issue', 'other'),
    allowNull: false,
  },
  subject: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  priority: {
    type: DataTypes.ENUM('low', 'medium', 'high'),
    allowNull: false,
    defaultValue: 'medium',
  },
  status: {
    type: DataTypes.ENUM('open', 'in_progress', 'resolved', 'closed'),
    allowNull: false,
    defaultValue: 'open',
  },
  attachments: {
    type: DataTypes.JSON,
    allowNull: true,
    comment: 'Array of Cloudinary URLs',
  },
  resolved_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  admin_remarks: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
}, {
  tableName: 'support_tickets',
  timestamps: true,
  underscored: true,
  indexes: [
    { fields: ['student_id'] },
    { fields: ['status'] },
    { fields: ['category'] },
    { fields: ['priority'] },
  ],
});

module.exports = SupportTicket;
