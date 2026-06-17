const VISITOR_CONSTANTS = {
  STATUSES: ['checked_in', 'checked_out', 'cancelled'],
  LOG_ACTIONS: ['check_in', 'check_out', 'cancelled', 'updated'],
  PAGINATION: {
    DEFAULT_PAGE: 1,
    DEFAULT_LIMIT: 10,
    MAX_LIMIT: 100,
  },
  MAX_VISITORS_PER_DAY: 10,
  VISITOR_PURPOSES: [
    'academic_support',
    'personal_visit',
    'emergency',
    'counseling',
    'medical',
    'family_visit',
    'other',
  ],
};

module.exports = VISITOR_CONSTANTS;
