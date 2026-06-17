'use strict';

const ALLOCATION_STATUS = ['active', 'checked_out', 'cancelled', 'transferred'];
const REQUEST_STATUS = ['pending', 'approved', 'rejected', 'cancelled', 'allocated'];
const TRANSFER_STATUS = ['pending', 'approved', 'rejected', 'completed', 'cancelled'];
const CHECKOUT_REASONS = ['semester_end', 'voluntary', 'disciplinary', 'transfer', 'graduation', 'other'];

const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
};

module.exports = {
  ALLOCATION_STATUS,
  REQUEST_STATUS,
  TRANSFER_STATUS,
  CHECKOUT_REASONS,
  PAGINATION,
};
