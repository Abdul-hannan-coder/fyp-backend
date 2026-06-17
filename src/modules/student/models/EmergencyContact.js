'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const EmergencyContact = sequelize.define('EmergencyContact', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  student_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'students', key: 'id' },
    comment: 'Foreign key to students table',
  },
  contact_name: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  relationship: {
    type: DataTypes.STRING(50),
    allowNull: false,
  },
  phone: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  email: {
    type: DataTypes.STRING(255),
    allowNull: true,
    validate: { isEmail: true },
  },
  address: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  is_primary: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
}, {
  tableName: 'emergency_contacts',
  timestamps: true,
  underscored: true,
  indexes: [
    { fields: ['student_id'] },
  ],
});

module.exports = EmergencyContact;
