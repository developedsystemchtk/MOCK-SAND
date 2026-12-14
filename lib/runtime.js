'use strict';
// ระบบจริงรันบน Apps Script เขตเวลา Asia/Bangkok — ตั้งให้ Node ใช้เขตเวลาเดียวกัน (ค่าเริ่มต้นของ Vercel คือ UTC)
process.env.TZ = 'Asia/Bangkok';
/**
 * จำลอง Google Apps Script (SpreadsheetApp / Utilities / CacheService / ...) บน Node
 * เพื่อรัน gas/Code.gs เดิมโดยไม่แก้โค้ด ข้อมูลจริงอ่าน-เขียนจาก Supabase
 *
 * หลักการ: โค้ด Apps Script เป็นแบบ synchronous แต่ Supabase เป็น async
 *   1) load()  : ดึงทุกตารางที่จับคู่ไว้เข้าหน่วยความจำเป็น "ชีทจำลอง"
 *   2) run()   : รัน doGet/doPost แบบ synchronous กับชีทในหน่วยความจำ
 *   3) flush() : เทียบกับสแนปช็อตตอนโหลด แล้วเขียนเฉพาะส่วนที่เปลี่ยน (insert/update/delete) กลับ Supabase
 */
const vm = require('vm');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { SHEETS } = require('./sheetmap');

const BKK = 7 * 3600 * 1000;
const pad = (n, l = 2) => String(n).padStart(l, '0');
const isDate = (v) => Object.prototype.toString.call(v) === '[object Date]';

/* ───────── Utilities.formatDate ───────── */
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function tzOffset(tz) {
  if (!tz) return 0;
  if (/Bangkok|Asia\/Ho_Chi_Minh|Asia\/Jakarta|GMT\+0?7(:00)?$/i.test(tz)) return BKK;
  return 0;
}
function formatDate(date, tz, fmt) {
  const d = isDate(date) ? date : new Date(date);
  if (isNaN(d.getTime())) throw new Error('Invalid date: ' + date);
  const local = tzOffset(tz) === BKK;   // process.env.TZ = Asia/Bangkok จึงใช้ getter ท้องถิ่นได้ (รวมกรณีเวลาปี 1899 ที่ Sheets ใช้ LMT)
  const t = local ? d : new Date(d.getTime());
  const Y = local ? t.getFullYear() : t.getUTCFullYear(), M = (local ? t.getMonth() : t.getUTCMonth()) + 1, D = local ? t.getDate() : t.getUTCDate(), H = local ? t.getHours() : t.getUTCHours();
  const mi = local ? t.getMinutes() : t.getUTCMinutes(), s = local ? t.getSeconds() : t.getUTCSeconds(), ms = local ? t.getMilliseconds() : t.getUTCMilliseconds(), dow = local ? t.getDay() : t.getUTCDay();
  return String(fmt).replace(/'([^']*)'|(y{1,4}|M{1,4}|d{1,2}|E{1,4}|H{1,2}|h{1,2}|m{1,2}|s{1,2}|S{1,3}|a|Z|z|u)/g, (all, lit, tok) => {
    if (tok === undefined) return lit === '' ? "'" : lit;
    switch (tok) {
      case 'yyyy': return pad(Y, 4);
      case 'yy': return pad(Y % 100);
      case 'y': return String(Y);
      case 'MMMM': return MONTHS[M - 1];
      case 'MMM': return MONTHS[M - 1].slice(0, 3);
      case 'MM': return pad(M);
      case 'M': return String(M);
      case 'dd': return pad(D);
      case 'd': return String(D);
      case 'EEEE': return DAYS[dow];
      case 'EEE': case 'EE': case 'E': return DAYS[dow].slice(0, 3);
      case 'HH': return pad(H);
      case 'H': return String(H);
      case 'hh': return pad(H % 12 || 12);
      case 'h': return String(H % 12 || 12);
      case 'mm': return pad(mi);
      case 'm': return String(mi);
      case 'ss': return pad(s);
      case 's': return String(s);
      case 'SSS': return pad(ms, 3);
      case 'SS': return pad(ms, 3).slice(0, 2);
      case 'S': return pad(ms, 3).slice(0, 1);
      case 'a': return H < 12 ? 'AM' : 'PM';
      case 'Z': { const o = tzOffset(tz) / 60000; return (o < 0 ? '-' : '+') + pad(Math.abs(o) / 60 | 0) + pad(Math.abs(o) % 60); }
      case 'z': return tzOffset(tz) ? 'ICT' : 'UTC';
      case 'u': return String(dow === 0 ? 7 : dow);
      default: return all;
    }
  });
}

/* ───────── ตัวช่วย "ไม่ทำอะไร" สำหรับเมธอดตกแต่ง (สี, ความกว้าง ฯลฯ) ───────── */
function noop() {
  const f = function () { return p; };
  const p = new Proxy(f, {
    get: (t, k) => (k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : k === 'toString' ? () => '' : p),
    apply: () => p
  });
  return p;
}

/* ───────── แปลงค่า DB <-> ค่าในชีท ───────── */
function ymd(v) {
  if (v == null || v === '') return null;
  if (isDate(v)) return isNaN(v.getTime()) ? null : v.getFullYear() + '-' + pad(v.getMonth() + 1) + '-' + pad(v.getDate());
  if (typeof v === 'number' && v > 40000) return new Date(Date.UTC(1899, 11, 30) + v * 864e5).toISOString().slice(0, 10);
  const s = String(v).trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) { let y = +m[1]; if (y > 2400) y -= 543; return y + '-' + m[2] + '-' + m[3]; }
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) { let y = +m[3]; if (y > 2400) y -= 543; return y + '-' + pad(m[2]) + '-' + pad(m[1]); }
  return null;
}
function hms(v) {
  if (v == null || v === '') return null;
  if (isDate(v)) return isNaN(v.getTime()) ? null : pad(v.getHours()) + ':' + pad(v.getMinutes()) + ':' + pad(v.getSeconds());
  const m = String(v).match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  return m ? pad(m[1]) + ':' + m[2] + ':' + (m[3] || '00') : null;
}
function tsISO(v) {
  if (v == null || v === '') return null;
  if (isDate(v)) return isNaN(v.getTime()) ? null : v.toISOString();
  const s = String(v).trim();
  const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (m) { let y = +m[3]; if (y > 2400) y -= 543; return new Date(Date.UTC(y, +m[2] - 1, +m[1], +m[4], +m[5], +(m[6] || 0)) - BKK).toISOString(); }
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d.toISOString();
}
const empty = (v) => v === '' || v == null;

function toDb(col, v) {
  const type = col[2];
  switch (type) {
    case 'i': { if (empty(v)) return null; const n = Math.round(Number(v)); return isNaN(n) ? null : n; }
    case 'n': { if (empty(v)) return null; const n = Number(v); return isNaN(n) ? null : n; }
    case 'd': return ymd(v);
    case 'tm': return hms(v);
    case 'ts': return tsISO(v);
    case 'b': if (empty(v)) return null; return v === true || /^(true|1|y|yes|ใช่|มี|เปิด)$/i.test(String(v).trim());
    case 'bm': return !empty(v) && !/^(false|0|n|no|ไม่มี)$/i.test(String(v).trim());
    case 'j': { if (empty(v)) return null; if (typeof v === 'object') return v; try { return JSON.parse(v); } catch (_) { return { value: String(v) }; } }
    default: return empty(v) ? null : String(v);
  }
}
function makeFromDb(rt) {
  return function fromDb(col, v) {
    const type = col[2];
    if (v == null) return col[3] !== undefined ? col[3] : '';
    switch (type) {
      case 'i': case 'n': return Number(v);
      case 'd': { const m = String(v).match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? rt.mkDate(+m[1], +m[2] - 1, +m[3]) : rt.mkDate(v); }
      case 'tm': { const m = String(v).match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/); return m ? rt.mkDate(1899, 11, 30, +m[1], +m[2], +(m[3] || 0)) : ''; }
      case 'ts': return rt.mkDate(v);
      case 'b': return v === true;
      case 'bm': return v ? 'มี' : '';
      case 'j': return typeof v === 'string' ? v : JSON.stringify(v);
      default: return String(v);
    }
  };
}
function sameCell(a, b) {
  if (a === b) return true;
  if (isDate(a) && isDate(b)) return a.getTime() === b.getTime();
  if (empty(a) && empty(b)) return true;
  return String(a) === String(b);
}

/* ───────── Sheet / Range จำลอง ───────── */
function colToNum(s) { let n = 0; for (const ch of s.toUpperCase()) n = n * 26 + ch.charCodeAt(0) - 64; return n; }

class Range {
  constructor(sheet, r, c, nr, nc) { this.sheet = sheet; this.r = r; this.c = c; this.nr = nr; this.nc = nc; }
  getValues() { const o = []; for (let i = 0; i < this.nr; i++) { const row = []; for (let j = 0; j < this.nc; j++) row.push(this.sheet._get(this.r + i, this.c + j)); o.push(row); } return o; }
  getDisplayValues() { return this.getValues().map((r) => r.map((v) => (isDate(v) ? v.toISOString() : String(v)))); }
  getValue() { return this.sheet._get(this.r, this.c); }
  getDisplayValue() { return String(this.getValue()); }
  getFormulas() { const o = []; for (let i = 0; i < this.nr; i++) o.push(new Array(this.nc).fill('')); return o; }
  getFormula() { return ''; }
  setValue(v) { for (let i = 0; i < this.nr; i++) for (let j = 0; j < this.nc; j++) this.sheet._set(this.r + i, this.c + j, v); return this; }
  setValues(a) { for (let i = 0; i < a.length; i++) for (let j = 0; j < a[i].length; j++) this.sheet._set(this.r + i, this.c + j, a[i][j]); return this; }
  setFormula() { return this; }
  setFormulas() { return this; }
  clearContent() { return this.setValue(''); }
  clear() { return this.setValue(''); }
  getRow() { return this.r; }
  getColumn() { return this.c; }
  getNumRows() { return this.nr; }
  getNumColumns() { return this.nc; }
  getLastRow() { return this.r + this.nr - 1; }
  getSheet() { return this.sheet; }
}
// เมธอดตกแต่งที่ไม่มีผล (merge, setBackground, ...) คืน Range เดิมเพื่อให้ต่อ chain ได้
const rangeProxy = (r) => new Proxy(r, { get: (t, k) => (k in t ? t[k] : typeof k === 'symbol' ? undefined : () => rangeProxy(t)) });

class Sheet {
  constructor(rt, name, spec, id) {
    this.rt = rt; this._name = name; this.spec = spec; this.id = id;
    this.data = []; this.keys = []; this.snapshot = new Map(); this.ncols = 0;
    if (spec) { this.data = [spec.cols.map((c) => c[0])]; this.keys = [null]; this.ncols = spec.cols.length; }
  }
  load(rows) {
    const fromDb = makeFromDb(this.rt);
    this.data = [this.spec.cols.map((c) => c[0])]; this.keys = [null]; this.snapshot = new Map();
    for (const row of rows) {
      const cells = this.spec.cols.map((c) => (c[1] ? fromDb(c, row[c[1]]) : (c[3] !== undefined ? c[3] : '')));
      this.data.push(cells); this.keys.push(row[this.spec.pk]);
      this.snapshot.set(row[this.spec.pk], cells.slice());
    }
    this.ncols = this.spec.cols.length;
  }
  _get(r, c) { const row = this.data[r - 1]; const v = row ? row[c - 1] : undefined; return v === undefined || v === null ? '' : v; }
  _ensureRow(r) { while (this.data.length < r) { this.data.push(new Array(this.ncols).fill('')); this.keys.push(null); } }
  _set(r, c, v) {
    this._ensureRow(r);
    const row = this.data[r - 1];
    while (row.length < c) row.push('');
    row[c - 1] = v;
    if (c > this.ncols) this.ncols = c;
  }
  getName() { return this._name; }
  setName(n) { this._name = n; return this; }
  getSheetId() { return this.id; }
  getLastRow() { return this.data.length; }
  getLastColumn() { return this.ncols; }
  getMaxRows() { return Math.max(1000, this.data.length); }
  getMaxColumns() { return Math.max(26, this.ncols); }
  getDataRange() { return rangeProxy(new Range(this, 1, 1, Math.max(this.data.length, 1), Math.max(this.ncols, 1))); }
  getRange(a, b, c, d) {
    if (typeof a === 'string') {
      const m = a.match(/^([A-Za-z]+)(\d+)?(?::([A-Za-z]+)(\d+)?)?$/);
      if (!m) throw new Error('Range not supported: ' + a);
      const c1 = colToNum(m[1]), r1 = m[2] ? +m[2] : 1, c2 = m[3] ? colToNum(m[3]) : c1, r2 = m[4] ? +m[4] : (m[3] ? this.data.length : r1);
      return rangeProxy(new Range(this, r1, c1, Math.max(r2 - r1 + 1, 1), c2 - c1 + 1));
    }
    return rangeProxy(new Range(this, a, b || 1, c || 1, d || 1));
  }
  appendRow(arr) {
    const row = arr.slice();
    while (row.length < this.ncols) row.push('');
    this.data.push(row); this.keys.push(null);
    if (row.length > this.ncols) this.ncols = row.length;
    return this;
  }
  deleteRow(r) { if (r >= 1 && r <= this.data.length) { this.data.splice(r - 1, 1); this.keys.splice(r - 1, 1); } return this; }
  deleteRows(r, n) { for (let i = 0; i < n; i++) this.deleteRow(r); return this; }
  insertRowAfter(r) { this.data.splice(r, 0, new Array(this.ncols).fill('')); this.keys.splice(r, 0, null); return this; }
  insertRowBefore(r) { return this.insertRowAfter(r - 1); }
  insertColumns(pos, n) { this.ncols += n || 1; return this; }
  insertColumnAfter() { this.ncols += 1; return this; }
}
const sheetProxy = (s) => new Proxy(s, { get: (t, k) => (k in t ? (typeof t[k] === 'function' ? t[k].bind(t) : t[k]) : typeof k === 'symbol' ? undefined : () => sheetProxy(t)) });

/* ───────── Runtime ───────── */
let compiled = null;
function compileScript() {
  if (!compiled) {
    const file = path.join(process.cwd(), 'gas', 'Code.gs');
    compiled = new vm.Script(fs.readFileSync(file, 'utf8'), { filename: 'Code.gs' });
  }
  return compiled;
}

class Runtime {
  constructor(store, opts) {
    this.store = store;
    this.opts = opts || {};
    this.sheets = new Map();
    this.props = {}; this.propsDirty = new Set(); this.propsLoaded = false;
    this.cache = new Map();
    this.fetchLog = [];
    this.nextSheetId = 1;
  }
  mkDate(...a) { return new this.DateCtor(...a); }

  async load() {
    const specs = SHEETS;
    const results = await Promise.all(specs.map((s) => (s.appendOnly ? Promise.resolve([]) : this.store.select(s))));
    const propRows = await this.store.select({ table: 'sand_config', filter: 'key=like.PROP:*', order: 'key.asc' });
    this.ctx = vm.createContext({});
    this.DateCtor = vm.runInContext('Date', this.ctx);
    specs.forEach((spec, i) => {
      const sh = new Sheet(this, spec.sheet, spec, this.nextSheetId++);
      if (!spec.appendOnly) sh.load(results[i]);
      this.sheets.set(spec.sheet, sh);
    });
    await this.loadGrids();
    this.computeGapSheet();
    propRows.forEach((r) => { this.props[r.key.slice(5)] = r.value == null ? '' : String(r.value); });
    this.props.API_KEY = process.env.SAND_API_KEY || this.props.API_KEY || 'sand-demo-key';
    this.props.SS_ID = this.props.SS_ID || 'supabase-mock';
    this.installGlobals();
  }


  /** ตารางเวร (กริดคน × วัน) สร้างจากตาราง sand_schedule + sand_staff ให้โค้ดเดิมอ่านเหมือนชีทจริง */
  async loadGrids() {
    const [sched, staff] = await Promise.all([
      this.store.select({ table: 'sand_schedule', order: 'id.asc' }),
      this.store.select({ table: 'sand_staff', order: 'id.asc' })
    ]);
    const TH = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
    this.grids = [];
    for (const [key, name] of [['current', 'ตารางเวร'], ['next', 'ตารางเวรถัดไป']]) {
      const rows = sched.filter((r) => r.sheet === key);
      const sh = new Sheet(this, name, null, this.nextSheetId++);
      const head = ['ชื่อ-สกุล', 'ชื่อเล่น', 'เบอร์โทร', 'บทบาท'];
      for (let d = 1; d <= 31; d++) head.push(d);
      sh.data = [['ตารางปฏิบัติงานเจ้าหน้าที่ งานยานพาหนะ กลุ่มงานบริหารทั่วไป'], [], head];
      sh.keys = [null, null, null];
      sh.ncols = head.length;
      sh.grid = { key, yearBE: null, month: null, names: [] };
      if (rows.length) {
        sh.grid.yearBE = rows[0].year_be; sh.grid.month = rows[0].month;
        sh.data[1] = ['ประจำเดือน ' + TH[rows[0].month - 1] + ' พ.ศ. ' + rows[0].year_be];
        const names = [];
        staff.forEach((st) => { if (rows.some((r) => r.staff_name === st.full_name)) names.push(st.full_name); });
        rows.forEach((r) => { if (!names.includes(r.staff_name)) names.push(r.staff_name); });
        names.forEach((nm) => {
          const st = staff.find((x) => x.full_name === nm) || {};
          const line = [nm, st.nick || '', st.phone || '', st.role || 'พขร.'];
          for (let d = 1; d <= 31; d++) { const hit = rows.find((r) => r.staff_name === nm && r.day === d); line.push(hit ? hit.shift : ''); }
          sh.data.push(line); sh.keys.push(null);
        });
        sh.grid.names = names;
      }
      sh.gridSnap = sh.data.map((r) => r.slice());
      this.sheets.set(name, sh);
      this.grids.push(sh);
    }
  }


  /** ชีทสูตร "รายงานไมล์หาย_ละเอียด" — คำนวณจาก MileLog (เลขไมล์เริ่มต้น - ไมล์สิ้นสุดทริปก่อนหน้า) */
  computeGapSheet() {
    const ml = this.sheets.get('MileLog');
    if (!ml) return;
    const h = ml.data[0];
    const ix = (n) => h.indexOf(n);
    const iD = ix('วันที่'), iT = ix('เวลาออก'), iP = ix('ทะเบียน/รถ'), iDr = ix('พนักงานขับรถ'), iS = ix('ไมล์เริ่มต้น'), iE = ix('ไมล์สิ้นสุด');
    const by = new Map();
    for (let i = 1; i < ml.data.length; i++) {
      const r = ml.data[i];
      if (!r[iP] || !isDate(r[iD]) || r[iS] === '') continue;
      const tod = isDate(r[iT]) ? ((r[iT].getHours() * 60 + r[iT].getMinutes()) * 60 + r[iT].getSeconds()) * 1000 : 0;
      if (!by.has(r[iP])) by.set(r[iP], []);
      by.get(r[iP]).push({ t: new Date(r[iD].getFullYear(), r[iD].getMonth(), r[iD].getDate()).getTime() + tod, d: r[iD], drv: r[iDr], s: Number(r[iS]), e: r[iE] === '' ? null : Number(r[iE]) });
    }
    const rows = [];
    for (const [plate, list] of by) {
      list.sort((a, b) => a.t - b.t);
      for (let k = 1; k < list.length; k++) {
        const prev = list[k - 1], cur = list[k];
        if (prev.e != null && cur.s > prev.e) rows.push({ t: cur.t, row: [cur.d, plate, cur.drv, prev.e, cur.s, cur.s - prev.e] });
      }
    }
    rows.sort((a, b) => b.t - a.t);
    const sh = new Sheet(this, 'รายงานไมล์หาย_ละเอียด', null, this.nextSheetId++);
    sh.data = [['วันที่', 'ทะเบียน/รถ', 'พนักงานขับรถ', 'ไมล์สิ้นสุดทริปก่อนหน้า', 'ไมล์เริ่มต้นทริปปัจจุบัน', 'ระยะทางที่หายไป (กม.)']].concat(rows.map((x) => x.row));
    sh.keys = sh.data.map(() => null);
    sh.ncols = 6;
    this.sheets.set(sh._name, sh);
  }

  async flushGrids() {
    const jobs = [];
    const upserts = [];
    for (const sh of this.grids || []) {
      const g = sh.grid;
      if (!g || !g.month) continue;
      for (let i = 3; i < sh.data.length; i++) {
        const name = String(sh.data[i][0] || '').trim();
        if (!name) continue;
        for (let d = 1; d <= 31; d++) {
          const c = 3 + d;
          const cur = sh.data[i][c] === undefined || sh.data[i][c] === null ? '' : String(sh.data[i][c]).trim();
          const origRow = sh.gridSnap[i];
          const orig = origRow && origRow[c] !== undefined && origRow[c] !== null ? String(origRow[c]).trim() : '';
          if (cur === orig) continue;
          const where = { sheet: g.key, year_be: g.yearBE, month: g.month, day: d, staff_name: name };
          if (cur === '') jobs.push(() => this.store.deleteWhere('sand_schedule', where));
          else upserts.push(Object.assign({}, where, { shift: cur }));
        }
      }
    }
    if (upserts.length) jobs.push(() => this.store.upsert('sand_schedule', upserts, 'sheet,year_be,month,day,staff_name'));
    for (let i = 0; i < jobs.length; i += 8) await Promise.all(jobs.slice(i, i + 8).map((j) => j()));
    return jobs.length;
  }

  installGlobals() {
    const rt = this;
    const g = this.ctx;
    const ss = {
      getSheetByName: (n) => (rt.sheets.has(n) ? sheetProxy(rt.sheets.get(n)) : null),
      insertSheet: (n) => { const s = new Sheet(rt, n, null, rt.nextSheetId++); rt.sheets.set(n, s); return sheetProxy(s); },
      getSheets: () => [...rt.sheets.values()].map(sheetProxy),
      deleteSheet: (s) => { rt.sheets.delete(s.getName()); },
      getId: () => 'supabase-mock', getName: () => 'SAND (Supabase)', getUrl: () => 'https://supabase.com/',
      getSpreadsheetTimeZone: () => 'Asia/Bangkok', setSpreadsheetTimeZone: () => {}, toast: () => {}
    };
    const ssProxy = new Proxy(ss, { get: (t, k) => (k in t ? t[k] : typeof k === 'symbol' ? undefined : noop()) });
    const prop = {
      getProperty: (k) => (k in rt.props ? rt.props[k] : null),
      setProperty: (k, v) => { rt.props[k] = String(v); rt.propsDirty.add(k); return propObj; },
      setProperties: (o) => { Object.keys(o).forEach((k) => { rt.props[k] = String(o[k]); rt.propsDirty.add(k); }); return propObj; },
      deleteProperty: (k) => { delete rt.props[k]; rt.propsDirty.add(k); return propObj; },
      getProperties: () => Object.assign({}, rt.props),
      deleteAllProperties: () => {}
    };
    const propObj = prop;
    const cacheObj = {
      get: (k) => (rt.cache.has(k) ? rt.cache.get(k) : null),
      put: (k, v) => { rt.cache.set(k, String(v)); },
      putAll: (o) => { Object.keys(o).forEach((k) => rt.cache.set(k, String(o[k]))); },
      getAll: (keys) => { const o = {}; keys.forEach((k) => { if (rt.cache.has(k)) o[k] = rt.cache.get(k); }); return o; },
      remove: (k) => { rt.cache.delete(k); }, removeAll: (ks) => ks.forEach((k) => rt.cache.delete(k))
    };
    const blob = (bytes, mime, name) => {
      const b = { _bytes: bytes, _mime: mime || 'application/octet-stream', _name: name || '' };
      b.getBytes = () => b._bytes; b.getContentType = () => b._mime; b.getName = () => b._name;
      b.setName = (n) => { b._name = n; return b; }; b.setContentType = (m) => { b._mime = m; return b; };
      b.getDataAsString = () => Buffer.from(b._bytes).toString('utf8');
      return b;
    };
    const fakeFile = (name) => {
      const id = 'mock-' + crypto.randomUUID().slice(0, 12);
      const f = {
        getId: () => id, getName: () => name || 'file', getUrl: () => 'https://drive.google.com/file/d/' + id + '/view',
        getDownloadUrl: () => 'https://drive.google.com/uc?id=' + id, setSharing: () => f, setName: () => f, setDescription: () => f,
        getBlob: () => blob([], 'application/octet-stream', name), makeCopy: () => fakeFile(name), setTrashed: () => f,
        getMimeType: () => 'application/octet-stream', getSize: () => 0, getLastUpdated: () => rt.mkDate(Date.now())
      };
      return f;
    };
    const iter = (items) => { let i = 0; return { hasNext: () => i < items.length, next: () => items[i++] }; };
    const fakeFolder = (name) => {
      const f = {
        getId: () => 'mock-folder', getName: () => name || 'SAND', getUrl: () => 'https://drive.google.com/drive/folders/mock',
        createFile: (a, b, c) => fakeFile(typeof a === 'string' ? a : (a && a.getName && a.getName())),
        createFolder: (n) => fakeFolder(n), getFoldersByName: () => iter([]), getFilesByName: () => iter([]),
        getFiles: () => iter([]), getFolders: () => iter([]), setSharing: () => f, setName: () => f, getParents: () => iter([]), addFile: () => f, removeFile: () => f
      };
      return f;
    };
    const enumProxy = () => new Proxy({}, { get: (t, k) => (typeof k === 'symbol' ? undefined : String(k)) });
    const respond = (code, text) => ({ getResponseCode: () => code, getContentText: () => text, getHeaders: () => ({}), getBlob: () => blob([], 'application/json') });

    g.console = console;
    g.Logger = { log: () => {}, getLog: () => '' };
    g.Utilities = new Proxy({
      formatDate,
      sleep: () => {},
      getUuid: () => crypto.randomUUID(),
      base64Decode: (s) => Array.from(Buffer.from(String(s).replace(/-/g, '+').replace(/_/g, '/'), 'base64')).map((x) => (x > 127 ? x - 256 : x)),
      base64Encode: (x) => (typeof x === 'string' ? Buffer.from(x, 'utf8') : Buffer.from(x.map((n) => (n < 0 ? n + 256 : n)))).toString('base64'),
      base64EncodeWebSafe: (x) => (typeof x === 'string' ? Buffer.from(x, 'utf8') : Buffer.from(x.map((n) => (n < 0 ? n + 256 : n)))).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'),
      newBlob: blob,
      computeDigest: () => [],
      formatString: (f, ...a) => { let i = 0; return String(f).replace(/%s|%d/g, () => a[i++]); },
      DigestAlgorithm: enumProxy(), Charset: enumProxy()
    }, { get: (t, k) => (k in t ? t[k] : typeof k === 'symbol' ? undefined : () => { throw new Error('Utilities.' + String(k) + ' ไม่รองรับในโหมดจำลอง'); }) });
    g.SpreadsheetApp = {
      openById: () => ssProxy, getActiveSpreadsheet: () => ssProxy, getActive: () => ssProxy,
      create: (n) => ssProxy, flush: () => {}, WrapStrategy: enumProxy(), BorderStyle: enumProxy(),
      newDataValidation: () => noop(), getUi: () => noop()
    };
    g.PropertiesService = { getScriptProperties: () => prop, getUserProperties: () => prop, getDocumentProperties: () => prop };
    g.CacheService = { getScriptCache: () => cacheObj, getUserCache: () => cacheObj, getDocumentCache: () => cacheObj };
    g.LockService = { getScriptLock: () => ({ waitLock() {}, tryLock: () => true, releaseLock() {}, hasLock: () => true }), getUserLock: () => ({ waitLock() {}, tryLock: () => true, releaseLock() {} }) };
    g.ContentService = {
      createTextOutput: (s) => { const o = { _s: String(s == null ? '' : s) }; o.setMimeType = () => o; o.getContent = () => o._s; o.append = (t) => { o._s += t; return o; }; return o; },
      MimeType: enumProxy()
    };
    g.HtmlService = { createHtmlOutput: (s) => ({ _s: String(s || ''), setTitle() { return this; }, setXFrameOptionsMode() { return this; }, getContent() { return this._s; } }), createTemplateFromFile: () => noop(), createHtmlOutputFromFile: () => noop(), XFrameOptionsMode: enumProxy() };
    g.UrlFetchApp = {
      // โหมดจำลอง: ไม่ส่งอะไรออกไปภายนอกจริง (ป้องกัน LINE ส่งข้อความหาคนจริง)
      fetch: (url, o) => { rt.fetchLog.push({ url: String(url).split('?')[0], method: (o && o.method) || 'get' }); return respond(200, '{}'); },
      fetchAll: (reqs) => reqs.map(() => respond(200, '{}'))
    };
    g.MailApp = { sendEmail: () => {}, getRemainingDailyQuota: () => 100 };
    g.GmailApp = { sendEmail: () => {} };
    g.DriveApp = {
      getFolderById: () => fakeFolder('SAND'), getRootFolder: () => fakeFolder('root'), getFileById: () => fakeFile('file'),
      createFolder: (n) => fakeFolder(n), createFile: (a) => fakeFile(typeof a === 'string' ? a : ''), getFoldersByName: () => iter([]),
      Access: enumProxy(), Permission: enumProxy()
    };
    g.DocumentApp = { openById: () => noop(), create: () => noop() };
    g.SlidesApp = { openById: () => noop() };
    g.Session = { getActiveUser: () => ({ getEmail: () => '' }), getEffectiveUser: () => ({ getEmail: () => '' }), getScriptTimeZone: () => 'Asia/Bangkok', getTemporaryActiveUserKey: () => 'anon' };
    g.ScriptApp = { getProjectTriggers: () => [], deleteTrigger: () => {}, newTrigger: () => noop(), getOAuthToken: () => '', WeekDay: enumProxy(), EventType: enumProxy(), getService: () => ({ getUrl: () => '' }) };
    g.__mock__ = true;
  }

  /** รัน doGet / doPost แล้วคืนข้อความ JSON */
  run(method, e) {
    compileScript().runInContext(this.ctx, { timeout: 50000 });
    this.ctx.__e = e;
    const out = vm.runInContext((method === 'POST' ? 'doPost' : 'doGet') + '(__e)', this.ctx, { timeout: 50000 });
    return out && out.getContent ? out.getContent() : JSON.stringify(out);
  }

  /** เขียนส่วนที่เปลี่ยนแปลงกลับ Supabase */
  async flush() {
    const jobs = [];
    for (const sh of this.sheets.values()) {
      const spec = sh.spec;
      if (!spec) continue;
      const inserts = [];
      const seen = new Set();
      for (let i = 1; i < sh.data.length; i++) {
        const row = sh.data[i], key = sh.keys[i];
        if (key == null) {
          if (row.every((v) => empty(v))) continue;
          const obj = {};
          spec.cols.forEach((c, j) => { if (!c[1]) return; const v = toDb(c, row[j]); if (v !== null && v !== undefined) obj[c[1]] = v; });
          if (spec.pk !== 'id' && obj[spec.pk] === undefined) continue;
          if (spec.pk === 'id') delete obj.id;
          inserts.push(obj);
        } else {
          seen.add(key);
          const orig = sh.snapshot.get(key);
          if (!orig) continue;
          const patch = {};
          spec.cols.forEach((c, j) => {
            if (!c[1] || c[1] === spec.pk) return;
            if (!sameCell(orig[j], row[j] === undefined ? '' : row[j])) patch[c[1]] = toDb(c, row[j]);
          });
          if (Object.keys(patch).length) jobs.push(() => this.store.update(spec.table, spec.pk, key, patch));
        }
      }
      for (const key of sh.snapshot.keys()) if (!seen.has(key)) jobs.push(() => this.store.remove(spec.table, spec.pk, key));
      if (inserts.length) jobs.push(() => this.store.insert(spec.table, inserts));
    }
    const upserts = [...this.propsDirty].map((k) => ({ key: 'PROP:' + k, value: this.props[k] == null ? '' : this.props[k], description: 'Script property (auto)' }));
    if (upserts.length) jobs.push(() => this.store.upsert('sand_config', upserts, 'key'));
    // อัปเดต/ลบ ก่อน แล้วค่อย insert ตามลำดับเดิม
    for (let i = 0; i < jobs.length; i += 8) await Promise.all(jobs.slice(i, i + 8).map((j) => j()));
    return jobs.length + (await this.flushGrids());
  }
}

module.exports = { Runtime, formatDate, toDb };
