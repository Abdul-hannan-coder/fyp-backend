const { Op, fn, col } = require('sequelize');
const { Announcement, AnnouncementRead } = require('../models');
const { Student } = require('../../student/models');
const { User } = require('../../auth/models');
const { Allocation } = require('../../allocation/models');
const { Room } = require('../../room/models');
const { Floor } = require('../../room/models');
const { uploadToCloudinary } = require('../../../shared/utils/cloudinary');
const NotFoundError = require('../../../shared/errors/NotFoundError');

const creatorInclude = {
  model: User,
  as: 'creator',
  attributes: ['id', 'full_name', 'email'],
};

const toDate = (value) => new Date(value);
const toISODateTime = (value) => new Date(value).toISOString();

const buildWhere = (filters = {}, includeDrafts = false) => {
  const where = {};

  if (!includeDrafts) {
    where.status = 'published';
    where[Op.and] = [
      {
        [Op.or]: [
          { expires_at: null },
          { expires_at: { [Op.gte]: new Date() } },
        ],
      },
    ];
  } else if (filters.status) {
    where.status = filters.status;
  }

  if (filters.category) where.category = filters.category;
  if (filters.priority) where.priority = filters.priority;
  if (filters.target_audience) where.target_audience = filters.target_audience;

  if (filters.search) {
    where[Op.and] = where[Op.and] || [];
    where[Op.and].push({
      [Op.or]: [
        { title: { [Op.iLike]: `%${filters.search}%` } },
        { content: { [Op.iLike]: `%${filters.search}%` } },
        { description: { [Op.iLike]: `%${filters.search}%` } },
      ],
    });
  }

  return where;
};

const getAnnouncementById = async (announcementId, includeDrafts = false) => {
  const announcement = await Announcement.findByPk(announcementId, {
    include: [
      creatorInclude,
      { model: Floor, as: 'targetFloor', attributes: ['id', 'floor_number'] },
    ],
    paranoid: !includeDrafts,
  });

  if (!announcement) throw new NotFoundError('Announcement', 'id', announcementId);
  return announcement;
};

const normalizePublishStatus = (payload = {}) => {
  const hasPublishedAt = Boolean(payload.published_at);
  if (payload.status === 'scheduled') return 'scheduled';
  if (hasPublishedAt && toDate(payload.published_at) > new Date()) return 'scheduled';
  return 'published';
};

const uploadImageIfPresent = async (file) => {
  if (!file) return null;
  const uploaded = await uploadToCloudinary(file.buffer, file.originalname, 'announcements');
  return uploaded.secure_url;
};

const createAnnouncement = async (payload, userId, file = null) => {
  const imageUrl = await uploadImageIfPresent(file);
  const status = normalizePublishStatus(payload);

  return Announcement.create({
    title: payload.title,
    content: payload.content,
    description: payload.description || null,
    category: payload.category || 'general',
    priority: payload.priority || 'medium',
    image_url: imageUrl || payload.image_url || null,
    created_by: userId,
    target_audience: payload.target_audience || 'all',
    target_floor_id: payload.target_floor_id || null,
    target_year: payload.target_year || null,
    status,
    published_at: payload.published_at || (status === 'published' ? new Date() : null),
    expires_at: payload.expires_at || null,
  });
};

const updateAnnouncement = async (announcementId, payload, file = null) => {
  const announcement = await getAnnouncementById(announcementId, true);
  const imageUrl = await uploadImageIfPresent(file);

  if (payload.title !== undefined) announcement.title = payload.title;
  if (payload.content !== undefined) announcement.content = payload.content;
  if (payload.description !== undefined) announcement.description = payload.description;
  if (payload.category !== undefined) announcement.category = payload.category;
  if (payload.priority !== undefined) announcement.priority = payload.priority;
  if (payload.target_audience !== undefined) announcement.target_audience = payload.target_audience;
  if (payload.target_floor_id !== undefined) announcement.target_floor_id = payload.target_floor_id;
  if (payload.target_year !== undefined) announcement.target_year = payload.target_year;
  if (payload.published_at !== undefined) announcement.published_at = payload.published_at;
  if (payload.expires_at !== undefined) announcement.expires_at = payload.expires_at;
  if (payload.status !== undefined) announcement.status = payload.status;
  if (imageUrl) announcement.image_url = imageUrl;

  if (announcement.status === 'published' && !announcement.published_at) {
    announcement.published_at = new Date();
  }

  await announcement.save();
  return announcement;
};

const publishAnnouncement = async (announcementId, payload = {}) => {
  const announcement = await getAnnouncementById(announcementId, true);
  announcement.status = normalizePublishStatus(payload);
  announcement.published_at = payload.published_at || new Date();
  announcement.expires_at = payload.expires_at || announcement.expires_at;
  await announcement.save();
  return announcement;
};

const archiveAnnouncement = async (announcementId) => {
  const announcement = await getAnnouncementById(announcementId, true);
  announcement.status = 'archived';
  await announcement.save();
  return announcement;
};

const deleteAnnouncement = async (announcementId) => {
  const announcement = await getAnnouncementById(announcementId, true);
  await announcement.destroy();
  return { success: true };
};

const getActiveAnnouncements = async (filters = {}, page = 1, limit = 10) => {
  const where = buildWhere(filters, false);
  const offset = (page - 1) * limit;

  const { count, rows } = await Announcement.findAndCountAll({
    where,
    include: [
      creatorInclude,
      { model: Floor, as: 'targetFloor', attributes: ['id', 'floor_number'] },
    ],
    order: [['priority', 'DESC'], ['published_at', 'DESC']],
    offset,
    limit,
  });

  return {
    total: count,
    page,
    limit,
    pages: Math.ceil(count / limit),
    announcements: rows,
  };
};

const getAllAnnouncements = async (filters = {}, page = 1, limit = 10) => {
  const where = buildWhere(filters, true);
  const offset = (page - 1) * limit;

  const { count, rows } = await Announcement.findAndCountAll({
    where,
    include: [
      creatorInclude,
      { model: Floor, as: 'targetFloor', attributes: ['id', 'floor_number'] },
    ],
    order: [['created_at', 'DESC']],
    offset,
    limit,
    paranoid: false,
  });

  return {
    total: count,
    page,
    limit,
    pages: Math.ceil(count / limit),
    announcements: rows,
  };
};

const getAnnouncementsByCategory = async (category, page = 1, limit = 10) => {
  return getActiveAnnouncements({ category }, page, limit);
};

const getTargetedAnnouncements = async (userId, page = 1, limit = 10) => {
  const student = await Student.findOne({ where: { user_id: userId } });
  if (!student) throw new NotFoundError('Student', 'user_id', userId);

  const allocation = await Allocation.findOne({
    where: { student_id: student.id, status: 'active', is_active: true },
    include: [{ model: Room, as: 'room', include: [{ model: Floor, as: 'floor' }] }],
    order: [['created_at', 'DESC']],
  });

  const where = {
    status: 'published',
    [Op.and]: [
      {
        [Op.or]: [
          { expires_at: null },
          { expires_at: { [Op.gte]: new Date() } },
        ],
      },
      {
        [Op.or]: [
          { target_audience: 'all' },
          { target_audience: 'all_students' },
          student.year_of_study ? { target_audience: 'specific_year', target_year: student.year_of_study } : null,
          allocation?.room?.floor?.id ? { target_audience: 'specific_floor', target_floor_id: allocation.room.floor.id } : null,
        ].filter(Boolean),
      },
    ],
  };

  const offset = (page - 1) * limit;
  const { count, rows } = await Announcement.findAndCountAll({
    where,
    include: [
      creatorInclude,
      { model: Floor, as: 'targetFloor', attributes: ['id', 'floor_number'] },
    ],
    order: [['priority', 'DESC'], ['published_at', 'DESC']],
    offset,
    limit,
  });

  return {
    total: count,
    page,
    limit,
    pages: Math.ceil(count / limit),
    announcements: rows,
  };
};

const markAnnouncementRead = async (announcementId, userId) => {
  await getAnnouncementById(announcementId);

  const [record] = await AnnouncementRead.findOrCreate({
    where: { announcement_id: announcementId, user_id: userId },
    defaults: { announcement_id: announcementId, user_id: userId, read_at: new Date() },
  });

  if (!record.read_at) {
    record.read_at = new Date();
    await record.save();
  }

  return record;
};

const getAnalytics = async () => {
  const total = await Announcement.count({ paranoid: false });
  const published = await Announcement.count({ where: { status: 'published' } });
  const scheduled = await Announcement.count({ where: { status: 'scheduled' } });
  const draft = await Announcement.count({ where: { status: 'draft' } });
  const archived = await Announcement.count({ where: { status: 'archived' } });

  const byCategory = {};
  for (const category of ['general', 'maintenance', 'event', 'rule_change', 'emergency', 'important']) {
    byCategory[category] = await Announcement.count({ where: { category } });
  }

  const readCount = await AnnouncementRead.count();
  const readByAnnouncement = await AnnouncementRead.findAll({
    attributes: ['announcement_id', [fn('count', col('id')), 'count']],
    group: ['announcement_id'],
    raw: true,
  });

  return {
    total,
    published,
    scheduled,
    draft,
    archived,
    byCategory,
    readCount,
    readByAnnouncement,
  };
};

module.exports = {
  getAnnouncementById,
  createAnnouncement,
  updateAnnouncement,
  publishAnnouncement,
  archiveAnnouncement,
  deleteAnnouncement,
  getActiveAnnouncements,
  getAllAnnouncements,
  getAnnouncementsByCategory,
  getTargetedAnnouncements,
  markAnnouncementRead,
  getAnalytics,
};
