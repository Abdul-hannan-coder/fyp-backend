'use strict';
/* Mutations + uploads + workflow test: PUT/PATCH/DELETE and multipart endpoints. */
const BASE = 'http://localhost:5000/api/v1';
const models = require('../src/models');
const results = [];
function rec(name, status, ok, info) {
  results.push({ name, status, ok, info: info || '' });
  console.log(`${ok ? '\x1b[32mPASS\x1b[0m' : '\x1b[31mFAIL\x1b[0m'} ${name} -> ${status} ${ok ? '' : ':: ' + (info || '')}`);
}
async function jcall(method, path, token, body, expect = [200, 201]) {
  const r = await fetch(BASE + path, { method, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = { raw: t.slice(0, 120) }; }
  const ok = expect.includes(r.status);
  rec(`${method} ${path}`, r.status, ok, ok ? '' : (j.message || JSON.stringify(j.errors)));
  return { j, status: r.status, ok };
}
// 1x1 transparent PNG
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M8AAAMBAQDJ/pLvAAAAAElFTkSuQmCC', 'base64');
async function upload(path, token, field, filename, mime, bytes, extra) {
  const fd = new FormData();
  const blob = new Blob([bytes || Buffer.from('test-bytes-' + filename)], { type: mime });
  fd.append(field, blob, filename);
  if (extra) for (const k of Object.keys(extra)) fd.append(k, extra[k]);
  const r = await fetch(BASE + path, { method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: fd });
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = { raw: t.slice(0, 160) }; }
  const ok = [200, 201].includes(r.status);
  rec(`UPLOAD ${path} (${field})`, r.status, ok, ok ? '' : (j.message || JSON.stringify(j.errors) || j.raw));
  return { j, status: r.status, ok };
}

(async () => {
  const rnd = Math.floor(performance.now() % 100000);
  const login = async (e, p) => (await (await fetch(BASE + '/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: e, password: p }) })).json()).data.accessToken;
  const admin = await login('apitest_admin@test.com', 'Admin@123');

  // fresh student for upload + workflow
  const role = await models.Role.findOne({ where: { name: 'student' } });
  const su = await models.User.create({ email: `mut_student_${rnd}@test.com`, full_name: 'Mut Student', role_id: role.id, password: 'Student@123', is_verified: true, is_approved: true, is_active: true });
  const studentTok = await login(su.email, 'Student@123');

  console.log('\n--- ROOM hierarchy for tests ---');
  const blk = (await jcall('POST', '/rooms/blocks', admin, { name: `MBlk-${rnd}`, total_floors: 1 })).j.data;
  const blockId = blk.id || blk.block?.id;
  const flr = (await jcall('POST', '/rooms/floors', admin, { block_id: blockId, floor_number: 1, total_rooms: 5 })).j.data;
  const floorId = flr.id || flr.floor?.id;
  const rt = (await jcall('POST', '/rooms/room-types', admin, { name: `MType-${rnd}`, capacity: 2, base_price: 5000 })).j.data;
  const rtId = rt.roomType?.id || rt.id;
  const room = (await jcall('POST', '/rooms', admin, { room_number: `MR-${rnd}`, floor_id: floorId, room_type_id: rtId, capacity: 2, base_price: 5500 })).j.data;
  const roomId = room.id || room.room?.id;

  console.log('\n--- STUDENT profile + uploads ---');
  const st = (await jcall('POST', '/students', admin, { user_id: su.id, student_id: `MSTU-${rnd}`, gender: 'male', date_of_birth: '2000-01-01', admission_date: '2020-09-01', guardian_name: 'G', guardian_phone: '+923001234567' })).j.data;
  const studentId = st.id || st.student?.id;
  await upload(`/students/${studentId}/profile-photo`, admin, 'photo', 'photo.png', 'image/png', PNG);
  await upload(`/students/${studentId}/documents`, admin, 'document', 'doc.png', 'image/png', PNG, { document_type: 'id_card', document_name: 'ID Card' });
  await upload(`/rooms/${roomId}/images`, admin, 'images', 'room.png', 'image/png', PNG);

  console.log('\n--- FEE structure (mandatory, before allocation so payment auto-generates) ---');
  await jcall('POST', '/fees/fee-structures', admin, { name: `MFee-${rnd}`, fee_type: 'hostel_rent', amount: 10000, academic_year: '2026-2027', semester: '1', due_date: '2027-12-31', is_mandatory: true, room_type_id: rtId }, [201, 200]);

  console.log('\n--- ALLOCATION workflow (request -> review -> allocate -> checkout) ---');
  const req = (await jcall('POST', '/allocations/requests', studentTok, { preferred_room_type_id: rtId, academic_year: '2026-2027', semester: '1', reason: 'Need a room please' }, [201, 200])).j?.data;
  const reqId = req?.id || req?.request?.id;
  if (reqId) await jcall('PATCH', `/allocations/requests/${reqId}/review`, admin, { status: 'approved', admin_remarks: 'ok' });
  const alloc = (await jcall('POST', '/allocations', admin, { student_id: studentId, room_id: roomId, academic_year: '2026-2027', semester: '1' }, [201, 200])).j?.data;
  const allocId = alloc?.id || alloc?.allocation?.id;

  console.log('\n--- FEE workflow (find auto-generated payment -> record -> verify -> receipt) ---');
  const plist = (await jcall('GET', `/fees/payments?student_id=${studentId}`, admin, null, [200])).j?.data;
  const payId = (plist?.payments || plist || [])[0]?.id;
  if (payId) {
    await jcall('POST', '/fees/payments', admin, { payment_id: payId, amount_paid: 10000, payment_method: 'cash', transaction_reference: `TXN-${rnd}` }, [201, 200]);
    await jcall('PATCH', `/fees/payments/${payId}/verify`, admin, { remarks: 'verified' }, [200, 400]);
    await jcall('GET', `/fees/payments/${payId}/receipt`, admin, null, [200]);
  } else {
    rec('GET auto-generated payment', 'n/a', false, 'no payment auto-generated for student');
  }
  if (allocId) await jcall('POST', `/allocations/${allocId}/checkout`, admin, { checkout_reason: 'semester_end', checkout_condition_rating: 4, checkout_notes: 'Room left in good condition' }, [200, 201]);

  console.log('\n--- SUPPORT workflow (assign) ---');
  const tk = (await jcall('POST', '/support/tickets', studentTok, { category: 'facility_issue', subject: 'Door', description: 'Door lock is broken badly', priority: 'high' }, [201, 200])).j?.data;
  const tkId = tk?.id || tk?.ticket?.id;
  if (tkId) await jcall('PATCH', `/support/tickets/${tkId}/assign`, admin, { assigned_to: su.id }, [200, 400]);

  console.log('\n--- STAFF update + nested reads ---');
  const sr = (await jcall('POST', '/staff-roles', admin, { name: `MRole-${rnd}`, description: 'x' }, [201, 200])).j?.data;
  const srId = sr?.id || sr?.role?.id;
  const stfUser = await models.User.create({ email: `mut_staff_${rnd}@test.com`, full_name: 'Mut Staff', role_id: (await models.Role.findOne({ where: { name: 'staff' } })).id, password: 'Staff@123', is_verified: true, is_approved: true, is_active: true });
  const stf = (await jcall('POST', '/staff', admin, { user_id: stfUser.id, staff_role_id: srId, name: 'Mut Staff' }, [201, 200])).j?.data;
  const stfId = stf?.id || stf?.staff?.id;
  if (stfId) {
    await jcall('PUT', `/staff/${stfId}`, admin, { employment_status: 'active' }, [200, 400]);
    const duty = (await jcall('POST', '/staff-duties', admin, { staff_id: stfId, duty_type: 'floor_patrol', shift_type: 'morning', day_of_week: 'Monday', shift_start: '08:00', shift_end: '16:00' }, [201, 200])).j?.data;
    const dutyId = duty?.id || duty?.duty?.id;
    if (dutyId) await jcall('GET', `/staff-duties/${dutyId}`, admin, null, [200]);
    const sch = (await jcall('POST', '/staff-schedules', admin, { staff_id: stfId, day_of_week: 'Tuesday', shift_type: 'evening', shift_start: '16:00', shift_end: '23:00' }, [201, 200])).j?.data;
    const schId = sch?.id || sch?.schedule?.id;
    if (schId) await jcall('GET', `/staff-schedules/${schId}`, admin, null, [200]);
  }

  console.log('\n--- DELETE / cleanup endpoints ---');
  const cat = (await jcall('POST', '/asset-categories', admin, { name: `MCat-${rnd}` }, [201, 200])).j?.data;
  const catId = cat?.id || cat?.category?.id;
  const asset = (await jcall('POST', '/assets', admin, { name: `MAsset-${rnd}`, asset_code: `MAC-${rnd}`, category_id: catId }, [201, 200])).j?.data;
  const assetId = asset?.id || asset?.asset?.id;
  if (assetId) { await jcall('PUT', `/assets/${assetId}`, admin, { description: 'upd' }, [200]); await jcall('DELETE', `/assets/${assetId}`, admin, null, [200, 204]); }
  const ann = (await jcall('POST', '/announcements', admin, { title: `MAnn-${rnd}`, content: 'temp', status: 'draft', category: 'general' }, [201, 200])).j?.data;
  const annId = ann?.id || ann?.announcement?.id;
  if (annId) await jcall('DELETE', `/announcements/${annId}`, admin, null, [200, 204]);
  if (stfId) await jcall('DELETE', `/staff/${stfId}`, admin, null, [200, 204]);
  if (srId) await jcall('DELETE', `/staff-roles/${srId}`, admin, null, [200, 204, 400]);
  await jcall('DELETE', `/rooms/${roomId}`, admin, null, [200, 204, 400]);

  // summary
  const pass = results.filter(r => r.ok).length, fail = results.length - pass;
  console.log(`\n================ MUTATIONS SUMMARY ================`);
  console.log(`TOTAL: ${pass} pass / ${fail} fail (${results.length} calls)`);
  if (fail) { console.log('--- FAILURES ---'); results.filter(r => !r.ok).forEach(r => console.log(`${r.name} -> ${r.status} :: ${r.info}`)); }
  process.exit(0);
})().catch(e => { console.error('FATAL', e); process.exit(1); });
