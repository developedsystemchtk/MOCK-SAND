'use strict';
/**
 * /api/gas — แทน Google Apps Script Web App (GAS_URL เดิม)
 *   GET  /api/gas?action=...            -> doGet(e)
 *   POST /api/gas  (payload=JSON | text/plain JSON) -> doPost(e)
 * หน้าเว็บเดิมใช้งานได้โดยเปลี่ยนแค่ค่า GAS_URL เป็น '/api/gas'
 */
const { Runtime } = require('../lib/runtime');
const store = require('../lib/supabase');
const reports = require('../lib/reports');

function readRaw(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function parseForm(raw) {
  const o = {};
  for (const part of raw.split('&')) {
    if (!part) continue;
    const i = part.indexOf('=');
    const k = decodeURIComponent((i < 0 ? part : part.slice(0, i)).replace(/\+/g, ' '));
    const v = i < 0 ? '' : decodeURIComponent(part.slice(i + 1).replace(/\+/g, ' '));
    o[k] = v;
  }
  return o;
}

/** ทำให้ body เป็น JSON ดิบเสมอ และใส่ apikey ฝั่งเซิร์ฟเวอร์ (หน้าเว็บไม่ต้องรู้คีย์) */
function normalizeBody(raw, apiKey) {
  let json = null;
  const t = raw.trim();
  try {
    if (t.startsWith('{')) json = JSON.parse(t);
    else {
      const m = raw.match(/(?:^|&)payload=([^&]*)/);
      const txt = m ? decodeURIComponent(m[1].replace(/\+/g, ' ')) : decodeURIComponent(raw.replace(/\+/g, ' '));
      json = JSON.parse(txt);
    }
  } catch (_) { return raw; }
  json.apikey = apiKey;
  return JSON.stringify(json);
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');

  try {
    const query = Object.fromEntries(new URL(req.url, 'http://localhost').searchParams);
    const body = req.method === 'POST' ? await readRaw(req) : '';
    let p = query;
    if (req.method === 'POST') { try { p = JSON.parse(normalizeBody(body, '')); } catch (_) { p = {}; } }
    const report = await reports.handle(store, p.action, p);
    if (report) return res.status(200).send(JSON.stringify(report));

    const rt = new Runtime(store);
    await rt.load();
    const apiKey = rt.props.API_KEY;
    const url = new URL(req.url, 'http://localhost');
    const parameter = {};
    url.searchParams.forEach((v, k) => { parameter[k] = v; });
    const e = { parameter, parameters: {}, queryString: url.search.slice(1), contentLength: 0 };

    let method = 'GET';
    if (req.method === 'POST') {
      method = 'POST';
      const raw = normalizeBody(body, apiKey);
      e.postData = { contents: raw, length: raw.length, type: 'text/plain', name: 'postData' };
      e.contentLength = raw.length;
    } else {
      parameter.apikey = apiKey;
    }
    Object.keys(parameter).forEach((k) => { e.parameters[k] = [parameter[k]]; });

    const out = rt.run(method, e);
    await rt.flush();
    return res.status(200).send(out);
  } catch (err) {
    console.error('SAND api error:', err && err.stack || err);
    return res.status(200).send(JSON.stringify({ status: 'error', message: String(err && err.message || err) }));
  }
};
