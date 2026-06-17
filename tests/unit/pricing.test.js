'use strict';
/* Unit tests for the room pricing helpers (base price + priced amenities). */
const { num, amenitiesPrice, decorateRoomType, decorateRoom } = require('../../src/modules/room/utils/pricing');

describe('pricing.num', () => {
  test('coerces values to numbers and treats null/undefined as 0', () => {
    expect(num('500')).toBe(500);
    expect(num(null)).toBe(0);
    expect(num(undefined)).toBe(0);
  });
});

describe('pricing.amenitiesPrice', () => {
  test('sums the price of each amenity', () => {
    expect(amenitiesPrice([{ price: 1000 }, { price: 500 }])).toBe(1500);
  });
  test('returns 0 for an empty or missing list', () => {
    expect(amenitiesPrice([])).toBe(0);
    expect(amenitiesPrice()).toBe(0);
  });
});

describe('pricing.decorateRoomType', () => {
  test('total_price = base_price + amenities_price', () => {
    const out = decorateRoomType({ base_price: 50000, amenities: [{ price: 2000 }, { price: 1000 }] });
    expect(out.amenities_price).toBe(3000);
    expect(out.total_price).toBe(53000);
  });
});

describe('pricing.decorateRoom', () => {
  test('uses the room\'s own amenities when has_custom_amenities is true', () => {
    const out = decorateRoom({
      base_price: 6000,
      has_custom_amenities: true,
      amenities: [{ price: 1500 }],
      roomType: { base_price: 99999, amenities: [{ price: 99999 }] },
    });
    expect(out.amenities_price).toBe(1500);
    expect(out.total_price).toBe(7500);
  });

  test('falls back to the room type when the room has no own base price', () => {
    const out = decorateRoom({
      has_custom_amenities: false,
      roomType: { base_price: 8000, amenities: [{ price: 500 }] },
    });
    expect(out.total_price).toBe(8500);
  });
});
