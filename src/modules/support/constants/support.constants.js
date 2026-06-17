const SUPPORT_CONSTANTS = {
  CATEGORIES: ['room_issue', 'payment_issue', 'allocation_issue', 'facility_issue', 'other'],
  PRIORITIES: ['low', 'medium', 'high'],
  STATUSES: ['open', 'in_progress', 'resolved', 'closed'],
  PAGINATION: {
    DEFAULT_PAGE: 1,
    DEFAULT_LIMIT: 10,
    MAX_LIMIT: 100,
  },
  AUTO_CLOSE_DAYS: 7,
  CATEGORY_MAPPING: {
    room_issue: 'maintenance',
    payment_issue: 'finance',
    allocation_issue: 'admission',
    facility_issue: 'operations',
  },
};

module.exports = SUPPORT_CONSTANTS;
