'use strict';

const isValidGender = (gender) => {
  const VALID_GENDERS = ['male', 'female', 'other'];
  return VALID_GENDERS.includes(gender.toLowerCase());
};

const isValidYear = (year) => {
  return year >= 1 && year <= 6 && Number.isInteger(year);
};

const isValidSemester = (semester) => {
  return semester >= 1 && semester <= 12 && Number.isInteger(semester);
};

const isValidDocumentType = (type) => {
  const VALID_TYPES = [
    'national_id',
    'passport',
    'admission_letter',
    'transcript',
    'birth_certificate',
    'health_certificate',
    'other'
  ];
  return VALID_TYPES.includes(type);
};

const formatStudentResponse = (student) => {
  return {
    id: student.id,
    student_id: student.student_id,
    user: student.user,
    date_of_birth: student.date_of_birth,
    gender: student.gender,
    blood_group: student.blood_group,
    address: student.address,
    city: student.city,
    state: student.state,
    country: student.country,
    postal_code: student.postal_code,
    guardian_name: student.guardian_name,
    guardian_phone: student.guardian_phone,
    guardian_email: student.guardian_email,
    guardian_relation: student.guardian_relation,
    admission_date: student.admission_date,
    course: student.course,
    department: student.department,
    year_of_study: student.year_of_study,
    semester: student.semester,
    is_active: student.is_active,
    created_at: student.created_at,
    updated_at: student.updated_at,
  };
};

module.exports = {
  isValidGender,
  isValidYear,
  isValidSemester,
  isValidDocumentType,
  formatStudentResponse,
};
