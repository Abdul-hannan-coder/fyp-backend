'use strict';

const STUDENT_CONSTANTS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
  DEFAULT_SORT_BY: 'created_at',
  DEFAULT_ORDER: 'DESC',
  VALID_GENDERS: ['male', 'female', 'other'],
  VALID_DOCUMENT_TYPES: [
    'national_id',
    'passport',
    'admission_letter',
    'transcript',
    'birth_certificate',
    'health_certificate',
    'other',
  ],
  DOCUMENT_MAX_SIZE_MB: 5,
  SEARCHABLE_FIELDS: ['full_name', 'email', 'student_id'],
  FILTERABLE_FIELDS: ['department', 'year_of_study', 'semester', 'gender', 'is_active'],
  VALID_YEARS: [1, 2, 3, 4, 5, 6],
  VALID_SEMESTERS: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
};

module.exports = STUDENT_CONSTANTS;
