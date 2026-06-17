'use strict';
// spec 002 — full journey over real HTTP against a running server.
const API = process.env.API || 'http://localhost:5000/api/v1';
const ADMIN = { email: 'mahalapeco@gmail.com', password: '123123123' };
let pass = 0, fail = 0;
const ok = (c, m) => { c ? (pass++, console.log('  ✅', m)) : (fail++, console.log('  ❌', m)); };
const tag = `h${Date.now() % 1000000}`;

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
  // admin login
  let r = await call('POST', '/auth/login', { body: ADMIN });
  const adminToken = r.json?.data?.accessToken;
  ok(!!adminToken, 'admin login');

  // create room + incentives + package
  r = await call('POST', '/rooms', { token: adminToken, body: { room_number: tag.slice(0, 18), capacity: 2, base_price: 10000 } });
  const roomId = r.json?.data?.room?.id;
  ok(r.status === 201 && roomId, `create room (flat, base_price only) → ${r.status}`);

  r = await call('POST', '/amenities', { token: adminToken, body: { name: `${tag}-wifi`, price: 1500 } });
  const amenId = r.json?.data?.amenity?.id || r.json?.data?.id;
  ok(!!amenId, 'create incentive (amenity)');

  r = await call('POST', '/rooms/packages', { token: adminToken, body: { name: `${tag}-pkg`, room_id: roomId, incentive_ids: [amenId], is_published: true } });
  const pkgId = r.json?.data?.package?.id;
  const total = Number(r.json?.data?.package?.total_price);
  ok(r.status === 201 && total === 11500, `create package total=${total} (10000+1500) → ${r.status}`);

  // public landing (no auth) shows the published package
  r = await call('GET', `/public/packages?maxPrice=20000`);
  ok(r.status === 200 && (r.json?.data?.packages || []).some(p => p.id === pkgId), 'public landing lists published package (no auth)');

  // signup tied to package + student details, no OTP
  const email = `${tag}@x.com`;
  r = await call('POST', '/auth/register', { body: {
    email, password: 'Passw0rd1', full_name: 'HTTP Stu', phone: '0300', selected_package_id: pkgId,
    student: { date_of_birth: '2001-01-01', gender: 'male', guardian_name: 'Dad', guardian_phone: '03001110000' },
  } });
  ok(r.status === 201 && r.json?.data?.student_profile_created === true, `signup pending + student profile → ${r.status}`);

  // login while pending → blocked
  r = await call('POST', '/auth/login', { body: { email, password: 'Passw0rd1' } });
  ok(r.status === 403 && r.json?.code === 'PENDING_APPROVAL', `pending login blocked → ${r.status}/${r.json?.code}`);

  // admin finds pending user
  r = await call('GET', `/auth/users?status=pending&limit=100`, { token: adminToken });
  const pendingUser = (r.json?.data?.users || []).find(u => u.email === email);
  ok(!!pendingUser, 'admin lists pending signup');
  ok(pendingUser?.selectedPackage?.id === pkgId, 'pending user shows selectedPackage');

  // approve → reserve
  r = await call('PATCH', `/auth/users/${pendingUser.id}/approve`, { token: adminToken, body: {} });
  const reservation = r.json?.data?.reservation;
  ok(r.status === 200 && reservation?.reserved === true, `approve reserves package (${reservation?.reason || 'ok'})`);
  ok(Number(reservation?.amount_due) === 11500, `reservation due = ${reservation?.amount_due}`);

  // login after approval → ok + needs verification
  r = await call('POST', '/auth/login', { body: { email, password: 'Passw0rd1' } });
  ok(r.status === 200 && r.json?.data?.requires_email_verification === true, `approved login + needs OTP → ${r.status}`);

  // cleanup (best effort)
  if (pkgId) await call('DELETE', `/rooms/packages/${pkgId}`, { token: adminToken });
  if (pendingUser?.id) await call('DELETE', `/auth/users/${pendingUser.id}`, { token: adminToken });

  console.log(`\nspec002 HTTP journey: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('THREW', e); process.exit(1); });
