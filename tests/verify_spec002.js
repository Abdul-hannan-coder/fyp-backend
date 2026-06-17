'use strict';
// spec 002 verification — exercises the package + reservation logic directly
// against the DB (no HTTP). Creates ephemeral rows and rolls them back at the end.
const { sequelize, Role, User, Student, Room, Amenity, RoomPackage, Payment, Allocation } = require('../src/models');
const packageService = require('../src/modules/room/services/package.service');
const allocationService = require('../src/modules/allocation/services/allocation.service');

const tag = `spec002_${Date.now()}`;
const created = { users: [], rooms: [], amenities: [], packages: [], students: [], allocations: [], payments: [] };
let pass = 0, fail = 0;
const ok = (c, m) => { c ? (pass++, console.log('  ✅', m)) : (fail++, console.log('  ❌', m)); };

(async () => {
  try {
    const adminRole = await Role.findOne({ where: { name: 'admin' } });
    const studentRole = await Role.findOne({ where: { name: 'student' } });

    const admin = await User.create({ email: `${tag}_admin@x.com`, password: 'Passw0rd!', full_name: 'T Admin', role_id: adminRole.id, is_verified: true, is_approved: true });
    created.users.push(admin.id);

    // 1. Admin builds a package: room base 15000 + AC 3000 + Bath 2000 = 20000
    const shortNo = `T${Date.now() % 100000}`; // <=6 chars, fits STRING(20)
    const room = await Room.create({ room_number: shortNo, capacity: 2, base_price: 15000, status: 'available' });
    created.rooms.push(room.id);
    const ac = await Amenity.create({ name: `${tag}-AC`, price: 3000 });
    const bath = await Amenity.create({ name: `${tag}-Bath`, price: 2000 });
    created.amenities.push(ac.id, bath.id);

    const pkg = await packageService.createPackage(
      { name: `${tag}-Deluxe`, room_id: room.id, incentive_ids: [ac.id, bath.id], is_published: true }, admin.id);
    created.packages.push(pkg.id);
    ok(Number(pkg.total_price) === 20000, `package total_price = ${pkg.total_price} (expected 20000)`);
    ok(Number(pkg.base_price_snapshot) === 15000, `base snapshot = ${pkg.base_price_snapshot}`);

    // 2. Public listing shows only published
    const published = await packageService.listPackages({ isPublished: 'true' });
    ok(published.packages.some(p => p.id === pkg.id), 'published package appears in list');
    await packageService.setPublish(pkg.id, false);
    const afterUnpub = await packageService.listPackages({ isPublished: 'true' });
    ok(!afterUnpub.packages.some(p => p.id === pkg.id), 'unpublished package hidden from published list');
    await packageService.setPublish(pkg.id, true);

    // 3. Pending signup user with selected package + a student profile
    const user = await User.create({ email: `${tag}_stu@x.com`, password: 'Passw0rd!', full_name: 'T Student', role_id: studentRole.id, is_verified: false, is_approved: false, selected_package_id: pkg.id });
    created.users.push(user.id);
    ok(user.is_approved === false && user.is_verified === false, 'signup user is pending (not approved, not verified)');

    const student = await Student.create({
      user_id: user.id, student_id: `${tag}-ROLL`, date_of_birth: '2000-01-01', gender: 'male',
      guardian_name: 'G', guardian_phone: '03000000000', admission_date: '2024-01-01',
    });
    created.students.push(student.id);

    // 4. Approval reservation creates allocation pending_payment + payment = total
    const reservation = await allocationService.reservePackageOnApproval(user, admin.id);
    ok(reservation.reserved === true, `reservation.reserved = ${reservation.reserved} (${reservation.reason || 'ok'})`);
    if (reservation.reserved) {
      created.allocations.push(reservation.allocation_id);
      created.payments.push(reservation.payment_id);
      const alloc = await Allocation.findByPk(reservation.allocation_id);
      const pay = await Payment.findByPk(reservation.payment_id);
      ok(alloc.status === 'pending_payment', `allocation status = ${alloc.status}`);
      ok(Number(pay.total_amount) === 20000, `payment due = ${pay.total_amount} (expected 20000)`);
      ok(pay.fee_structure_id === null && pay.package_id === pkg.id, 'payment is package-based (no fee_structure)');
      const roomAfter = await Room.findByPk(room.id);
      ok(roomAfter.current_occupancy === 1, `room occupancy incremented = ${roomAfter.current_occupancy}`);
    }

    // 5. Double reservation guarded
    const again = await allocationService.reservePackageOnApproval(user, admin.id);
    ok(again.reserved === false && again.reason === 'already_has_allocation', 'duplicate reservation prevented');
  } catch (e) {
    fail++; console.log('  ❌ THREW:', e.message); console.error(e);
  } finally {
    // cleanup
    try {
      await Payment.destroy({ where: { id: created.payments } });
      await Allocation.destroy({ where: { id: created.allocations } });
      const { PackageIncentive } = require('../src/models');
      await PackageIncentive.destroy({ where: { package_id: created.packages } });
      await RoomPackage.destroy({ where: { id: created.packages } });
      await Student.destroy({ where: { id: created.students } });
      await Amenity.destroy({ where: { id: created.amenities } });
      await Room.destroy({ where: { id: created.rooms } });
      await User.destroy({ where: { id: created.users } });
    } catch (ce) { console.log('cleanup warning:', ce.message); }
    console.log(`\nspec002 verify: ${pass} passed, ${fail} failed`);
    process.exit(fail ? 1 : 0);
  }
})();
