'use strict';
// Public, unauthenticated, read-only marketing data for the landing & apply pages.
const { Op } = require('sequelize');
const { RoomType, Room, Block, Floor, Amenity, RoomTypeImage, RoomImage } = require('../room/models');
const { Allocation } = require('../allocation/models');
const { decorateRoomType, decorateRoom } = require('../room/utils/pricing');
const { successResponse, errorResponse } = require('../../shared/utils/response');
const logger = require('../../shared/utils/logger');

// GET /public/room-types — room types with pricing, amenities and live availability.
const getPublicRoomTypes = async (req, res) => {
  try {
    const types = await RoomType.findAll({
      where: { is_active: true },
      include: [
        { model: Amenity, as: 'amenities', through: { attributes: [] } },
        { model: RoomTypeImage, as: 'images' },
      ],
      order: [['base_price', 'DESC']],
    });

    const result = await Promise.all(
      types.map(async (t) => {
        const rooms = await Room.findAll({
          where: { room_type_id: t.id, is_active: true },
          attributes: ['status', 'current_occupancy'],
        });

        const total_rooms = rooms.length;
        // A "spot" is a free bed in a room that isn't under maintenance/reserved.
        const available_count = rooms.reduce((sum, r) => {
          if (['maintenance', 'reserved'].includes(r.status)) return sum;
          const free = Math.max(0, t.capacity - (r.current_occupancy || 0));
          return sum + free;
        }, 0);

        const priced = decorateRoomType(t);
        return {
          id: priced.id,
          name: priced.name,
          description: priced.description,
          capacity: priced.capacity,
          bed_type: priced.bed_type,
          size_sqft: priced.size_sqft,
          base_price: priced.base_price,
          amenities: priced.amenities,
          amenities_price: priced.amenities_price,
          total_price: priced.total_price,
          images: priced.images,
          total_rooms,
          available_count,
        };
      })
    );

    return successResponse(res, { roomTypes: result }, 'Room types retrieved');
  } catch (err) {
    logger.error('PUBLIC', 'getPublicRoomTypes failed', err);
    return errorResponse(res, err.message || 'Failed to load room types', 500);
  }
};

// GET /public/overview — headline numbers for the landing page.
const getPublicOverview = async (req, res) => {
  try {
    const [blocks, roomTypes, totalRooms, occupiedRooms, residents] = await Promise.all([
      Block.count({ where: { is_active: true } }),
      RoomType.count({ where: { is_active: true } }),
      Room.count({ where: { is_active: true } }),
      Room.count({ where: { is_active: true, status: 'occupied' } }),
      Allocation.count({ where: { status: { [Op.in]: ['active'] } } }),
    ]);

    const occupancy_rate = totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;

    return successResponse(
      res,
      { residents, blocks, room_types: roomTypes, total_rooms: totalRooms, occupancy_rate },
      'Overview retrieved'
    );
  } catch (err) {
    logger.error('PUBLIC', 'getPublicOverview failed', err);
    return errorResponse(res, err.message || 'Failed to load overview', 500);
  }
};

// Shape a Room (with its includes) into the public browse payload.
const shapeRoom = (room) => {
  const r = decorateRoom(room);
  const cap = r.capacity ?? r.roomType?.capacity ?? 1;
  return {
    id: r.id,
    room_number: r.room_number,
    status: r.status,
    capacity: cap,
    current_occupancy: r.current_occupancy ?? 0,
    base_price: r.base_price,
    total_price: r.total_price,
    amenities: r.effective_amenities ?? [],
    images: r.images ?? [],
    block: r.block ? { id: r.block.id, name: r.block.name } : null,
    floor: r.floor ? { id: r.floor.id, floor_number: r.floor.floor_number } : null,
    roomType: r.roomType ? { id: r.roomType.id, name: r.roomType.name } : null,
    available: r.status === 'available' && (r.current_occupancy ?? 0) < cap,
  };
};

const roomInclude = [
  { model: Block, as: 'block', attributes: ['id', 'name'] },
  { model: Floor, as: 'floor', attributes: ['id', 'floor_number'] },
  { model: RoomType, as: 'roomType', include: [{ model: Amenity, as: 'amenities', through: { attributes: [] } }] },
  { model: Amenity, as: 'amenities', through: { attributes: [] } },
  { model: RoomImage, as: 'images' },
];

// GET /public/rooms — the full bookable inventory (a room is the unit).
const getPublicRooms = async (req, res) => {
  try {
    const rooms = await Room.findAll({
      where: { is_active: true },
      include: roomInclude,
      order: [['room_number', 'ASC']],
    });
    return successResponse(res, { rooms: rooms.map(shapeRoom) }, 'Rooms retrieved');
  } catch (err) {
    logger.error('PUBLIC', 'getPublicRooms failed', err);
    return errorResponse(res, err.message || 'Failed to load rooms', 500);
  }
};

// GET /public/rooms/:id — a single room for the apply page.
const getPublicRoomById = async (req, res) => {
  try {
    const room = await Room.findOne({ where: { id: req.params.id, is_active: true }, include: roomInclude });
    if (!room) return errorResponse(res, 'Room not found', 404);
    return successResponse(res, { room: shapeRoom(room) }, 'Room retrieved');
  } catch (err) {
    logger.error('PUBLIC', 'getPublicRoomById failed', err);
    return errorResponse(res, err.message || 'Failed to load room', 500);
  }
};

module.exports = { getPublicRoomTypes, getPublicOverview, getPublicRooms, getPublicRoomById };
