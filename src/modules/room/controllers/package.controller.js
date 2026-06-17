'use strict';
const packageService = require('../services/package.service');
const { successResponse, errorResponse } = require('../../../shared/utils/response');

const createPackage = async (req, res) => {
  try {
    const pkg = await packageService.createPackage(req.body, req.user.id);
    return successResponse(res, { package: pkg }, 'Package created successfully', 201);
  } catch (err) {
    console.error('[Package] create error:', err.message);
    return errorResponse(res, err);
  }
};

const listPackages = async (req, res) => {
  try {
    const result = await packageService.listPackages(req.query);
    return successResponse(res, result, 'Packages retrieved successfully');
  } catch (err) {
    console.error('[Package] list error:', err.message);
    return errorResponse(res, err);
  }
};

const getPackageById = async (req, res) => {
  try {
    const pkg = await packageService.getPackageById(req.params.id);
    return successResponse(res, { package: pkg }, 'Package retrieved successfully');
  } catch (err) {
    console.error('[Package] get error:', err.message);
    return errorResponse(res, err);
  }
};

const updatePackage = async (req, res) => {
  try {
    const pkg = await packageService.updatePackage(req.params.id, req.body);
    return successResponse(res, { package: pkg }, 'Package updated successfully');
  } catch (err) {
    console.error('[Package] update error:', err.message);
    return errorResponse(res, err);
  }
};

const publishPackage = async (req, res) => {
  try {
    const pkg = await packageService.setPublish(req.params.id, req.body.is_published);
    return successResponse(res, { package: pkg }, 'Package publish state updated');
  } catch (err) {
    console.error('[Package] publish error:', err.message);
    return errorResponse(res, err);
  }
};

const deletePackage = async (req, res) => {
  try {
    const result = await packageService.deletePackage(req.params.id);
    return successResponse(res, result, 'Package deleted successfully');
  } catch (err) {
    console.error('[Package] delete error:', err.message);
    return errorResponse(res, err);
  }
};

module.exports = {
  createPackage,
  listPackages,
  getPackageById,
  updatePackage,
  publishPackage,
  deletePackage,
};
