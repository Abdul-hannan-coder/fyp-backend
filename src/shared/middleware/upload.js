'use strict';
const multer = require('multer');
const path = require('path');

// Configure multer for memory storage (we'll upload to Cloudinary directly)
const storage = multer.memoryStorage();

// File filter for images
const imageFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (extname && mimetype) {
    return cb(null, true);
  } else {
    cb(new Error('Only image files are allowed (jpeg, jpg, png, gif, webp)'));
  }
};

// File filter for documents
const documentFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|pdf|doc|docx/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = /image\/(jpeg|jpg|png)|application\/(pdf|msword|vnd.openxmlformats-officedocument.wordprocessingml.document)/.test(file.mimetype);

  if (extname && mimetype) {
    return cb(null, true);
  } else {
    cb(new Error('Only images and documents are allowed (jpeg, jpg, png, pdf, doc, docx)'));
  }
};

// Upload middleware for profile photos
const uploadProfilePhoto = multer({
  storage,
  fileFilter: imageFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max
  },
}).single('photo');

// Upload middleware for documents
const uploadDocument = multer({
  storage,
  fileFilter: documentFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB max
  },
}).single('document');

// Upload middleware for multiple documents
const uploadMultipleDocuments = multer({
  storage,
  fileFilter: documentFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB max per file
  },
}).array('documents', 5); // Max 5 files

// Upload middleware for room images
const uploadRoomImages = multer({
  storage,
  fileFilter: imageFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max per image
  },
}).array('images', 10); // Max 10 room photos

// File filter for payment proof (images and PDFs only)
const paymentProofFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|pdf|webp/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = /image\/(jpeg|jpg|png|webp)|application\/pdf/.test(file.mimetype);

  if (extname && mimetype) {
    return cb(null, true);
  } else {
    cb(new Error('Only images and PDFs are allowed for payment proof (jpeg, jpg, png, webp, pdf)'));
  }
};

// Upload middleware for payment proof
const uploadPaymentProof = multer({
  storage,
  fileFilter: paymentProofFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max
  },
}).single('proof');

// File filter for general attachments (images, documents, PDFs)
const attachmentFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp|pdf|doc|docx|xls|xlsx|txt/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = /image\/(jpeg|jpg|png|gif|webp)|application\/(pdf|msword|vnd.openxmlformats-officedocument.wordprocessingml.document|vnd.ms-excel|vnd.openxmlformats-officedocument.spreadsheetml.sheet|plain)/.test(file.mimetype);

  if (extname && mimetype) {
    return cb(null, true);
  } else {
    cb(new Error('Allowed file types: images (jpeg, jpg, png, gif, webp), documents (pdf, doc, docx, xls, xlsx, txt)'));
  }
};

// Upload middleware for single attachment (Support tickets, etc.)
const uploadAttachment = multer({
  storage,
  fileFilter: attachmentFilter,
  limits: {
    fileSize: 8 * 1024 * 1024, // 8MB max
  },
}).single('attachment');

// Upload middleware for multiple attachments
const uploadMultipleAttachments = multer({
  storage,
  fileFilter: attachmentFilter,
  limits: {
    fileSize: 8 * 1024 * 1024, // 8MB max per file
  },
}).array('attachments', 5); // Max 5 files

// Error handler middleware for multer
const handleMulterError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'File size too large. Maximum size is 10MB.',
      });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        message: 'Too many files uploaded.',
      });
    }
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }
  
  if (err) {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }
  
  next();
};

module.exports = {
  uploadProfilePhoto,
  uploadDocument,
  uploadMultipleDocuments,
  uploadRoomImages,
  uploadPaymentProof,
  uploadAttachment,
  uploadMultipleAttachments,
  handleMulterError,
};
