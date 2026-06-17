/**
 * Staff Module Constants
 */

const STAFF_ROLES = {
  WARDEN: 'WARDEN',
  CLERK: 'CLERK',
  SECURITY: 'SECURITY',
  MAINTENANCE: 'MAINTENANCE',
  HOUSEKEEPER: 'HOUSEKEEPER',
};

const EMPLOYMENT_STATUSES = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  ON_LEAVE: 'on_leave',
  TERMINATED: 'terminated',
};

const DUTY_TYPES = {
  FLOOR_PATROL: 'floor_patrol',
  VISITOR_MANAGEMENT: 'visitor_management',
  MAINTENANCE_SUPERVISION: 'maintenance_supervision',
  COMPLAINT_HANDLING: 'complaint_handling',
  GENERAL: 'general',
};

const DUTY_STATUSES = {
  PENDING: 'pending',
  ASSIGNED: 'assigned',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
};

const PRIORITY_LEVELS = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical',
};

const SHIFT_TYPES = {
  MORNING: 'morning',
  AFTERNOON: 'afternoon',
  EVENING: 'evening',
  NIGHT: 'night',
  FULL_DAY: 'full_day',
};

const DAYS_OF_WEEK = {
  MONDAY: 'Monday',
  TUESDAY: 'Tuesday',
  WEDNESDAY: 'Wednesday',
  THURSDAY: 'Thursday',
  FRIDAY: 'Friday',
  SATURDAY: 'Saturday',
  SUNDAY: 'Sunday',
};

module.exports = {
  STAFF_ROLES,
  EMPLOYMENT_STATUSES,
  DUTY_TYPES,
  DUTY_STATUSES,
  PRIORITY_LEVELS,
  SHIFT_TYPES,
  DAYS_OF_WEEK,
};
