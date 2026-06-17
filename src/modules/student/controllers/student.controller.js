'use strict';
// Import local student models
const { Student, StudentDocument, EmergencyContact } = require('../models');
// Import related models from auth module
const { User, Role } = require('../../auth/models');
const { successResponse, errorResponse } = require('../../../shared/utils/response');
const { uploadToCloudinary, deleteFromCloudinary, extractPublicId } = require('../../../config/cloudinary');
const { Op } = require('sequelize');

// ─────────────────────────────────────────────────────────────────────────────
// CREATE STUDENT
// ─────────────────────────────────────────────────────────────────────────────
const createStudent = async (req, res) => {
  try {
    const {
      user_id,
      student_id,
      date_of_birth,
      gender,
      blood_group,
      address,
      city,
      state,
      country,
      postal_code,
      guardian_name,
      guardian_phone,
      guardian_email,
      guardian_relation,
      admission_date,
      course,
      department,
      year_of_study,
      semester,
      // New profile fields
      bio,
      professional_summary,
      skills,
      interests,
      linkedin_url,
      social_links,
      previous_education,
      certifications,
      national_id,
      national_id_expiry,
      has_disability,
      disability_details,
      medical_info,
      photo_gallery,
    } = req.body;

    // Determine user_id: use provided user_id (admin) or logged-in user (student)
    const targetUserId = user_id || req.user.id;

    // Check if user exists
    const user = await User.findByPk(targetUserId);
    if (!user) {
      return errorResponse(res, 'User not found', 404);
    }

    // Check if student profile already exists for this user
    const existingStudent = await Student.findOne({ where: { user_id: targetUserId } });
    if (existingStudent) {
      return errorResponse(res, 'Student profile already exists for this user', 400);
    }

    // Check if student_id is already taken
    const existingStudentId = await Student.findOne({ where: { student_id } });
    if (existingStudentId) {
      return errorResponse(res, 'Student ID already exists', 400);
    }

    // Create student
    const student = await Student.create({
      user_id: targetUserId,
      student_id,
      date_of_birth,
      gender,
      blood_group,
      address,
      city,
      state,
      country: country || 'Pakistan',
      postal_code,
      guardian_name,
      guardian_phone,
      guardian_email,
      guardian_relation,
      admission_date,
      course,
      department,
      year_of_study,
      semester,
      // New profile fields
      bio,
      professional_summary,
      skills: skills || [],
      interests: interests || [],
      linkedin_url,
      social_links,
      previous_education,
      certifications: certifications || [],
      national_id,
      national_id_expiry,
      has_disability: has_disability || false,
      disability_details,
      medical_info,
      photo_gallery: photo_gallery || [],
    });

    // Fetch student with user info
    const studentWithUser = await Student.findByPk(student.id, {
      include: [{
        model: User,
        as: 'user',
        attributes: ['id', 'email', 'full_name', 'phone', 'is_active'],
        include: [{
          model: Role,
          as: 'role',
          attributes: ['id', 'name'],
        }],
      }],
    });

    return successResponse(
      res,
      { student: studentWithUser },
      'Student profile created successfully',
      201
    );
  } catch (error) {
    console.error('[Student] Create error:', error);
    return errorResponse(res, error.message || 'Failed to create student profile', 500);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET ALL STUDENTS (with pagination, search, filters)
// ─────────────────────────────────────────────────────────────────────────────
const getAllStudents = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      search,
      department,
      year_of_study,
      semester,
      gender,
      is_active,
      sortBy = 'created_at',
      order = 'DESC',
    } = req.query;

    const offset = (parseInt(page) - 1) * parseInt(limit);

    // Build where clause
    const where = {};

    // Role-based filtering: students can only see themselves
    if (req.user.role.name === 'student') {
      where.user_id = req.user.id;
    }

    // Filters
    if (department) where.department = department;
    if (year_of_study) where.year_of_study = parseInt(year_of_study);
    if (semester) where.semester = parseInt(semester);
    if (gender) where.gender = gender;
    if (is_active !== undefined) where.is_active = is_active === 'true';

    // Search functionality
    const userWhere = {};
    if (search) {
      userWhere[Op.or] = [
        { full_name: { [Op.iLike]: `%${search}%` } },
        { email: { [Op.iLike]: `%${search}%` } },
      ];
      where[Op.or] = [
        { student_id: { [Op.iLike]: `%${search}%` } },
      ];
    }

    // Sorting
    let orderClause;
    if (sortBy === 'full_name') {
      orderClause = [[{ model: User, as: 'user' }, 'full_name', order.toUpperCase()]];
    } else {
      orderClause = [[sortBy, order.toUpperCase()]];
    }

    const { count, rows: students } = await Student.findAndCountAll({
      where,
      include: [{
        model: User,
        as: 'user',
        attributes: ['id', 'email', 'full_name', 'phone', 'is_active'],
        where: Object.keys(userWhere).length > 0 ? userWhere : undefined,
        include: [{
          model: Role,
          as: 'role',
          attributes: ['id', 'name'],
        }],
      }],
      limit: parseInt(limit),
      offset,
      order: orderClause,
      distinct: true,
    });

    return successResponse(
      res,
      {
        students,
        pagination: {
          total: count,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(count / parseInt(limit)),
        },
      },
      'Students retrieved successfully'
    );
  } catch (error) {
    console.error('[Student] Get all error:', error);
    return errorResponse(res, error.message || 'Failed to retrieve students', 500);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET STUDENT BY ID
// ─────────────────────────────────────────────────────────────────────────────
const getStudentById = async (req, res) => {
  try {
    const { id } = req.params;

    const student = await Student.findByPk(id, {
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'email', 'full_name', 'phone', 'is_active'],
          include: [{
            model: Role,
            as: 'role',
            attributes: ['id', 'name'],
          }],
        },
        {
          model: StudentDocument,
          as: 'documents',
        },
        {
          model: EmergencyContact,
          as: 'emergencyContacts',
          order: [['is_primary', 'DESC']],
        },
      ],
    });

    if (!student) {
      return errorResponse(res, 'Student not found', 404);
    }

    // Authorization: students can only view their own profile
    if (req.user.role.name === 'student' && student.user_id !== req.user.id) {
      return errorResponse(res, 'Access denied', 403);
    }

    return successResponse(res, { student }, 'Student retrieved successfully');
  } catch (error) {
    console.error('[Student] Get by ID error:', error);
    return errorResponse(res, error.message || 'Failed to retrieve student', 500);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// UPDATE STUDENT
// ─────────────────────────────────────────────────────────────────────────────
const updateStudent = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const student = await Student.findByPk(id);
    if (!student) {
      return errorResponse(res, 'Student not found', 404);
    }

    // Authorization: students can only update their own profile
    if (req.user.role.name === 'student' && student.user_id !== req.user.id) {
      return errorResponse(res, 'Access denied', 403);
    }

    // Update student
    await student.update(updateData);

    // Fetch updated student with associations
    const updatedStudent = await Student.findByPk(id, {
      include: [{
        model: User,
        as: 'user',
        attributes: ['id', 'email', 'full_name', 'phone', 'is_active'],
        include: [{
          model: Role,
          as: 'role',
          attributes: ['id', 'name'],
        }],
      }],
    });

    return successResponse(res, { student: updatedStudent }, 'Student updated successfully');
  } catch (error) {
    console.error('[Student] Update error:', error);
    return errorResponse(res, error.message || 'Failed to update student', 500);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// DELETE STUDENT (soft delete)
// ─────────────────────────────────────────────────────────────────────────────
const deleteStudent = async (req, res) => {
  try {
    const { id } = req.params;

    // Only admin can delete
    if (req.user.role.name !== 'admin') {
      return errorResponse(res, 'Only admins can delete student profiles', 403);
    }

    const student = await Student.findByPk(id);
    if (!student) {
      return errorResponse(res, 'Student not found', 404);
    }

    // Soft delete: set is_active to false
    await student.update({ is_active: false });

    // Also deactivate the associated user account
    await User.update({ is_active: false }, { where: { id: student.user_id } });

    return successResponse(res, null, 'Student profile deactivated successfully');
  } catch (error) {
    console.error('[Student] Delete error:', error);
    return errorResponse(res, error.message || 'Failed to delete student', 500);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// EMERGENCY CONTACTS
// ─────────────────────────────────────────────────────────────────────────────

const createEmergencyContact = async (req, res) => {
  try {
    const { id } = req.params;
    const { contact_name, relationship, phone, email, address, is_primary } = req.body;

    const student = await Student.findByPk(id);
    if (!student) {
      return errorResponse(res, 'Student not found', 404);
    }

    // Authorization
    if (req.user.role.name === 'student' && student.user_id !== req.user.id) {
      return errorResponse(res, 'Access denied', 403);
    }

    // If setting as primary, unset other primary contacts
    if (is_primary) {
      await EmergencyContact.update(
        { is_primary: false },
        { where: { student_id: id } }
      );
    }

    const contact = await EmergencyContact.create({
      student_id: id,
      contact_name,
      relationship,
      phone,
      email,
      address,
      is_primary: is_primary || false,
    });

    return successResponse(res, { contact }, 'Emergency contact added successfully', 201);
  } catch (error) {
    console.error('[Student] Create emergency contact error:', error);
    return errorResponse(res, error.message || 'Failed to add emergency contact', 500);
  }
};

const getEmergencyContacts = async (req, res) => {
  try {
    const { id } = req.params;

    const student = await Student.findByPk(id);
    if (!student) {
      return errorResponse(res, 'Student not found', 404);
    }

    // Authorization
    if (req.user.role.name === 'student' && student.user_id !== req.user.id) {
      return errorResponse(res, 'Access denied', 403);
    }

    const contacts = await EmergencyContact.findAll({
      where: { student_id: id },
      order: [['is_primary', 'DESC'], ['created_at', 'ASC']],
    });

    return successResponse(res, { contacts }, 'Emergency contacts retrieved successfully');
  } catch (error) {
    console.error('[Student] Get emergency contacts error:', error);
    return errorResponse(res, error.message || 'Failed to retrieve emergency contacts', 500);
  }
};

const updateEmergencyContact = async (req, res) => {
  try {
    const { id, contactId } = req.params;
    const updateData = req.body;

    const student = await Student.findByPk(id);
    if (!student) {
      return errorResponse(res, 'Student not found', 404);
    }

    // Authorization
    if (req.user.role.name === 'student' && student.user_id !== req.user.id) {
      return errorResponse(res, 'Access denied', 403);
    }

    const contact = await EmergencyContact.findOne({
      where: { id: contactId, student_id: id },
    });

    if (!contact) {
      return errorResponse(res, 'Emergency contact not found', 404);
    }

    // If setting as primary, unset other primary contacts
    if (updateData.is_primary) {
      await EmergencyContact.update(
        { is_primary: false },
        { where: { student_id: id, id: { [Op.ne]: contactId } } }
      );
    }

    await contact.update(updateData);

    return successResponse(res, { contact }, 'Emergency contact updated successfully');
  } catch (error) {
    console.error('[Student] Update emergency contact error:', error);
    return errorResponse(res, error.message || 'Failed to update emergency contact', 500);
  }
};

const deleteEmergencyContact = async (req, res) => {
  try {
    const { id, contactId } = req.params;

    const student = await Student.findByPk(id);
    if (!student) {
      return errorResponse(res, 'Student not found', 404);
    }

    // Authorization
    if (req.user.role.name === 'student' && student.user_id !== req.user.id) {
      return errorResponse(res, 'Access denied', 403);
    }

    const contact = await EmergencyContact.findOne({
      where: { id: contactId, student_id: id },
    });

    if (!contact) {
      return errorResponse(res, 'Emergency contact not found', 404);
    }

    await contact.destroy();

    return successResponse(res, null, 'Emergency contact deleted successfully');
  } catch (error) {
    console.error('[Student] Delete emergency contact error:', error);
    return errorResponse(res, error.message || 'Failed to delete emergency contact', 500);
  }
};

module.exports = {
  createStudent,
  getAllStudents,
  getStudentById,
  updateStudent,
  deleteStudent,
  createEmergencyContact,
  getEmergencyContacts,
  updateEmergencyContact,
  deleteEmergencyContact,
};


// ─────────────────────────────────────────────────────────────────────────────
// DOCUMENT MANAGEMENT
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Upload profile photo
 */
const uploadProfilePhoto = async (req, res) => {
  try {
    const { id } = req.params;

    if (!req.file) {
      return errorResponse(res, 'No file uploaded', 400);
    }

    const student = await Student.findByPk(id);
    if (!student) {
      return errorResponse(res, 'Student not found', 404);
    }

    // Authorization
    if (req.user.role.name === 'student' && student.user_id !== req.user.id) {
      return errorResponse(res, 'Access denied', 403);
    }

    // Delete old profile photo from Cloudinary if exists
    if (student.profile_image_url) {
      const oldPublicId = extractPublicId(student.profile_image_url);
      if (oldPublicId) {
        await deleteFromCloudinary(oldPublicId).catch(err => 
          console.warn('[Cloudinary] Failed to delete old photo:', err.message)
        );
      }
    }

    // Upload via shared helper (Cloudinary when configured, local disk otherwise)
    const uploadResult = await uploadToCloudinary(
      req.file.buffer,
      req.file.originalname,
      'students/profiles',
      {
        transformation: [
          { width: 500, height: 500, crop: 'fill', gravity: 'face' },
          { quality: 'auto:good' },
          { fetch_format: 'auto' },
        ],
      }
    );

    // Update student profile
    await student.update({ profile_image_url: uploadResult.secure_url });

    return successResponse(
      res,
      {
        profile_image_url: uploadResult.secure_url,
        public_id: uploadResult.public_id,
      },
      'Profile photo uploaded successfully'
    );
  } catch (error) {
    console.error('[Student] Upload profile photo error:', error);
    return errorResponse(res, error.message || 'Failed to upload profile photo', 500);
  }
};

/**
 * Upload student document
 */
const uploadStudentDocument = async (req, res) => {
  try {
    const { id } = req.params;
    const { document_type, document_name } = req.body;

    if (!req.file) {
      return errorResponse(res, 'No file uploaded', 400);
    }

    if (!document_type) {
      return errorResponse(res, 'Document type is required', 400);
    }

    const student = await Student.findByPk(id);
    if (!student) {
      return errorResponse(res, 'Student not found', 404);
    }

    // Authorization
    if (req.user.role.name === 'student' && student.user_id !== req.user.id) {
      return errorResponse(res, 'Access denied', 403);
    }

    // Upload via shared helper (Cloudinary when configured, local disk otherwise)
    const uploadResult = await uploadToCloudinary(
      req.file.buffer,
      req.file.originalname,
      `students/documents/${id}`
    );

    // Save document metadata to database
    const document = await StudentDocument.create({
      student_id: id,
      document_type,
      document_name: document_name || req.file.originalname,
      document_url: uploadResult.secure_url,
      file_size: req.file.size,
      mime_type: req.file.mimetype,
    });

    return successResponse(
      res,
      { document },
      'Document uploaded successfully',
      201
    );
  } catch (error) {
    console.error('[Student] Upload document error:', error);
    return errorResponse(res, error.message || 'Failed to upload document', 500);
  }
};

/**
 * Get all documents for a student
 */
const getStudentDocuments = async (req, res) => {
  try {
    const { id } = req.params;

    const student = await Student.findByPk(id);
    if (!student) {
      return errorResponse(res, 'Student not found', 404);
    }

    // Authorization
    if (req.user.role.name === 'student' && student.user_id !== req.user.id) {
      return errorResponse(res, 'Access denied', 403);
    }

    const documents = await StudentDocument.findAll({
      where: { student_id: id },
      order: [['uploaded_at', 'DESC']],
    });

    return successResponse(res, { documents }, 'Documents retrieved successfully');
  } catch (error) {
    console.error('[Student] Get documents error:', error);
    return errorResponse(res, error.message || 'Failed to retrieve documents', 500);
  }
};

/**
 * Delete a student document
 */
const deleteStudentDocument = async (req, res) => {
  try {
    const { id, documentId } = req.params;

    const student = await Student.findByPk(id);
    if (!student) {
      return errorResponse(res, 'Student not found', 404);
    }

    // Authorization
    if (req.user.role.name === 'student' && student.user_id !== req.user.id) {
      return errorResponse(res, 'Access denied', 403);
    }

    const document = await StudentDocument.findOne({
      where: { id: documentId, student_id: id },
    });

    if (!document) {
      return errorResponse(res, 'Document not found', 404);
    }

    // Delete from Cloudinary
    const publicId = extractPublicId(document.document_url);
    if (publicId) {
      await deleteFromCloudinary(publicId).catch(err =>
        console.warn('[Cloudinary] Failed to delete document:', err.message)
      );
    }

    // Delete from database
    await document.destroy();

    return successResponse(res, null, 'Document deleted successfully');
  } catch (error) {
    console.error('[Student] Delete document error:', error);
    return errorResponse(res, error.message || 'Failed to delete document', 500);
  }
};

module.exports = {
  createStudent,
  getAllStudents,
  getStudentById,
  updateStudent,
  deleteStudent,
  createEmergencyContact,
  getEmergencyContacts,
  updateEmergencyContact,
  deleteEmergencyContact,
  uploadProfilePhoto,
  uploadStudentDocument,
  getStudentDocuments,
  deleteStudentDocument,
};


// ─────────────────────────────────────────────────────────────────────────────
// BULK OPERATIONS (CSV Import/Export)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Export students to CSV
 */
const exportStudentsToCSV = async (req, res) => {
  try {
    // Only admin and warden can export
    if (!['admin', 'warden'].includes(req.user.role.name)) {
      return errorResponse(res, 'Access denied', 403);
    }

    const {
      department,
      year_of_study,
      semester,
      gender,
      is_active,
    } = req.query;

    // Build where clause
    const where = {};
    if (department) where.department = department;
    if (year_of_study) where.year_of_study = parseInt(year_of_study);
    if (semester) where.semester = parseInt(semester);
    if (gender) where.gender = gender;
    if (is_active !== undefined) where.is_active = is_active === 'true';

    const students = await Student.findAll({
      where,
      include: [{
        model: User,
        as: 'user',
        attributes: ['email', 'full_name', 'phone'],
      }],
      order: [['student_id', 'ASC']],
    });

    // Generate CSV
    const csvHeader = [
      'Student ID',
      'Full Name',
      'Email',
      'Phone',
      'Date of Birth',
      'Gender',
      'Blood Group',
      'Address',
      'City',
      'State',
      'Country',
      'Postal Code',
      'Guardian Name',
      'Guardian Phone',
      'Guardian Email',
      'Guardian Relation',
      'Admission Date',
      'Course',
      'Department',
      'Year of Study',
      'Semester',
      'Status',
    ].join(',');

    const csvRows = students.map(student => {
      return [
        student.student_id,
        `"${student.user.full_name}"`,
        student.user.email,
        student.user.phone || '',
        student.date_of_birth,
        student.gender,
        student.blood_group || '',
        `"${student.address || ''}"`,
        student.city || '',
        student.state || '',
        student.country || '',
        student.postal_code || '',
        `"${student.guardian_name}"`,
        student.guardian_phone,
        student.guardian_email || '',
        student.guardian_relation || '',
        student.admission_date,
        student.course || '',
        student.department || '',
        student.year_of_study || '',
        student.semester || '',
        student.is_active ? 'Active' : 'Inactive',
      ].join(',');
    });

    const csv = [csvHeader, ...csvRows].join('\n');

    // Set headers for file download
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=students_${Date.now()}.csv`);
    
    return res.send(csv);
  } catch (error) {
    console.error('[Student] Export CSV error:', error);
    return errorResponse(res, error.message || 'Failed to export students', 500);
  }
};

/**
 * Import students from CSV
 */
const importStudentsFromCSV = async (req, res) => {
  try {
    // Only admin can import
    if (req.user.role.name !== 'admin') {
      return errorResponse(res, 'Only admins can import students', 403);
    }

    if (!req.file) {
      return errorResponse(res, 'No CSV file uploaded', 400);
    }

    // Parse CSV
    const csvData = req.file.buffer.toString('utf-8');
    const lines = csvData.split('\n').filter(line => line.trim());
    
    if (lines.length < 2) {
      return errorResponse(res, 'CSV file is empty or invalid', 400);
    }

    const headers = lines[0].split(',').map(h => h.trim());
    const results = {
      success: [],
      errors: [],
      total: lines.length - 1,
    };

    // Get student role
    const studentRole = await Role.findOne({ where: { name: 'student' } });
    if (!studentRole) {
      return errorResponse(res, 'Student role not found in database', 500);
    }

    // Process each row
    for (let i = 1; i < lines.length; i++) {
      try {
        const values = lines[i].split(',').map(v => v.trim().replace(/^"|"$/g, ''));
        const rowData = {};
        
        headers.forEach((header, index) => {
          rowData[header] = values[index] || null;
        });

        // Validate required fields
        if (!rowData['Student ID'] || !rowData['Full Name'] || !rowData['Email']) {
          results.errors.push({
            row: i + 1,
            error: 'Missing required fields (Student ID, Full Name, Email)',
            data: rowData,
          });
          continue;
        }

        // Check if user already exists
        let user = await User.findOne({ where: { email: rowData['Email'] } });
        
        if (!user) {
          // Create user
          user = await User.create({
            email: rowData['Email'],
            password: 'ChangeMe123!', // Default password
            full_name: rowData['Full Name'],
            phone: rowData['Phone'] || null,
            role_id: studentRole.id,
            is_verified: false,
          });
        }

        // Check if student profile already exists
        const existingStudent = await Student.findOne({
          where: { student_id: rowData['Student ID'] },
        });

        if (existingStudent) {
          results.errors.push({
            row: i + 1,
            error: 'Student ID already exists',
            data: rowData,
          });
          continue;
        }

        // Create student profile
        await Student.create({
          user_id: user.id,
          student_id: rowData['Student ID'],
          date_of_birth: rowData['Date of Birth'] || null,
          gender: rowData['Gender']?.toLowerCase() || 'other',
          blood_group: rowData['Blood Group'] || null,
          address: rowData['Address'] || null,
          city: rowData['City'] || null,
          state: rowData['State'] || null,
          country: rowData['Country'] || 'Pakistan',
          postal_code: rowData['Postal Code'] || null,
          guardian_name: rowData['Guardian Name'] || 'N/A',
          guardian_phone: rowData['Guardian Phone'] || 'N/A',
          guardian_email: rowData['Guardian Email'] || null,
          guardian_relation: rowData['Guardian Relation'] || null,
          admission_date: rowData['Admission Date'] || new Date(),
          course: rowData['Course'] || null,
          department: rowData['Department'] || null,
          year_of_study: rowData['Year of Study'] ? parseInt(rowData['Year of Study']) : null,
          semester: rowData['Semester'] ? parseInt(rowData['Semester']) : null,
        });

        results.success.push({
          row: i + 1,
          student_id: rowData['Student ID'],
          name: rowData['Full Name'],
        });
      } catch (error) {
        results.errors.push({
          row: i + 1,
          error: error.message,
          data: lines[i],
        });
      }
    }

    return successResponse(
      res,
      {
        imported: results.success.length,
        failed: results.errors.length,
        total: results.total,
        success: results.success,
        errors: results.errors,
      },
      `Import completed: ${results.success.length} successful, ${results.errors.length} failed`,
      201
    );
  } catch (error) {
    console.error('[Student] Import CSV error:', error);
    return errorResponse(res, error.message || 'Failed to import students', 500);
  }
};

module.exports = {
  createStudent,
  getAllStudents,
  getStudentById,
  updateStudent,
  deleteStudent,
  createEmergencyContact,
  getEmergencyContacts,
  updateEmergencyContact,
  deleteEmergencyContact,
  uploadProfilePhoto,
  uploadStudentDocument,
  getStudentDocuments,
  deleteStudentDocument,
  exportStudentsToCSV,
  importStudentsFromCSV,
};
