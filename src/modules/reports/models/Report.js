'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const Report = sequelize.define(
  'Report',
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    report_type: {
      type: DataTypes.ENUM('occupancy', 'revenue', 'attendance', 'visitor', 'expense', 'custom', 'overview'),
      allowNull: false,
    },
    title: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    filters: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: {},
      comment: 'JSON filters used to generate the report',
    },
    data: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: {},
      comment: 'Aggregated analytics payload',
    },
    generated_by: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: 'users', key: 'id' },
    },
    generated_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    expires_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    is_public: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
  },
  {
    tableName: 'reports',
    timestamps: true,
    underscored: true,
    paranoid: true,
    indexes: [
      { fields: ['report_type'] },
      { fields: ['generated_at'] },
      { fields: ['generated_by'] },
      { fields: ['report_type', 'generated_at'] },
    ],
  }
);

module.exports = Report;
