'use strict';

const express = require('express');
const allocationRoutes = require('./routes/allocation.routes');

const router = express.Router();

// Mount allocation routes
router.use('/', allocationRoutes);

module.exports = router;
