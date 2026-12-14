'use strict';
/**
 * ทดสอบ runtime กับ "Supabase ปลอม" ในหน่วยความจำ (ไม่ต้องต่อเน็ต)
 *   node test/local.js
 */
const { Runtime } = require('../lib/runtime');
const { SHEETS } = require('../lib/sheetmap');

// ---------- Fake store ----------
function makeStore() {
  const tables = {};
  const seq = {};
  const st = {
    tables,
    async select(spec) {
      let rows = (tables[spec.table] || []).slice();
      if (spec.filter && /not\.like\.PROP/.test(spec.filter)) rows = rows.filter((r) => !String(r.key).startsWith('PROP:'));
      if (spec.filter && /like\.PROP/.test(spec.filter) && !/not\./.test(spec.filter)) rows = rows.filter((r) => String(r.key).startsWith('PROP:'));
      return JSON.parse(JSON.stringify(rows));
    },
    async insert(table, rows) {
      tables[table] = tables[table] || [];
      rows.forEach((r) => { const o = Object.assign({}, r); if (o.id === undefined && /_logs$|satisfaction|feedback$|schedule_edit/.test(table)) o.id = (seq[table] = (seq[table] || 1000) + 1); tables[table].push(o); });
    },
    async update(table, pk, key, patch) { const r = (tables[table] || []).find((x) => String(x[pk]) === String(key)); if (!r) throw new Error('no row ' + key); Object.assign(r, patch); },
    async remove(table, pk, key) { tables[table] = (tables[table] || []).filter((x) => String(x[pk]) !== String(key)); },
    async deleteWhere(table, where) { tables[table] = (tables[table] || []).filter((r) => !Object.keys(where).every((k) => String(r[k]) === String(where[k]))); },
    async upsert(table, rows, on) { const keys = on.split(',');
      tables[table] = tables[table] || []; rows.forEach((r) => { const i = tables[table].findIndex((x) => keys.every((k) => String(x[k]) === String(r[k]))); if (i >= 0) Object.assign(tables[table][i], r); else tables[table].push(Object.assign({}, r)); }); return; },
    async upsertOld(table, rows, on) { tables[table] = tables[table] || []; rows.forEach((r) => { const i = tables[table].findIndex((x) => x[on] === r[on]); if (i >= 0) Object.assign(tables[table][i], r); else tables[table].push(r); }); }
  };
  return st;
}

function seed(st) {
  const today = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
  st.tables.sand_vehicles = [
    { plate: 'กข.1101 ชม.', vehicle_type: 'รถตู้', responsible: 'นายสมชาย รักดี', status: 'พร้อมใช้งาน', current_driver: null, destination: null, system_type: 'ทั่วไป', note: null, updated_at: null },
    { plate: 'ขก.2201 ชม.', vehicle_type: 'รถ Refer', responsible: 'นายประเสริฐ ใจงาม', status: 'พร้อมใช้งาน', current_driver: null, destination: null, system_type: 'EMS', note: null, updated_at: null },
    { plate: 'ฟห.3301 ชม.', vehicle_type: 'รถปิ๊กอัพ 4 ประตู', responsible: 'นายวีระ ปัญญาดี', status: 'พร้อมใช้งาน', current_driver: null, destination: null, system_type: 'ทั่วไป', note: null, updated_at: null }
  ];
  st.tables.sand_config = [
    { key: 'Drivers', value: 'นายสมชาย รักดี\nนายประเสริฐ ใจงาม\nนายวีระ ปัญญาดี', description: '' },
    { key: 'HospitalName', value: 'โรงพยาบาลสันทราย (ข้อมูลจำลอง)', description: '' }
  ];
  st.tables.sand_check_logs = [
    { id: 1, logged_at: today + 'T01:30:00Z', check_date: today, check_time: '08:30:00', plate: 'กข.1101 ชม. — รถตู้', driver: 'นายสมชาย รักดี', odometer: 45100, eq_oil: 'ไม่เปลี่ยน', eq_battery: 'ปกติ', eq_tire: 'ปกติ', fuel_level: '25%', fuel_fill: '', note: null, has_photo: false, o2_psi: null }
  ];
  st.tables.sand_mile_logs = [
    { trip_id: 'T-OLD-1', logged_at: today + 'T02:00:00Z', trip_date: today, depart_time: '09:00:00', plate: 'ขก.2201 ชม. — รถRefer', driver: 'นายประเสริฐ ใจงาม', destination: 'รพ.นครพิงค์', mile_start: 30000, mile_end: null, distance_km: null, return_time: null, status: 'กำลังใช้งาน', note: 'Refer' },
    { trip_id: 'T-OLD-0', logged_at: '2026-12-10T02:00:00Z', trip_date: '2026-12-10', depart_time: '09:00:00', plate: 'กข.1101 ชม. — รถตู้', driver: 'นายสมชาย รักดี', destination: 'สสจ.', mile_start: 45000, mile_end: 45030, distance_km: 30, return_time: '11:30:00', status: 'พร้อมใช้งาน', note: 'เอกสาร' }
  ];
  st.tables.sand_locations = [{ name: 'รพ.นครพิงค์', lat: 18.918, lng: 98.955, pinned_by: 'x', pinned_at: '2026-09-14' }];
  st.tables.sand_satisfaction = [{ id: 1, logged_at: today + 'T03:00:00Z', sat_date: today, sat_time: '10:00:00', score: 5, level: 'มากที่สุด', purpose: 'ประชุม', plate: 'กข.1101 ชม.', driver: 'นายสมชาย รักดี', suggestion: null }];
  st.tables.sand_repairs = [];
  st.tables.sand_staff = [
    { id: 1, full_name: 'นายสมชาย รักดี', nick: 'ชาย', phone: '0800000101', role: 'หัวหน้างาน' },
    { id: 2, full_name: 'นายประเสริฐ ใจงาม', nick: 'เสริฐ', phone: '0800000103', role: 'พขร.' }
  ];
  st.tables.sand_schedule = [];
  const pat = ['ช1บ2', 'ช2บ1', 'ด', '0'];
  for (let d = 1; d <= 31; d++) { st.tables.sand_schedule.push({ id: d, sheet: 'current', year_be: 2569, month: 12, day: d, staff_name: 'นายสมชาย รักดี', shift: pat[d % 4] }); st.tables.sand_schedule.push({ id: 100 + d, sheet: 'current', year_be: 2569, month: 12, day: d, staff_name: 'นายประเสริฐ ใจงาม', shift: pat[(d + 1) % 4] }); }
}

let fails = 0;
function check(name, cond, extra) { if (cond) console.log('  ✅', name); else { fails++; console.log('  ❌', name, extra !== undefined ? JSON.stringify(extra).slice(0, 300) : ''); } }

async function call(st, method, params, body) {
  const rt = new Runtime(st);
  await rt.load();
  const parameter = Object.assign({}, params || {});
  const e = { parameter, parameters: {} };
  if (method === 'POST') { const raw = JSON.stringify(Object.assign({}, body, { apikey: rt.props.API_KEY })); e.postData = { contents: raw, type: 'text/plain' }; }
  else parameter.apikey = rt.props.API_KEY;
  const out = rt.run(method, e);
  const n = await rt.flush();
  return { json: JSON.parse(out), writes: n, rt };
}

(async () => {
  const st = makeStore(); seed(st);
  console.log('— อ่านข้อมูล');
  let r = await call(st, 'GET', { action: 'getInitData' });
  check('getInitData ok + vehicles', r.json.status === 'ok' && r.json.vehicles && r.json.vehicles.length === 3, r.json);
  check('getInitData drivers', r.json.drivers && r.json.drivers.length === 3, r.json.drivers);
  r = await call(st, 'GET', { action: 'getStatusSummary' });
  check('getStatusSummary', r.json.status === 'ok' && r.json.totalCars === 3, r.json);
  check('summary: inUse 1 (ขก.2201)', r.json.inUseCount === 1, r.json.inUse);
  check('summary: checked 1', r.json.checkedCount === 1, r.json.todayChecked);
  check('summary: lowFuel alert (25%)', (r.json.lowFuelAlerts || []).length === 1, r.json.lowFuelAlerts);
  r = await call(st, 'GET', { action: 'getMileData' });
  check('getMileData', r.json.status === 'ok', r.json);
  r = await call(st, 'GET', { action: 'getData' });
  check('getData (check log)', r.json.status === 'ok' && (r.json.data || r.json.rows || []).length >= 1, Object.keys(r.json));
  r = await call(st, 'GET', { action: 'getSatisfactionData' });
  check('getSatisfactionData', r.json.status === 'ok', r.json);
  r = await call(st, 'GET', { action: 'getLocationPins' });
  check('getLocationPins', r.json.status === 'ok', r.json);
  r = await call(st, 'GET', { action: 'getRepairJobs' });
  check('getRepairJobs', r.json.status === 'ok', r.json);

  console.log('— เขียนข้อมูล');
  r = await call(st, 'POST', {}, { action: 'saveCheck', carType: 'ฟห.3301 ชม. — รถปิ๊กอัพ4ประตู', driverName: 'นายวีระ ปัญญาดี', odometer: 12345, eq_oil: 'ไม่เปลี่ยน', eq_battery: 'ปกติ', eq_tire: 'ปกติ', fuelLevel: '75%', fuelFill: '' });
  check('saveCheck ok', r.json.status === 'ok', r.json);
  check('check_logs มี 2 แถว', st.tables.sand_check_logs.length === 2, st.tables.sand_check_logs.length);
  r = await call(st, 'POST', {}, { action: 'saveCheck', carType: 'ฟห.3301 ชม.', driverName: 'x', odometer: 1, eq_oil: 'ไม่เปลี่ยน', eq_battery: 'ปกติ', eq_tire: 'ปกติ', fuelLevel: '75%' });
  check('saveCheck ซ้ำ -> duplicate', r.json.status === 'duplicate', r.json);
  r = await call(st, 'POST', {}, { action: 'startMile', carType: 'กข.1101 ชม. — รถตู้', driverName: 'นายสมชาย รักดี', destination: 'รพ.นครพิงค์', odometerStart: 45100 });
  check('startMile ok', r.json.status === 'ok', r.json);
  const started = st.tables.sand_mile_logs.find((x) => String(x.plate).startsWith('กข.1101') && x.status === 'กำลังใช้งาน');
  check('mile_logs มีทริปใหม่', !!started, st.tables.sand_mile_logs.map((x) => x.trip_id));
  if (started) {
    r = await call(st, 'POST', {}, { action: 'endMile', carType: 'กข.1101 ชม. — รถตู้', tripId: started.trip_id, odometerEnd: 45140 });
    check('endMile ok', r.json.status === 'ok', r.json);
    const done = st.tables.sand_mile_logs.find((x) => x.trip_id === started.trip_id);
    check('ทริปปิดแล้ว + ระยะทาง 40', done && done.status === 'พร้อมใช้งาน' && done.distance_km === 40, done);
  }
  r = await call(st, 'GET', { action: 'getMileAnomalies' });
  check('getMileAnomalies มีไมล์หาย (45030→45100)', r.json.status === 'ok' && r.json.data.length >= 1, r.json);
  console.log('— ตารางเวร');
  r = await call(st, 'GET', { action: 'getSchedule' });
  check('getSchedule ok 2 คน', r.json.status === 'ok' && r.json.data.length === 2 && r.json.year === 2569 && r.json.month === 12, r.json);
  r = await call(st, 'GET', { action: 'getTodayDuty' });
  check('getTodayDuty ok', r.json.status === 'ok', r.json);
  r = await call(st, 'GET', { action: 'verifyDriverPhone', phone: '0800000103' });
  check('verifyDriverPhone ok', r.json.status === 'ok' && r.json.name === 'นายประเสริฐ ใจงาม', r.json);
  r = await call(st, 'POST', {}, { action: 'setWorktableShift', phone: '0800000101', name: 'นายประเสริฐ ใจงาม', day: 20, value: 'ด', sheetName: 'ตารางเวร' });
  check('setWorktableShift ok', r.json.status === 'ok', r.json);
  const row = st.tables.sand_schedule.find((x) => x.day === 20 && x.staff_name === 'นายประเสริฐ ใจงาม');
  check('sand_schedule อัปเดต วัน 20 = ด', row && row.shift === 'ด', row);

  console.log('— เขียนข้อมูลอื่นๆ');
  const probe = async (label, body, test) => { const x = await call(st, 'POST', {}, body); const ok = test(x.json); check(label, ok, x.json); return x.json; };
  await probe('saveRepair', { action: 'saveRepair', carPlate: 'กข.1101 ชม.', reportDate: '2026-12-12', repairDest: 'ศูนย์บริการ', repairDestName: 'ศูนย์ทดสอบ', urgency: 'ปกติ', symptom: 'แอร์ไม่เย็น', repairItems: 'เติมน้ำยา', senderName: 'นายสมชาย รักดี', senderPhone: '0800000101', status: 'รออนุมัติ' }, (j) => j.status === 'ok');
  check('repairs มี 1 แถว', st.tables.sand_repairs.length === 1, st.tables.sand_repairs);
  const rid = st.tables.sand_repairs[0] && st.tables.sand_repairs[0].repair_id;
  await probe('updateRepair', { action: 'updateRepair', id: rid, status: 'อยู่ระหว่างซ่อม' }, (j) => j.status === 'ok');
  check('repair status อัปเดต', st.tables.sand_repairs[0] && st.tables.sand_repairs[0].status === 'อยู่ระหว่างซ่อม', st.tables.sand_repairs[0]);
  const n0 = st.tables.sand_satisfaction.length;
  await probe('saveSatisfaction', { action: 'saveSatisfaction', carType: 'กข.1101 ชม.', driverName: 'นายสมชาย รักดี', rating: 5, purpose: 'ประชุม', comment: 'ดีมาก' }, (j) => j.status === 'ok');
  check('satisfaction เพิ่ม 1', st.tables.sand_satisfaction.length === n0 + 1, st.tables.sand_satisfaction.length);
  await probe('saveEMS', { action: 'saveEMS', carId: 'ขก.2201 ชม.', checkDate: '2026-12-12', checkTime: '08:30', checkerName: 'นายประเสริฐ ใจงาม', items: [{ code: 'E01', name: 'ถังออกซิเจน', category: 'ระบบหายใจ', status: 'ผ่าน' }] }, (j) => j.status === 'ok');
  check('ems_logs เพิ่ม', (st.tables.sand_ems_logs || []).length >= 1, st.tables.sand_ems_logs);
  await probe('submitFeedback', { action: 'submitFeedback', type: 'ข้อเสนอแนะ', message: 'ทดสอบ', page: 'index' }, (j) => j.status === 'ok');
  check('feedback เพิ่ม', (st.tables.sand_feedback || []).length === 1, st.tables.sand_feedback);
  await probe('saveLocationPin', { action: 'saveLocationPin', name: 'จุดทดสอบ', lat: 18.8, lng: 99.0, pinnedBy: 'ทดสอบ' }, (j) => j.status === 'ok');
  check('locations เพิ่ม', st.tables.sand_locations.length === 2, st.tables.sand_locations);
  await probe('updateVehicleStatus', { action: 'updateVehicleStatus', carType: 'กข.1101 ชม.', status: 'รอซ่อม' }, (j) => j.status === 'ok' || j.success);
  await probe('submitSwapRequest', { action: 'submitSwapRequest', requestType: 'swap', monthSheet: 'current', requesterName: 'นายสมชาย รักดี', requesterPhone: '0800000101', requesterDay: 21, requesterShift: 'ช2บ1', targetName: 'นายประเสริฐ ใจงาม', targetDay: 23, targetShift: 'ช1บ2', reason: 'ทดสอบ', consent: true }, (j) => j.status === 'ok');
  console.log('  swap rows:', (st.tables.sand_swap_requests || []).length);
  console.log(fails ? '\n❌ ล้มเหลว ' + fails + ' รายการ' : '\n✅ ผ่านทั้งหมด');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
