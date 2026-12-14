const { EventEmitter } = require('events');
const store = require('../lib/supabase');
const mem = { sand_vehicles: [{ plate: 'กข.1101 ชม.', vehicle_type: 'รถตู้', responsible: 'ก', status: 'พร้อมใช้งาน', system_type: 'ทั่วไป' }], sand_config: [] };
Object.assign(store, {
  select: async (s) => JSON.parse(JSON.stringify((mem[s.table] || []).filter((r) => !(s.filter || '').includes('like.PROP') || String(r.key).startsWith('PROP:') === !(s.filter||'').includes('not.')))),
  insert: async (t, rows) => { mem[t] = (mem[t] || []).concat(rows); }, update: async () => {}, remove: async () => {}, deleteWhere: async () => {}, upsert: async () => {}
});
const handler = require('../api/gas');
function run(method, url, body, ctype) {
  return new Promise((resolve) => {
    const req = new EventEmitter(); req.method = method; req.url = url; req.headers = { 'content-type': ctype || '' };
    const res = { h: {}, setHeader(k, v) { this.h[k] = v; }, status(c) { this.code = c; return this; }, send(t) { resolve({ code: this.code, body: t }); }, end() { resolve({ code: this.code }); } };
    handler(req, res);
    if (method === 'POST') setImmediate(() => { req.emit('data', Buffer.from(body)); req.emit('end'); }); else setImmediate(() => req.emit('end'));
  });
}
(async () => {
  let r = await run('GET', '/api/gas?action=getVehicles'); console.log('GET', r.code, r.body.slice(0, 120));
  r = await run('POST', '/api/gas', JSON.stringify({ action: 'getVehicles' }), 'text/plain'); console.log('POST text/plain', r.code, r.body.slice(0, 120));
  r = await run('POST', '/api/gas', 'payload=' + encodeURIComponent(JSON.stringify({ action: 'getVehicles' })), 'application/x-www-form-urlencoded'); console.log('POST form', r.code, r.body.slice(0, 120));
  r = await run('OPTIONS', '/api/gas'); console.log('OPTIONS', r.code);
  const ok = !/Unauthorized|error/.test(r.body || '');
})();
