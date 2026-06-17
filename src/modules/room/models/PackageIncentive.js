'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

// Join between a package and an incentive (priced Amenity), storing the price
// at build time so later amenity price edits never mutate an existing package.
const PackageIncentive = sequelize.define('PackageIncentive', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  package_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'room_packages', key: 'id' },
    onDelete: 'CASCADE',
  },
  amenity_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'amenities', key: 'id' },
  },
  price_snapshot: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0,
  },
}, {
  tableName: 'package_incentives',
  timestamps: true,
  underscored: true,
  indexes: [
    { unique: true, fields: ['package_id', 'amenity_id'] },
    { fields: ['amenity_id'] },
  ],
});

module.exports = PackageIncentive;
