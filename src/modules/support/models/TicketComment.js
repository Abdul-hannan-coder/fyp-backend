'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const TicketComment = sequelize.define('TicketComment', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  ticket_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'support_tickets', key: 'id' },
    onDelete: 'CASCADE',
  },
  user_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'users', key: 'id' },
  },
  comment: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  attachment_url: {
    type: DataTypes.STRING(500),
    allowNull: true,
  },
}, {
  tableName: 'ticket_comments',
  timestamps: true,
  underscored: true,
  indexes: [
    { fields: ['ticket_id'] },
    { fields: ['user_id'] },
  ],
});

module.exports = TicketComment;
