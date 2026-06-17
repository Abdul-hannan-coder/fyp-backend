'use strict';

const { Op } = require('sequelize');
const { Amenity } = require('../models');
const NotFoundError = require('../../../shared/errors/NotFoundError');
const DuplicateError = require('../../../shared/errors/DuplicateError');

const listAmenities = async ({ page = 1, limit = 100, isActive, search } = {}) => {
  const where = {};
  if (isActive !== undefined) where.is_active = isActive === 'true' || isActive === true;
  if (search) where.name = { [Op.iLike]: `%${search}%` };

  const { count, rows } = await Amenity.findAndCountAll({
    where,
    order: [['name', 'ASC']],
    limit: parseInt(limit),
    offset: (parseInt(page) - 1) * parseInt(limit),
  });

  return {
    amenities: rows,
    pagination: { total: count, page: parseInt(page), limit: parseInt(limit), totalPages: Math.ceil(count / parseInt(limit)) },
  };
};

const getAmenityById = async (id) => {
  const amenity = await Amenity.findByPk(id);
  if (!amenity) throw new NotFoundError('Amenity', id);
  return amenity;
};

const createAmenity = async (data) => {
  const existing = await Amenity.findOne({ where: { name: data.name } });
  if (existing) throw new DuplicateError('Amenity', 'name', data.name);
  return Amenity.create({
    name: data.name,
    description: data.description,
    price: data.price,
    icon: data.icon,
    is_active: data.is_active !== false,
  });
};

const updateAmenity = async (id, data) => {
  const amenity = await Amenity.findByPk(id);
  if (!amenity) throw new NotFoundError('Amenity', id);
  if (data.name && data.name !== amenity.name) {
    const existing = await Amenity.findOne({ where: { name: data.name } });
    if (existing) throw new DuplicateError('Amenity', 'name', data.name);
  }
  await amenity.update(data);
  return amenity;
};

const deleteAmenity = async (id) => {
  const amenity = await Amenity.findByPk(id);
  if (!amenity) throw new NotFoundError('Amenity', id);
  await amenity.destroy(); // join rows cascade
  return amenity;
};

module.exports = { listAmenities, getAmenityById, createAmenity, updateAmenity, deleteAmenity };
