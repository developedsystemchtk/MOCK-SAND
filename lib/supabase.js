'use strict';
/** ตัวเชื่อม Supabase (PostgREST) แบบบางๆ ไม่ต้องใช้ไลบรารีเพิ่ม — ใช้ fetch ของ Node 18+ */

function config() {
  const url = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_ANON_KEY || '';
  if (!url || !key) throw new Error('ยังไม่ได้ตั้งค่า SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY บน Vercel');
  return { url, key };
}

async function rest(path, opt) {
  const { url, key } = config();
  const headers = Object.assign({ apikey: key, 'Content-Type': 'application/json' }, (opt && opt.headers) || {});
  // คีย์รูปแบบใหม่ (sb_...) ไม่ใช่ JWT จึงส่งแค่ apikey ส่วนคีย์ JWT เดิมส่งคู่กับ Authorization
  if (!key.startsWith('sb_')) headers.Authorization = 'Bearer ' + key;
  const res = await fetch(url + '/rest/v1/' + path, Object.assign({}, opt, { headers }));
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error('Supabase ' + res.status + ' ' + path.split('?')[0] + ': ' + txt.slice(0, 300));
  }
  return res;
}

const PAGE = 1000;

const store = {
  /** อ่านทั้งตาราง (แบ่งหน้าละ 1000 แถว) */
  async select(spec) {
    const out = [];
    for (let off = 0; ; off += PAGE) {
      let q = spec.table + '?select=*&limit=' + PAGE + '&offset=' + off;
      if (spec.order) q += '&order=' + spec.order;
      if (spec.filter) q += '&' + spec.filter;
      const rows = await (await rest(q)).json();
      out.push.apply(out, rows);
      if (rows.length < PAGE) break;
    }
    return out;
  },
  async insert(table, rows) {
    if (!rows.length) return;
    for (let i = 0; i < rows.length; i += 500) {
      await rest(table, { method: 'POST', body: JSON.stringify(rows.slice(i, i + 500)), headers: { Prefer: 'return=minimal' } });
    }
  },
  async update(table, pk, key, patch) {
    await rest(table + '?' + pk + '=eq.' + encodeURIComponent(key), { method: 'PATCH', body: JSON.stringify(patch), headers: { Prefer: 'return=minimal' } });
  },
  async remove(table, pk, key) {
    await rest(table + '?' + pk + '=eq.' + encodeURIComponent(key), { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
  },
  async deleteWhere(table, where) {
    const q = Object.keys(where).map((k) => k + '=eq.' + encodeURIComponent(where[k])).join('&');
    await rest(table + '?' + q, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
  },
  async upsert(table, rows, onConflict) {
    if (!rows.length) return;
    await rest(table + '?on_conflict=' + onConflict, { method: 'POST', body: JSON.stringify(rows), headers: { Prefer: 'resolution=merge-duplicates,return=minimal' } });
  }
};

module.exports = store;
