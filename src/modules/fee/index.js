'use strict';

const express = require('express');
const feeRoutes = require('./routes/fee.routes');

const router = express.Router();

// Mount fee routes
router.use('/', feeRoutes);

module.exports = router;
