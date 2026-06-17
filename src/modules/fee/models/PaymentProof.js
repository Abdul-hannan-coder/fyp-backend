'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const PaymentProof = sequelize.define('PaymentProof', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  payment_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'payments', key: 'id' },
    comment: 'Reference to the payment record',
  },
  student_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'students', key: 'id' },
    comment: 'Student who submitted the proof',
  },
  proof_type: {
    type: DataTypes.ENUM('receipt_image', 'transaction_id', 'bank_statement', 'other'),
    allowNull: false,
    comment: 'Type of proof submitted',
  },
  transaction_id: {
    type: DataTypes.STRING(100),
    allowNull: true,
    comment: 'Transaction ID/Reference number (if submitted instead of image)',
  },
  amount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    comment: 'Amount this proof represents (supports partial payments)',
  },
  proof_url: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Cloudinary URL of uploaded proof image/document',
  },
  proof_public_id: {
    type: DataTypes.STRING(255),
    allowNull: true,
    comment: 'Cloudinary public ID for deletion/updates',
  },
  file_name: {
    type: DataTypes.STRING(255),
    allowNull: true,
    comment: 'Original file name',
  },
  file_size: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: 'File size in bytes',
  },
  mime_type: {
    type: DataTypes.STRING(50),
    allowNull: true,
    comment: 'MIME type of uploaded file',
  },
  status: {
    type: DataTypes.ENUM('pending', 'verified', 'rejected'),
    allowNull: false,
    defaultValue: 'pending',
    comment: 'Approval status of proof by admin/warden',
  },
  remarks: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Admin remarks (e.g., reason for rejection)',
  },
  verified_by: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'users', key: 'id' },
    comment: 'Admin/Warden who verified the proof',
  },
  verified_at: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'When proof was verified/rejected',
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  tableName: 'payment_proofs',
  timestamps: true,
  underscored: true,
  indexes: [
    { fields: ['payment_id'] },
    { fields: ['student_id'] },
    { fields: ['status'] },
    { fields: ['proof_type'] },
    { fields: ['created_at'] },
  ],
});

module.exports = PaymentProof;
