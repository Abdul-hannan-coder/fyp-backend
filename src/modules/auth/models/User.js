'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');
const bcrypt = require('bcryptjs');

const User = sequelize.define('User', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  email: {
    type: DataTypes.STRING(255),
    allowNull: false,
    unique: true,
    validate: { isEmail: true },
  },
  password: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  full_name: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  phone: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  role_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'roles', key: 'id' },
  },
  preferred_room_type_id: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'room_types', key: 'id' },
    comment: 'Legacy: room type selected during signup (superseded by selected_package_id)',
  },
  selected_package_id: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'room_packages', key: 'id' },
    comment: 'Legacy: package chosen at signup (superseded by selected_room_id)',
  },
  selected_room_id: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'rooms', key: 'id' },
    comment: 'Room chosen at signup; drives reservation on admin approval',
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  is_verified: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: 'Email verified via OTP',
  },
  is_approved: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: 'Admin has approved this user to perform actions',
  },
  approved_by: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'users', key: 'id' },
    comment: 'Admin who approved this user',
  },
  approved_at: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'Timestamp when user was approved',
  },
  last_login: {
    type: DataTypes.DATE,
    allowNull: true,
  },

  // ── User Deactivation (Blocking) ────────────────────────
  deactivation_reason: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Reason for blocking user account',
  },
  deactivated_by: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'users', key: 'id' },
    comment: 'Admin who deactivated this user',
  },
  deactivated_at: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'Timestamp when user was deactivated',
  },

  // ── Email Verification OTP ──────────────────────────────
  email_otp_hash: {
    type: DataTypes.STRING(255),
    allowNull: true,
    comment: 'SHA-256 hash of the 6-digit email verification OTP',
  },
  email_otp_expires: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'OTP expiry timestamp (10 min from generation)',
  },
  email_otp_attempts: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: 'Failed verification attempts — blocked after 5',
  },

  // ── Password Reset OTP ──────────────────────────────────
  password_reset_otp_hash: {
    type: DataTypes.STRING(255),
    allowNull: true,
    comment: 'SHA-256 hash of the 6-digit password reset OTP',
  },
  password_reset_otp_expires: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'OTP expiry timestamp (10 min from generation)',
  },
  password_reset_otp_attempts: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: 'Failed reset attempts — blocked after 5',
  },

  // ── Legacy token fields (keep for compatibility) ────────
  password_reset_token: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  password_reset_expires: {
    type: DataTypes.DATE,
    allowNull: true,
  },

}, {
  tableName: 'users',
  timestamps: true,
  indexes: [
    { unique: true, fields: ['email'] },
  ],
  hooks: {
    beforeCreate: async (user) => {
      if (user.password) {
        const salt = await bcrypt.genSalt(parseInt(process.env.BCRYPT_SALT_ROUNDS) || 10);
        user.password = await bcrypt.hash(user.password, salt);
      }
    },
    beforeUpdate: async (user) => {
      if (user.changed('password')) {
        const salt = await bcrypt.genSalt(parseInt(process.env.BCRYPT_SALT_ROUNDS) || 10);
        user.password = await bcrypt.hash(user.password, salt);
      }
    },
  },
});

// ── Instance method: compare password ────────────────────
User.prototype.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// ── Instance method: strip sensitive fields from JSON ─────
User.prototype.toJSON = function () {
  const values = { ...this.get() };
  delete values.password;
  delete values.password_reset_token;
  delete values.password_reset_expires;
  delete values.email_otp_hash;
  delete values.email_otp_expires;
  delete values.email_otp_attempts;
  delete values.password_reset_otp_hash;
  delete values.password_reset_otp_expires;
  delete values.password_reset_otp_attempts;
  return values;
};

module.exports = User;
