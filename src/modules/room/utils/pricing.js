'use strict';

// Pricing helpers for the priced-amenity system.
// A room's effective amenities = its own set (when has_custom_amenities) else
// its room type's defaults. total_price = base_price + sum(amenity prices).

const num = (v) => Number(v || 0);

const amenitiesPrice = (amenities = []) =>
  (amenities || []).reduce((sum, a) => sum + num(a.price), 0);

// Decorate a RoomType instance/plain-object with computed pricing.
const decorateRoomType = (typeInstance) => {
  const t = typeInstance && typeInstance.toJSON ? typeInstance.toJSON() : { ...(typeInstance || {}) };
  const am = t.amenities || [];
  const amenities_price = amenitiesPrice(am);
  return { ...t, amenities_price, total_price: num(t.base_price) + amenities_price };
};

// Decorate a Room instance/plain-object (expects roomType + amenities included).
const decorateRoom = (roomInstance) => {
  const r = roomInstance && roomInstance.toJSON ? roomInstance.toJSON() : { ...(roomInstance || {}) };
  const effective = (r.has_custom_amenities ? r.amenities : r.roomType && r.roomType.amenities) || [];
  const amenities_price = amenitiesPrice(effective);
  // spec 002 flatten: prefer the room's own base_price; fall back to legacy room type.
  const base = r.base_price != null && Number(r.base_price) > 0
    ? num(r.base_price)
    : num(r.roomType && r.roomType.base_price);
  return {
    ...r,
    effective_amenities: effective,
    amenities_price,
    total_price: base + amenities_price,
  };
};

module.exports = { num, amenitiesPrice, decorateRoomType, decorateRoom };
