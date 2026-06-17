'use strict';
/* Dedicated file-upload coverage: every multipart/form-data endpoint, real files, real Cloudinary. */
const BASE = 'http://localhost:5000/api/v1';
const models = require('../src/models');
const results = [];
function rec(name, status, ok, info) {
  results.push({ name, ok });
  console.log(`${ok ? '\x1b[32mPASS\x1b[0m' : '\x1b[31mFAIL\x1b[0m'} ${name} -> ${status} ${ok ? '' : ':: ' + (info || '')}`);
}
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M8AAAMBAQDJ/pLvAAAAAElFTkSuQmCC', 'base64');
async function jcall(method, path, token, body, expect = [200, 201]) {
  const r = await fetch(BASE + path, { method, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = {}; }
  return { j, status: r.status, ok: expect.includes(r.status) };
}
async function up(name, path, token, parts, expect = [200, 201]) {
  const fd = new FormData();
  for (const p of parts) {
    if (p.file) fd.append(p.field, new Blob([p.bytes], { type: p.mime }), p.filename);
    else fd.append(p.field, p.value);
  }
  const r = await fetch(BASE + path, { method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: fd });
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = { raw: t.slice(0, 160) }; }
  const ok = expect.includes(r.status);
  const url = j?.data?.secure_url || j?.data?.proof?.file_url || j?.data?.url || j?.data?.image_url || j?.data?.attachment_url || '';
  rec(`${name}`, r.status, ok, ok ? '' : (j.message || JSON.stringify(j.errors || j).slice(0, 160)));
  if (ok && url) console.log(`      ↳ stored at: ${url}`);
  return { j, status: r.status, ok };
}

(async () => {
  const rnd = Math.floor(performance.now() % 100000);
  const login = async (e, p) => (await (await fetch(BASE + '/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: e, password: p }) })).json()).data.accessToken;
  const admin = await login('apitest_admin@test.com', 'Admin@123');

  // prerequisites: student + allocation (-> payment), a ticket
  const role = await models.Role.findOne({ where: { name: 'student' } });
  const su = await models.User.create({ email: `up_student_${rnd}@test.com`, full_name: 'Up Student', role_id: role.id, password: 'Student@123', is_verified: true, is_approved: true, is_active: true });
  const stuTok = await login(su.email, 'Student@123');

  const blk = (await jcall('POST', '/rooms/blocks', admin, { name: `UBlk-${rnd}`, total_floors: 1 })).j.data;
  const flr = (await jcall('POST', '/rooms/floors', admin, { block_id: blk.id || blk.block?.id, floor_number: 1, total_rooms: 5 })).j.data;
  const rt = (await jcall('POST', '/rooms/room-types', admin, { name: `UType-${rnd}`, capacity: 2, base_price: 5000 })).j.data;
  const rtId = rt.roomType?.id || rt.id;
  const room = (await jcall('POST', '/rooms', admin, { room_number: `UR-${rnd}`, floor_id: flr.id || flr.floor?.id, room_type_id: rtId, capacity: 2, base_price: 5500 })).j.data;
  const roomId = room.id || room.room?.id;
  const st = (await jcall('POST', '/students', admin, { user_id: su.id, student_id: `USTU-${rnd}`, gender: 'male', date_of_birth: '2000-01-01', admission_date: '2020-09-01', guardian_name: 'G', guardian_phone: '+923001234567' })).j.data;
  const studentId = st.id || st.student?.id;
  await jcall('POST', '/fees/fee-structures', admin, { name: `UFee-${rnd}`, fee_type: 'hostel_rent', amount: 10000, academic_year: '2026-2027', semester: '1', due_date: '2027-12-31', is_mandatory: true, room_type_id: rtId });
  await jcall('POST', '/allocations', admin, { student_id: studentId, room_id: roomId, academic_year: '2026-2027', semester: '1' });
  const payId = ((await jcall('GET', `/fees/payments?student_id=${studentId}`, admin)).j?.data?.payments || [])[0]?.id;
  const tk = (await jcall('POST', '/support/tickets', stuTok, { category: 'facility_issue', subject: 'Up', description: 'Testing attachment upload flow', priority: 'low' })).j?.data;
  const tkId = tk?.id || tk?.ticket?.id;
  const lt = await models.LeaveType.findOne({ where: { requires_attachment: true } }) || await models.LeaveType.findOne();

  console.log('\n========== FILE UPLOAD COVERAGE ==========');
  // 1. payment proof (student)
  if (payId) await up('POST /fees/payments/:id/proof (proof)', `/fees/payments/${payId}/proof`, stuTok, [
    { field: 'proof', file: true, bytes: PNG, filename: 'receipt.png', mime: 'image/png' },
    { field: 'proof_type', value: 'receipt_image' }, { field: 'transaction_id', value: `TXN-${rnd}` },
  ]);
  else rec('POST /fees/payments/:id/proof', 'n/a', false, 'no payment to attach proof');

  // 2. support comment attachment (student)
  if (tkId) await up('POST /support/tickets/:id/comments (attachment)', `/support/tickets/${tkId}/comments`, stuTok, [
    { field: 'attachment', file: true, bytes: PNG, filename: 'evidence.png', mime: 'image/png' },
    { field: 'comment', value: 'Here is a photo of the issue' },
  ]);
  else rec('POST /support/tickets/:id/comments', 'n/a', false, 'no ticket');

  // 3. announcement image (admin)
  await up('POST /announcements (attachment/image)', '/announcements', admin, [
    { field: 'attachment', file: true, bytes: PNG, filename: 'banner.png', mime: 'image/png' },
    { field: 'title', value: `UpAnn-${rnd}` }, { field: 'content', value: 'Announcement with an image banner' },
    { field: 'status', value: 'published' }, { field: 'category', value: 'general' },
  ]);

  // 4. leave request attachment (student)
  if (lt) {
    const m = (rnd % 11) + 1;
    await up('POST /leave/requests (attachment)', '/leave/requests', stuTok, [
      { field: 'attachment', file: true, bytes: PNG, filename: 'medical.png', mime: 'image/png' },
      { field: 'leave_type_id', value: lt.id }, { field: 'start_date', value: `2028-${String(m).padStart(2, '0')}-01` },
      { field: 'end_date', value: `2028-${String(m).padStart(2, '0')}-03` }, { field: 'reason', value: 'Medical leave with attached note' },
    ]);
  } else rec('POST /leave/requests (attachment)', 'n/a', false, 'no leave type');

  // 5. CSV bulk import (admin)
  const csv = `Student ID,Full Name,Email,Phone,Gender,Guardian Name,Guardian Phone\nCSV-${rnd}-1,CSV Student One,csv_${rnd}_1@test.com,+923001111111,male,GuardianA,+923002222222\nCSV-${rnd}-2,CSV Student Two,csv_${rnd}_2@test.com,+923003333333,female,GuardianB,+923004444444`;
  await up('POST /students/import/csv (file)', '/students/import/csv', admin, [
    { field: 'file', file: true, bytes: Buffer.from(csv), filename: 'students.csv', mime: 'text/csv' },
  ]);

  const pass = results.filter(r => r.ok).length, fail = results.length - pass;
  console.log(`\n================ UPLOADS SUMMARY ================`);
  console.log(`TOTAL: ${pass} pass / ${fail} fail (${results.length} upload endpoints)`);
  process.exit(0);
})().catch(e => { console.error('FATAL', e); process.exit(1); });
