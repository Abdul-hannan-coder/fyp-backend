'use strict';

const ROOM_CONSTANTS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
  DEFAULT_SORT_BY: 'created_at',
  DEFAULT_ORDER: 'DESC',
  ROOM_STATUS: {
    AVAILABLE: 'available',
    OCCUPIED: 'occupied',
    MAINTENANCE: 'maintenance',
    RESERVED: 'reserved',
  },
  VALID_ROOM_STATUSES: ['available', 'occupied', 'maintenance', 'reserved'],
  AMENITIES: [
    'ac',
    'attached_bath',
    'balcony',
    'wifi',
    'study_table',
    'wardrobe',
    'window',
    'bed',
    'desk',
    'chair',
  ],
  ROOM_IMAGE_MAX_SIZE_MB: 10,
  ROOM_IMAGE_MAX_COUNT: 10,
  MIN_CAPACITY: 1,
  MAX_CAPACITY: 10,
  INSPECTION_TYPES: [
    'initial',
    'routine',
    'maintenance_check',
    'damage_assessment',
    'final',
  ],
};

module.exports = ROOM_CONSTANTS;
