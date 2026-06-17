const { verifyAccessToken } = require('../../../shared/utils/jwt');
const { errorResponse } = require('../../../shared/utils/response');
// Import local auth models
const { User, Role } = require('../models');
const { Student } = require('../../student/models');
const { RoomType } = require('../../room/models');

const attachStudentContext = async (user) => {
  const student = await Student.findOne({
    where: { user_id: user.id },
    attributes: ['id', 'student_id', 'user_id'],
  });

  if (student) {
    user.student_id = student.id;
    user.student_profile = student;
  }

  return user;
};

/**
 * Authenticate user with JWT token
 */
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return errorResponse(res, 'No token provided', 401);
    }

    const token = authHeader.substring(7);
    const decoded = verifyAccessToken(token);

    const user = await User.findByPk(decoded.id, {
      include: [{
        model: Role,
        as: 'role',
        attributes: ['id', 'name', 'permissions'],
      }, {
        model: RoomType,
        as: 'preferredRoomType',
        attributes: ['id', 'name', 'capacity', 'base_price'],
      }],
      attributes: { exclude: ['password'] },
    });

    if (!user) return errorResponse(res, 'User not found', 404);
    if (!user.is_active) return errorResponse(res, 'Account is deactivated', 403);

    req.user = await attachStudentContext(user);
    next();
  } catch (error) {
    return errorResponse(res, error.message || 'Authentication failed', 401);
  }
};

/**
 * Check if user is approved by admin
 * Use this middleware on routes where user must be pre-approved
 */
const checkApproval = (req, res, next) => {
  if (!req.user) {
    return errorResponse(res, 'Authentication required', 401);
  }

  if (!req.user.is_approved) {
    return errorResponse(res, 'Admin has not approved your account yet. Please wait for approval.', 403);
  }

  next();
};

/**
 * spec 002: require the user's email to be verified (OTP) before sensitive
 * actions such as paying. Login no longer enforces verification, so gate the
 * money/commitment routes with this.
 */
const checkVerified = (req, res, next) => {
  if (!req.user) return errorResponse(res, 'Authentication required', 401);
  if (!req.user.is_verified) {
    return errorResponse(res, 'Please verify your email to continue.', 403, null, 'EMAIL_NOT_VERIFIED');
  }
  next();
};

const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) return errorResponse(res, 'Authentication required', 401);

    const userRole = req.user.role.name;
    if (!allowedRoles.includes(userRole)) {
      return errorResponse(res, 'You do not have permission to access this resource', 403);
    }

    next();
  };
};

const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      const decoded = verifyAccessToken(token);
      const user = await User.findByPk(decoded.id, {
        include: [
          { model: Role, as: 'role' },
          { model: RoomType, as: 'preferredRoomType' },
        ],
      });
      if (user && user.is_active) req.user = await attachStudentContext(user);
    }
  } catch (error) {
    // ignore
  }
  next();
};

module.exports = {
  authenticate,
  authorize,
  checkApproval,
  checkVerified,
  optionalAuth,
};
