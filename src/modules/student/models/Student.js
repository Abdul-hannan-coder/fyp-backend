'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const Student = sequelize.define('Student', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  user_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'users', key: 'id' },
    comment: 'Foreign key to users table',
  },
  student_id: {
    type: DataTypes.STRING(50),
    allowNull: false,
    comment: 'University student ID',
  },
  date_of_birth: {
    type: DataTypes.DATEONLY,
    allowNull: false,
  },
  gender: {
    type: DataTypes.STRING(10),
    allowNull: false,
    validate: {
      isIn: [['male', 'female', 'other']],
    },
  },
  blood_group: {
    type: DataTypes.STRING(5),
    allowNull: true,
    validate: {
      isIn: [['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']],
    },
  },
  address: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  city: {
    type: DataTypes.STRING(100),
    allowNull: true,
  },
  state: {
    type: DataTypes.STRING(100),
    allowNull: true,
  },
  country: {
    type: DataTypes.STRING(100),
    defaultValue: 'Pakistan',
  },
  postal_code: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  guardian_name: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  guardian_phone: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  guardian_email: {
    type: DataTypes.STRING(255),
    allowNull: true,
    validate: { isEmail: true },
  },
  guardian_relation: {
    type: DataTypes.STRING(50),
    allowNull: true,
    comment: 'father, mother, guardian',
  },
  admission_date: {
    type: DataTypes.DATEONLY,
    allowNull: false,
  },
  course: {
    type: DataTypes.STRING(100),
    allowNull: true,
  },
  department: {
    type: DataTypes.STRING(100),
    allowNull: true,
  },
  year_of_study: {
    type: DataTypes.INTEGER,
    allowNull: true,
    validate: {
      min: 1,
      max: 6,
    },
  },
  semester: {
    type: DataTypes.INTEGER,
    allowNull: true,
    validate: {
      min: 1,
      max: 12,
    },
  },
  profile_image_url: {
    type: DataTypes.TEXT,
    allowNull: true,
  },

  // ── Personal Profile Enhancement ────────────────────────────────
  bio: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Personal bio or description',
  },
  professional_summary: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Career goals and professional aspirations',
  },
  
  // ── Skills, Interests & Hobbies (JSON) ──────────────────────────
  skills: {
    type: DataTypes.JSON,
    allowNull: true,
    defaultValue: [],
    comment: 'Array of skills: ["JavaScript", "React", ...]',
  },
  interests: {
    type: DataTypes.JSON,
    allowNull: true,
    defaultValue: [],
    comment: 'Array of interests/hobbies: ["Sports", "Coding", ...]',
  },
  
  // ── Social & Professional Links ─────────────────────────────────
  linkedin_url: {
    type: DataTypes.STRING(500),
    allowNull: true,
    validate: { isUrl: true },
  },
  social_links: {
    type: DataTypes.JSON,
    allowNull: true,
    comment: 'Object with social profiles: { twitter, instagram, github, facebook }',
  },
  
  // ── Education & Qualifications ──────────────────────────────────
  previous_education: {
    type: DataTypes.JSON,
    allowNull: true,
    comment: 'Array of previous education: [{ school, year, grade }, ...]',
  },
  certifications: {
    type: DataTypes.JSON,
    allowNull: true,
    defaultValue: [],
    comment: 'Array of certifications: [{ name, issuer, date }, ...]',
  },
  
  // ── Identity & Legal Documents ──────────────────────────────────
  national_id: {
    type: DataTypes.STRING(50),
    allowNull: true,
    comment: 'CNIC, Passport, or National ID number',
  },
  national_id_expiry: {
    type: DataTypes.DATEONLY,
    allowNull: true,
    comment: 'ID expiry date',
  },
  
  // ── Special Needs & Accessibility ──────────────────────────────
  has_disability: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  disability_details: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Detailed disability / special needs information',
  },
  
  // ── Health & Medical Information (Private) ──────────────────────
  medical_info: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Allergies, medications, or other medical information (confidential)',
  },
  
  // ── Photo Gallery ───────────────────────────────────────────────
  photo_gallery: {
    type: DataTypes.JSON,
    allowNull: true,
    defaultValue: [],
    comment: 'Array of additional photo URLs: [url1, url2, ...]',
  },

  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  tableName: 'students',
  timestamps: true,
  underscored: true,
  indexes: [
    { unique: true, fields: ['user_id'] },
    { unique: true, fields: ['student_id'] },
    { fields: ['admission_date'] },
    { fields: ['department'] },
    { fields: ['is_active'] },
  ],
});

module.exports = Student;
