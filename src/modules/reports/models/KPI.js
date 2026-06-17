'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const KPI = sequelize.define(
  'KPI',
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    module_name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    metric_name: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    current_value: {
      type: DataTypes.DECIMAL(14, 2),
      allowNull: false,
      defaultValue: 0,
    },
    target_value: {
      type: DataTypes.DECIMAL(14, 2),
      allowNull: true,
    },
    unit: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    trend: {
      type: DataTypes.ENUM('up', 'down', 'stable'),
      allowNull: false,
      defaultValue: 'stable',
    },
    last_updated: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    metadata: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: {},
      comment: 'Source snapshot and additional KPI context',
    },
  },
  {
    tableName: 'kpis',
    timestamps: true,
    underscored: true,
    paranoid: true,
    indexes: [
      { fields: ['module_name', 'metric_name'], unique: true },
      { fields: ['module_name'] },
      { fields: ['metric_name'] },
      { fields: ['last_updated'] },
    ],
  }
);

module.exports = KPI;
