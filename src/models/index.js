const { sequelize } = require('../config/database');
const logger = require('../shared/utils/logger');

// Import models from module-level index files
const { User, Role, RefreshToken } = require('../modules/auth/models');
const { Student, StudentDocument, EmergencyContact } = require('../modules/student/models');
const { Block, Floor, RoomType, Room, RoomImage, RoomInspectionLog, Amenity, RoomTypeImage, RoomPackage, PackageIncentive } = require('../modules/room/models');
const { Allocation, AllocationRequest, RoomTransfer } = require('../modules/allocation/models');
const { FeeStructure, Payment, Refund, PaymentProof } = require('../modules/fee/models');
const { SupportTicket, TicketComment } = require('../modules/support/models');
const { Visitor, VisitorLog } = require('../modules/visitor/models');
const { Attendance, LeaveType, LeaveRequest } = require('../modules/attendance/models');
const { MessPlan, MealMenu, MessSubscription, MessBilling } = require('../modules/mess/models');
const { Announcement, AnnouncementRead } = require('../modules/announcement/models');
const { AssetCategory, Asset, AssetAllocation, AssetMaintenance } = require('../modules/asset/models');
const { StaffRole, Staff, StaffDuty, StaffSchedule } = require('../modules/staff/models');
const { Report, Dashboard, KPI, AuditSnapshot } = require('../modules/reports/models');

// ============================================
// AUTHENTICATION & AUTHORIZATION ASSOCIATIONS
// ============================================
Role.hasMany(User, { foreignKey: 'role_id', as: 'users' });
User.belongsTo(Role, { foreignKey: 'role_id', as: 'role' });
User.belongsTo(RoomType, { foreignKey: 'preferred_room_type_id', as: 'preferredRoomType' });
// spec 002: package chosen at signup (drives reservation on approval)
User.belongsTo(RoomPackage, { foreignKey: 'selected_package_id', as: 'selectedPackage' });
RoomPackage.hasMany(User, { foreignKey: 'selected_package_id', as: 'selectingUsers' });
// Room is the bookable unit — the room chosen at signup drives reservation.
User.belongsTo(Room, { foreignKey: 'selected_room_id', as: 'selectedRoom' });
Room.hasMany(User, { foreignKey: 'selected_room_id', as: 'selectingUsers' });

User.hasMany(RefreshToken, { foreignKey: 'user_id', as: 'refreshTokens' });
RefreshToken.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// ============================================
// STUDENT MANAGEMENT ASSOCIATIONS
// ============================================
User.hasOne(Student, { foreignKey: 'user_id', as: 'student' });
Student.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

Student.hasMany(StudentDocument, { foreignKey: 'student_id', as: 'documents' });
StudentDocument.belongsTo(Student, { foreignKey: 'student_id', as: 'student' });

Student.hasMany(EmergencyContact, { foreignKey: 'student_id', as: 'emergencyContacts' });
EmergencyContact.belongsTo(Student, { foreignKey: 'student_id', as: 'student' });

// ============================================
// ROOM MANAGEMENT ASSOCIATIONS
// ============================================
Block.hasMany(Floor, { foreignKey: 'block_id', as: 'floors' });
Floor.belongsTo(Block, { foreignKey: 'block_id', as: 'block' });

Floor.hasMany(Room, { foreignKey: 'floor_id', as: 'rooms' });
Room.belongsTo(Floor, { foreignKey: 'floor_id', as: 'floor' });

RoomType.hasMany(Room, { foreignKey: 'room_type_id', as: 'rooms' });
Room.belongsTo(RoomType, { foreignKey: 'room_type_id', as: 'roomType' });

Room.hasMany(RoomImage, { foreignKey: 'room_id', as: 'images', onDelete: 'CASCADE' });
RoomImage.belongsTo(Room, { foreignKey: 'room_id', as: 'room' });
User.hasMany(RoomImage, { foreignKey: 'uploaded_by', as: 'uploadedRoomImages', onDelete: 'SET NULL' });
RoomImage.belongsTo(User, { foreignKey: 'uploaded_by', as: 'uploadedBy' });

Room.hasMany(RoomInspectionLog, { foreignKey: 'room_id', as: 'inspectionLogs', onDelete: 'CASCADE' });
RoomInspectionLog.belongsTo(Room, { foreignKey: 'room_id', as: 'room' });
User.hasMany(RoomInspectionLog, { foreignKey: 'inspected_by', as: 'roomInspections', onDelete: 'SET NULL' });
RoomInspectionLog.belongsTo(User, { foreignKey: 'inspected_by', as: 'inspector' });

// Priced amenities — room types carry defaults, rooms can override.
RoomType.belongsToMany(Amenity, { through: 'room_type_amenities', as: 'amenities', foreignKey: 'room_type_id', otherKey: 'amenity_id' });
Amenity.belongsToMany(RoomType, { through: 'room_type_amenities', as: 'roomTypes', foreignKey: 'amenity_id', otherKey: 'room_type_id' });

Room.belongsToMany(Amenity, { through: 'room_amenities', as: 'amenities', foreignKey: 'room_id', otherKey: 'amenity_id' });
Amenity.belongsToMany(Room, { through: 'room_amenities', as: 'rooms', foreignKey: 'amenity_id', otherKey: 'room_id' });

// ── Flatten (spec 002): rooms can belong directly to a block (location label) ──
Block.hasMany(Room, { foreignKey: 'block_id', as: 'rooms' });
Room.belongsTo(Block, { foreignKey: 'block_id', as: 'block' });

// ── Room packages (spec 002): room + priced incentives published to landing ──
Room.hasMany(RoomPackage, { foreignKey: 'room_id', as: 'packages' });
RoomPackage.belongsTo(Room, { foreignKey: 'room_id', as: 'room' });
RoomPackage.belongsToMany(Amenity, { through: PackageIncentive, as: 'incentives', foreignKey: 'package_id', otherKey: 'amenity_id' });
Amenity.belongsToMany(RoomPackage, { through: PackageIncentive, as: 'packages', foreignKey: 'amenity_id', otherKey: 'package_id' });
RoomPackage.hasMany(PackageIncentive, { foreignKey: 'package_id', as: 'incentiveLinks', onDelete: 'CASCADE' });
PackageIncentive.belongsTo(RoomPackage, { foreignKey: 'package_id', as: 'package' });
PackageIncentive.belongsTo(Amenity, { foreignKey: 'amenity_id', as: 'amenity' });
User.hasMany(RoomPackage, { foreignKey: 'created_by', as: 'createdPackages', onDelete: 'SET NULL' });
RoomPackage.belongsTo(User, { foreignKey: 'created_by', as: 'creator' });
RoomPackage.hasMany(Payment, { foreignKey: 'package_id', as: 'payments' });
Payment.belongsTo(RoomPackage, { foreignKey: 'package_id', as: 'package' });

// Room type photos
RoomType.hasMany(RoomTypeImage, { foreignKey: 'room_type_id', as: 'images', onDelete: 'CASCADE' });
RoomTypeImage.belongsTo(RoomType, { foreignKey: 'room_type_id', as: 'roomType' });
User.hasMany(RoomTypeImage, { foreignKey: 'uploaded_by', as: 'uploadedRoomTypeImages', onDelete: 'SET NULL' });
RoomTypeImage.belongsTo(User, { foreignKey: 'uploaded_by', as: 'uploadedBy' });

// ============================================
// ALLOCATION MANAGEMENT ASSOCIATIONS
// ============================================
Student.hasMany(Allocation, { foreignKey: 'student_id', as: 'allocations' });
Allocation.belongsTo(Student, { foreignKey: 'student_id', as: 'student' });

Room.hasMany(Allocation, { foreignKey: 'room_id', as: 'allocations' });
Allocation.belongsTo(Room, { foreignKey: 'room_id', as: 'room' });

User.hasMany(Allocation, { foreignKey: 'allocated_by', as: 'allocatedRooms', onDelete: 'SET NULL' });
Allocation.belongsTo(User, { foreignKey: 'allocated_by', as: 'allocator' });

// Allocation Request associations
Student.hasMany(AllocationRequest, { foreignKey: 'student_id', as: 'allocationRequests' });
AllocationRequest.belongsTo(Student, { foreignKey: 'student_id', as: 'student' });

RoomType.hasMany(AllocationRequest, { foreignKey: 'preferred_room_type_id', as: 'allocationRequests' });
AllocationRequest.belongsTo(RoomType, { foreignKey: 'preferred_room_type_id', as: 'preferredRoomType' });

Block.hasMany(AllocationRequest, { foreignKey: 'preferred_block_id', as: 'allocationRequests' });
AllocationRequest.belongsTo(Block, { foreignKey: 'preferred_block_id', as: 'preferredBlock' });

// spec 002: a request can reference the package selected at signup
RoomPackage.hasMany(AllocationRequest, { foreignKey: 'package_id', as: 'allocationRequests' });
AllocationRequest.belongsTo(RoomPackage, { foreignKey: 'package_id', as: 'package' });

User.hasMany(AllocationRequest, { foreignKey: 'reviewed_by', as: 'reviewedRequests', onDelete: 'SET NULL' });
AllocationRequest.belongsTo(User, { foreignKey: 'reviewed_by', as: 'reviewer' });

Room.hasMany(AllocationRequest, { foreignKey: 'allocated_room_id', as: 'allocationRequests' });
AllocationRequest.belongsTo(Room, { foreignKey: 'allocated_room_id', as: 'allocatedRoom' });

// Room Transfer associations
Student.hasMany(RoomTransfer, { foreignKey: 'student_id', as: 'roomTransfers' });
RoomTransfer.belongsTo(Student, { foreignKey: 'student_id', as: 'student' });

Allocation.hasMany(RoomTransfer, { foreignKey: 'current_allocation_id', as: 'transfers' });
RoomTransfer.belongsTo(Allocation, { foreignKey: 'current_allocation_id', as: 'currentAllocation' });

Room.hasMany(RoomTransfer, { foreignKey: 'from_room_id', as: 'transfersFrom' });
RoomTransfer.belongsTo(Room, { foreignKey: 'from_room_id', as: 'fromRoom' });

Room.hasMany(RoomTransfer, { foreignKey: 'to_room_id', as: 'transfersTo' });
RoomTransfer.belongsTo(Room, { foreignKey: 'to_room_id', as: 'toRoom' });

RoomType.hasMany(RoomTransfer, { foreignKey: 'preferred_room_type_id', as: 'transferRequests' });
RoomTransfer.belongsTo(RoomType, { foreignKey: 'preferred_room_type_id', as: 'preferredRoomType' });

User.hasMany(RoomTransfer, { foreignKey: 'reviewed_by', as: 'reviewedTransfers', onDelete: 'SET NULL' });
RoomTransfer.belongsTo(User, { foreignKey: 'reviewed_by', as: 'reviewer' });

// ============================================
// FEE MANAGEMENT ASSOCIATIONS
// ============================================
RoomType.hasMany(FeeStructure, { foreignKey: 'room_type_id', as: 'feeStructures' });
FeeStructure.belongsTo(RoomType, { foreignKey: 'room_type_id', as: 'roomType' });

User.hasMany(FeeStructure, { foreignKey: 'created_by', as: 'createdFeeStructures', onDelete: 'SET NULL' });
FeeStructure.belongsTo(User, { foreignKey: 'created_by', as: 'creator' });

Student.hasMany(Payment, { foreignKey: 'student_id', as: 'payments' });
Payment.belongsTo(Student, { foreignKey: 'student_id', as: 'student' });

Allocation.hasMany(Payment, { foreignKey: 'allocation_id', as: 'payments' });
Payment.belongsTo(Allocation, { foreignKey: 'allocation_id', as: 'allocation' });

FeeStructure.hasMany(Payment, { foreignKey: 'fee_structure_id', as: 'payments' });
Payment.belongsTo(FeeStructure, { foreignKey: 'fee_structure_id', as: 'feeStructure' });

User.hasMany(Payment, { foreignKey: 'verified_by', as: 'verifiedPayments', onDelete: 'SET NULL' });
Payment.belongsTo(User, { foreignKey: 'verified_by', as: 'verifier' });

Payment.hasMany(Refund, { foreignKey: 'payment_id', as: 'refunds' });
Refund.belongsTo(Payment, { foreignKey: 'payment_id', as: 'payment' });

Student.hasMany(Refund, { foreignKey: 'student_id', as: 'refunds' });
Refund.belongsTo(Student, { foreignKey: 'student_id', as: 'student' });

User.hasMany(Refund, { foreignKey: 'approved_by', as: 'approvedRefunds', onDelete: 'SET NULL' });
Refund.belongsTo(User, { foreignKey: 'approved_by', as: 'approver' });

// Payment Proof associations
Payment.hasMany(PaymentProof, { foreignKey: 'payment_id', as: 'proofs', onDelete: 'CASCADE' });
PaymentProof.belongsTo(Payment, { foreignKey: 'payment_id', as: 'payment' });

Student.hasMany(PaymentProof, { foreignKey: 'student_id', as: 'paymentProofs' });
PaymentProof.belongsTo(Student, { foreignKey: 'student_id', as: 'student' });

User.hasMany(PaymentProof, { foreignKey: 'verified_by', as: 'verifiedPaymentProofs', onDelete: 'SET NULL' });
PaymentProof.belongsTo(User, { foreignKey: 'verified_by', as: 'verifier' });

// ============================================
// SUPPORT MANAGEMENT ASSOCIATIONS
// ============================================
Student.hasMany(SupportTicket, { foreignKey: 'student_id', as: 'supportTickets' });
SupportTicket.belongsTo(Student, { foreignKey: 'student_id', as: 'student' });

User.hasMany(SupportTicket, { foreignKey: 'admin_id', as: 'assignedTickets', onDelete: 'SET NULL' });
SupportTicket.belongsTo(User, { foreignKey: 'admin_id', as: 'admin' });

SupportTicket.hasMany(TicketComment, { foreignKey: 'ticket_id', as: 'comments', onDelete: 'CASCADE' });
TicketComment.belongsTo(SupportTicket, { foreignKey: 'ticket_id', as: 'ticket' });

User.hasMany(TicketComment, { foreignKey: 'user_id', as: 'ticketComments' });
TicketComment.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// ============================================
// VISITOR MANAGEMENT ASSOCIATIONS
// ============================================
Student.hasMany(Visitor, { foreignKey: 'student_id', as: 'visitors' });
Visitor.belongsTo(Student, { foreignKey: 'student_id', as: 'student' });

User.hasMany(Visitor, { foreignKey: 'documented_by', as: 'documentedVisitors', onDelete: 'SET NULL' });
Visitor.belongsTo(User, { foreignKey: 'documented_by', as: 'documentor' });

Visitor.hasMany(VisitorLog, { foreignKey: 'visitor_id', as: 'logs', onDelete: 'CASCADE' });
VisitorLog.belongsTo(Visitor, { foreignKey: 'visitor_id', as: 'visitor' });

User.hasMany(VisitorLog, { foreignKey: 'performed_by', as: 'visitorLogs' });
VisitorLog.belongsTo(User, { foreignKey: 'performed_by', as: 'performedBy' });

// ============================================
// ATTENDANCE & LEAVE MANAGEMENT ASSOCIATIONS
// ============================================
Student.hasMany(Attendance, { foreignKey: 'student_id', as: 'attendanceRecords' });
Attendance.belongsTo(Student, { foreignKey: 'student_id', as: 'student' });

User.hasMany(Attendance, { foreignKey: 'marked_by', as: 'markedAttendance' });
Attendance.belongsTo(User, { foreignKey: 'marked_by', as: 'marker' });

Student.hasMany(LeaveRequest, { foreignKey: 'student_id', as: 'leaveRequests' });
LeaveRequest.belongsTo(Student, { foreignKey: 'student_id', as: 'student' });

LeaveType.hasMany(LeaveRequest, { foreignKey: 'leave_type_id', as: 'leaveRequests' });
LeaveRequest.belongsTo(LeaveType, { foreignKey: 'leave_type_id', as: 'leaveType' });

User.hasMany(LeaveRequest, { foreignKey: 'approved_by', as: 'reviewedLeaveRequests' });
LeaveRequest.belongsTo(User, { foreignKey: 'approved_by', as: 'approver' });

// ============================================
// MESS MANAGEMENT ASSOCIATIONS
// ============================================
Student.hasMany(MessSubscription, { foreignKey: 'student_id', as: 'messSubscriptions' });
MessSubscription.belongsTo(Student, { foreignKey: 'student_id', as: 'student' });

MessPlan.hasMany(MessSubscription, { foreignKey: 'mess_plan_id', as: 'subscriptions' });
MessSubscription.belongsTo(MessPlan, { foreignKey: 'mess_plan_id', as: 'messPlan' });

Student.hasMany(MessBilling, { foreignKey: 'student_id', as: 'messBillingRecords' });
MessBilling.belongsTo(Student, { foreignKey: 'student_id', as: 'student' });

MessSubscription.hasMany(MessBilling, { foreignKey: 'mess_subscription_id', as: 'bills' });
MessBilling.belongsTo(MessSubscription, { foreignKey: 'mess_subscription_id', as: 'subscription' });

User.hasMany(MealMenu, { foreignKey: 'created_by', as: 'createdMealMenus' });
MealMenu.belongsTo(User, { foreignKey: 'created_by', as: 'creator' });

User.hasMany(MessBilling, { foreignKey: 'generated_by', as: 'generatedMessBills' });
MessBilling.belongsTo(User, { foreignKey: 'generated_by', as: 'generator' });

// ============================================
// ANNOUNCEMENT MANAGEMENT ASSOCIATIONS
// ============================================
User.hasMany(Announcement, { foreignKey: 'created_by', as: 'announcementsCreated', onDelete: 'SET NULL' });
Announcement.belongsTo(User, { foreignKey: 'created_by', as: 'creator' });

Floor.hasMany(Announcement, { foreignKey: 'target_floor_id', as: 'targetAnnouncements' });
Announcement.belongsTo(Floor, { foreignKey: 'target_floor_id', as: 'targetFloor' });

Announcement.hasMany(AnnouncementRead, { foreignKey: 'announcement_id', as: 'reads', onDelete: 'CASCADE' });
AnnouncementRead.belongsTo(Announcement, { foreignKey: 'announcement_id', as: 'announcement' });

User.hasMany(AnnouncementRead, { foreignKey: 'user_id', as: 'announcementReads' });
AnnouncementRead.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// ============================================
// ASSET MANAGEMENT ASSOCIATIONS
// ============================================
AssetCategory.hasMany(Asset, { foreignKey: 'category_id', as: 'assets' });
Asset.belongsTo(AssetCategory, { foreignKey: 'category_id', as: 'category' });

Room.hasMany(Asset, { foreignKey: 'room_id', as: 'assets' });
Asset.belongsTo(Room, { foreignKey: 'room_id', as: 'room' });

Asset.hasMany(AssetAllocation, { foreignKey: 'asset_id', as: 'allocations', onDelete: 'CASCADE' });
AssetAllocation.belongsTo(Asset, { foreignKey: 'asset_id', as: 'asset' });

Room.hasMany(AssetAllocation, { foreignKey: 'room_id', as: 'assetAllocations' });
AssetAllocation.belongsTo(Room, { foreignKey: 'room_id', as: 'room' });

User.hasMany(AssetAllocation, { foreignKey: 'allocated_by', as: 'allocatedAssets' });
AssetAllocation.belongsTo(User, { foreignKey: 'allocated_by', as: 'allocator' });

Asset.hasMany(AssetMaintenance, { foreignKey: 'asset_id', as: 'maintenanceRecords', onDelete: 'CASCADE' });
AssetMaintenance.belongsTo(Asset, { foreignKey: 'asset_id', as: 'asset' });

User.hasMany(AssetMaintenance, { foreignKey: 'reported_by', as: 'reportedAssetMaintenance' });
AssetMaintenance.belongsTo(User, { foreignKey: 'reported_by', as: 'reporter' });

User.hasMany(AssetMaintenance, { foreignKey: 'assigned_to', as: 'assignedAssetMaintenance' });
AssetMaintenance.belongsTo(User, { foreignKey: 'assigned_to', as: 'assignee' });

// ============================================
// STAFF MANAGEMENT ASSOCIATIONS
// ============================================
User.hasOne(Staff, { foreignKey: 'user_id', as: 'staffProfile' });
Staff.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

StaffRole.hasMany(Staff, { foreignKey: 'staff_role_id', as: 'staffMembers' });
Staff.belongsTo(StaffRole, { foreignKey: 'staff_role_id', as: 'role' });

Floor.hasMany(Staff, { foreignKey: 'assigned_floor_id', as: 'assignedStaff' });
Staff.belongsTo(Floor, { foreignKey: 'assigned_floor_id', as: 'assignedFloor' });

Block.hasMany(Staff, { foreignKey: 'assigned_block_id', as: 'assignedStaff' });
Staff.belongsTo(Block, { foreignKey: 'assigned_block_id', as: 'assignedBlock' });

Staff.hasMany(StaffDuty, { foreignKey: 'staff_id', as: 'duties', onDelete: 'CASCADE' });
StaffDuty.belongsTo(Staff, { foreignKey: 'staff_id', as: 'staff' });

Staff.hasMany(StaffSchedule, { foreignKey: 'staff_id', as: 'schedules', onDelete: 'CASCADE' });
StaffSchedule.belongsTo(Staff, { foreignKey: 'staff_id', as: 'staff' });

// ============================================
// REPORTS & ANALYTICS ASSOCIATIONS
// ============================================
User.hasMany(Report, { foreignKey: 'generated_by', as: 'generatedReports', onDelete: 'SET NULL' });
Report.belongsTo(User, { foreignKey: 'generated_by', as: 'generator' });

User.hasMany(Dashboard, { foreignKey: 'user_id', as: 'dashboards', onDelete: 'SET NULL' });
Dashboard.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// Sync database
const syncDatabase = async (force = false) => {
  try {
    // The schema is provisioned by init-db.sql / SQL migrations. We must NOT run
    // sequelize.sync() on a normal boot: even with alter:false it reconciles the
    // existing schema and emits invalid SQL for some enum columns
    // (e.g. `ALTER COLUMN status TYPE ... USING`), which crashes startup.
    // Only sync when explicitly opted in: force (drop+recreate), DB_ALTER=true,
    // or DB_SYNC=true. Otherwise skip straight to idempotent seeding.
    const alter = !force && process.env.DB_ALTER === 'true';
    const shouldSync = force || alter || process.env.DB_SYNC === 'true';

    if (shouldSync) {
      await sequelize.sync({ force, alter });
      logger.info('DATABASE', 'Database synchronized successfully', { force, alter });
    } else {
      logger.info('DATABASE', 'Skipping sequelize.sync (schema is migration-managed). Set DB_SYNC=true or DB_ALTER=true to opt in.');
    }

    // Seed default roles if force sync
    if (force) {
      await seedDefaultRoles();
    }

    await seedDefaultLeaveTypes();
    await seedDefaultMessPlans();
  } catch (error) {
    logger.error('DATABASE', 'Error synchronizing database', error);
    throw error;
  }
};

// Seed default roles
const seedDefaultRoles = async () => {
  try {
    const roles = [
      {
        name: 'admin',
        description: 'Full system access',
        permissions: { all: true },
      },
      {
        name: 'warden',
        description: 'Hostel management access',
        permissions: { 
          students: ['read', 'create', 'update'],
          rooms: ['read', 'create', 'update'],
          allocations: ['read', 'create', 'update'],
          complaints: ['read', 'update'],
        },
      },
      {
        name: 'staff',
        description: 'Limited operational access',
        permissions: {
          complaints: ['read', 'update'],
          visitors: ['read', 'create'],
          attendance: ['read', 'create'],
        },
      },
      {
        name: 'student',
        description: 'Self-service access',
        permissions: {
          profile: ['read', 'update'],
          complaints: ['read', 'create'],
          payments: ['read'],
        },
      },
    ];

    for (const role of roles) {
      await Role.findOrCreate({
        where: { name: role.name },
        defaults: role,
      });
    }
    
    logger.info('DATABASE', 'Default roles seeded successfully');
  } catch (error) {
    logger.error('DATABASE', 'Error seeding roles', error);
  }
};

const seedDefaultLeaveTypes = async () => {
  try {
    const leaveTypes = [
      {
        name: 'medical',
        description: 'Medical or health-related leave',
        allowed_days: 14,
        requires_attachment: true,
      },
      {
        name: 'personal',
        description: 'Personal leave for urgent matters',
        allowed_days: 7,
        requires_attachment: false,
      },
      {
        name: 'semester_break',
        description: 'Scheduled semester break leave',
        allowed_days: 30,
        requires_attachment: false,
      },
      {
        name: 'emergency',
        description: 'Emergency leave request',
        allowed_days: 5,
        requires_attachment: true,
      },
      {
        name: 'official',
        description: 'Official university or hostel related leave',
        allowed_days: 10,
        requires_attachment: false,
      },
    ];

    for (const leaveType of leaveTypes) {
      await LeaveType.findOrCreate({
        where: { name: leaveType.name },
        defaults: leaveType,
      });
    }

    logger.info('DATABASE', 'Default leave types seeded successfully');
  } catch (error) {
    logger.error('DATABASE', 'Error seeding leave types', error);
  }
};

const seedDefaultMessPlans = async () => {
  try {
    const plans = [
      { name: 'Breakfast Only', plan_type: 'breakfast', price_per_month: 2500, description: 'Breakfast service only', status: 'active' },
      { name: 'Lunch Only', plan_type: 'lunch', price_per_month: 3500, description: 'Lunch service only', status: 'active' },
      { name: 'Dinner Only', plan_type: 'dinner', price_per_month: 3000, description: 'Dinner service only', status: 'active' },
      { name: 'Breakfast + Lunch', plan_type: 'breakfast_lunch', price_per_month: 5000, description: 'Breakfast and lunch combined', status: 'active' },
      { name: 'Lunch + Dinner', plan_type: 'lunch_dinner', price_per_month: 5500, description: 'Lunch and dinner combined', status: 'active' },
      { name: 'Full Mess', plan_type: 'full', price_per_month: 7000, description: 'All meals included', status: 'active' },
    ];

    for (const plan of plans) {
      await MessPlan.findOrCreate({
        where: { name: plan.name },
        defaults: plan,
      });
    }

    logger.info('DATABASE', 'Default mess plans seeded successfully');
  } catch (error) {
    logger.error('DATABASE', 'Error seeding mess plans', error);
  }
};

module.exports = {
  sequelize,
  User,
  Role,
  RefreshToken,
  Student,
  StudentDocument,
  EmergencyContact,
  Block,
  Floor,
  RoomType,
  Room,
  RoomImage,
  RoomInspectionLog,
  Amenity,
  RoomTypeImage,
  RoomPackage,
  PackageIncentive,
  Allocation,
  AllocationRequest,
  RoomTransfer,
  FeeStructure,
  Payment,
  Refund,
  PaymentProof,
  SupportTicket,
  TicketComment,
  Visitor,
  VisitorLog,
  Attendance,
  LeaveType,
  LeaveRequest,
  MessPlan,
  MealMenu,
  MessSubscription,
  MessBilling,
  Announcement,
  AnnouncementRead,
  AssetCategory,
  Asset,
  AssetAllocation,
  AssetMaintenance,
  StaffRole,
  Staff,
  StaffDuty,
  StaffSchedule,
  Report,
  Dashboard,
  KPI,
  AuditSnapshot,
  syncDatabase,
};
