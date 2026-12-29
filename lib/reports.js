'use strict';
/** โหมดจำลองไม่มี Google Drive จริง: เก็บรายงานประจำเดือน (PDF) ไว้ในตาราง sand_reports แทน */
const MAX_B64 = 4 * 1024 * 1024;
const YM = /^\d{4}-(0[1-9]|1[0-2])$/;
const TABLE = 'sand_reports';

function info(r) {
  return { ym: r.ym, name: 'SAND_Monthly_' + r.ym + '.pdf', id: 'report-' + r.ym, url: '',
    size: Math.floor(r.pdf_base64.length * 3 / 4), updated: new Date(r.updated_at).toISOString() };
}
const one = async (store, ym) => (await store.select({ table: TABLE, filter: 'ym=eq.' + ym }))[0];

/** คืน object คำตอบ หรือ null ถ้าไม่ใช่ action ของรายงาน */
async function handle(store, action, p) {
  if (action === 'getMonthlyReports') {
    const rows = await store.select({ table: TABLE, order: 'ym.desc' });
    return { status: 'ok', data: rows.map(info), count: rows.length };
  }
  if (action === 'getMonthlyReportFile') {
    const ym = String(p.id || '').replace(/^report-/, '');
    const r = YM.test(ym) && await one(store, ym);
    if (!r) return { status: 'error', message: 'ไม่พบไฟล์' };
    return { status: 'ok', name: info(r).name, mime: 'application/pdf', base64: r.pdf_base64 };
  }
  if (action === 'saveMonthlyReport') {
    const ym = String(p.ym || ''), b64 = String(p.pdfBase64 || '');
    if (!YM.test(ym)) return { status: 'error', message: 'รูปแบบเดือนไม่ถูกต้อง (ต้องเป็น YYYY-MM)' };
    if (!b64.startsWith('JVBER') || b64.length > MAX_B64) return { status: 'error', message: 'ไฟล์ต้องเป็น PDF ขนาดไม่เกินประมาณ 3 MB' };
    const old = await one(store, ym);
    if (old && !p.overwrite) return { status: 'exists', file: info(old) };
    const row = { ym, pdf_base64: b64, updated_at: new Date().toISOString() };
    await store.upsert(TABLE, [row], 'ym');
    return { status: 'ok', file: info(row) };
  }
  return null;
}
module.exports = { handle };
