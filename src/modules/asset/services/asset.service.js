const { Op } = require('sequelize');
const { AssetCategory, Asset, AssetAllocation, AssetMaintenance } = require('../models');
const { Room } = require('../../room/models');
const { User } = require('../../auth/models');
const NotFoundError = require('../../../shared/errors/NotFoundError');

const buildAssetWhere = (filters = {}) => {
  const where = {};
  if (filters.status) where.status = filters.status;
  if (filters.condition) where.condition = filters.condition;
  if (filters.category_id) where.category_id = filters.category_id;
  if (filters.room_id) where.room_id = filters.room_id;
  if (filters.search) {
    where[Op.or] = [
      { name: { [Op.iLike]: `%${filters.search}%` } },
      { asset_code: { [Op.iLike]: `%${filters.search}%` } },
      { description: { [Op.iLike]: `%${filters.search}%` } },
    ];
  }
  return where;
};

const getCategoryById = async (id) => {
  const category = await AssetCategory.findByPk(id);
  if (!category) throw new NotFoundError('AssetCategory', 'id', id);
  return category;
};

const getAssetById = async (id) => {
  const asset = await Asset.findByPk(id, {
    include: [
      { model: AssetCategory, as: 'category' },
      { model: Room, as: 'room' },
    ],
  });
  if (!asset) throw new NotFoundError('Asset', 'id', id);
  return asset;
};

const createCategory = async (payload) => {
  return AssetCategory.create({
    name: payload.name,
    description: payload.description || null,
    is_active: payload.is_active ?? true,
  });
};

const updateCategory = async (id, payload) => {
  const category = await getCategoryById(id);
  if (payload.name !== undefined) category.name = payload.name;
  if (payload.description !== undefined) category.description = payload.description;
  if (payload.is_active !== undefined) category.is_active = payload.is_active;
  await category.save();
  return category;
};

const deleteCategory = async (id) => {
  const category = await getCategoryById(id);
  await category.destroy();
  return { success: true };
};

const listCategories = async () => AssetCategory.findAll({ order: [['name', 'ASC']] });

const createAsset = async (payload) => {
  const asset = await Asset.create({
    category_id: payload.category_id,
    room_id: payload.room_id || null,
    name: payload.name,
    asset_code: payload.asset_code,
    description: payload.description || null,
    purchase_date: payload.purchase_date || null,
    purchase_price: payload.purchase_price || null,
    depreciation_rate: payload.depreciation_rate || 0,
    current_value: payload.current_value || payload.purchase_price || null,
    condition: payload.condition || 'good',
    status: payload.status || 'available',
    qr_code_data: payload.qr_code_data || `ASSET:${payload.asset_code}`,
    image_url: payload.image_url || null,
    notes: payload.notes || null,
    retired_at: payload.retired_at || null,
  });

  return getAssetById(asset.id);
};

const updateAsset = async (id, payload) => {
  const asset = await getAssetById(id);
  if (payload.category_id !== undefined) asset.category_id = payload.category_id;
  if (payload.room_id !== undefined) asset.room_id = payload.room_id;
  if (payload.name !== undefined) asset.name = payload.name;
  if (payload.asset_code !== undefined) asset.asset_code = payload.asset_code;
  if (payload.description !== undefined) asset.description = payload.description;
  if (payload.purchase_date !== undefined) asset.purchase_date = payload.purchase_date;
  if (payload.purchase_price !== undefined) asset.purchase_price = payload.purchase_price;
  if (payload.depreciation_rate !== undefined) asset.depreciation_rate = payload.depreciation_rate;
  if (payload.current_value !== undefined) asset.current_value = payload.current_value;
  if (payload.condition !== undefined) asset.condition = payload.condition;
  if (payload.status !== undefined) asset.status = payload.status;
  if (payload.notes !== undefined) asset.notes = payload.notes;
  if (payload.retired_at !== undefined) asset.retired_at = payload.retired_at;
  if (payload.image_url !== undefined) asset.image_url = payload.image_url;
  if (payload.qr_code_data !== undefined) asset.qr_code_data = payload.qr_code_data;
  await asset.save();
  return getAssetById(asset.id);
};

const deleteAsset = async (id) => {
  const asset = await getAssetById(id);
  await asset.destroy();
  return { success: true };
};

const listAssets = async (filters = {}, page = 1, limit = 10) => {
  const { rows, count } = await Asset.findAndCountAll({
    where: buildAssetWhere(filters),
    include: [
      { model: AssetCategory, as: 'category' },
      { model: Room, as: 'room' },
    ],
    order: [['created_at', 'DESC']],
    limit,
    offset: (page - 1) * limit,
  });

  return { total: count, page, limit, pages: Math.ceil(count / limit), assets: rows };
};

const getAssetHistory = async (id) => {
  await getAssetById(id);
  const allocations = await AssetAllocation.findAll({
    where: { asset_id: id },
    include: [
      { model: Room, as: 'room' },
      { model: User, as: 'allocator' },
    ],
    order: [['allocated_at', 'DESC']],
  });
  const maintenance = await AssetMaintenance.findAll({
    where: { asset_id: id },
    include: [
      { model: User, as: 'reporter', required: false },
      { model: User, as: 'assignee', required: false },
    ],
    order: [['reported_at', 'DESC']],
  });
  return { allocations, maintenance };
};

const allocateAsset = async (payload, userId) => {
  const asset = await getAssetById(payload.asset_id);
  const room = await Room.findByPk(payload.room_id);
  if (!room) throw new NotFoundError('Room', 'id', payload.room_id);

  const allocation = await AssetAllocation.create({
    asset_id: payload.asset_id,
    room_id: payload.room_id,
    allocated_by: userId,
    status: payload.status || 'active',
    notes: payload.notes || null,
  });

  asset.room_id = payload.room_id;
  asset.status = 'allocated';
  await asset.save();

  return allocation;
};

const listAllocations = async (page = 1, limit = 10) => {
  const { rows, count } = await AssetAllocation.findAndCountAll({
    include: [
      { model: Asset, as: 'asset', include: [{ model: AssetCategory, as: 'category' }] },
      { model: Room, as: 'room' },
      { model: User, as: 'allocator' },
    ],
    order: [['allocated_at', 'DESC']],
    limit,
    offset: (page - 1) * limit,
  });
  return { total: count, page, limit, pages: Math.ceil(count / limit), allocations: rows };
};

const reportMaintenance = async (payload, userId) => {
  const asset = await getAssetById(payload.asset_id);
  const record = await AssetMaintenance.create({
    asset_id: payload.asset_id,
    reported_by: userId,
    assigned_to: payload.assigned_to || null,
    maintenance_type: payload.maintenance_type || 'maintenance',
    description: payload.description,
    estimated_cost: payload.estimated_cost || null,
    actual_cost: payload.actual_cost || null,
    status: payload.status || 'reported',
    notes: payload.notes || null,
  });

  if (record.status !== 'resolved') {
    asset.status = record.maintenance_type === 'lost' ? 'lost' : 'maintenance';
    await asset.save();
  }

  return record;
};

const listMaintenance = async (page = 1, limit = 10) => {
  const { rows, count } = await AssetMaintenance.findAndCountAll({
    include: [
      { model: Asset, as: 'asset', include: [{ model: AssetCategory, as: 'category' }] },
      { model: User, as: 'reporter' },
      { model: User, as: 'assignee', required: false },
    ],
    order: [['reported_at', 'DESC']],
    limit,
    offset: (page - 1) * limit,
  });
  return { total: count, page, limit, pages: Math.ceil(count / limit), maintenance: rows };
};

module.exports = {
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
  listCategories,
  getAssetById,
  createAsset,
  updateAsset,
  deleteAsset,
  listAssets,
  getAssetHistory,
  allocateAsset,
  listAllocations,
  reportMaintenance,
  listMaintenance,
};
