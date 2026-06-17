'use strict';

/**
 * Backwards-compatible Cloudinary entry point.
 *
 * The canonical implementation now lives in `src/shared/utils/cloudinary.js`
 * and includes a local-disk fallback for when Cloudinary credentials are not
 * yet configured. This module simply re-exports it so existing
 * `require('../config/cloudinary')` call sites keep working.
 */
module.exports = require('../shared/utils/cloudinary');
