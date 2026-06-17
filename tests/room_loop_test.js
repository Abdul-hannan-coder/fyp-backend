'use strict';
/* Full "admin lists a room -> public sees it -> applicant picks it" loop. */
const BASE = 'http://localhost:5000/api/v1';
const models = require('../src/models');
let pass = 0, fail = 0;
const ok = (n, c, i) => { if (c) { pass++; console.log(`\x1b[32mPASS\x1b[0m ${n}`); } else { fail++; console.log(`\x1b[31mFAIL\x1b[0m ${n} ${i ? ':: ' + i : ''}`); } };
async function api(method, path, { token, body } = {}) {
  const h = { 'Content-Type': 'application/json' };
  if (token) h.Authorization = `Bearer ${token}`;
  const r = await fetch(BASE + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text(); let j; try { j = t ? JSON.parse(t) : {}; } catch { j = {}; }
  return { status: r.status, j };
}

(async () => {
  const rnd = Math.floor(performance.now() % 100000);
  const admin = (await api('POST', '/auth/login', { body: { email: 'apitest_admin@test.com', password: 'Admin@123' } })).j.data?.accessToken;
  ok('admin login', !!admin);

  console.log('\n— admin builds inventory —');
  const blk = await api('POST', '/rooms/blocks', { token: admin, body: { name: `LoopBlk-${rnd}`, total_floors: 1 } });
  const blockId = blk.j.data?.id || blk.j.data?.block?.id;
  ok('create block', !!blockId, blk.j.message);
  const flr = await api('POST', '/rooms/floors', { token: admin, body: { block_id: blockId, floor_number: 1, total_rooms: 5 } });
  const floorId = flr.j.data?.id || flr.j.data?.floor?.id;
  ok('create floor', !!floorId, flr.j.message);
  const rt = await api('POST', '/rooms/room-types', { token: admin, body: { name: `LoopType-${rnd}`, capacity: 2, base_price: 77000, amenities: { ac: true, wifi: true } } });
  const typeId = rt.j.data?.roomType?.id || rt.j.data?.id;
  ok('create room type', !!typeId, rt.j.message);
  const room = await api('POST', '/rooms', { token: admin, body: { room_number: `LR-${rnd}`, floor_id: floorId, room_type_id: typeId, capacity: 2, base_price: 5500, status: 'available' } });
  ok('create room (available)', [200, 201].includes(room.status), room.j.message);

  console.log('\n— public sees it (no auth) —');
  const pub = await api('GET', '/public/room-types');
  const found = (pub.j.data?.roomTypes || []).find((t) => t.id === typeId);
  ok('public room-types reachable without auth', pub.status === 200);
  ok('new room type appears on public endpoint', !!found, 'not found');
  ok('public shows price', found?.base_price === '77000.00', found?.base_price);
  ok('public shows availability (>=1 spot)', (found?.available_count ?? 0) >= 1, String(found?.available_count));

  console.log('\n— applicant applies for it —');
  const email = `loop_applicant_${rnd}@test.com`;
  const reg = await api('POST', '/auth/register', { body: { email, password: 'Passw0rd1', full_name: 'Loop Applicant', role_name: 'student', preferred_room_type_id: typeId } });
  ok('register with preferred_room_type_id -> 201', reg.status === 201, `${reg.status} ${reg.j.message}`);
  const u = await models.User.findOne({ where: { email } });
  ok('preference persisted on user', u?.preferred_room_type_id === typeId, u?.preferred_room_type_id);

  console.log(`\n================ ROOM LOOP SUMMARY ================`);
  console.log(`TOTAL: ${pass} pass / ${fail} fail`);
  process.exit(0);
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
