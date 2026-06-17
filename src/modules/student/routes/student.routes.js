'use strict';
const express = require('express');
const router = express.Router();
const studentController = require('../controllers/student.controller');
const { authenticate, authorize, checkApproval } = require('../../auth/middleware/auth.middleware');
const validate = require('../../../shared/middleware/validate');
const { uploadProfilePhoto, uploadDocument, handleMulterError } = require('../../../shared/middleware/upload');
const multer = require('multer');

// CSV upload configuration
const csvUpload = multer({
  storage: multer.memoryStorage(),
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed'));
    }
  },
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
}).single('file');
const {
  createStudentValidation,
  updateStudentValidation,
  getStudentByIdValidation,
  listStudentsValidation,
  createEmergencyContactValidation,
  updateEmergencyContactValidation,
  studentDocumentParamValidation,
} = require('../validations/student.validation');

// ─────────────────────────────────────────────────────────────────────────────
// STUDENT ROUTES
// ─────────────────────────────────────────────────────────────────────────────

// Create student profile
router.post(
  '/',
  authenticate,
  createStudentValidation,
  validate,
  studentController.createStudent
);

// Get all students (with pagination, search, filters)
router.get(
  '/',
  authenticate,
  listStudentsValidation,
  validate,
  studentController.getAllStudents
);

// ─────────────────────────────────────────────────────────────────────────────
// BULK OPERATIONS (CSV Import/Export)
// Keep these before /:id so static paths are not treated as student UUIDs.
// ─────────────────────────────────────────────────────────────────────────────

// Export students to CSV — Admin & Warden only
router.get(
  '/export/csv',
  authenticate,
  authorize('admin', 'warden'),
  studentController.exportStudentsToCSV
);

// Import students from CSV — Admin only
router.post(
  '/import/csv',
  authenticate,
  authorize('admin'),
  csvUpload,
  handleMulterError,
  studentController.importStudentsFromCSV
);

// Get student by ID
router.get(
  '/:id',
  authenticate,
  getStudentByIdValidation,
  validate,
  studentController.getStudentById
);

// Update student
router.put(
  '/:id',
  authenticate,
  updateStudentValidation,
  validate,
  studentController.updateStudent
);

// Delete student (soft delete) — Admin only
router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  getStudentByIdValidation,
  validate,
  studentController.deleteStudent
);

// ─────────────────────────────────────────────────────────────────────────────
// EMERGENCY CONTACT ROUTES
// ─────────────────────────────────────────────────────────────────────────────

// Create emergency contact
router.post(
  '/:id/emergency-contacts',
  authenticate,
  createEmergencyContactValidation,
  validate,
  studentController.createEmergencyContact
);

// Get all emergency contacts for a student
router.get(
  '/:id/emergency-contacts',
  authenticate,
  getStudentByIdValidation,
  validate,
  studentController.getEmergencyContacts
);

// Update emergency contact
router.put(
  '/:id/emergency-contacts/:contactId',
  authenticate,
  updateEmergencyContactValidation,
  validate,
  studentController.updateEmergencyContact
);

// Delete emergency contact
router.delete(
  '/:id/emergency-contacts/:contactId',
  authenticate,
  updateEmergencyContactValidation,
  validate,
  studentController.deleteEmergencyContact
);

// ─────────────────────────────────────────────────────────────────────────────
// DOCUMENT MANAGEMENT ROUTES
// ─────────────────────────────────────────────────────────────────────────────

// Upload profile photo
router.post(
  '/:id/profile-photo',
  authenticate,
  checkApproval,
  getStudentByIdValidation,
  validate,
  uploadProfilePhoto,
  handleMulterError,
  studentController.uploadProfilePhoto
);

// Upload student document
router.post(
  '/:id/documents',
  authenticate,
  checkApproval,
  getStudentByIdValidation,
  validate,
  uploadDocument,
  handleMulterError,
  studentController.uploadStudentDocument
);

// Get all documents for a student
router.get(
  '/:id/documents',
  authenticate,
  getStudentByIdValidation,
  validate,
  studentController.getStudentDocuments
);

// Delete a document
router.delete(
  '/:id/documents/:documentId',
  authenticate,
  studentDocumentParamValidation,
  validate,
  studentController.deleteStudentDocument
);

module.exports = router;
