// /api/* — অর্ডার, পেমেন্ট-যাচাই (হাতে), পেইড রিপোর্ট সার্ভ
import crypto from 'node:crypto';
import { openStore } from './lib/store.mjs';
import META from './lib/meta.mjs';
import CONFIG from './lib/config.mjs';

// SITE_MODE: 'owner' (ডিফল্ট) = সব ডেটা শুধু ADMIN_KEY দিয়ে; 'public' = ক্লায়েন্ট-মোড (ফ্রি সারাংশ খোলা, বিস্তারিত পেমেন্টে)
const mode = () => (process.env.SITE_MODE === 'public' ? 'public' : 'owner');
const INDEX = Object.fromEntries(META.rows.map(r => [r[0], [r[1], r[2], r[3]]]));
let _rep; const reports = async () => (_rep ||= (await import('./lib/reports.mjs')).default);

export const config = { path: '/api/*' };

const HDR = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
};
const send = (status, obj) => new Response(JSON.stringify(obj), { status, headers: HDR });
const BN = '০১২৩৪৫৬৭৮৯';
const asciiDigits = s => String(s ?? '').replace(/[০-৯]/g, d => String(BN.indexOf(d)));
const sha = s => crypto.createHash('sha256').update(s).digest();
const safeEq = (a, b) => { const x = sha(String(a)), y = sha(String(b)); return crypto.timingSafeEqual(x, y); };
const rand = (n) => crypto.randomBytes(n).toString('base64url');
const newId = () => crypto.randomBytes(8).toString('hex').slice(0, 10);
const METHODS = new Set(CONFIG.methods.map(m => m.id));

function normPhone(p) {
  let s = asciiDigits(p).replace(/[^\d+]/g, '');
  s = s.replace(/^\+?880/, '0');
  return /^01[3-9]\d{8}$/.test(s) ? s : null;
}
function normTrx(t) {
  const s = asciiDigits(t).replace(/[\s-]/g, '').toUpperCase();
  return /^[A-Z0-9]{6,16}$/.test(s) ? s : null;
}
const ipOf = (req, ctx) => ctx?.ip || req.headers.get('x-nf-client-connection-ip') || req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
const ipHash = ip => sha('ip:' + (process.env.IP_SALT || process.env.ADMIN_KEY || 'salt') + ip).toString('hex').slice(0, 16);

async function limited(kind, ip, max) {
  const rl = openStore('ratelimit');
  const key = `${kind}:${ipHash(ip)}:${Math.floor(Date.now() / 3600000)}`;
  const cur = (await rl.get(key, { type: 'json' })) || { n: 0 };
  if (cur.n >= max) return true;
  await rl.setJSON(key, { n: cur.n + 1 });
  return false;
}

async function readJson(req) {
  const txt = await req.text();
  if (txt.length > 4000) throw new Error('big');
  return JSON.parse(txt || '{}');
}

async function adminOk(req, ctx) {
  const want = process.env.ADMIN_KEY;
  if (!want || want.length < 8) return { ok: false, res: send(503, { error: 'ADMIN_KEY সেট করা নেই (কমপক্ষে ৮ অক্ষর)।' }) };
  const ip = ipOf(req, ctx);
  const got = req.headers.get('x-admin-key') || '';
  if (!safeEq(got, want)) {
    if (await limited('adminfail', ip, 15)) return { ok: false, res: send(429, { error: 'অনেকবার ভুল চেষ্টা। এক ঘণ্টা পরে আবার চেষ্টা করুন।' }) };
    return { ok: false, res: send(401, { error: 'কী ঠিক নয়' }) };
  }
  return { ok: true };
}

const unionInfo = id => { const x = INDEX[id]; return x ? { dist: x[0], up: x[1], un: x[2] } : null; };
const orderPublic = o => ({ id: o.id, ...unionInfo(o.unionId), phone: o.phone, method: o.method, trx: o.trx, status: o.status, createdAt: o.createdAt, decidedAt: o.decidedAt, note: o.note, views: o.views || 0, link: `${o.id}.${o.key}` });

async function createOrder({ unionId, phone, method, trx, status, note }) {
  const orders = openStore('orders');
  const o = { id: newId(), key: rand(24), unionId, phone, method, trx, status, createdAt: Date.now(), note: note || '', views: 0 };
  await orders.setJSON('o:' + o.id, o);
  if (status === 'pending') await orders.setJSON(`p:${String(o.createdAt).padStart(13, '0')}:${o.id}`, { id: o.id });
  else { o.decidedAt = o.createdAt; await orders.setJSON('o:' + o.id, o); await orders.setJSON(`d:${String(o.createdAt).padStart(13, '0')}:${o.id}`, { id: o.id }); }
  return o;
}

export default async (req, ctx) => {
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, '');
  const m = req.method;
  try {
    // ---- public config
    if (path === '/api/config' && m === 'GET')
      return send(200, mode() === 'public' ? { mode: 'public', price: CONFIG.price, methods: CONFIG.methods } : { mode: 'owner' });

    // ---- ডেটা-পাঠ: owner-মোডে কী লাগে; public-মোডে index/free/sample খোলা
    if (['/api/index', '/api/free', '/api/sample'].includes(path) && m === 'GET') {
      if (mode() === 'owner') { const a = await adminOk(req, ctx); if (!a.ok) return a.res; }
      if (path === '/api/index') return send(200, { rows: META.rows });
      if (path === '/api/free') { const f = META.free[url.searchParams.get('id') || '']; return f ? send(200, f) : send(404, { error: 'ইউনিয়ন নেই' }); }
      return send(200, { data: (await reports())[META.sample], meta: META.free[META.sample] });
    }
    // ---- পূর্ণ রিপোর্ট (মালিক): সব সময় ADMIN_KEY
    if (path === '/api/full' && m === 'GET') {
      const a = await adminOk(req, ctx); if (!a.ok) return a.res;
      const d = (await reports())[url.searchParams.get('id') || ''];
      return d ? send(200, { data: d, meta: META.free[d.id] }) : send(404, { error: 'ইউনিয়ন নেই' });
    }

    // ---- create order
    if (path === '/api/order' && m === 'POST') {
      if (mode() !== 'public') return send(403, { error: 'এখন অর্ডার নেওয়া হচ্ছে না।' });
      let b; try { b = await readJson(req); } catch { return send(400, { error: 'অনুরোধ ঠিক নয়।' }); }
      const unionId = String(b.unionId || '');
      if (!INDEX[unionId]) return send(400, { error: 'ইউনিয়ন পাওয়া যায়নি।' });
      const phone = normPhone(b.phone); if (!phone) return send(400, { error: 'মোবাইল নম্বর ঠিক নয় (যেমন: 01XXXXXXXXX)।' });
      const method = String(b.method || ''); if (!METHODS.has(method)) return send(400, { error: 'পেমেন্টের মাধ্যম বেছে নিন।' });
      const trx = normTrx(b.trx); if (!trx) return send(400, { error: 'TrxID ঠিক নয় (৬–১৬ অক্ষর, ইংরেজি অক্ষর/সংখ্যা)।' });
      if (await limited('order', ipOf(req, ctx), 40)) return send(429, { error: 'অনেক বেশি চেষ্টা হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।' });
      const orders = openStore('orders');
      const claim = await orders.setJSON(`t:${method}:${trx}`, { at: Date.now() }, { onlyIfNew: true });
      if (!claim.modified) return send(409, { error: 'এই TrxID দিয়ে আগেই অর্ডার জমা হয়েছে। ভুল হলে যোগাযোগ করুন।' });
      const o = await createOrder({ unionId, phone, method, trx, status: 'pending' });
      return send(200, { ok: true, o: `${o.id}.${o.key}` });
    }

    // ---- report (status or data)
    if (path === '/api/report' && m === 'GET') {
      const raw = url.searchParams.get('o') || '';
      const [id, key] = raw.split('.');
      if (!/^[A-Za-z0-9]{6,20}$/.test(id || '') || !key) return send(404, { error: 'অর্ডার নেই' });
      if (await limited('report', ipOf(req, ctx), 1200)) return send(429, { error: 'অনেক বেশি অনুরোধ।' });
      const orders = openStore('orders');
      const o = await orders.get('o:' + id, { type: 'json' });
      if (!o || !safeEq(key, o.key)) return send(404, { error: 'অর্ডার নেই' });
      if (o.status === 'pending') return send(200, { status: 'pending' });
      if (o.status === 'rejected') return send(200, { status: 'rejected', note: o.note || '' });
      const data = (await reports())[o.unionId];
      if (!data) return send(500, { error: 'রিপোর্ট পাওয়া যায়নি' });
      o.views = (o.views || 0) + 1; await orders.setJSON('o:' + id, o);
      return send(200, { status: 'approved', phone: o.phone, data, meta: META.free[o.unionId] });
    }

    // ---- admin
    if (path.startsWith('/api/admin/')) {
      const a = await adminOk(req, ctx); if (!a.ok) return a.res;
      const orders = openStore('orders');
      if (path === '/api/admin/orders' && m === 'GET') {
        const load = async (prefix, take, last) => {
          let keys = (await orders.list({ prefix })).blobs.map(b => b.key).sort();
          keys = last ? keys.slice(-take).reverse() : keys.slice(0, take);
          const out = [];
          for (const k of keys) { const ref = await orders.get(k, { type: 'json' }); const o = ref && await orders.get('o:' + ref.id, { type: 'json' }); if (o) out.push(orderPublic(o)); }
          return out;
        };
        return send(200, { pending: await load('p:', 200, false), recent: await load('d:', 50, true) });
      }
      if (path === '/api/admin/decide' && m === 'POST') {
        let b; try { b = await readJson(req); } catch { return send(400, { error: 'অনুরোধ ঠিক নয়।' }); }
        const id = String(b.id || ''); const action = b.action;
        if (!['approve', 'reject'].includes(action)) return send(400, { error: 'action ঠিক নয়' });
        const o = await orders.get('o:' + id, { type: 'json' });
        if (!o) return send(404, { error: 'অর্ডার নেই' });
        if (o.status !== 'pending') return send(409, { error: 'এই অর্ডারের সিদ্ধান্ত আগেই হয়েছে।' });
        const pkey = `p:${String(o.createdAt).padStart(13, '0')}:${o.id}`;
        o.status = action === 'approve' ? 'approved' : 'rejected';
        o.decidedAt = Date.now(); o.note = String(b.note || '').slice(0, 200);
        await orders.setJSON('o:' + id, o);
        await orders.delete(pkey);
        await orders.setJSON(`d:${String(o.decidedAt).padStart(13, '0')}:${o.id}`, { id: o.id });
        if (o.status === 'rejected') await orders.delete(`t:${o.method}:${o.trx}`); // বাতিলে TrxID-র দাবি ছেড়ে দিই, যাতে আসল ক্রেতা ওই TrxID দিয়ে অর্ডার করতে পারেন
        return send(200, { ok: true });
      }
      if (path === '/api/admin/selftest' && m === 'GET') {
        const st = openStore('selftest'); const stamp = String(Date.now());
        await st.setJSON('probe', { stamp }); const back = await st.get('probe', { type: 'json' }); await st.delete('probe');
        const n = (await orders.list({ prefix: 'o:' })).blobs.length;
        return send(200, { ok: back?.stamp === stamp, storage: process.env.USE_MEM_STORE === '1' ? 'memory(test)' : 'netlify-blobs', mode: mode(), unions: META.rows.length, orders: n, price: CONFIG.price, methods: CONFIG.methods.map(x => x.label + ' ' + x.number) });
      }
      if (path === '/api/admin/grant' && m === 'POST') {
        let b; try { b = await readJson(req); } catch { return send(400, { error: 'অনুরোধ ঠিক নয়।' }); }
        const unionId = String(b.unionId || ''); if (!INDEX[unionId]) return send(400, { error: 'ইউনিয়ন আইডি ঠিক নয়' });
        const phone = normPhone(b.phone); if (!phone) return send(400, { error: 'মোবাইল নম্বর ঠিক নয়' });
        const o = await createOrder({ unionId, phone, method: 'manual', trx: 'MANUAL', status: 'approved', note: 'হাতে তৈরি' });
        return send(200, { ok: true, o: `${o.id}.${o.key}` });
      }
    }
    return send(404, { error: 'পাওয়া যায়নি' });
  } catch (e) {
    console.error('api error', e);
    return send(500, { error: 'সার্ভারে সমস্যা হয়েছে, আবার চেষ্টা করুন।' });
  }
};
