'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const StudentDocument = sequelize.define('StudentDocument', {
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
  document_type: {
    type: DataTypes.STRING(50),
    allowNull: false,
    comment: 'id_card, admission_letter, photo, etc',
  },
  document_name: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  document_url: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  file_size: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: 'Size in bytes',
  },
  mime_type: {
    type: DataTypes.STRING(100),
    allowNull: true,
  },
  uploaded_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
}, {
  tableName: 'student_documents',
  timestamps: false,
  underscored: true,
  indexes: [
    { fields: ['student_id'] },
    { fields: ['document_type'] },
  ],
});

module.exports = StudentDocument;
