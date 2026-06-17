'use strict';

// Room package = one room + chosen priced incentives (amenities), with a
// snapshotted total. Only published packages are shown on the public landing.
const { Room, Amenity, RoomImage, RoomPackage, PackageIncentive, Block } = require('../models');
const NotFoundError = require('../../../shared/errors/NotFoundError');
const ValidationError = require('../../../shared/errors/ValidationError');
const { Op } = require('sequelize');

const num = (v) => Number(v || 0);

const packageInclude = [
  {
    model: Room,
    as: 'room',
    include: [
      { model: Block, as: 'block', attributes: ['id', 'name'] },
      {
        model: RoomImage,
        as: 'images',
        separate: true,
        limit: 1,
        where: { is_primary: true },
        required: false,
        attributes: ['id', 'image_url', 'caption', 'is_primary'],
        order: [['sort_order', 'ASC']],
      },
    ],
  },
  { model: Amenity, as: 'incentives', through: { attributes: ['price_snapshot'] } },
];

const getPackageById = async (id) => {
  const pkg = await RoomPackage.findByPk(id, { include: packageInclude });
  if (!pkg) throw new NotFoundError('Package', id);
  return pkg;
};

// Resolve incentive amenities and compute the price snapshots + total.
const resolveIncentives = async (room, incentiveIds = []) => {
  const base = num(room.base_price);
  if (!incentiveIds.length) return { base, total: base, links: [] };

  const amenities = await Amenity.findAll({ where: { id: { [Op.in]: incentiveIds }, is_active: true } });
  if (amenities.length !== incentiveIds.length) {
    throw new ValidationError('One or more incentives are invalid or inactive', 'incentive_ids');
  }
  const links = amenities.map((a) => ({ amenity_id: a.id, price_snapshot: num(a.price) }));
  const total = links.reduce((sum, l) => sum + l.price_snapshot, base);
  return { base, total, links };
};

const createPackage = async (data, createdBy) => {
  const room = await Room.findByPk(data.room_id);
  if (!room) throw new NotFoundError('Room', data.room_id);

  const { base, total, links } = await resolveIncentives(room, data.incentive_ids || []);

  const pkg = await RoomPackage.create({
    name: data.name,
    room_id: room.id,
    description: data.description,
    base_price_snapshot: base,
    total_price: total,
    is_published: data.is_published === true,
    created_by: createdBy || null,
  });

  if (links.length) {
    await PackageIncentive.bulkCreate(links.map((l) => ({ ...l, package_id: pkg.id })));
  }
  return getPackageById(pkg.id);
};

const listPackages = async ({ page = 1, limit = 20, isPublished, search, sortBy = 'created_at', order = 'DESC' } = {}) => {
  const offset = (parseInt(page) - 1) * parseInt(limit);
  const where = {};
  if (isPublished !== undefined) where.is_published = isPublished === 'true' || isPublished === true;
  if (search) where.name = { [Op.iLike]: `%${search}%` };

  const { count, rows } = await RoomPackage.findAndCountAll({
    where,
    include: packageInclude,
    limit: parseInt(limit),
    offset,
    order: [[sortBy, (order || 'DESC').toUpperCase()]],
    distinct: true,
  });

  return {
    packages: rows,
    pagination: {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(count / parseInt(limit)),
    },
  };
};

const updatePackage = async (id, data) => {
  const pkg = await RoomPackage.findByPk(id);
  if (!pkg) throw new NotFoundError('Package', id);

  const room = await Room.findByPk(data.room_id || pkg.room_id);
  if (!room) throw new NotFoundError('Room', data.room_id || pkg.room_id);

  const fields = {
    name: data.name ?? pkg.name,
    description: data.description ?? pkg.description,
    room_id: room.id,
    is_published: data.is_published ?? pkg.is_published,
  };

  // Recompute total only when the room or incentive set changes.
  if (data.incentive_ids !== undefined || data.room_id) {
    const { base, total, links } = await resolveIncentives(room, data.incentive_ids || []);
    fields.base_price_snapshot = base;
    fields.total_price = total;
    await PackageIncentive.destroy({ where: { package_id: pkg.id } });
    if (links.length) {
      await PackageIncentive.bulkCreate(links.map((l) => ({ ...l, package_id: pkg.id })));
    }
  }

  await pkg.update(fields);
  return getPackageById(pkg.id);
};

const setPublish = async (id, isPublished) => {
  const pkg = await RoomPackage.findByPk(id);
  if (!pkg) throw new NotFoundError('Package', id);
  await pkg.update({ is_published: isPublished === true });
  return getPackageById(pkg.id);
};

const deletePackage = async (id) => {
  const pkg = await RoomPackage.findByPk(id);
  if (!pkg) throw new NotFoundError('Package', id);
  await PackageIncentive.destroy({ where: { package_id: pkg.id } });
  await pkg.destroy();
  return { id };
};

module.exports = {
  createPackage,
  listPackages,
  getPackageById,
  updatePackage,
  setPublish,
  deletePackage,
};
