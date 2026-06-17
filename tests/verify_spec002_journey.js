'use strict';
// spec 002 — full journey through the REAL controllers (mock req/res), no HTTP/boot.
// register(+student) → login(pending blocked) → approve(reserve) → login(ok, needs OTP).
const { Role, User, Student, Room, Amenity, RoomPackage, Payment, Allocation, PackageIncentive } = require('../src/models');
const packageService = require('../src/modules/room/services/package.service');
const authController = require('../src/modules/auth/controllers/auth.controller');
const allocationController = require('../src/modules/allocation/controllers/allocation.controller');

const tag = `j2_${Date.now()}`;
const cleanup = { users: [], rooms: [], amenities: [], packages: [], students: [], allocations: [], payments: [] };
let pass = 0, fail = 0;
const ok = (c, m) => { c ? (pass++, console.log('  ✅', m)) : (fail++, console.log('  ❌', m)); };

// minimal express-style res mock
const mockRes = () => ({ statusCode: 200, body: null,
  status(c) { this.statusCode = c; return this; },
  json(p) { this.body = p; return this; } });

(async () => {
  try {
    const adminRole = await Role.findOne({ where: { name: 'admin' } });
    const admin = await User.create({ email: `${tag}_admin@x.com`, password: 'Passw0rd!', full_name: 'A', role_id: adminRole.id, is_verified: true, is_approved: true });
    cleanup.users.push(admin.id);

    const room = await Room.create({ room_number: `J${Date.now() % 100000}`, capacity: 2, base_price: 12000, status: 'available' });
    cleanup.rooms.push(room.id);
    const ac = await Amenity.create({ name: `${tag}-AC`, price: 3000 });
    cleanup.amenities.push(ac.id);
    const pkg = await packageService.createPackage({ name: `${tag}-Pkg`, room_id: room.id, incentive_ids: [ac.id], is_published: true }, admin.id);
    cleanup.packages.push(pkg.id);

    // 1. REGISTER with student profile
    let res = mockRes();
    await authController.register({ body: {
      email: `${tag}_stu@x.com`, password: 'Passw0rd1', full_name: 'Stu Dent', phone: '0300', role_name: 'student',
      selected_package_id: pkg.id,
      student: { date_of_birth: '2001-05-05', gender: 'male', guardian_name: 'Dad', guardian_phone: '03001112222' },
    } }, res);
    ok(res.statusCode === 201, `register → ${res.statusCode} (expected 201)`);
    ok(res.body?.data?.student_profile_created === true, 'register created student profile');
    const user = await User.findOne({ where: { email: `${tag}_stu@x.com` } });
    cleanup.users.push(user.id);
    const stu = await Student.findOne({ where: { user_id: user.id } });
    if (stu) cleanup.students.push(stu.id);
    ok(!!stu, 'Student row exists after signup');
    ok(user.is_approved === false && user.is_verified === false, 'user pending (no approval, no OTP)');

    // 2. LOGIN while pending → blocked
    res = mockRes();
    await authController.login({ body: { email: `${tag}_stu@x.com`, password: 'Passw0rd1' } }, res);
    ok(res.statusCode === 403 && res.body?.code === 'PENDING_APPROVAL', `login pending blocked (${res.statusCode}/${res.body?.code})`);

    // 3. APPROVE (admin) → reservation fires
    res = mockRes();
    await authController.approveUser({ params: { id: user.id }, user: { id: admin.id }, body: {} }, res);
    const reservation = res.body?.data?.reservation;
    ok(res.statusCode === 200 && reservation?.reserved === true, `approve reserved package (${reservation?.reason || 'ok'})`);
    if (reservation?.reserved) { cleanup.allocations.push(reservation.allocation_id); cleanup.payments.push(reservation.payment_id); }
    ok(Number(reservation?.amount_due) === 15000, `payment due = ${reservation?.amount_due} (12000 + 3000)`);

    // 4. LOGIN after approval → ok + needs email verification
    res = mockRes();
    await authController.login({ body: { email: `${tag}_stu@x.com`, password: 'Passw0rd1' } }, res);
    ok(res.statusCode === 200, `login after approval → ${res.statusCode}`);
    ok(res.body?.data?.requires_email_verification === true, 'login flags requires_email_verification');

    // 5. ADMIN re-reserve route guards against duplicate
    res = mockRes();
    await allocationController.reservePackageForUser({ body: { user_id: user.id }, user: { id: admin.id } }, res);
    ok(res.statusCode === 400, `admin re-reserve duplicate blocked (${res.statusCode})`);
  } catch (e) {
    fail++; console.log('  ❌ THREW:', e.message); console.error(e);
  } finally {
    try {
      await Payment.destroy({ where: { id: cleanup.payments } });
      await Allocation.destroy({ where: { id: cleanup.allocations } });
      await PackageIncentive.destroy({ where: { package_id: cleanup.packages } });
      await RoomPackage.destroy({ where: { id: cleanup.packages } });
      await Student.destroy({ where: { id: cleanup.students } });
      await Amenity.destroy({ where: { id: cleanup.amenities } });
      await Room.destroy({ where: { id: cleanup.rooms } });
      await User.destroy({ where: { id: cleanup.users } });
    } catch (ce) { console.log('cleanup warning:', ce.message); }
    console.log(`\nspec002 journey: ${pass} passed, ${fail} failed`);
    process.exit(fail ? 1 : 0);
  }
})();
