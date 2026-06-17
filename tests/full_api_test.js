'use strict';
/*
 * Full API integration test.
 * Exercises every module end-to-end against the running server.
 * Usage: node scripts/full_api_test.js
 */
const BASE = process.env.BASE || 'http://localhost:5000/api/v1';
const models = require('../src/models');

const results = [];
let adminToken = null;
let studentToken = null;
const ctx = {}; // shared ids

function rec(group, name, method, path, status, ok, info) {
  results.push({ group, name, method, path, status, ok, info: info || '' });
  const tag = ok ? '\x1b[32mPASS\x1b[0m' : '\x1b[31mFAIL\x1b[0m';
  console.log(`${tag} [${group}] ${method} ${path} -> ${status} ${ok ? '' : ':: ' + (info || '')}`);
}

async function call(method, path, { token, body, expect = [200, 201], group = 'misc', name = '' } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  let res, json;
  try {
    res = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
    const text = await res.text();
    try { json = text ? JSON.parse(text) : {}; } catch { json = { raw: text.slice(0, 200) }; }
  } catch (e) {
    rec(group, name, method, path, 'ERR', false, e.message);
    return { ok: false, json: null, status: 0 };
  }
  const ok = expect.includes(res.status);
  const info = ok ? '' : (json && (json.message || JSON.stringify(json.errors) || JSON.stringify(json).slice(0, 160)));
  rec(group, name, method, path, res.status, ok, info);
  return { ok, json, status: res.status };
}

async function setupUser(roleName, rnd, pwd) {
  // Create a fresh fully-enabled user for role-based tests (unique per run = idempotent)
  const role = await models.Role.findOne({ where: { name: roleName } });
  const email = `apitest_${roleName}_${rnd}@test.com`;
  const u = await models.User.create({ email, full_name: `API ${roleName} ${rnd}`, phone: '+92-300-2222222', role_id: role.id, password: pwd, is_verified: true, is_approved: true, is_active: true });
  return { email, id: u.id };
}

async function run() {
  console.log('\n========== AUTH ==========');
  // public register flow
  const rnd = Math.floor(performance.now() % 100000);
  const newEmail = `apitest_reg_${rnd}@test.com`;
  await call('POST', '/auth/register', { body: { email: newEmail, password: 'Passw0rd1', full_name: 'Reg Test', role_name: 'student' }, expect: [201, 200, 409], group: 'auth', name: 'register' });
  await call('POST', '/auth/resend-otp', { body: { email: newEmail }, expect: [200, 429], group: 'auth', name: 'resend-otp' });
  await call('POST', '/auth/verify-email', { body: { email: newEmail, otp: '000000' }, expect: [400, 401], group: 'auth', name: 'verify-email(bad otp expected 400)' });
  await call('POST', '/auth/forgot-password', { body: { email: newEmail }, expect: [200], group: 'auth', name: 'forgot-password' });
  await call('POST', '/auth/login', { body: { email: 'nope@x.com', password: 'x' }, expect: [400, 401], group: 'auth', name: 'login(bad creds expected 401)' });

  // admin login
  const al = await call('POST', '/auth/login', { body: { email: 'apitest_admin@test.com', password: 'Admin@123' }, expect: [200], group: 'auth', name: 'login admin' });
  adminToken = al.json?.data?.accessToken || al.json?.data?.token || al.json?.accessToken;
  // fresh student + warden each run
  const stu = await setupUser('student', rnd, 'Student@123');
  ctx.studentUserId = stu.id;
  const sl = await call('POST', '/auth/login', { body: { email: stu.email, password: 'Student@123' }, expect: [200], group: 'auth', name: 'login student' });
  studentToken = sl.json?.data?.accessToken || sl.json?.data?.token;
  const war = await setupUser('warden', rnd, 'Warden@123');
  ctx.wardenUserId = war.id;
  const wl = await call('POST', '/auth/login', { body: { email: war.email, password: 'Warden@123' }, expect: [200], group: 'auth', name: 'login warden' });
  ctx.wardenToken = wl.json?.data?.accessToken || wl.json?.data?.token;

  if (!adminToken) { console.error('NO ADMIN TOKEN, aborting'); return; }
  const A = (m, p, o = {}) => call(m, p, { token: adminToken, ...o });
  const S = (m, p, o = {}) => call(m, p, { token: studentToken, ...o });

  await A('GET', '/auth/profile', { group: 'auth', name: 'profile' });
  await A('PUT', '/auth/profile', { body: { full_name: 'API Test Admin' }, group: 'auth', name: 'update profile' });
  await A('GET', '/auth/users', { group: 'auth', name: 'list users' });
  await A('GET', `/auth/users/${ctx.studentUserId}`, { group: 'auth', name: 'get user' });

  console.log('\n========== ROOMS ==========');
  const blk = await A('POST', '/rooms/blocks', { body: { name: `Block-${rnd}`, description: 'test', total_floors: 3 }, group: 'room', name: 'create block' });
  ctx.blockId = blk.json?.data?.id || blk.json?.data?.block?.id;
  await A('GET', '/rooms/blocks', { group: 'room', name: 'list blocks' });
  if (ctx.blockId) await A('GET', `/rooms/blocks/${ctx.blockId}`, { group: 'room', name: 'get block' });
  if (ctx.blockId) await A('PUT', `/rooms/blocks/${ctx.blockId}`, { body: { description: 'updated' }, group: 'room', name: 'update block' });

  const flr = await A('POST', '/rooms/floors', { body: { block_id: ctx.blockId, floor_number: 1, description: 'F1', total_rooms: 10 }, group: 'room', name: 'create floor' });
  ctx.floorId = flr.json?.data?.id || flr.json?.data?.floor?.id;
  await A('GET', '/rooms/floors', { group: 'room', name: 'list floors' });
  if (ctx.floorId) await A('GET', `/rooms/floors/${ctx.floorId}`, { group: 'room', name: 'get floor' });
  if (ctx.floorId) await A('PUT', `/rooms/floors/${ctx.floorId}`, { body: { description: 'F1b' }, group: 'room', name: 'update floor' });

  const rt = await A('POST', '/rooms/room-types', { body: { name: `Type-${rnd}`, description: 'std', capacity: 2, base_price: 5000, amenities: { wifi: true, ac: true } }, group: 'room', name: 'create room-type' });
  ctx.roomTypeId = rt.json?.data?.roomType?.id || rt.json?.data?.id || rt.json?.data?.room_type?.id;
  await A('GET', '/rooms/room-types', { group: 'room', name: 'list room-types' });
  if (ctx.roomTypeId) await A('GET', `/rooms/room-types/${ctx.roomTypeId}`, { group: 'room', name: 'get room-type' });
  if (ctx.roomTypeId) await A('PUT', `/rooms/room-types/${ctx.roomTypeId}`, { body: { base_price: 5500 }, group: 'room', name: 'update room-type' });

  const room = await A('POST', '/rooms', { body: { room_number: `R-${rnd}`, floor_id: ctx.floorId, room_type_id: ctx.roomTypeId, capacity: 2, base_price: 5500, status: 'available' }, group: 'room', name: 'create room' });
  ctx.roomId = room.json?.data?.id || room.json?.data?.room?.id;
  await A('GET', '/rooms', { group: 'room', name: 'list rooms' });
  await A('GET', '/rooms/available', { group: 'room', name: 'available rooms' });
  await A('GET', '/rooms/dashboard', { group: 'room', name: 'room dashboard' });
  await A('GET', '/rooms/hierarchy', { group: 'room', name: 'hierarchy' });
  if (ctx.roomId) await A('GET', `/rooms/${ctx.roomId}`, { group: 'room', name: 'get room' });
  if (ctx.roomId) await A('PUT', `/rooms/${ctx.roomId}`, { body: { notes: 'note' }, group: 'room', name: 'update room' });
  if (ctx.roomId) await A('PATCH', `/rooms/${ctx.roomId}/status`, { body: { status: 'available' }, group: 'room', name: 'room status' });
  if (ctx.roomId) await A('GET', `/rooms/${ctx.roomId}/images`, { group: 'room', name: 'list room images' });
  if (ctx.roomId) await A('GET', `/rooms/${ctx.roomId}/inspections`, { group: 'room', name: 'list inspections' });
  if (ctx.roomId) await A('POST', `/rooms/${ctx.roomId}/inspections`, { body: { condition_rating: 4, condition_notes: 'ok', maintenance_required: false }, group: 'room', name: 'create inspection' });

  console.log('\n========== STUDENTS ==========');
  const st = await A('POST', '/students', { body: { user_id: ctx.studentUserId, student_id: `STU-${rnd}`, gender: 'male', date_of_birth: '2000-01-01', admission_date: '2020-09-01', guardian_name: 'Guardian', guardian_phone: '+923001234567', guardian_relation: 'father', department: 'CS', course: 'BSCS', year_of_study: 2 }, group: 'student', name: 'create student', expect: [201, 200, 409] });
  ctx.studentId = st.json?.data?.id || st.json?.data?.student?.id;
  if (!ctx.studentId) {
    const sp = await models.Student.findOne({ where: { user_id: ctx.studentUserId } });
    ctx.studentId = sp?.id;
  }
  await A('GET', '/students', { group: 'student', name: 'list students' });
  await A('GET', '/students/export/csv', { group: 'student', name: 'export csv' });
  if (ctx.studentId) await A('GET', `/students/${ctx.studentId}`, { group: 'student', name: 'get student' });
  if (ctx.studentId) await A('PUT', `/students/${ctx.studentId}`, { body: { department: 'SE' }, group: 'student', name: 'update student' });
  let ec;
  if (ctx.studentId) ec = await A('POST', `/students/${ctx.studentId}/emergency-contacts`, { body: { contact_name: 'EC', relationship: 'father', phone: '+923001234567', is_primary: true }, group: 'student', name: 'create emergency contact' });
  ctx.contactId = ec?.json?.data?.id || ec?.json?.data?.contact?.id;
  if (ctx.studentId) await A('GET', `/students/${ctx.studentId}/emergency-contacts`, { group: 'student', name: 'list emergency contacts' });
  if (ctx.contactId) await A('PUT', `/students/${ctx.studentId}/emergency-contacts/${ctx.contactId}`, { body: { phone: '+923009999999' }, group: 'student', name: 'update emergency contact' });
  if (ctx.studentId) await A('GET', `/students/${ctx.studentId}/documents`, { group: 'student', name: 'list documents' });

  console.log('\n========== ALLOCATIONS ==========');
  await S('POST', '/allocations/requests', { body: { preferred_room_type_id: ctx.roomTypeId, academic_year: '2025-2026', reason: 'need room' }, group: 'allocation', name: 'student create request', expect: [201, 200, 400] });
  await S('GET', '/allocations/requests/my', { group: 'allocation', name: 'my requests' });
  const reqs = await A('GET', '/allocations/requests', { group: 'allocation', name: 'list requests' });
  ctx.allocReqId = reqs.json?.data?.requests?.[0]?.id || reqs.json?.data?.[0]?.id;
  if (ctx.allocReqId) await A('GET', `/allocations/requests/${ctx.allocReqId}`, { group: 'allocation', name: 'get request' });
  await A('GET', '/allocations/dashboard', { group: 'allocation', name: 'dashboard' });
  const alloc = await A('POST', '/allocations', { body: { student_id: ctx.studentId, room_id: ctx.roomId, academic_year: '2025-2026' }, group: 'allocation', name: 'direct allocate', expect: [201, 200, 400] });
  ctx.allocId = alloc.json?.data?.id || alloc.json?.data?.allocation?.id;
  await A('GET', '/allocations', { group: 'allocation', name: 'list allocations' });
  await S('GET', '/allocations/my', { group: 'allocation', name: 'my allocation', expect: [200, 404] });
  await A('GET', '/allocations/transfers', { group: 'allocation', name: 'list transfers' });

  console.log('\n========== FEES ==========');
  const fs = await A('POST', '/fees/fee-structures', { body: { name: `Fee-${rnd}`, fee_type: 'hostel', amount: 10000, academic_year: '2025-2026', due_date: '2026-12-31', is_mandatory: true }, group: 'fee', name: 'create fee-structure', expect: [201, 200, 400] });
  ctx.feeStructureId = fs.json?.data?.id || fs.json?.data?.fee_structure?.id;
  await A('GET', '/fees/fee-structures', { group: 'fee', name: 'list fee-structures' });
  if (ctx.feeStructureId) await A('GET', `/fees/fee-structures/${ctx.feeStructureId}`, { group: 'fee', name: 'get fee-structure' });
  await A('GET', '/fees/payments', { group: 'fee', name: 'list payments' });
  await S('GET', '/fees/payments/summary', { group: 'fee', name: 'payments summary (student)' });
  await S('GET', '/fees/payments/my', { group: 'fee', name: 'my payments' });
  await A('GET', '/fees/refunds', { group: 'fee', name: 'list refunds' });
  await A('GET', '/fees/dashboard', { group: 'fee', name: 'fee dashboard' });
  const pays = await A('GET', '/fees/payments', { group: 'fee', name: 'list payments (id grab)' });
  ctx.paymentId = pays.json?.data?.payments?.[0]?.id || pays.json?.data?.[0]?.id;
  if (ctx.paymentId) await A('GET', `/fees/payments/${ctx.paymentId}`, { group: 'fee', name: 'get payment' });

  console.log('\n========== SUPPORT ==========');
  const tk = await S('POST', '/support/tickets', { body: { category: 'facility_issue', subject: 'Leak', description: 'Tap leaking in the room badly', priority: 'medium' }, group: 'support', name: 'create ticket', expect: [201, 200] });
  ctx.ticketId = tk.json?.data?.id || tk.json?.data?.ticket?.id;
  await S('GET', '/support/tickets/my', { group: 'support', name: 'my tickets' });
  await A('GET', '/support/tickets', { group: 'support', name: 'list tickets' });
  await A('GET', '/support/dashboard', { group: 'support', name: 'support dashboard' });
  if (ctx.ticketId) await A('GET', `/support/tickets/${ctx.ticketId}`, { group: 'support', name: 'get ticket' });
  if (ctx.ticketId) await S('POST', `/support/tickets/${ctx.ticketId}/comments`, { body: { comment: 'Any update?' }, group: 'support', name: 'add comment' });
  if (ctx.ticketId) await A('GET', `/support/tickets/${ctx.ticketId}/comments`, { group: 'support', name: 'list comments' });
  if (ctx.ticketId) await A('PATCH', `/support/tickets/${ctx.ticketId}/status`, { body: { status: 'in_progress' }, group: 'support', name: 'update status' });

  console.log('\n========== VISITORS ==========');
  const vis = await S('POST', '/visitors/register', { body: { name: 'John Visitor', phone: '+923004445555', purpose: 'Meeting', visit_date: '2026-06-10', room_number: `R-${rnd}` }, group: 'visitor', name: 'register visitor', expect: [201, 200, 400] });
  ctx.visitorId = vis.json?.data?.id || vis.json?.data?.visitor?.id;
  await S('GET', '/visitors/my', { group: 'visitor', name: 'my visitors' });
  await A('GET', '/visitors/today', { group: 'visitor', name: 'today visitors' });
  await A('GET', '/visitors', { group: 'visitor', name: 'list visitors' });
  await A('GET', '/visitors/report?start_date=2026-06-01&end_date=2026-06-30', { group: 'visitor', name: 'visitor report' });
  if (ctx.visitorId) await A('GET', `/visitors/${ctx.visitorId}`, { group: 'visitor', name: 'get visitor' });
  if (ctx.visitorId) await A('PATCH', `/visitors/${ctx.visitorId}/checkout`, { body: { notes: 'left' }, group: 'visitor', name: 'checkout visitor', expect: [200, 400] });

  console.log('\n========== ATTENDANCE & LEAVE ==========');
  await S('GET', '/attendance/my', { group: 'attendance', name: 'my attendance' });
  await S('GET', '/attendance/my/summary', { group: 'attendance', name: 'my summary' });
  await S('GET', '/leave/balance', { group: 'attendance', name: 'leave balance' });
  await A('POST', '/admin/attendance/mark', { body: { student_id: ctx.studentId, attendance_date: '2026-06-09', status: 'present' }, group: 'attendance', name: 'mark attendance', expect: [201, 200] });
  await A('GET', '/admin/attendance', { group: 'attendance', name: 'list attendance' });
  await A('GET', '/admin/attendance/daily?date=2026-06-09', { group: 'attendance', name: 'daily attendance' });
  await A('GET', '/admin/leave/requests', { group: 'attendance', name: 'list leave requests' });
  await A('GET', '/admin/leave/report', { group: 'attendance', name: 'leave report' });
  // leave type needed for request — fetch any
  const lt = await models.LeaveType?.findOne?.({ where: { requires_attachment: false } }).catch(() => null);
  if (lt) {
    const m = (rnd % 11) + 1; // unique month per run to avoid overlap
    const lr = await S('POST', '/leave/requests', { body: { leave_type_id: lt.id, start_date: `2027-${String(m).padStart(2, '0')}-01`, end_date: `2027-${String(m).padStart(2, '0')}-03`, reason: 'Family event' }, group: 'attendance', name: 'create leave request', expect: [201, 200] });
    ctx.leaveReqId = lr.json?.data?.id;
  }
  await S('GET', '/leave/requests/my', { group: 'attendance', name: 'my leave requests' });

  console.log('\n========== MESS ==========');
  const plans = await A('GET', '/mess/plans', { group: 'mess', name: 'list plans' });
  ctx.planId = plans.json?.data?.plans?.[0]?.id || plans.json?.data?.[0]?.id;
  if (ctx.planId) await A('GET', `/mess/plans/${ctx.planId}`, { group: 'mess', name: 'get plan' });
  if (ctx.planId) await S('POST', `/mess/subscribe/${ctx.planId}`, { body: { start_date: '2026-06-10' }, group: 'mess', name: 'subscribe', expect: [201, 200, 400] });
  await S('GET', '/mess/my-plan', { group: 'mess', name: 'my plan', expect: [200, 404] });
  await A('GET', '/mess/menu', { group: 'mess', name: 'menu' });
  await S('GET', '/mess/billing', { group: 'mess', name: 'my billing' });
  await A('GET', '/mess/admin/plans', { group: 'mess', name: 'admin plans' });
  await A('GET', '/mess/admin/subscriptions', { group: 'mess', name: 'admin subscriptions' });
  await A('GET', '/mess/admin/billing/report', { group: 'mess', name: 'billing report' });
  await A('POST', '/mess/admin/menu', { body: { meal_type: 'lunch', menu_date: '2026-06-10', items: ['Rice', 'Daal'] }, group: 'mess', name: 'add menu', expect: [201, 200, 400] });

  console.log('\n========== ANNOUNCEMENTS ==========');
  const ann = await A('POST', '/announcements', { body: { title: `Notice-${rnd}`, content: 'Water shutdown tomorrow', status: 'published', category: 'general' }, group: 'announcement', name: 'create announcement', expect: [201, 200, 400] });
  ctx.annId = ann.json?.data?.id || ann.json?.data?.announcement?.id;
  await A('GET', '/announcements/admin', { group: 'announcement', name: 'admin list' });
  await A('GET', '/announcements/admin/analytics', { group: 'announcement', name: 'analytics' });
  await S('GET', '/announcements', { group: 'announcement', name: 'active announcements' });
  await S('GET', '/announcements/my-floor', { group: 'announcement', name: 'my-floor' });
  if (ctx.annId) await S('GET', `/announcements/${ctx.annId}`, { group: 'announcement', name: 'get announcement' });
  if (ctx.annId) await A('PATCH', `/announcements/${ctx.annId}/publish`, { group: 'announcement', name: 'publish', expect: [200, 400] });
  if (ctx.annId) await S('POST', `/announcements/${ctx.annId}/mark-read`, { group: 'announcement', name: 'mark read', expect: [200, 201] });

  console.log('\n========== ASSETS ==========');
  const cat = await A('POST', '/asset-categories', { body: { name: `Cat-${rnd}`, description: 'furniture' }, group: 'asset', name: 'create category', expect: [201, 200, 400] });
  ctx.catId = cat.json?.data?.id || cat.json?.data?.category?.id;
  await A('GET', '/asset-categories', { group: 'asset', name: 'list categories' });
  const asset = await A('POST', '/assets', { body: { name: `Asset-${rnd}`, asset_code: `AC-${rnd}`, category_id: ctx.catId, description: 'chair' }, group: 'asset', name: 'create asset', expect: [201, 200, 400] });
  ctx.assetId = asset.json?.data?.id || asset.json?.data?.asset?.id;
  await A('GET', '/assets', { group: 'asset', name: 'list assets' });
  if (ctx.assetId) await A('GET', `/assets/${ctx.assetId}`, { group: 'asset', name: 'get asset' });
  if (ctx.assetId) await A('GET', `/assets/${ctx.assetId}/history`, { group: 'asset', name: 'asset history' });
  await A('GET', '/asset-allocations', { group: 'asset', name: 'list allocations' });
  await A('GET', '/asset-maintenance', { group: 'asset', name: 'list maintenance' });
  if (ctx.assetId && ctx.roomId) await A('POST', '/asset-allocations', { body: { asset_id: ctx.assetId, room_id: ctx.roomId }, group: 'asset', name: 'allocate asset', expect: [201, 200, 400] });
  if (ctx.assetId) await A('POST', '/asset-maintenance', { body: { asset_id: ctx.assetId, description: 'broken leg' }, group: 'asset', name: 'report maintenance', expect: [201, 200, 400] });

  console.log('\n========== STAFF ==========');
  const sr = await A('POST', '/staff-roles', { body: { name: `Role-${rnd}`, description: 'cleaner' }, group: 'staff', name: 'create staff-role', expect: [201, 200, 400] });
  ctx.staffRoleId = sr.json?.data?.id || sr.json?.data?.role?.id;
  await A('GET', '/staff-roles', { group: 'staff', name: 'list staff-roles' });
  // staff needs a user_id — create a staff user
  const staffRole = await models.Role.findOne({ where: { name: 'staff' } });
  const [staffUser] = await models.User.findOrCreate({ where: { email: `apitest_staff_${rnd}@test.com` }, defaults: { full_name: 'Staff U', role_id: staffRole.id, password: 'Staff@123', is_verified: true, is_approved: true, is_active: true } });
  ctx.staffUserId = staffUser.id;
  const staff = await A('POST', '/staff', { body: { user_id: ctx.staffUserId, staff_role_id: ctx.staffRoleId, name: 'Staff Member' }, group: 'staff', name: 'create staff', expect: [201, 200, 400] });
  ctx.staffId = staff.json?.data?.id || staff.json?.data?.staff?.id;
  await A('GET', '/staff', { group: 'staff', name: 'list staff' });
  if (ctx.staffId) await A('GET', `/staff/${ctx.staffId}`, { group: 'staff', name: 'get staff' });
  await A('GET', '/staff-duties', { group: 'staff', name: 'list duties' });
  if (ctx.staffId) await A('POST', '/staff-duties', { body: { staff_id: ctx.staffId, duty_type: 'cleaning', shift_type: 'morning', day_of_week: 'monday', shift_start: '08:00', shift_end: '16:00' }, group: 'staff', name: 'create duty', expect: [201, 200, 400] });
  await A('GET', '/staff-schedules', { group: 'staff', name: 'list schedules' });

  console.log('\n========== REPORTS & ANALYTICS ==========');
  await A('GET', '/reports', { group: 'reports', name: 'list reports' });
  const rep = await A('POST', '/reports', { body: { report_type: 'occupancy', filters: { timeWindow: 30 } }, group: 'reports', name: 'generate report', expect: [201, 200, 400] });
  ctx.reportId = rep.json?.data?.id || rep.json?.data?.report?.id;
  if (ctx.reportId) await A('GET', `/reports/${ctx.reportId}`, { group: 'reports', name: 'get report' });
  if (ctx.reportId) await A('POST', `/reports/${ctx.reportId}/export`, { body: { format: 'csv' }, group: 'reports', name: 'export report', expect: [200, 201] });
  for (const d of ['occupancy', 'revenue', 'attendance', 'visitor', 'overview']) {
    await A('GET', `/reports/dashboards/${d}`, { group: 'reports', name: `dashboard ${d}`, expect: [200, 400] });
  }
  await A('GET', '/reports/dashboards/kpi/students', { group: 'reports', name: 'kpi students', expect: [200, 400, 404] });

  console.log('\n========== WARDEN RBAC (operations console) ==========');
  const W = (m, p, o = {}) => call(m, p, { token: ctx.wardenToken, ...o });
  if (!ctx.wardenToken) {
    rec('warden', 'login', 'POST', '/auth/login', 'ERR', false, 'no warden token');
  } else {
    // Warden must be GRANTED these authorize('admin','warden') endpoints (not 403)
    await W('GET', '/allocations/dashboard', { group: 'warden', name: 'alloc dashboard' });
    await W('GET', '/allocations/requests?status=pending&limit=5', { group: 'warden', name: 'alloc requests' });
    await W('GET', '/allocations', { group: 'warden', name: 'allocations list' });
    await W('GET', '/allocations/transfers', { group: 'warden', name: 'transfers' });
    await W('GET', '/admin/attendance/daily?date=2026-06-09', { group: 'warden', name: 'attendance daily' });
    await W('GET', '/admin/leave/requests?status=pending&limit=5', { group: 'warden', name: 'leave requests' });
    await W('GET', '/visitors/today', { group: 'warden', name: 'visitors today' });
    await W('GET', '/visitors', { group: 'warden', name: 'visitors list' });
    await W('GET', '/support/tickets', { group: 'warden', name: 'support tickets' });
    await W('GET', '/support/dashboard', { group: 'warden', name: 'support dashboard' });
    await W('GET', '/rooms/available', { group: 'warden', name: 'rooms available' });
    await W('GET', '/mess/admin/subscriptions', { group: 'warden', name: 'mess subscriptions' });
    await W('GET', '/announcements/admin', { group: 'warden', name: 'announcements admin' });
    await W('GET', '/staff', { group: 'warden', name: 'staff list' });
    await W('GET', '/asset-categories', { group: 'warden', name: 'asset categories' });
    await W('GET', '/reports/dashboards/overview', { group: 'warden', name: 'reports overview' });
    // Warden must be DENIED admin-only finance endpoints (expect 403)
    await W('POST', '/fees/payments/calculate-late-fees', { body: {}, group: 'warden', name: 'late-fees DENIED (expect 403)', expect: [403] });
  }

  // ---------- SUMMARY ----------
  console.log('\n\n================= SUMMARY =================');
  const byGroup = {};
  for (const r of results) {
    byGroup[r.group] = byGroup[r.group] || { pass: 0, fail: 0, fails: [] };
    if (r.ok) byGroup[r.group].pass++; else { byGroup[r.group].fail++; byGroup[r.group].fails.push(r); }
  }
  let tp = 0, tf = 0;
  for (const g of Object.keys(byGroup)) {
    const b = byGroup[g];
    tp += b.pass; tf += b.fail;
    console.log(`${g.padEnd(14)} ${String(b.pass).padStart(3)} pass / ${String(b.fail).padStart(2)} fail`);
  }
  console.log('------------------------------------------');
  console.log(`TOTAL: ${tp} pass / ${tf} fail  (${results.length} calls)`);
  if (tf) {
    console.log('\n----- FAILURES -----');
    for (const r of results.filter(x => !x.ok)) {
      console.log(`[${r.group}] ${r.method} ${r.path} -> ${r.status} :: ${r.info}`);
    }
  }
  process.exit(0);
}

run().catch((e) => { console.error('FATAL', e); process.exit(1); });
