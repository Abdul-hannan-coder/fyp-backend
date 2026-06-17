'use strict';

const validateAmenity = (amenity) => {
  const VALID_AMENITIES = [
    'ac', 'attached_bath', 'balcony', 'wifi', 'study_table',
    'wardrobe', 'window', 'bed', 'desk', 'chair'
  ];
  return VALID_AMENITIES.includes(amenity);
};

const parseAmenitiesFilter = (value) => {
  if (!value) return [];

  const rawValues = Array.isArray(value) ? value : String(value).split(',');
  return rawValues
    .flatMap((item) => String(item).split(','))
    .map((item) => item.trim())
    .filter((item) => validateAmenity(item));
};

const buildAmenitiesObject = (amenityKeys) => {
  return amenityKeys.reduce((acc, key) => {
    if (validateAmenity(key)) {
      acc[key] = true;
    }
    return acc;
  }, {});
};

const isValidRoomStatus = (status) => {
  const VALID_STATUSES = ['available', 'occupied', 'maintenance', 'reserved'];
  return VALID_STATUSES.includes(status);
};

const isValidInspectionType = (type) => {
  const VALID_TYPES = ['initial', 'routine', 'maintenance_check', 'damage_assessment', 'final'];
  return VALID_TYPES.includes(type);
};

module.exports = {
  validateAmenity,
  parseAmenitiesFilter,
  buildAmenitiesObject,
  isValidRoomStatus,
  isValidInspectionType,
};
