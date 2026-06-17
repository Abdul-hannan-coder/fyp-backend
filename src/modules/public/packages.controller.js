'use strict';
// Public, unauthenticated package catalog for the landing / browse page.
const { Op } = require('sequelize');
const { Room, Block, Amenity, RoomImage, RoomPackage } = require('../room/models');
const { successResponse, errorResponse } = require('../../shared/utils/response');
const logger = require('../../shared/utils/logger');

const roomInclude = (extra = {}) => ({
  model: Room,
  as: 'room',
  required: true,
  include: [
    { model: Block, as: 'block', attributes: ['id', 'name'] },
    {
      model: RoomImage,
      as: 'images',
      separate: true,
      limit: 1,
      where: { is_primary: true },
      required: false,
      attributes: ['id', 'image_url', 'caption'],
      order: [['sort_order', 'ASC']],
    },
  ],
  ...extra,
});

const incentiveInclude = (incentiveId) => ({
  model: Amenity,
  as: 'incentives',
  through: { attributes: ['price_snapshot'] },
  ...(incentiveId ? { where: { id: incentiveId }, required: true } : {}),
});

// GET /public/packages — filter/search published packages.
const listPublicPackages = async (req, res) => {
  try {
    const { q, minPrice, maxPrice, capacity, blockId, incentiveId,
      page = 1, limit = 12, sortBy = 'total_price', order = 'ASC' } = req.query;

    const where = { is_published: true };
    if (q) where.name = { [Op.iLike]: `%${q}%` };
    if (minPrice) where.total_price = { ...(where.total_price || {}), [Op.gte]: Number(minPrice) };
    if (maxPrice) where.total_price = { ...(where.total_price || {}), [Op.lte]: Number(maxPrice) };

    const roomWhere = {};
    if (capacity) roomWhere.capacity = { [Op.gte]: Number(capacity) };
    if (blockId) roomWhere.block_id = blockId;

    const offset = (parseInt(page) - 1) * parseInt(limit);
    const allowedSort = ['total_price', 'name', 'created_at'];
    const sortField = allowedSort.includes(sortBy) ? sortBy : 'total_price';

    const { count, rows } = await RoomPackage.findAndCountAll({
      where,
      include: [
        roomInclude(Object.keys(roomWhere).length ? { where: roomWhere } : {}),
        incentiveInclude(incentiveId),
      ],
      limit: parseInt(limit),
      offset,
      order: [[sortField, (order || 'ASC').toUpperCase()]],
      distinct: true,
    });

    return successResponse(res, {
      packages: rows,
      pagination: {
        total: count,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(count / parseInt(limit)),
      },
    }, 'Packages retrieved');
  } catch (err) {
    logger.error('PUBLIC', 'listPublicPackages failed', err);
    return errorResponse(res, err.message || 'Failed to load packages', 500);
  }
};

// GET /public/packages/:id — single published package.
const getPublicPackageById = async (req, res) => {
  try {
    const pkg = await RoomPackage.findOne({
      where: { id: req.params.id, is_published: true },
      include: [roomInclude(), incentiveInclude()],
    });
    if (!pkg) return errorResponse(res, 'Package not found', 404);
    return successResponse(res, { package: pkg }, 'Package retrieved');
  } catch (err) {
    logger.error('PUBLIC', 'getPublicPackageById failed', err);
    return errorResponse(res, err.message || 'Failed to load package', 500);
  }
};

module.exports = { listPublicPackages, getPublicPackageById };
