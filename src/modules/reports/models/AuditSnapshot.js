'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const AuditSnapshot = sequelize.define(
  'AuditSnapshot',
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    snapshot_date: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    module_records: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: {},
      comment: 'Per-module record counts captured at snapshot time',
    },
    system_stats: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: {},
      comment: 'System-wide aggregate stats and health indicators',
    },
  },
  {
    tableName: 'audit_snapshots',
    timestamps: true,
    underscored: true,
    paranoid: true,
    indexes: [
      { fields: ['snapshot_date'] },
      { fields: ['snapshot_date', 'created_at'] },
    ],
  }
);

module.exports = AuditSnapshot;
