const assetService = require('../services/asset.service');
const { successResponse, errorResponse } = require('../../../shared/utils/response');

const listCategories = async (req, res) => {
  try {
    const categories = await assetService.listCategories();
    return successResponse(res, categories, 'Asset categories retrieved successfully');
  } catch (err) {
    return errorResponse(res, err.message, err.status || 500);
  }
};

const createCategory = async (req, res) => {
  try {
    const category = await assetService.createCategory(req.body);
    return successResponse(res, category, 'Asset category created successfully', 201);
  } catch (err) {
    return errorResponse(res, err.message, err.status || 500);
  }
};

const updateCategory = async (req, res) => {
  try {
    const category = await assetService.updateCategory(req.params.categoryId, req.body);
    return successResponse(res, category, 'Asset category updated successfully');
  } catch (err) {
    return errorResponse(res, err.message, err.status || 500);
  }
};

const deleteCategory = async (req, res) => {
  try {
    const result = await assetService.deleteCategory(req.params.categoryId);
    return successResponse(res, result, 'Asset category deleted successfully');
  } catch (err) {
    return errorResponse(res, err.message, err.status || 500);
  }
};

const listAssets = async (req, res) => {
  try {
    const page = parseInt(req.query.page || '1', 10);
    const limit = parseInt(req.query.limit || '10', 10);
    const result = await assetService.listAssets(req.query, page, limit);
    return successResponse(res, result, 'Assets retrieved successfully');
  } catch (err) {
    return errorResponse(res, err.message, err.status || 500);
  }
};

const createAsset = async (req, res) => {
  try {
    const asset = await assetService.createAsset(req.body);
    return successResponse(res, asset, 'Asset created successfully', 201);
  } catch (err) {
    return errorResponse(res, err.message, err.status || 500);
  }
};

const getAssetById = async (req, res) => {
  try {
    const asset = await assetService.getAssetById(req.params.id);
    return successResponse(res, asset, 'Asset retrieved successfully');
  } catch (err) {
    return errorResponse(res, err.message, err.status || 500);
  }
};

const updateAsset = async (req, res) => {
  try {
    const asset = await assetService.updateAsset(req.params.id, req.body);
    return successResponse(res, asset, 'Asset updated successfully');
  } catch (err) {
    return errorResponse(res, err.message, err.status || 500);
  }
};

const deleteAsset = async (req, res) => {
  try {
    const result = await assetService.deleteAsset(req.params.id);
    return successResponse(res, result, 'Asset deleted successfully');
  } catch (err) {
    return errorResponse(res, err.message, err.status || 500);
  }
};

const getAssetHistory = async (req, res) => {
  try {
    const history = await assetService.getAssetHistory(req.params.id);
    return successResponse(res, history, 'Asset history retrieved successfully');
  } catch (err) {
    return errorResponse(res, err.message, err.status || 500);
  }
};

const allocateAsset = async (req, res) => {
  try {
    const allocation = await assetService.allocateAsset(req.body, req.user.id);
    return successResponse(res, allocation, 'Asset allocated successfully', 201);
  } catch (err) {
    return errorResponse(res, err.message, err.status || 500);
  }
};

const listAllocations = async (req, res) => {
  try {
    const page = parseInt(req.query.page || '1', 10);
    const limit = parseInt(req.query.limit || '10', 10);
    const result = await assetService.listAllocations(page, limit);
    return successResponse(res, result, 'Asset allocations retrieved successfully');
  } catch (err) {
    return errorResponse(res, err.message, err.status || 500);
  }
};

const reportMaintenance = async (req, res) => {
  try {
    const maintenance = await assetService.reportMaintenance(req.body, req.user.id);
    return successResponse(res, maintenance, 'Asset maintenance report created successfully', 201);
  } catch (err) {
    return errorResponse(res, err.message, err.status || 500);
  }
};

const listMaintenance = async (req, res) => {
  try {
    const page = parseInt(req.query.page || '1', 10);
    const limit = parseInt(req.query.limit || '10', 10);
    const result = await assetService.listMaintenance(page, limit);
    return successResponse(res, result, 'Asset maintenance records retrieved successfully');
  } catch (err) {
    return errorResponse(res, err.message, err.status || 500);
  }
};

module.exports = {
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  listAssets,
  createAsset,
  getAssetById,
  updateAsset,
  deleteAsset,
  getAssetHistory,
  allocateAsset,
  listAllocations,
  reportMaintenance,
  listMaintenance,
};
