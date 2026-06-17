'use strict';

const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

const isValidPassword = (password, requireSpecialChar = true, requireNumber = true, requireUppercase = true) => {
  if (password.length < 8) return false;
  if (requireUppercase && !/[A-Z]/.test(password)) return false;
  if (requireNumber && !/\d/.test(password)) return false;
  if (requireSpecialChar && !/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) return false;

  return true;
};

const isValidPhone = (phone) => {
  const phoneRegex = /^[+]?[(]?[0-9]{1,4}[)]?[-\s]?[(]?[0-9]{1,4}[)]?[-\s]?[0-9]{1,9}$/;
  return phoneRegex.test(phone);
};

const isValidRole = (role) => {
  const VALID_ROLES = ['admin', 'warden', 'staff', 'student'];
  return VALID_ROLES.includes(role.toLowerCase());
};

const formatUserResponse = (user) => {
  return {
    id: user.id,
    email: user.email,
    full_name: user.full_name,
    phone: user.phone,
    role: user.role,
    is_active: user.is_active,
    is_verified: user.is_verified,
    last_login: user.last_login,
    created_at: user.created_at,
    updated_at: user.updated_at,
  };
};

module.exports = {
  isValidEmail,
  isValidPassword,
  isValidPhone,
  isValidRole,
  formatUserResponse,
};
