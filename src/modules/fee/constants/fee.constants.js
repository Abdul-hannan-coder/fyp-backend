'use strict';

const FEE_TYPES = ['hostel_rent', 'security_deposit', 'mess_fee', 'maintenance', 'late_fee', 'other'];
const PAYMENT_STATUS = ['pending', 'partial', 'paid', 'overdue', 'waived', 'refunded'];
const PAYMENT_METHODS = ['cash', 'bank_transfer', 'online', 'cheque', 'other'];
const REFUND_STATUS = ['pending', 'approved', 'processed', 'rejected'];
const CURRENCY = 'PKR';

const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
};

const RECEIPT_PREFIX = 'RCP';

module.exports = {
  FEE_TYPES,
  PAYMENT_STATUS,
  PAYMENT_METHODS,
  REFUND_STATUS,
  CURRENCY,
  PAGINATION,
  RECEIPT_PREFIX,
};
