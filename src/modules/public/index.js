'use strict';
const express = require('express');
const { getPublicRoomTypes, getPublicOverview, getPublicRooms, getPublicRoomById } = require('./public.controller');
const { listPublicPackages, getPublicPackageById } = require('./packages.controller');

const router = express.Router();

// No authentication — these power the public landing & apply pages.
router.get('/room-types', getPublicRoomTypes);
router.get('/overview', getPublicOverview);
// Rooms are the bookable unit.
router.get('/rooms', getPublicRooms);
router.get('/rooms/:id', getPublicRoomById);
// Legacy packages endpoints (kept for backward compatibility).
router.get('/packages', listPublicPackages);
router.get('/packages/:id', getPublicPackageById);

module.exports = router;
