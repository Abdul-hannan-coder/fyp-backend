const CATEGORIES = ['electronics', 'furniture', 'appliances', 'fixtures', 'safety', 'other'];
const CONDITIONS = ['excellent', 'good', 'fair', 'poor', 'damaged'];
const STATUSES = ['available', 'allocated', 'maintenance', 'retired', 'lost'];
const ALLOCATION_STATUSES = ['active', 'returned', 'transferred'];
const MAINTENANCE_STATUSES = ['reported', 'in_progress', 'resolved'];
const MAINTENANCE_TYPES = ['maintenance', 'damage', 'lost'];
const MAX_LIMIT = 100;

module.exports = {
  CATEGORIES,
  CONDITIONS,
  STATUSES,
  ALLOCATION_STATUSES,
  MAINTENANCE_STATUSES,
  MAINTENANCE_TYPES,
  MAX_LIMIT,
};
