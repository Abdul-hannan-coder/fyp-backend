'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const Dashboard = sequelize.define(
  'Dashboard',
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    dashboard_type: {
      type: DataTypes.ENUM('occupancy', 'revenue', 'attendance', 'visitor', 'expense', 'overview'),
      allowNull: false,
    },
    user_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: 'users', key: 'id' },
    },
    refresh_interval: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 300,
      validate: {
        min: 30,
      },
      comment: 'Refresh interval in seconds',
    },
    widgets: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: [],
      comment: 'Array of widget configuration objects',
    },
    is_default: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    last_refreshed_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    tableName: 'dashboards',
    timestamps: true,
    underscored: true,
    paranoid: true,
    indexes: [
      { fields: ['dashboard_type'] },
      { fields: ['user_id'] },
      { fields: ['user_id', 'is_active'] },
    ],
  }
);

module.exports = Dashboard;
