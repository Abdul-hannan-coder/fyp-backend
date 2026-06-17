'use strict';

// Import local room models
const { Block, Floor, RoomType, Room, RoomImage, RoomInspectionLog, Amenity, RoomTypeImage } = require('../models');
const NotFoundError = require('../../../shared/errors/NotFoundError');
const DuplicateError = require('../../../shared/errors/DuplicateError');
const ValidationError = require('../../../shared/errors/ValidationError');
const ROOM_CONSTANTS = require('../constants/room.constants');
const { decorateRoomType, decorateRoom } = require('../utils/pricing');
const { Op } = require('sequelize');

// Reusable includes for priced amenities (hide the join-table rows).
const amenityInclude = { model: Amenity, as: 'amenities', through: { attributes: [] } };
const typeImageInclude = { model: RoomTypeImage, as: 'images' };
// A room's roomType, with its default amenities loaded for price inheritance.
const roomTypeWithAmenities = { model: RoomType, as: 'roomType', include: [amenityInclude] };

const createBlock = async (blockData) => {
  const existing = await Block.findOne({ where: { name: blockData.name } });
  if (existing) throw new DuplicateError('Block', 'name', blockData.name);

  return Block.create(blockData);
};

const getAllBlocks = async (page, limit, search, isActive, sortBy, order) => {
  const offset = (parseInt(page) - 1) * parseInt(limit);
  const where = {};

  if (isActive !== undefined) where.is_active = isActive === 'true';
  if (search) where.name = { [Op.iLike]: `%${search}%` };

  const { count, rows: blocks } = await Block.findAndCountAll({
    where,
    include: [{
      model: Floor,
      as: 'floors',
      attributes: ['id', 'floor_number', 'total_rooms', 'is_active'],
    }],
    limit: parseInt(limit),
    offset,
    order: [[sortBy || 'created_at', (order || 'DESC').toUpperCase()]],
    distinct: true,
  });

  return {
    blocks,
    pagination: {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(count / parseInt(limit)),
    },
  };
};

const getBlockById = async (blockId) => {
  const block = await Block.findByPk(blockId, {
    include: [{
      model: Floor,
      as: 'floors',
      include: [{
        model: Room,
        as: 'rooms',
        include: [{ model: RoomType, as: 'roomType', attributes: ['id', 'name', 'capacity'] }],
      }],
    }],
  });

  if (!block) throw new NotFoundError('Block', blockId);
  return block;
};

const updateBlock = async (blockId, updateData) => {
  const block = await Block.findByPk(blockId);
  if (!block) throw new NotFoundError('Block', blockId);

  if (updateData.name && updateData.name !== block.name) {
    const existing = await Block.findOne({ where: { name: updateData.name } });
    if (existing) throw new DuplicateError('Block', 'name', updateData.name);
  }

  await block.update(updateData);
  return block;
};

const deleteBlock = async (blockId) => {
  const block = await Block.findByPk(blockId);
  if (!block) throw new NotFoundError('Block', blockId);

  await block.destroy();
  return block;
};

const createFloor = async (floorData) => {
  const block = await Block.findByPk(floorData.block_id);
  if (!block) throw new NotFoundError('Block', floorData.block_id);

  const existing = await Floor.findOne({
    where: { block_id: floorData.block_id, floor_number: floorData.floor_number },
  });
  if (existing) {
    throw new DuplicateError('Floor', 'floor_number', `${floorData.floor_number} in Block ${block.name}`);
  }

  return Floor.create(floorData);
};

const getAllFloors = async (page, limit, blockId, search, isActive, sortBy, order) => {
  const offset = (parseInt(page) - 1) * parseInt(limit);
  const where = {};

  if (blockId) where.block_id = blockId;
  if (isActive !== undefined) where.is_active = isActive === 'true';
  if (search) where.description = { [Op.iLike]: `%${search}%` };

  const { count, rows: floors } = await Floor.findAndCountAll({
    where,
    include: [{
      model: Block,
      as: 'block',
      attributes: ['id', 'name'],
    }],
    limit: parseInt(limit),
    offset,
    order: [[sortBy || 'floor_number', (order || 'ASC').toUpperCase()]],
    distinct: true,
  });

  return {
    floors,
    pagination: {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(count / parseInt(limit)),
    },
  };
};

const getFloorById = async (floorId) => {
  const floor = await Floor.findByPk(floorId, {
    include: [
      { model: Block, as: 'block', attributes: ['id', 'name'] },
      {
        model: Room,
        as: 'rooms',
        include: [{ model: RoomType, as: 'roomType', attributes: ['id', 'name', 'capacity'] }],
      },
    ],
  });

  if (!floor) throw new NotFoundError('Floor', floorId);
  return floor;
};

const updateFloor = async (floorId, updateData) => {
  const floor = await Floor.findByPk(floorId);
  if (!floor) throw new NotFoundError('Floor', floorId);

  await floor.update(updateData);
  return floor;
};

const deleteFloor = async (floorId) => {
  const floor = await Floor.findByPk(floorId);
  if (!floor) throw new NotFoundError('Floor', floorId);

  await floor.destroy();
  return floor;
};

const createRoomType = async (typeData) => {
  const existing = await RoomType.findOne({ where: { name: typeData.name } });
  if (existing) throw new DuplicateError('Room Type', 'name', typeData.name);

  const roomType = await RoomType.create({
    name: typeData.name,
    description: typeData.description,
    capacity: typeData.capacity,
    base_price: typeData.base_price,
    bed_type: typeData.bed_type,
    size_sqft: typeData.size_sqft,
    is_active: typeData.is_active !== false,
  });

  if (Array.isArray(typeData.amenity_ids)) {
    await roomType.setAmenities(typeData.amenity_ids);
  }

  return getRoomTypeById(roomType.id);
};

const getAllRoomTypes = async (page, limit, isActive, search, sortBy, order) => {
  const offset = (parseInt(page) - 1) * parseInt(limit);
  const where = {};

  if (isActive !== undefined) where.is_active = isActive === 'true';
  if (search) where.name = { [Op.iLike]: `%${search}%` };

  const { count, rows: types } = await RoomType.findAndCountAll({
    where,
    include: [amenityInclude, typeImageInclude],
    limit: parseInt(limit),
    offset,
    order: [[sortBy || 'created_at', (order || 'DESC').toUpperCase()]],
    distinct: true,
  });

  return {
    types: types.map(decorateRoomType),
    pagination: {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(count / parseInt(limit)),
    },
  };
};

const getRoomTypeById = async (typeId) => {
  const type = await RoomType.findByPk(typeId, { include: [amenityInclude, typeImageInclude] });
  if (!type) throw new NotFoundError('Room Type', typeId);
  return decorateRoomType(type);
};

const updateRoomType = async (typeId, updateData) => {
  const type = await RoomType.findByPk(typeId);
  if (!type) throw new NotFoundError('Room Type', typeId);

  if (updateData.name && updateData.name !== type.name) {
    const existing = await RoomType.findOne({ where: { name: updateData.name } });
    if (existing) throw new DuplicateError('Room Type', 'name', updateData.name);
  }

  const { amenity_ids, ...fields } = updateData;
  await type.update(fields);
  if (Array.isArray(amenity_ids)) {
    await type.setAmenities(amenity_ids);
  }

  return getRoomTypeById(typeId);
};

const deleteRoomType = async (typeId) => {
  const type = await RoomType.findByPk(typeId);
  if (!type) throw new NotFoundError('Room Type', typeId);

  await type.destroy();
  return type;
};

const createRoom = async (roomData) => {
  // spec 002 flatten: rooms own capacity + base_price; floor/room_type are optional
  // legacy links, validated only when supplied. block is an optional location label.
  if (roomData.block_id) {
    const block = await Block.findByPk(roomData.block_id);
    if (!block) throw new NotFoundError('Block', roomData.block_id);
  }
  if (roomData.floor_id) {
    const floor = await Floor.findByPk(roomData.floor_id);
    if (!floor) throw new NotFoundError('Floor', roomData.floor_id);
  }
  if (roomData.room_type_id) {
    const roomType = await RoomType.findByPk(roomData.room_type_id);
    if (!roomType) throw new NotFoundError('Room Type', roomData.room_type_id);
  }

  const existing = await Room.findOne({ where: { room_number: roomData.room_number } });
  if (existing) throw new DuplicateError('Room', 'room_number', roomData.room_number);

  const { amenity_ids, ...fields } = roomData;
  // A room with its own amenity_ids overrides the type defaults.
  const hasCustom = Array.isArray(amenity_ids);
  const room = await Room.create({ ...fields, has_custom_amenities: hasCustom });
  if (hasCustom) await room.setAmenities(amenity_ids);

  // Auto-publish a bookable package for this room so it shows on the public
  // browse page and can be reserved. Incentives = the room's effective amenities
  // (its own override, else the room type's defaults). Best-effort: a failure
  // here must not fail room creation.
  try {
    let incentiveIds = [];
    if (hasCustom) {
      incentiveIds = amenity_ids;
    } else if (room.room_type_id) {
      const rt = await RoomType.findByPk(room.room_type_id, { include: [amenityInclude] });
      incentiveIds = (rt?.amenities || []).map((a) => a.id);
    }
    const packageService = require('./package.service');
    await packageService.createPackage(
      {
        name: `Room ${room.room_number}`.slice(0, 120),
        room_id: room.id,
        description: 'On-campus room — all-inclusive monthly package.',
        incentive_ids: incentiveIds,
        is_published: true,
      },
      fields.created_by || null,
    );
  } catch (err) {
    const logger = require('../../../shared/utils/logger');
    logger.warn('ROOM_SERVICE', 'Auto-package creation failed for room', { room_id: room.id, error: err.message });
  }

  return getRoomById(room.id);
};

const getAllRooms = async (page, limit, filters, sortBy, order) => {
  const offset = (parseInt(page) - 1) * parseInt(limit);
  const where = {};

  if (filters.block_id) where.block_id = filters.block_id;
  if (filters.floor_id) where.floor_id = filters.floor_id;
  if (filters.room_type_id) where.room_type_id = filters.room_type_id;
  if (filters.status) where.status = filters.status;
  if (filters.is_active !== undefined) where.is_active = filters.is_active === 'true';
  if (filters.search) where.room_number = { [Op.iLike]: `%${filters.search}%` };

  const { count, rows: rooms } = await Room.findAndCountAll({
    where,
    include: [
      { model: Block, as: 'block', attributes: ['id', 'name'] },
      { model: Floor, as: 'floor', attributes: ['id', 'floor_number'] },
      roomTypeWithAmenities,
      amenityInclude,
      { model: RoomImage, as: 'images' },
    ],
    limit: parseInt(limit),
    offset,
    order: [[sortBy || 'room_number', (order || 'ASC').toUpperCase()]],
    distinct: true,
  });

  return {
    rooms: rooms.map(decorateRoom),
    pagination: {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(count / parseInt(limit)),
    },
  };
};

const getRoomById = async (roomId) => {
  const room = await Room.findByPk(roomId, {
    include: [
      { model: Block, as: 'block', attributes: ['id', 'name'] },
      { model: Floor, as: 'floor' },
      roomTypeWithAmenities,
      amenityInclude,
      { model: RoomImage, as: 'images' },
      { model: RoomInspectionLog, as: 'inspections' },
    ],
  });

  if (!room) throw new NotFoundError('Room', roomId);
  return decorateRoom(room);
};

const updateRoom = async (roomId, updateData) => {
  const room = await Room.findByPk(roomId);
  if (!room) throw new NotFoundError('Room', roomId);

  if (updateData.room_number && updateData.room_number !== room.room_number) {
    const existing = await Room.findOne({ where: { room_number: updateData.room_number } });
    if (existing) throw new DuplicateError('Room', 'room_number', updateData.room_number);
  }

  const { amenity_ids, ...fields } = updateData;
  await room.update(fields);

  // amenity_ids === [] (or array) → custom override; amenity_ids === null → reset to type defaults.
  if (Array.isArray(amenity_ids)) {
    await room.setAmenities(amenity_ids);
    await room.update({ has_custom_amenities: true });
  } else if (amenity_ids === null) {
    await room.setAmenities([]);
    await room.update({ has_custom_amenities: false });
  }

  return getRoomById(roomId);
};

const updateRoomStatus = async (roomId, status) => {
  if (!ROOM_CONSTANTS.VALID_ROOM_STATUSES.includes(status)) {
    throw new ValidationError(`Invalid status. Must be one of: ${ROOM_CONSTANTS.VALID_ROOM_STATUSES.join(', ')}`);
  }

  const room = await Room.findByPk(roomId);
  if (!room) throw new NotFoundError('Room', roomId);

  await room.update({ status });
  return room;
};

const deleteRoom = async (roomId) => {
  const room = await Room.findByPk(roomId);
  if (!room) throw new NotFoundError('Room', roomId);

  await room.destroy();
  return room;
};

const createRoomInspection = async (inspectionData) => {
  const room = await Room.findByPk(inspectionData.room_id);
  if (!room) throw new NotFoundError('Room', inspectionData.room_id);

  return RoomInspectionLog.create(inspectionData);
};

const getRoomInspections = async (roomId, page, limit, sortBy, order) => {
  const room = await Room.findByPk(roomId);
  if (!room) throw new NotFoundError('Room', roomId);

  const offset = (parseInt(page) - 1) * parseInt(limit);

  const { count, rows: inspections } = await RoomInspectionLog.findAndCountAll({
    where: { room_id: roomId },
    limit: parseInt(limit),
    offset,
    order: [[sortBy || 'created_at', (order || 'DESC').toUpperCase()]],
    distinct: true,
  });

  return {
    inspections,
    pagination: {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(count / parseInt(limit)),
    },
  };
};

module.exports = {
  createBlock,
  getAllBlocks,
  getBlockById,
  updateBlock,
  deleteBlock,
  createFloor,
  getAllFloors,
  getFloorById,
  updateFloor,
  deleteFloor,
  createRoomType,
  getAllRoomTypes,
  getRoomTypeById,
  updateRoomType,
  deleteRoomType,
  createRoom,
  getAllRooms,
  getRoomById,
  updateRoom,
  updateRoomStatus,
  deleteRoom,
  createRoomInspection,
  getRoomInspections,
};
