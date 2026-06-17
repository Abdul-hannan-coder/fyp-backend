'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const MealMenu = sequelize.define('MealMenu', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  menu_date: {
    type: DataTypes.DATEONLY,
    allowNull: false,
  },
  meal_type: {
    type: DataTypes.ENUM('breakfast', 'lunch', 'dinner'),
    allowNull: false,
  },
  items: {
    type: DataTypes.JSON,
    allowNull: false,
    defaultValue: [],
    comment: 'Array of meal items for the menu',
  },
  created_by: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'users', key: 'id' },
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
}, {
  tableName: 'meal_menus',
  timestamps: true,
  underscored: true,
  indexes: [
    { fields: ['menu_date'] },
    { fields: ['meal_type'] },
    { fields: ['created_by'] },
  ],
});

module.exports = MealMenu;
