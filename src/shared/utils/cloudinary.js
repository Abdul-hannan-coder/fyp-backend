'use strict';
const cloudinary = require('cloudinary').v2;
const fs = require('fs');
const path = require('path');
const logger = require('./logger');

// ─────────────────────────────────────────────────────────
// Configuration
// ─────────────────────────────────────────────────────────
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const PLACEHOLDERS = ['your_cloud_name', 'your_api_key', 'your_api_secret', ''];

/**
 * Returns true only when real Cloudinary credentials are present.
 * Until then, uploads transparently fall back to local disk storage so the
 * whole upload flow remains functional end-to-end.
 */
const isCloudinaryConfigured = () => {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  return (
    CLOUDINARY_CLOUD_NAME && !PLACEHOLDERS.includes(CLOUDINARY_CLOUD_NAME) &&
    CLOUDINARY_API_KEY && !PLACEHOLDERS.includes(CLOUDINARY_API_KEY) &&
    CLOUDINARY_API_SECRET && !PLACEHOLDERS.includes(CLOUDINARY_API_SECRET)
  );
};

const UPLOADS_ROOT = path.join(__dirname, '..', '..', '..', 'uploads');
const BASE_URL = (process.env.PUBLIC_BASE_URL || `http://localhost:${process.env.PORT || 5000}`).replace(/\/$/, '');

const sanitizeName = (name = 'file') => `${Date.now()}-${name.replace(/[^a-zA-Z0-9.\-_]/g, '_')}`;

// ─────────────────────────────────────────────────────────
// Local-disk fallback
// ─────────────────────────────────────────────────────────
const saveToLocalDisk = (fileBuffer, originalName, folder) => {
  const dir = path.join(UPLOADS_ROOT, folder);
  fs.mkdirSync(dir, { recursive: true });

  const fileName = sanitizeName(originalName);
  const filePath = path.join(dir, fileName);
  fs.writeFileSync(filePath, fileBuffer);

  const relativePath = path.posix.join(folder, fileName);
  const result = {
    secure_url: `${BASE_URL}/uploads/${relativePath}`,
    url: `${BASE_URL}/uploads/${relativePath}`,
    public_id: `local:${relativePath}`,
    bytes: fileBuffer.length,
    resource_type: 'auto',
    storage: 'local',
  };
  logger.info('UPLOAD', 'File saved to local disk (Cloudinary not configured)', {
    url: result.secure_url,
    bytes: result.bytes,
  });
  return result;
};

// ─────────────────────────────────────────────────────────
// Upload
// ─────────────────────────────────────────────────────────
/**
 * Upload a file buffer. Uses Cloudinary when configured, otherwise saves to
 * local disk and returns a compatible result ({ secure_url, public_id, ... }).
 * @param {Buffer} fileBuffer
 * @param {string} originalName
 * @param {string} folder - logical folder (e.g. 'students/documents')
 * @param {object} options - extra Cloudinary options (transformations, etc.)
 */
const uploadToCloudinary = async (fileBuffer, originalName = 'file', folder = 'uploads', options = {}) => {
  const ext = (originalName.match(/\.([a-z0-9]+)$/i)?.[1] || '').toLowerCase();
  const IMAGE_EXTS = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'svg', 'heic', 'heif', 'avif'];
  const isImage = IMAGE_EXTS.includes(ext);

  // Cloudinary blocks delivery of PDF/ZIP files by default (account-wide security
  // setting), which returns 401 on the delivery URL — for BOTH `image` and `raw`
  // resource types. So unless PDF delivery is explicitly enabled on the account
  // (set CLOUDINARY_PDF_DELIVERY=true once you've toggled it in the console), we
  // store non-image files (PDF receipts, documents) on local disk where the link
  // always works. Images still go to Cloudinary's CDN.
  const pdfDeliveryEnabled = process.env.CLOUDINARY_PDF_DELIVERY === 'true';
  if (!isCloudinaryConfigured() || (!isImage && !pdfDeliveryEnabled)) {
    return saveToLocalDisk(fileBuffer, originalName, folder);
  }

  // For non-image files we upload as `raw` and keep the extension in the
  // public_id so the delivered URL ends in `.pdf` with the right content-type.
  const resourceType = options.resource_type || (isImage ? 'image' : 'raw');
  const safeName = sanitizeName(originalName);
  const publicId = resourceType === 'raw' ? safeName : safeName.replace(/\.[^.]+$/, '');

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: `secondhome/${folder}`,
        resource_type: resourceType,
        public_id: publicId,
        ...options,
      },
      (error, result) => {
        if (error) {
          logger.error('CLOUDINARY', 'Upload failed', { error: error.message, folder });
          return reject(new Error(`File upload failed: ${error.message}`));
        }
        logger.info('CLOUDINARY', 'File uploaded', { url: result.secure_url, folder, bytes: result.bytes });
        resolve(result);
      }
    );
    uploadStream.end(fileBuffer);
  });
};

/**
 * Upload several buffers at once.
 */
const uploadMultipleToCloudinary = async (fileBuffers, fileNames, folder = 'uploads') => {
  return Promise.all(fileBuffers.map((buffer, i) => uploadToCloudinary(buffer, fileNames[i], folder)));
};

// ─────────────────────────────────────────────────────────
// Delete
// ─────────────────────────────────────────────────────────
/**
 * Delete a previously uploaded file. Handles both Cloudinary public_ids and
 * local fallback identifiers ("local:folder/file" or a /uploads/... URL).
 */
const deleteFromCloudinary = async (publicIdOrUrl) => {
  if (!publicIdOrUrl) return { skipped: true };

  // Local file?
  const localRelative = publicIdOrUrl.startsWith('local:')
    ? publicIdOrUrl.slice('local:'.length)
    : publicIdOrUrl.includes('/uploads/')
      ? publicIdOrUrl.split('/uploads/')[1]
      : null;

  if (localRelative) {
    const filePath = path.join(UPLOADS_ROOT, localRelative);
    try {
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      return { result: 'ok', storage: 'local' };
    } catch (err) {
      logger.warn('UPLOAD', 'Failed to delete local file', { filePath, error: err.message });
      return { error: err.message };
    }
  }

  try {
    return await cloudinary.uploader.destroy(publicIdOrUrl);
  } catch (error) {
    logger.error('CLOUDINARY', 'Deletion failed', { error: error.message, publicId: publicIdOrUrl });
    return { error: error.message };
  }
};

// ─────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────
/**
 * Derive a deletable identifier from a stored URL.
 */
const extractPublicIdFromUrl = (url) => {
  if (!url) return null;
  if (url.includes('/uploads/')) {
    return `local:${url.split('/uploads/')[1]}`;
  }
  // Cloudinary: between /upload/v<version>/ and the file extension
  const match = url.match(/\/upload\/(?:v\d+\/)?(.+)\.[^.]+$/);
  return match ? match[1] : null;
};

// Backwards-compatible alias used in some modules
const extractPublicId = extractPublicIdFromUrl;

module.exports = {
  cloudinary,
  isCloudinaryConfigured,
  uploadToCloudinary,
  uploadMultipleToCloudinary,
  deleteFromCloudinary,
  extractPublicIdFromUrl,
  extractPublicId,
};
