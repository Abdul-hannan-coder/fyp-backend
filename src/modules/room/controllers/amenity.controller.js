'use strict';

const service = require('../services/amenity.service');
const { successResponse, errorResponse } = require('../../../shared/utils/response');

const list = async (req, res) => {
  try {
    const data = await service.listAmenities({
      page: req.query.page,
      limit: req.query.limit,
      isActive: req.query.is_active,
      search: req.query.search,
    });
    return successResponse(res, data, 'Amenities retrieved');
  } catch (err) {
    return errorResponse(res, err.message, err.statusCode || 500);
  }
};

const getById = async (req, res) => {
  try {
    const amenity = await service.getAmenityById(req.params.id);
    return successResponse(res, { amenity }, 'Amenity retrieved');
  } catch (err) {
    return errorResponse(res, err.message, err.statusCode || 500);
  }
};

const create = async (req, res) => {
  try {
    const amenity = await service.createAmenity(req.body);
    return successResponse(res, { amenity }, 'Amenity created', 201);
  } catch (err) {
    return errorResponse(res, err.message, err.statusCode || 500);
  }
};

const update = async (req, res) => {
  try {
    const amenity = await service.updateAmenity(req.params.id, req.body);
    return successResponse(res, { amenity }, 'Amenity updated');
  } catch (err) {
    return errorResponse(res, err.message, err.statusCode || 500);
  }
};

const remove = async (req, res) => {
  try {
    await service.deleteAmenity(req.params.id);
    return successResponse(res, null, 'Amenity deleted');
  } catch (err) {
    return errorResponse(res, err.message, err.statusCode || 500);
  }
};

module.exports = { list, getById, create, update, remove };
