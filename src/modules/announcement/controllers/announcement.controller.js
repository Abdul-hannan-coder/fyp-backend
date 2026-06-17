const announcementService = require('../services/announcement.service');
const { successResponse, errorResponse } = require('../../../shared/utils/response');

const getActiveAnnouncements = async (req, res) => {
  try {
    const page = parseInt(req.query.page || '1', 10);
    const limit = parseInt(req.query.limit || '10', 10);
    const filters = {
      category: req.query.category,
      priority: req.query.priority,
      target_audience: req.query.target_audience,
      search: req.query.search,
    };
    const result = await announcementService.getActiveAnnouncements(filters, page, limit);
    return successResponse(res, result, 'Announcements retrieved successfully');
  } catch (err) {
    console.error('[getActiveAnnouncements] Error:', err.message);
    return errorResponse(res, err);
  }
};

const getAnnouncementById = async (req, res) => {
  try {
    const announcement = await announcementService.getAnnouncementById(req.params.id);
    return successResponse(res, announcement, 'Announcement retrieved successfully');
  } catch (err) {
    console.error('[getAnnouncementById] Error:', err.message);
    return errorResponse(res, err);
  }
};

const getAnnouncementsByCategory = async (req, res) => {
  try {
    const page = parseInt(req.query.page || '1', 10);
    const limit = parseInt(req.query.limit || '10', 10);
    const result = await announcementService.getAnnouncementsByCategory(req.params.category, page, limit);
    return successResponse(res, result, 'Announcements retrieved successfully');
  } catch (err) {
    console.error('[getAnnouncementsByCategory] Error:', err.message);
    return errorResponse(res, err);
  }
};

const getTargetedAnnouncements = async (req, res) => {
  try {
    const page = parseInt(req.query.page || '1', 10);
    const limit = parseInt(req.query.limit || '10', 10);
    const result = await announcementService.getTargetedAnnouncements(req.user.id, page, limit);
    return successResponse(res, result, 'Targeted announcements retrieved successfully');
  } catch (err) {
    console.error('[getTargetedAnnouncements] Error:', err.message);
    return errorResponse(res, err);
  }
};

const createAnnouncement = async (req, res) => {
  try {
    const announcement = await announcementService.createAnnouncement(req.body, req.user.id, req.file);
    return successResponse(res, announcement, 'Announcement created successfully', 201);
  } catch (err) {
    console.error('[createAnnouncement] Error:', err.message);
    return errorResponse(res, err);
  }
};

const getAllAnnouncements = async (req, res) => {
  try {
    const page = parseInt(req.query.page || '1', 10);
    const limit = parseInt(req.query.limit || '10', 10);
    const filters = {
      category: req.query.category,
      priority: req.query.priority,
      target_audience: req.query.target_audience,
      status: req.query.status,
      search: req.query.search,
    };
    const result = await announcementService.getAllAnnouncements(filters, page, limit);
    return successResponse(res, result, 'Announcements retrieved successfully');
  } catch (err) {
    console.error('[getAllAnnouncements] Error:', err.message);
    return errorResponse(res, err);
  }
};

const updateAnnouncement = async (req, res) => {
  try {
    const announcement = await announcementService.updateAnnouncement(req.params.id, req.body, req.file);
    return successResponse(res, announcement, 'Announcement updated successfully');
  } catch (err) {
    console.error('[updateAnnouncement] Error:', err.message);
    return errorResponse(res, err);
  }
};

const publishAnnouncement = async (req, res) => {
  try {
    const announcement = await announcementService.publishAnnouncement(req.params.id, req.body);
    return successResponse(res, announcement, 'Announcement published successfully');
  } catch (err) {
    console.error('[publishAnnouncement] Error:', err.message);
    return errorResponse(res, err);
  }
};

const deleteAnnouncement = async (req, res) => {
  try {
    const result = await announcementService.deleteAnnouncement(req.params.id);
    return successResponse(res, result, 'Announcement deleted successfully');
  } catch (err) {
    console.error('[deleteAnnouncement] Error:', err.message);
    return errorResponse(res, err);
  }
};

const markAnnouncementRead = async (req, res) => {
  try {
    const record = await announcementService.markAnnouncementRead(req.params.id, req.user.id);
    return successResponse(res, record, 'Announcement marked as read');
  } catch (err) {
    console.error('[markAnnouncementRead] Error:', err.message);
    return errorResponse(res, err);
  }
};

const getAnalytics = async (req, res) => {
  try {
    const analytics = await announcementService.getAnalytics();
    return successResponse(res, analytics, 'Announcement analytics retrieved successfully');
  } catch (err) {
    console.error('[getAnalytics] Error:', err.message);
    return errorResponse(res, err);
  }
};

module.exports = {
  getActiveAnnouncements,
  getAnnouncementById,
  getAnnouncementsByCategory,
  getTargetedAnnouncements,
  createAnnouncement,
  getAllAnnouncements,
  updateAnnouncement,
  publishAnnouncement,
  deleteAnnouncement,
  markAnnouncementRead,
  getAnalytics,
};
