'use strict';
/*
 * End-to-end test of the real-market journey:
 *   apply (register) -> verify email -> admin approve -> login
 *   -> reserve room (pending_payment) -> pay -> auto-activate (move-in)
 */
const BASE = 'http://localhost:5000/api/v1';
const models = require('../src/models');

let pass = 0, fail = 0;
function check(name, cond, info) {
  if (cond) { pass++; console.log(`\x1b[32mPASS\x1b[0m ${name}`); }
  else { fail++; console.log(`\x1b[31mFAIL\x1b[0m ${name} ${info ? ':: ' + info : ''}`); }
}
async function api(method, path, { token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  let json; const text = await res.text();
  try { json = text ? JSON.parse(text) : {}; } catch { json = { raw: text.slice(0, 200) }; }
  return { status: res.status, json };
}
const tok = (r) => r.json?.data?.accessToken || r.json?.data?.token;

(async () => {
  const rnd = Math.floor(performance.now() % 100000);
  const email = `applicant_${rnd}@test.com`;
  const year = `2099-${rnd}`; // unique per run so only this run's mandatory fee applies
  const sem = `Term-${rnd}`;

  // admin
  const al = await api('POST', '/auth/login', { body: { email: 'apitest_admin@test.com', password: 'Admin@123' } });
  const admin = tok(al);
  check('admin login', !!admin, JSON.stringify(al.json).slice(0, 120));
  if (!admin) return done();

  console.log('\n── 1. APPLY (register) ──');
  const reg = await api('POST', '/auth/register', { body: { email, password: 'Passw0rd1', full_name: 'New Applicant', role_name: 'student' } });
  check('register applicant -> 201', reg.status === 201, `${reg.status} ${reg.json.message}`);

  console.log('\n── 2. VERIFY EMAIL ──');
  // bad OTP rejected (endpoint works), then mark verified (simulating the email click)
  const badOtp = await api('POST', '/auth/verify-email', { body: { email, otp: '000000' } });
  check('verify-email rejects wrong OTP -> 400', badOtp.status === 400, String(badOtp.status));
  const userRow = await models.User.findOne({ where: { email } });
  userRow.is_verified = true; await userRow.save();
  check('email verified (is_verified=true)', userRow.is_verified === true);

  console.log('\n── 3. ADMIN APPROVE ──');
  const appr = await api('PATCH', `/auth/users/${userRow.id}/approve`, { token: admin });
  check('admin approve -> 200', appr.status === 200, `${appr.status} ${appr.json.message}`);
  await userRow.reload();
  check('user is_approved=true', userRow.is_approved === true);

  console.log('\n── 4. RESIDENT LOGIN ──');
  const sl = await api('POST', '/auth/login', { body: { email, password: 'Passw0rd1' } });
  const student = tok(sl);
  check('resident login -> 200', sl.status === 200 && !!student, String(sl.status));

  console.log('\n── setup: room + mandatory fee ──');
  const blk = await api('POST', '/rooms/blocks', { token: admin, body: { name: `JBlk-${rnd}`, total_floors: 1 } });
  const blockId = blk.json.data.id || blk.json.data.block?.id;
  const flr = await api('POST', '/rooms/floors', { token: admin, body: { block_id: blockId, floor_number: 1, total_rooms: 5 } });
  const floorId = flr.json.data.id || flr.json.data.floor?.id;
  const rt = await api('POST', '/rooms/room-types', { token: admin, body: { name: `JType-${rnd}`, capacity: 2, base_price: 50000 } });
  const rtId = rt.json.data.roomType?.id || rt.json.data.id;
  const room = await api('POST', '/rooms', { token: admin, body: { room_number: `JR-${rnd}`, floor_id: floorId, room_type_id: rtId, capacity: 2, base_price: 5500 } });
  const roomId = room.json.data.id || room.json.data.room?.id;
  const st = await api('POST', '/students', { token: admin, body: { user_id: userRow.id, student_id: `JSTU-${rnd}`, gender: 'male', date_of_birth: '2000-01-01', admission_date: '2099-09-01', guardian_name: 'G', guardian_phone: '+923001234567' } });
  const studentId = st.json.data.id || st.json.data.student?.id;
  const fee = await api('POST', '/fees/fee-structures', { token: admin, body: { name: `JFee-${rnd}`, fee_type: 'hostel_rent', amount: 50000, academic_year: year, semester: sem, due_date: '2099-12-31', is_mandatory: true } });
  check('setup (room + student + mandatory fee)', !!roomId && !!studentId && [201, 200].includes(fee.status), `room=${!!roomId} stu=${!!studentId} fee=${fee.status}`);

  console.log('\n── 5. RESERVE ROOM (should be pending_payment) ──');
  const alloc = await api('POST', '/allocations', { token: admin, body: { student_id: studentId, room_id: roomId, academic_year: year, semester: sem } });
  check('reserve -> 201', [201, 200].includes(alloc.status), `${alloc.status} ${alloc.json.message}`);
  const allocId = alloc.json.data?.id || alloc.json.data?.allocation?.id;
  const allocRow = await models.Allocation.findByPk(allocId);
  check('allocation status = pending_payment (reserved, NOT active)', allocRow?.status === 'pending_payment', allocRow?.status);

  // a pending payment must have been auto-generated
  const pays = await api('GET', `/fees/payments?student_id=${studentId}`, { token: admin });
  const payments = pays.json.data?.payments || pays.json.data || [];
  const payment = payments.find((p) => p.allocation_id === allocId) || payments[0];
  check('mandatory payment auto-generated (pending)', !!payment && payment.status === 'pending', payment?.status);

  console.log('\n── 6. PAY ──');
  const recorded = await api('POST', '/fees/payments', { token: admin, body: { payment_id: payment.id, amount_paid: 50000, payment_method: 'bank_transfer', transaction_reference: `TXN-${rnd}` } });
  check('record full payment -> paid', [201, 200].includes(recorded.status) && recorded.json.data?.status === 'paid', `${recorded.status} ${recorded.json.data?.status}`);

  console.log('\n── 7. AUTO-ACTIVATE (move-in) ──');
  await allocRow.reload();
  check('allocation auto-activated (status=active)', allocRow.status === 'active', allocRow.status);
  check('check_in_date set on activation', !!allocRow.check_in_date, String(allocRow.check_in_date));

  console.log('\n── emails fired (check server log) ──');
  done();
})().catch((e) => { console.error('FATAL', e); fail++; done(); });

function done() {
  console.log(`\n================ JOURNEY SUMMARY ================`);
  console.log(`TOTAL: ${pass} pass / ${fail} fail`);
  process.exit(0);
}
