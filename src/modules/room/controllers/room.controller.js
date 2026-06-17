'use strict';
// Import local room models
const { Block, Floor, RoomType, Room, RoomImage, RoomInspectionLog, Amenity, RoomTypeImage } = require('../models');
// Import related models from auth module
const { User } = require('../../auth/models');
const { decorateRoom, decorateRoomType } = require('../utils/pricing');
const { successResponse, errorResponse } = require('../../../shared/utils/response');

// Reusable amenity includes (hide join-table rows).
const amenityInclude = { model: Amenity, as: 'amenities', through: { attributes: [] } };
const typeImageInclude = { model: RoomTypeImage, as: 'images' };
const { cloudinary, deleteFromCloudinary } = require('../../../config/cloudinary');
const { Op } = require('sequelize');
const { sequelize } = require('../../../config/database');
const streamifier = require('streamifier');

const parseAmenitiesFilter = (value) => {
  if (!value) return [];

  const rawValues = Array.isArray(value) ? value : String(value).split(',');
  return rawValues
    .flatMap((item) => String(item).split(','))
    .map((item) => item.trim())
    .filter(Boolean);
};

const buildAmenitiesFilter = (amenityKeys) => {
  return amenityKeys.reduce((acc, key) => {
    acc[key] = true;
    return acc;
  }, {});
};

const uploadRoomImageToCloudinary = (file, roomId) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: `hostel-management/rooms/${roomId}`,
        resource_type: 'image',
        transformation: [
          { width: 1400, height: 1000, crop: 'limit' },
          { quality: 'auto:good' },
          { fetch_format: 'auto' },
        ],
      },
      (error, result) => {
        if (error) reject(error);
        else resolve(result);
      }
    );

    streamifier.createReadStream(file.buffer).pipe(uploadStream);
  });
};

// ═══════════════════════════════════════════════════════════════════════════════
// BLOCK CONTROLLERS
// ═══════════════════════════════════════════════════════════════════════════════

const createBlock = async (req, res) => {
  try {
    const { name, description, total_floors, gender, location } = req.body;

    const existing = await Block.findOne({ where: { name } });
    if (existing) {
      return errorResponse(res, 'Block with this name already exists', 400);
    }

    const block = await Block.create({ name, description, total_floors, gender, location });

    return successResponse(res, { block }, 'Block created successfully', 201);
  } catch (error) {
    console.error('[Room] Create block error:', error);
    return errorResponse(res, error.message || 'Failed to create block', 500);
  }
};

const getAllBlocks = async (req, res) => {
  try {
    const { page = 1, limit = 10, is_active, search, sortBy = 'created_at', order = 'DESC' } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const where = {};
    if (is_active !== undefined) where.is_active = is_active === 'true';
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
      order: [[sortBy, order.toUpperCase()]],
      distinct: true,
    });

    return successResponse(res, {
      blocks,
      pagination: {
        total: count,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(count / parseInt(limit)),
      },
    }, 'Blocks retrieved successfully');
  } catch (error) {
    console.error('[Room] Get all blocks error:', error);
    return errorResponse(res, error.message || 'Failed to retrieve blocks', 500);
  }
};

const getBlockById = async (req, res) => {
  try {
    const block = await Block.findByPk(req.params.id, {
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

    if (!block) return errorResponse(res, 'Block not found', 404);

    return successResponse(res, { block }, 'Block retrieved successfully');
  } catch (error) {
    console.error('[Room] Get block by ID error:', error);
    return errorResponse(res, error.message || 'Failed to retrieve block', 500);
  }
};

const updateBlock = async (req, res) => {
  try {
    const block = await Block.findByPk(req.params.id);
    if (!block) return errorResponse(res, 'Block not found', 404);

    // Check name uniqueness if name is being changed
    if (req.body.name && req.body.name !== block.name) {
      const existing = await Block.findOne({ where: { name: req.body.name } });
      if (existing) return errorResponse(res, 'Block with this name already exists', 400);
    }

    await block.update(req.body);
    return successResponse(res, { block }, 'Block updated successfully');
  } catch (error) {
    console.error('[Room] Update block error:', error);
    return errorResponse(res, error.message || 'Failed to update block', 500);
  }
};

const deleteBlock = async (req, res) => {
  try {
    const block = await Block.findByPk(req.params.id, {
      include: [{ model: Floor, as: 'floors' }],
    });
    if (!block) return errorResponse(res, 'Block not found', 404);

    // Admin force-delete: remove every room in this block (rooms cascade-clean
    // their allocations/images), then the floors cascade with the block.
    const floors = await Floor.findAll({ where: { block_id: block.id }, attributes: ['id'] });
    const floorIds = floors.map((f) => f.id);
    await Room.destroy({ where: { block_id: block.id } });
    if (floorIds.length) await Room.destroy({ where: { floor_id: floorIds } });

    await block.destroy();
    return successResponse(res, null, 'Block deleted successfully');
  } catch (error) {
    console.error('[Room] Delete block error:', error);
    return errorResponse(res, error.message || 'Failed to delete block', 500);
  }
};


// ═══════════════════════════════════════════════════════════════════════════════
// FLOOR CONTROLLERS
// ═══════════════════════════════════════════════════════════════════════════════

const createFloor = async (req, res) => {
  try {
    const { block_id, floor_number, description, total_rooms } = req.body;

    const block = await Block.findByPk(block_id);
    if (!block) return errorResponse(res, 'Block not found', 404);

    // Check if floor number already exists in this block
    const existing = await Floor.findOne({ where: { block_id, floor_number } });
    if (existing) {
      return errorResponse(res, `Floor ${floor_number} already exists in this block`, 400);
    }

    // Validate floor_number doesn't exceed block's total_floors
    if (floor_number > block.total_floors) {
      return errorResponse(res, `Floor number cannot exceed block's total floors (${block.total_floors})`, 400);
    }

    const floor = await Floor.create({ block_id, floor_number, description, total_rooms: total_rooms || 0 });

    const floorWithBlock = await Floor.findByPk(floor.id, {
      include: [{ model: Block, as: 'block', attributes: ['id', 'name'] }],
    });

    return successResponse(res, { floor: floorWithBlock }, 'Floor created successfully', 201);
  } catch (error) {
    console.error('[Room] Create floor error:', error);
    return errorResponse(res, error.message || 'Failed to create floor', 500);
  }
};

const getAllFloors = async (req, res) => {
  try {
    const { page = 1, limit = 20, block_id, is_active, sortBy = 'floor_number', order = 'ASC' } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const where = {};
    if (block_id) where.block_id = block_id;
    if (is_active !== undefined) where.is_active = is_active === 'true';

    const { count, rows: floors } = await Floor.findAndCountAll({
      where,
      include: [
        { model: Block, as: 'block', attributes: ['id', 'name'] },
        { model: Room, as: 'rooms', attributes: ['id', 'room_number', 'status'] },
      ],
      limit: parseInt(limit),
      offset,
      order: [[sortBy, order.toUpperCase()]],
      distinct: true,
    });

    return successResponse(res, {
      floors,
      pagination: {
        total: count,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(count / parseInt(limit)),
      },
    }, 'Floors retrieved successfully');
  } catch (error) {
    console.error('[Room] Get all floors error:', error);
    return errorResponse(res, error.message || 'Failed to retrieve floors', 500);
  }
};

const getFloorById = async (req, res) => {
  try {
    const floor = await Floor.findByPk(req.params.id, {
      include: [
        { model: Block, as: 'block', attributes: ['id', 'name'] },
        {
          model: Room,
          as: 'rooms',
          include: [{ model: RoomType, as: 'roomType', attributes: ['id', 'name', 'capacity'] }],
        },
      ],
    });

    if (!floor) return errorResponse(res, 'Floor not found', 404);

    return successResponse(res, { floor }, 'Floor retrieved successfully');
  } catch (error) {
    console.error('[Room] Get floor by ID error:', error);
    return errorResponse(res, error.message || 'Failed to retrieve floor', 500);
  }
};

const updateFloor = async (req, res) => {
  try {
    const floor = await Floor.findByPk(req.params.id);
    if (!floor) return errorResponse(res, 'Floor not found', 404);

    // Check uniqueness if floor_number is being changed
    if (req.body.floor_number !== undefined && req.body.floor_number !== floor.floor_number) {
      const existing = await Floor.findOne({
        where: { block_id: floor.block_id, floor_number: req.body.floor_number },
      });
      if (existing) return errorResponse(res, 'Floor number already exists in this block', 400);
    }

    await floor.update(req.body);

    const updatedFloor = await Floor.findByPk(floor.id, {
      include: [{ model: Block, as: 'block', attributes: ['id', 'name'] }],
    });

    return successResponse(res, { floor: updatedFloor }, 'Floor updated successfully');
  } catch (error) {
    console.error('[Room] Update floor error:', error);
    return errorResponse(res, error.message || 'Failed to update floor', 500);
  }
};

const deleteFloor = async (req, res) => {
  try {
    const floor = await Floor.findByPk(req.params.id);
    if (!floor) return errorResponse(res, 'Floor not found', 404);

    // Admin force-delete: remove the floor's rooms (cascade-clean allocations/images).
    await Room.destroy({ where: { floor_id: floor.id } });

    await floor.destroy();
    return successResponse(res, null, 'Floor deleted successfully');
  } catch (error) {
    console.error('[Room] Delete floor error:', error);
    return errorResponse(res, error.message || 'Failed to delete floor', 500);
  }
};


// ═══════════════════════════════════════════════════════════════════════════════
// ROOM TYPE CONTROLLERS
// ═══════════════════════════════════════════════════════════════════════════════

const createRoomType = async (req, res) => {
  try {
    const { name, description, capacity, base_price, bed_type, size_sqft, amenity_ids } = req.body;

    const existing = await RoomType.findOne({ where: { name } });
    if (existing) return errorResponse(res, 'Room type with this name already exists', 400);

    const roomType = await RoomType.create({ name, description, capacity, base_price, bed_type, size_sqft });
    if (Array.isArray(amenity_ids)) await roomType.setAmenities(amenity_ids);

    const full = await RoomType.findByPk(roomType.id, { include: [amenityInclude, typeImageInclude] });
    return successResponse(res, { roomType: decorateRoomType(full) }, 'Room type created successfully', 201);
  } catch (error) {
    console.error('[Room] Create room type error:', error);
    return errorResponse(res, error.message || 'Failed to create room type', 500);
  }
};

const getAllRoomTypes = async (req, res) => {
  try {
    const { is_active, sortBy = 'name', order = 'ASC' } = req.query;

    const where = {};
    if (is_active !== undefined) where.is_active = is_active === 'true';

    const roomTypes = await RoomType.findAll({
      where,
      include: [amenityInclude, typeImageInclude],
      order: [[sortBy, order.toUpperCase()]],
    });

    return successResponse(res, { roomTypes: roomTypes.map(decorateRoomType) }, 'Room types retrieved successfully');
  } catch (error) {
    console.error('[Room] Get all room types error:', error);
    return errorResponse(res, error.message || 'Failed to retrieve room types', 500);
  }
};

const getRoomTypeById = async (req, res) => {
  try {
    const roomType = await RoomType.findByPk(req.params.id, {
      include: [
        amenityInclude,
        typeImageInclude,
        { model: Room, as: 'rooms', attributes: ['id', 'room_number', 'status', 'current_occupancy'] },
      ],
    });

    if (!roomType) return errorResponse(res, 'Room type not found', 404);

    return successResponse(res, { roomType: decorateRoomType(roomType) }, 'Room type retrieved successfully');
  } catch (error) {
    console.error('[Room] Get room type by ID error:', error);
    return errorResponse(res, error.message || 'Failed to retrieve room type', 500);
  }
};

const updateRoomType = async (req, res) => {
  try {
    const roomType = await RoomType.findByPk(req.params.id);
    if (!roomType) return errorResponse(res, 'Room type not found', 404);

    if (req.body.name && req.body.name !== roomType.name) {
      const existing = await RoomType.findOne({ where: { name: req.body.name } });
      if (existing) return errorResponse(res, 'Room type with this name already exists', 400);
    }

    const { amenity_ids, ...fields } = req.body;
    await roomType.update(fields);
    if (Array.isArray(amenity_ids)) await roomType.setAmenities(amenity_ids);

    const full = await RoomType.findByPk(roomType.id, { include: [amenityInclude, typeImageInclude] });
    return successResponse(res, { roomType: decorateRoomType(full) }, 'Room type updated successfully');
  } catch (error) {
    console.error('[Room] Update room type error:', error);
    return errorResponse(res, error.message || 'Failed to update room type', 500);
  }
};

const deleteRoomType = async (req, res) => {
  try {
    const roomType = await RoomType.findByPk(req.params.id);
    if (!roomType) return errorResponse(res, 'Room type not found', 404);

    // Admin force-delete: remove every room of this type automatically (rooms
    // cascade-clean their allocations/images); the type's images cascade too.
    await Room.destroy({ where: { room_type_id: roomType.id } });

    await roomType.destroy();
    return successResponse(res, null, 'Room type deleted successfully');
  } catch (error) {
    console.error('[Room] Delete room type error:', error);
    return errorResponse(res, error.message || 'Failed to delete room type', 500);
  }
};


// ═══════════════════════════════════════════════════════════════════════════════
// ROOM CONTROLLERS
// ═══════════════════════════════════════════════════════════════════════════════

const createRoom = async (req, res) => {
  try {
    // spec 002 flatten: rooms own capacity + base_price + (optional) block.
    // floor_id / room_type_id are optional legacy links.
    const { room_number, capacity, base_price, block_id, floor_id, room_type_id, status, notes, amenity_ids } = req.body;

    if (block_id) {
      const block = await Block.findByPk(block_id);
      if (!block) return errorResponse(res, 'Block not found', 404);
    }
    if (floor_id) {
      const floor = await Floor.findByPk(floor_id);
      if (!floor) return errorResponse(res, 'Floor not found', 404);
    }
    if (room_type_id) {
      const roomType = await RoomType.findByPk(room_type_id);
      if (!roomType) return errorResponse(res, 'Room type not found', 404);
    }

    // Check room_number uniqueness
    const existing = await Room.findOne({ where: { room_number } });
    if (existing) return errorResponse(res, 'Room number already exists', 400);

    const hasCustom = Array.isArray(amenity_ids);
    const room = await Room.create({
      room_number,
      capacity,
      base_price,
      block_id: block_id || null,
      floor_id: floor_id || null,
      room_type_id: room_type_id || null,
      status: status || 'available',
      notes,
      has_custom_amenities: hasCustom,
    });
    if (hasCustom) await room.setAmenities(amenity_ids);

    const roomWithDetails = await Room.findByPk(room.id, {
      include: [
        { model: Block, as: 'block', attributes: ['id', 'name'] },
        { model: Floor, as: 'floor', required: false, include: [{ model: Block, as: 'block', attributes: ['id', 'name'] }] },
        { model: RoomType, as: 'roomType', required: false, include: [amenityInclude] },
        amenityInclude,
        { model: RoomImage, as: 'images' },
      ],
    });

    return successResponse(res, { room: decorateRoom(roomWithDetails) }, 'Room created successfully', 201);
  } catch (error) {
    console.error('[Room] Create room error:', error);
    return errorResponse(res, error.message || 'Failed to create room', 500);
  }
};

const getAllRooms = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      block_id,
      floor_id,
      room_type_id,
      status,
      is_active,
      amenities,
      amenity,
      search,
      sortBy = 'room_number',
      order = 'ASC',
    } = req.query;

    const offset = (parseInt(page) - 1) * parseInt(limit);
    const where = {};

    // spec 002 flatten: block_id lives on the room now (was via floor join)
    if (block_id) where.block_id = block_id;
    if (floor_id) where.floor_id = floor_id;
    if (room_type_id) where.room_type_id = room_type_id;
    if (status) where.status = status;
    if (is_active !== undefined) where.is_active = is_active === 'true';
    if (search) where.room_number = { [Op.iLike]: `%${search}%` };

    const { count, rows: rooms } = await Room.findAndCountAll({
      where,
      include: [
        { model: Block, as: 'block', attributes: ['id', 'name'] },
        {
          model: Floor,
          as: 'floor',
          required: false,
          include: [{ model: Block, as: 'block', attributes: ['id', 'name'] }],
        },
        {
          model: RoomType,
          as: 'roomType',
          required: false,
          attributes: ['id', 'name', 'capacity', 'base_price'],
          include: [amenityInclude],
        },
        amenityInclude,
        {
          model: RoomImage,
          as: 'images',
          where: { is_primary: true },
          required: false,
          separate: true,
          limit: 1,
          attributes: ['id', 'image_url', 'caption', 'is_primary', 'sort_order', 'uploaded_at'],
          order: [['sort_order', 'ASC'], ['uploaded_at', 'DESC']],
        },
      ],
      limit: parseInt(limit),
      offset,
      order: [[sortBy, order.toUpperCase()]],
      distinct: true,
    });

    return successResponse(res, {
      rooms: rooms.map(decorateRoom),
      pagination: {
        total: count,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(count / parseInt(limit)),
      },
    }, 'Rooms retrieved successfully');
  } catch (error) {
    console.error('[Room] Get all rooms error:', error);
    return errorResponse(res, error.message || 'Failed to retrieve rooms', 500);
  }
};

const getRoomById = async (req, res) => {
  try {
    const room = await Room.findByPk(req.params.id, {
      include: [
        { model: Block, as: 'block', attributes: ['id', 'name'] },
        {
          model: Floor,
          as: 'floor',
          required: false,
          include: [{ model: Block, as: 'block' }],
        },
        { model: RoomType, as: 'roomType', required: false, include: [amenityInclude] },
        amenityInclude,
        {
          model: RoomImage,
          as: 'images',
          separate: true,
          order: [['is_primary', 'DESC'], ['sort_order', 'ASC'], ['uploaded_at', 'DESC']],
        },
        {
          model: RoomInspectionLog,
          as: 'inspectionLogs',
          separate: true,
          limit: 5,
          order: [['inspected_at', 'DESC']],
          include: [{ model: User, as: 'inspector', attributes: ['id', 'full_name', 'email'] }],
        },
      ],
    });

    if (!room) return errorResponse(res, 'Room not found', 404);

    return successResponse(res, { room: decorateRoom(room) }, 'Room retrieved successfully');
  } catch (error) {
    console.error('[Room] Get room by ID error:', error);
    return errorResponse(res, error.message || 'Failed to retrieve room', 500);
  }
};

const updateRoom = async (req, res) => {
  try {
    const room = await Room.findByPk(req.params.id);
    if (!room) return errorResponse(res, 'Room not found', 404);

    // Check room_number uniqueness if changing
    if (req.body.room_number && req.body.room_number !== room.room_number) {
      const existing = await Room.findOne({ where: { room_number: req.body.room_number } });
      if (existing) return errorResponse(res, 'Room number already exists', 400);
    }

    // Validate block / floor / room type if changing (all optional under flatten)
    if (req.body.block_id) {
      const block = await Block.findByPk(req.body.block_id);
      if (!block) return errorResponse(res, 'Block not found', 404);
    }
    if (req.body.floor_id) {
      const floor = await Floor.findByPk(req.body.floor_id);
      if (!floor) return errorResponse(res, 'Floor not found', 404);
    }
    if (req.body.room_type_id) {
      const roomType = await RoomType.findByPk(req.body.room_type_id);
      if (!roomType) return errorResponse(res, 'Room type not found', 404);
    }

    const { amenity_ids, ...fields } = req.body;
    await room.update(fields);
    if (Array.isArray(amenity_ids)) {
      await room.setAmenities(amenity_ids);
      await room.update({ has_custom_amenities: true });
    } else if (amenity_ids === null) {
      await room.setAmenities([]);
      await room.update({ has_custom_amenities: false });
    }

    const updatedRoom = await Room.findByPk(room.id, {
      include: [
        { model: Block, as: 'block', attributes: ['id', 'name'] },
        { model: Floor, as: 'floor', required: false, include: [{ model: Block, as: 'block', attributes: ['id', 'name'] }] },
        { model: RoomType, as: 'roomType', required: false, include: [amenityInclude] },
        amenityInclude,
        {
          model: RoomImage,
          as: 'images',
          separate: true,
          order: [['is_primary', 'DESC'], ['sort_order', 'ASC'], ['uploaded_at', 'DESC']],
        },
      ],
    });

    return successResponse(res, { room: decorateRoom(updatedRoom) }, 'Room updated successfully');
  } catch (error) {
    console.error('[Room] Update room error:', error);
    return errorResponse(res, error.message || 'Failed to update room', 500);
  }
};

const deleteRoom = async (req, res) => {
  try {
    const room = await Room.findByPk(req.params.id);
    if (!room) return errorResponse(res, 'Room not found', 404);

    // Admins may delete a room even if it is occupied. Related allocations are
    // removed by the database's ON DELETE CASCADE on allocations.room_id.

    const roomImages = await RoomImage.findAll({ where: { room_id: room.id } });
    for (const image of roomImages) {
      await deleteFromCloudinary(image.public_id).catch((err) =>
        console.warn('[Cloudinary] Failed to delete room image:', err.message)
      );
    }

    await room.destroy();
    return successResponse(res, null, 'Room deleted successfully');
  } catch (error) {
    console.error('[Room] Delete room error:', error);
    return errorResponse(res, error.message || 'Failed to delete room', 500);
  }
};

const updateRoomStatus = async (req, res) => {
  try {
    const room = await Room.findByPk(req.params.id);
    if (!room) return errorResponse(res, 'Room not found', 404);

    const { status } = req.body;
    await room.update({ status });

    return successResponse(res, { room }, 'Room status updated successfully');
  } catch (error) {
    console.error('[Room] Update room status error:', error);
    return errorResponse(res, error.message || 'Failed to update room status', 500);
  }
};

const getRoomImages = async (req, res) => {
  try {
    const room = await Room.findByPk(req.params.id);
    if (!room) return errorResponse(res, 'Room not found', 404);

    const images = await RoomImage.findAll({
      where: { room_id: room.id },
      include: [{ model: User, as: 'uploadedBy', attributes: ['id', 'full_name', 'email'] }],
      order: [['is_primary', 'DESC'], ['sort_order', 'ASC'], ['uploaded_at', 'DESC']],
    });

    return successResponse(res, { images }, 'Room images retrieved successfully');
  } catch (error) {
    console.error('[Room] Get room images error:', error);
    return errorResponse(res, error.message || 'Failed to retrieve room images', 500);
  }
};

const uploadRoomImages = async (req, res) => {
  const uploadedResults = [];

  try {
    const room = await Room.findByPk(req.params.id);
    if (!room) return errorResponse(res, 'Room not found', 404);

    if (!req.files || req.files.length === 0) {
      return errorResponse(res, 'No room images uploaded', 400);
    }

    const existingPrimary = await RoomImage.findOne({
      where: { room_id: room.id, is_primary: true },
    });
    const requestedPrimary = req.body.is_primary === true || req.body.is_primary === 'true';
    const shouldSetFirstPrimary = requestedPrimary || !existingPrimary;
    const startingSortOrder = req.body.sort_order ? parseInt(req.body.sort_order) : 0;

    for (const file of req.files) {
      const uploadResult = await uploadRoomImageToCloudinary(file, room.id);
      uploadedResults.push({
        uploadResult,
        file,
      });
    }

    if (shouldSetFirstPrimary) {
      await RoomImage.update({ is_primary: false }, { where: { room_id: room.id } });
    }

    const images = await RoomImage.bulkCreate(
      uploadedResults.map(({ uploadResult, file }, index) => ({
        room_id: room.id,
        image_url: uploadResult.secure_url,
        public_id: uploadResult.public_id,
        caption: req.body.caption || null,
        is_primary: shouldSetFirstPrimary && index === 0,
        sort_order: startingSortOrder + index,
        file_size: file.size,
        mime_type: file.mimetype,
        uploaded_by: req.user?.id || null,
      })),
      { returning: true }
    );

    return successResponse(res, { images }, 'Room images uploaded successfully', 201);
  } catch (error) {
    for (const { uploadResult } of uploadedResults) {
      if (uploadResult?.public_id) {
        await deleteFromCloudinary(uploadResult.public_id).catch((err) =>
          console.warn('[Cloudinary] Failed to cleanup room image:', err.message)
        );
      }
    }

    console.error('[Room] Upload room images error:', error);
    return errorResponse(res, error.message || 'Failed to upload room images', 500);
  }
};

const setPrimaryRoomImage = async (req, res) => {
  try {
    const { id, imageId } = req.params;

    const image = await RoomImage.findOne({ where: { id: imageId, room_id: id } });
    if (!image) return errorResponse(res, 'Room image not found', 404);

    await RoomImage.update({ is_primary: false }, { where: { room_id: id } });
    await image.update({ is_primary: true });

    return successResponse(res, { image }, 'Primary room image updated successfully');
  } catch (error) {
    console.error('[Room] Set primary room image error:', error);
    return errorResponse(res, error.message || 'Failed to update primary room image', 500);
  }
};

const deleteRoomImage = async (req, res) => {
  try {
    const { id, imageId } = req.params;

    const image = await RoomImage.findOne({ where: { id: imageId, room_id: id } });
    if (!image) return errorResponse(res, 'Room image not found', 404);

    const wasPrimary = image.is_primary;
    await deleteFromCloudinary(image.public_id).catch((err) =>
      console.warn('[Cloudinary] Failed to delete room image:', err.message)
    );
    await image.destroy();

    if (wasPrimary) {
      const nextImage = await RoomImage.findOne({
        where: { room_id: id },
        order: [['sort_order', 'ASC'], ['uploaded_at', 'DESC']],
      });
      if (nextImage) await nextImage.update({ is_primary: true });
    }

    return successResponse(res, null, 'Room image deleted successfully');
  } catch (error) {
    console.error('[Room] Delete room image error:', error);
    return errorResponse(res, error.message || 'Failed to delete room image', 500);
  }
};

const createRoomInspection = async (req, res) => {
  try {
    const room = await Room.findByPk(req.params.id);
    if (!room) return errorResponse(res, 'Room not found', 404);

    const {
      condition_rating,
      inspected_at,
      condition_notes,
      notes,
      maintenance_required,
    } = req.body;
    const inspectionNotes = condition_notes ?? notes ?? null;
    const inspectedAt = inspected_at ? new Date(inspected_at) : new Date();

    const inspection = await RoomInspectionLog.create({
      room_id: room.id,
      inspected_by: req.user?.id || null,
      inspected_at: inspectedAt,
      condition_rating: parseInt(condition_rating),
      condition_notes: inspectionNotes,
      maintenance_required: maintenance_required === true || maintenance_required === 'true',
    });

    await room.update({
      last_inspected_at: inspection.inspected_at,
      condition_rating: inspection.condition_rating,
      condition_notes: inspection.condition_notes,
    });

    const inspectionWithInspector = await RoomInspectionLog.findByPk(inspection.id, {
      include: [{ model: User, as: 'inspector', attributes: ['id', 'full_name', 'email'] }],
    });

    return successResponse(
      res,
      { inspection: inspectionWithInspector },
      'Room inspection logged successfully',
      201
    );
  } catch (error) {
    console.error('[Room] Create room inspection error:', error);
    return errorResponse(res, error.message || 'Failed to log room inspection', 500);
  }
};

const getRoomInspections = async (req, res) => {
  try {
    const room = await Room.findByPk(req.params.id);
    if (!room) return errorResponse(res, 'Room not found', 404);

    const {
      page = 1,
      limit = 20,
      condition_rating,
      maintenance_required,
      sortBy = 'inspected_at',
      order = 'DESC',
    } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const where = { room_id: room.id };

    if (condition_rating) where.condition_rating = parseInt(condition_rating);
    if (maintenance_required !== undefined) {
      where.maintenance_required = maintenance_required === 'true';
    }

    const { count, rows: inspections } = await RoomInspectionLog.findAndCountAll({
      where,
      include: [{ model: User, as: 'inspector', attributes: ['id', 'full_name', 'email'] }],
      limit: parseInt(limit),
      offset,
      order: [[sortBy, order.toUpperCase()]],
    });

    return successResponse(
      res,
      {
        inspections,
        current_condition: {
          last_inspected_at: room.last_inspected_at,
          condition_rating: room.condition_rating,
          condition_notes: room.condition_notes,
        },
        pagination: {
          total: count,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(count / parseInt(limit)),
        },
      },
      'Room inspections retrieved successfully'
    );
  } catch (error) {
    console.error('[Room] Get room inspections error:', error);
    return errorResponse(res, error.message || 'Failed to retrieve room inspections', 500);
  }
};


// ═══════════════════════════════════════════════════════════════════════════════
// DASHBOARD & SPECIAL ENDPOINTS
// ═══════════════════════════════════════════════════════════════════════════════

const getAvailableRooms = async (req, res) => {
  try {
    const { block_id, room_type_id } = req.query;

    // spec 002 flatten: block lives on the room; floor is an optional legacy link.
    const where = { status: 'available', is_active: true };
    if (block_id) where.block_id = block_id;

    const includeOptions = [
      { model: Block, as: 'block', attributes: ['id', 'name'] },
      {
        model: Floor,
        as: 'floor',
        required: false,
        include: [{ model: Block, as: 'block', attributes: ['id', 'name'] }],
      },
      {
        model: RoomType,
        as: 'roomType',
        required: false,
        attributes: ['id', 'name', 'capacity', 'base_price'],
        include: [amenityInclude],
      },
      amenityInclude,
      {
        model: RoomImage,
        as: 'images',
        where: { is_primary: true },
        required: false,
        separate: true,
        limit: 1,
        attributes: ['id', 'image_url', 'caption', 'is_primary', 'sort_order', 'uploaded_at'],
        order: [['sort_order', 'ASC'], ['uploaded_at', 'DESC']],
      },
    ];

    if (room_type_id) where.room_type_id = room_type_id;

    const rooms = await Room.findAll({
      where,
      include: includeOptions,
      order: [['room_number', 'ASC']],
    });

    // Capacity lives on the related RoomType association (roomType.capacity), so it cannot
    // be expressed cleanly as a SQL column comparison against current_occupancy here.
    // Post-filter so only rooms that still have a free bed (current_occupancy < capacity)
    // are returned. This endpoint is not paginated, so post-filtering does not affect paging.
    const availableRooms = rooms.filter((room) => {
      // spec 002 flatten: capacity lives on the room; fall back to legacy room type.
      const capacity = Number(room.capacity) > 0 ? Number(room.capacity) : Number(room.roomType?.capacity);
      return Number.isInteger(capacity) && room.current_occupancy < capacity;
    });

    return successResponse(res, { rooms: availableRooms.map(decorateRoom), total: availableRooms.length }, 'Available rooms retrieved successfully');
  } catch (error) {
    console.error('[Room] Get available rooms error:', error);
    return errorResponse(res, error.message || 'Failed to retrieve available rooms', 500);
  }
};

const getRoomDashboard = async (req, res) => {
  try {
    // Total rooms by status
    const statusCounts = await Room.findAll({
      attributes: [
        'status',
        [sequelize.fn('COUNT', sequelize.col('Room.id')), 'count'],
      ],
      where: { is_active: true },
      group: ['status'],
      raw: true,
    });

    // Total rooms
    const totalRooms = await Room.count({ where: { is_active: true } });

    // Total capacity
    const capacityResult = await Room.findAll({
      attributes: [[sequelize.fn('SUM', sequelize.col('roomType.capacity')), 'total_capacity']],
      include: [{ model: RoomType, as: 'roomType', attributes: [] }],
      where: { is_active: true },
      raw: true,
    });

    // Total current occupancy
    const occupancyResult = await Room.findAll({
      attributes: [[sequelize.fn('SUM', sequelize.col('current_occupancy')), 'total_occupancy']],
      where: { is_active: true },
      raw: true,
    });

    // Rooms per block
    const roomsPerBlock = await Block.findAll({
      attributes: [
        'id',
        'name',
        [sequelize.literal(`(
          SELECT COUNT(r.id) FROM rooms r
          INNER JOIN floors f ON r.floor_id = f.id
          WHERE f.block_id = "Block".id AND r.is_active = true
        )`), 'room_count'],
      ],
      where: { is_active: true },
      raw: true,
    });

    // Rooms per type
    const roomsPerType = await RoomType.findAll({
      attributes: [
        'id',
        'name',
        'capacity',
        [sequelize.fn('COUNT', sequelize.col('rooms.id')), 'room_count'],
      ],
      include: [{ model: Room, as: 'rooms', attributes: [], where: { is_active: true }, required: false }],
      where: { is_active: true },
      group: ['RoomType.id'],
      raw: true,
    });

    const totalCapacity = parseInt(capacityResult[0]?.total_capacity) || 0;
    const totalOccupancy = parseInt(occupancyResult[0]?.total_occupancy) || 0;

    const dashboard = {
      summary: {
        total_rooms: totalRooms,
        total_capacity: totalCapacity,
        total_occupancy: totalOccupancy,
        occupancy_rate: totalCapacity > 0 ? ((totalOccupancy / totalCapacity) * 100).toFixed(1) : 0,
      },
      status_breakdown: statusCounts.reduce((acc, item) => {
        acc[item.status] = parseInt(item.count);
        return acc;
      }, {}),
      rooms_per_block: roomsPerBlock,
      rooms_per_type: roomsPerType,
    };

    return successResponse(res, { dashboard }, 'Dashboard data retrieved successfully');
  } catch (error) {
    console.error('[Room] Dashboard error:', error);
    return errorResponse(res, error.message || 'Failed to retrieve dashboard data', 500);
  }
};

const getRoomHierarchy = async (req, res) => {
  try {
    const hierarchy = await Block.findAll({
      where: { is_active: true },
      include: [{
        model: Floor,
        as: 'floors',
        where: { is_active: true },
        required: false,
        include: [{
          model: Room,
          as: 'rooms',
          where: { is_active: true },
          required: false,
          include: [
            { model: RoomType, as: 'roomType', attributes: ['id', 'name', 'capacity', 'base_price'], include: [amenityInclude] },
            {
              model: RoomImage,
              as: 'images',
              where: { is_primary: true },
              required: false,
              attributes: ['id', 'image_url', 'caption', 'is_primary', 'sort_order', 'uploaded_at'],
            },
          ],
        }],
      }],
      order: [
        ['name', 'ASC'],
        [{ model: Floor, as: 'floors' }, 'floor_number', 'ASC'],
        [{ model: Floor, as: 'floors' }, { model: Room, as: 'rooms' }, 'room_number', 'ASC'],
      ],
    });

    return successResponse(res, { hierarchy }, 'Room hierarchy retrieved successfully');
  } catch (error) {
    console.error('[Room] Hierarchy error:', error);
    return errorResponse(res, error.message || 'Failed to retrieve room hierarchy', 500);
  }
};

module.exports = {
  // Blocks
  createBlock,
  getAllBlocks,
  getBlockById,
  updateBlock,
  deleteBlock,
  // Floors
  createFloor,
  getAllFloors,
  getFloorById,
  updateFloor,
  deleteFloor,
  // Room Types
  createRoomType,
  getAllRoomTypes,
  getRoomTypeById,
  updateRoomType,
  deleteRoomType,
  // Rooms
  createRoom,
  getAllRooms,
  getRoomById,
  updateRoom,
  deleteRoom,
  updateRoomStatus,
  getRoomImages,
  uploadRoomImages,
  setPrimaryRoomImage,
  deleteRoomImage,
  createRoomInspection,
  getRoomInspections,
  // Dashboard & Special
  getAvailableRooms,
  getRoomDashboard,
  getRoomHierarchy,
};
