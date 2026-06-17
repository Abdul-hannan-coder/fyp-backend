'use strict';
// spec 002 — steps 6 & 7 LIVE over HTTP: OTP email verification + payment proof
// upload → admin verify → allocation becomes active.
const API = process.env.API || 'http://localhost:5000/api/v1';
const ADMIN = { email: 'mahalapeco@gmail.com', password: '123123123' };
const { User } = require('../src/models');
const { hashOtp, getOtpExpiry } = require('../src/shared/utils/otp');

let pass = 0, fail = 0;
const ok = (c, m) => { c ? (pass++, console.log('  ✅', m)) : (fail++, console.log('  ❌', m)); };
const tag = `f${Date.now() % 1000000}`;

const call = async (method, path, { token, body } = {}) => {
  const res = await fetch(API + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let json = null; try { json = await res.json(); } catch {}
  return { status: res.status, json };
};

(async () => {
  const email = `${tag}@x.com`;
  let pkgId, userId;
  try {
    // setup
    let r = await call('POST', '/auth/login', { body: ADMIN });
    const adminToken = r.json?.data?.accessToken;
    ok(!!adminToken, 'admin login');

    r = await call('POST', '/rooms', { token: adminToken, body: { room_number: tag.slice(0, 18), capacity: 2, base_price: 10000 } });
    const roomId = r.json?.data?.room?.id;
    r = await call('POST', '/amenities', { token: adminToken, body: { name: `${tag}-ac`, price: 2000 } });
    const amenId = r.json?.data?.amenity?.id || r.json?.data?.id;
    r = await call('POST', '/rooms/packages', { token: adminToken, body: { name: `${tag}-pkg`, room_id: roomId, incentive_ids: [amenId], is_published: true } });
    pkgId = r.json?.data?.package?.id;

    r = await call('POST', '/auth/register', { body: {
      email, password: 'Passw0rd1', full_name: 'Full Stu', phone: '0300', selected_package_id: pkgId,
      student: { date_of_birth: '2001-01-01', gender: 'male', guardian_name: 'Dad', guardian_phone: '03001110000' },
    } });
    ok(r.status === 201, 'signup');

    r = await call('GET', `/auth/users?status=pending&limit=100`, { token: adminToken });
    const pending = (r.json?.data?.users || []).find(u => u.email === email);
    userId = pending?.id;
    r = await call('PATCH', `/auth/users/${userId}/approve`, { token: adminToken, body: {} });
    const paymentId = r.json?.data?.reservation?.payment_id;
    ok(r.json?.data?.reservation?.reserved === true && !!paymentId, 'approve reserved + payment created');

    // ── STEP 6: OTP email verification ──────────────────────────────
    r = await call('POST', '/auth/resend-otp', { body: { email } });
    ok(r.status === 200, `resend-otp endpoint works → ${r.status}`);
    // Set a known OTP (we can't read the emailed one) and verify it for real.
    const otp = '123456';
    await User.update({ email_otp_hash: hashOtp(otp), email_otp_expires: getOtpExpiry(10), email_otp_attempts: 0 }, { where: { email } });
    r = await call('POST', '/auth/verify-email', { body: { email, otp } });
    ok(r.status === 200, `verify-email accepted OTP → ${r.status}`);
    const u = await User.findOne({ where: { email } });
    ok(u.is_verified === true, 'user.is_verified = true after OTP');

    // student login (now verified)
    r = await call('POST', '/auth/login', { body: { email, password: 'Passw0rd1' } });
    const stuToken = r.json?.data?.accessToken;
    ok(!!stuToken && r.json?.data?.requires_email_verification === false, 'verified student login (no longer needs OTP)');

    // ── STEP 7: pay → admin verify → allocation active ──────────────
    // upload proof (multipart)
    const fd = new FormData();
    fd.append('proof_type', 'receipt_image');
    fd.append('proof', new Blob([Buffer.from('fake-png-bytes-for-test')], { type: 'image/png' }), 'proof.png');
    let pr = await fetch(`${API}/fees/payments/${paymentId}/proof`, { method: 'POST', headers: { Authorization: `Bearer ${stuToken}` }, body: fd });
    let pj = null; try { pj = await pr.json(); } catch {}
    ok(pr.status === 201, `student uploaded payment proof → ${pr.status}`);
    const proofId = pj?.data?.id || pj?.data?.proof?.id;
    ok(!!proofId, 'proof id returned');

    // admin verifies proof
    r = await call('PATCH', `/fees/payment-proofs/${proofId}/verify`, { token: adminToken, body: { remarks: 'ok' } });
    ok(r.status === 200, `admin verified proof → ${r.status}`);

    // allocation should now be active
    r = await call('GET', `/allocations/my`, { token: stuToken });
    const allocStatus = r.json?.data?.status || r.json?.data?.allocation?.status;
    ok(allocStatus === 'active', `allocation is active after payment (status=${allocStatus})`);
  } catch (e) {
    fail++; console.log('  ❌ THREW:', e.message); console.error(e);
  } finally {
    try {
      const adminToken = (await call('POST', '/auth/login', { body: ADMIN })).json?.data?.accessToken;
      if (pkgId) await call('DELETE', `/rooms/packages/${pkgId}`, { token: adminToken });
      if (userId) await call('DELETE', `/auth/users/${userId}`, { token: adminToken });
    } catch {}
    console.log(`\nspec002 FULL (steps 6+7): ${pass} passed, ${fail} failed`);
    process.exit(fail ? 1 : 0);
  }
})();
