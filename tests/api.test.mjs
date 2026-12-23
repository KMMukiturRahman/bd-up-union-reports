import assert from 'node:assert/strict';
import fs from 'node:fs';
process.env.USE_MEM_STORE = '1';
const { default: handler } = await import('../netlify/functions/api.mjs');
const META = (await import('../netlify/functions/lib/meta.mjs')).default;
const INDEX = Object.fromEntries(META.rows.map(r => [r[0], [r[1], r[2], r[3]]]));
const ADMIN = process.env.ADMIN_KEY;
let n = 0; const ok = (name) => { n++; console.log('✓', name); };
const call = async (method, path, body, headers = {}, ip = '10.0.0.1') => {
  const req = new Request('http://x.test' + path, { method, body: body ? JSON.stringify(body) : undefined, headers });
  const r = await handler(req, { ip }); return { s: r.status, d: await r.json() };
};
const uid = Object.keys(INDEX)[0], uid2 = Object.keys(INDEX)[500];


// ================= OWNER মোড (ডিফল্ট) =================
delete process.env.SITE_MODE;
let r = await call('GET', '/api/config'); assert.equal(r.d.mode, 'owner'); assert.ok(!('methods' in r.d)); ok('owner: config has no payment methods');
r = await call('GET', '/api/index'); assert.equal(r.s, 401); ok('owner: index needs key');
r = await call('GET', '/api/free?id=' + Object.keys(INDEX)[0]); assert.equal(r.s, 401); ok('owner: free needs key');
r = await call('GET', '/api/sample'); assert.equal(r.s, 401); ok('owner: sample needs key');
r = await call('GET', '/api/full?id=' + Object.keys(INDEX)[0]); assert.equal(r.s, 401); ok('owner: full needs key');
r = await call('POST', '/api/order', { unionId: Object.keys(INDEX)[0], phone: '01712345678', method: 'bkash', trx: 'AB12CD34EF' }); assert.equal(r.s, 403); ok('owner: orders closed');
r = await call('GET', '/api/index', null, { 'x-admin-key': ADMIN }); assert.equal(r.s, 200); assert.equal(r.d.rows.length, 1026); ok('owner: index with key (1026 rows)');
const oid = Object.keys(INDEX)[300];
r = await call('GET', '/api/free?id=' + oid, null, { 'x-admin-key': ADMIN }); assert.equal(r.s, 200); assert.equal(r.d.id, oid); assert.ok(!('centers' in r.d)); ok('owner: free summary');
r = await call('GET', '/api/full?id=' + oid, null, { 'x-admin-key': ADMIN }); assert.equal(r.s, 200); assert.equal(r.d.data.id, oid); assert.ok(r.d.data.centers.length > 0); assert.equal(r.d.meta.id, oid); ok('owner: full report with key');
r = await call('GET', '/api/full?id=nope1234', null, { 'x-admin-key': ADMIN }); assert.equal(r.s, 404); ok('owner: unknown id 404');
r = await call('GET', '/api/sample', null, { 'x-admin-key': ADMIN }); assert.equal(r.s, 200); assert.equal(r.d.data.un, 'পাঁচুপুর'); ok('owner: sample with key');
// ================= PUBLIC মোড (ক্লায়েন্ট) =================
process.env.SITE_MODE = 'public';
r = await call('GET', '/api/config'); assert.equal(r.s, 200); assert.equal(r.d.mode, 'public'); assert.equal(r.d.price, 100); assert.equal(r.d.methods.length, 2); ok('public: config');
r = await call('GET', '/api/index'); assert.equal(r.s, 200); ok('public: index open');
r = await call('GET', '/api/free?id=' + uid); assert.equal(r.s, 200); assert.ok(!('centers' in r.d)); ok('public: free summary open, no centers');
r = await call('GET', '/api/full?id=' + uid); assert.equal(r.s, 401); ok('public: full still needs key');
r = await call('GET', '/api/sample'); assert.equal(r.s, 200); ok('public: sample open');
r = await call('POST', '/api/order', { unionId: 'zzzzzzzz', phone: '01712345678', method: 'bkash', trx: 'AB12CD34EF' }); assert.equal(r.s, 400); ok('bad union');
r = await call('POST', '/api/order', { unionId: uid, phone: '12345', method: 'bkash', trx: 'AB12CD34EF' }); assert.equal(r.s, 400); ok('bad phone');
r = await call('POST', '/api/order', { unionId: uid, phone: '01712345678', method: 'rocket', trx: 'AB12CD34EF' }); assert.equal(r.s, 400); ok('bad method');
r = await call('POST', '/api/order', { unionId: uid, phone: '01712345678', method: 'bkash', trx: 'x' }); assert.equal(r.s, 400); ok('bad trx');
r = await call('POST', '/api/order', { unionId: uid, phone: '01712345678', method: 'bkash', trx: '<script>' }); assert.equal(r.s, 400); ok('trx injection rejected');

// Bengali digits + +880 prefix + lowercase trx
r = await call('POST', '/api/order', { unionId: uid, phone: '+৮৮০১৭১২৩৪৫৬৭৮', method: 'bkash', trx: ' ab12-cd34ef ' }); assert.equal(r.s, 200); const link1 = r.d.o; ok('order created (normalised input)');
r = await call('POST', '/api/order', { unionId: uid2, phone: '01712345678', method: 'bkash', trx: 'AB12CD34EF' }); assert.equal(r.s, 409); ok('duplicate TrxID blocked');
r = await call('POST', '/api/order', { unionId: uid2, phone: '01712345678', method: 'nagad', trx: 'AB12CD34EF' }); assert.equal(r.s, 200); const link2 = r.d.o; ok('same TrxID text on other method allowed');

r = await call('GET', '/api/report?o=' + link1); assert.equal(r.s, 200); assert.equal(r.d.status, 'pending'); assert.ok(!('data' in r.d)); ok('pending → no data');
r = await call('GET', '/api/report?o=' + link1.split('.')[0] + '.WRONGKEYWRONGKEYWRONGKEY'); assert.equal(r.s, 404); ok('wrong key → 404');
r = await call('GET', '/api/report?o=nope'); assert.equal(r.s, 404); ok('malformed → 404');

r = await call('GET', '/api/admin/orders'); assert.equal(r.s, 401); ok('admin no key → 401');
r = await call('GET', '/api/admin/orders', null, { 'x-admin-key': 'wrong' }); assert.equal(r.s, 401); ok('admin wrong key → 401');
r = await call('GET', '/api/admin/orders', null, { 'x-admin-key': ADMIN }); assert.equal(r.s, 200); assert.equal(r.d.pending.length, 2);
assert.equal(r.d.pending[0].phone, '01712345678'); assert.equal(r.d.pending[0].trx, 'AB12CD34EF'); assert.ok(r.d.pending[0].un); ok('admin lists pending with names');
const id1 = link1.split('.')[0], id2 = link2.split('.')[0];

r = await call('POST', '/api/admin/decide', { id: id1, action: 'approve' }, { 'x-admin-key': ADMIN }); assert.equal(r.s, 200); ok('approve');
r = await call('POST', '/api/admin/decide', { id: id1, action: 'reject' }, { 'x-admin-key': ADMIN }); assert.equal(r.s, 409); ok('double decision blocked');
r = await call('GET', '/api/report?o=' + link1); assert.equal(r.d.status, 'approved'); assert.equal(r.d.phone, '01712345678');
assert.equal(r.d.data.id, uid); assert.equal(r.d.meta.id, uid); assert.ok(r.d.data.centers.length >= 1); const body = JSON.stringify(r.d);
assert.ok(!body.includes(INDEX[uid2][2] + '"') || INDEX[uid2][2] === INDEX[uid][2]); assert.ok(body.length < 40000); ok(`approved → only that union's data (${body.length} bytes)`);

r = await call('POST', '/api/admin/decide', { id: id2, action: 'reject', note: 'TrxID মেলেনি' }, { 'x-admin-key': ADMIN }); assert.equal(r.s, 200);
r = await call('GET', '/api/report?o=' + link2); assert.equal(r.d.status, 'rejected'); assert.equal(r.d.note, 'TrxID মেলেনি'); assert.ok(!('data' in r.d)); ok('rejected → no data + note');
r = await call('POST', '/api/order', { unionId: uid2, phone: '01712345678', method: 'nagad', trx: 'AB12CD34EF' }); assert.equal(r.s, 200); ok('TrxID reusable after reject');

r = await call('GET', '/api/admin/orders', null, { 'x-admin-key': ADMIN }); assert.equal(r.d.pending.length, 1); assert.equal(r.d.recent.length, 2);
assert.ok(r.d.recent.some(o => o.status === 'approved' && o.views === 1)); ok('admin recent + view counter');

r = await call('POST', '/api/admin/grant', { unionId: uid, phone: '01812345678' }, { 'x-admin-key': ADMIN }); assert.equal(r.s, 200);
const g = await call('GET', '/api/report?o=' + r.d.o); assert.equal(g.d.status, 'approved'); ok('manual grant works');
r = await call('POST', '/api/admin/grant', { unionId: uid, phone: '01812345678' }, { 'x-admin-key': 'bad' }); assert.equal(r.s, 401); ok('grant needs admin');

// admin brute force → 429
let last; for (let i = 0; i < 20; i++) last = await call('GET', '/api/admin/orders', null, { 'x-admin-key': 'g' + i }, '9.9.9.9'); assert.equal(last.s, 429); ok('admin brute-force rate limited');
// order flood
let fl; for (let i = 0; i < 45; i++) fl = await call('POST', '/api/order', { unionId: uid, phone: '01712345678', method: 'bkash', trx: 'FLOOD' + String(i).padStart(4, '0') }, {}, '8.8.8.8'); assert.equal(fl.s, 429); ok('order flood rate limited');
r = await call('POST', '/api/order', 'notjson'); ok('garbage body handled (' + r.s + ')'); assert.ok([400].includes(r.s));
r = await call('GET', '/api/nothing'); assert.equal(r.s, 404); ok('unknown route');

r = await call('GET', '/api/admin/selftest', null, { 'x-admin-key': ADMIN }); assert.equal(r.s, 200); assert.equal(r.d.ok, true); assert.equal(r.d.unions, Object.keys(INDEX).length); assert.equal(r.d.mode, 'public'); ok('selftest');
r = await call('GET', '/api/admin/selftest'); assert.equal(r.s, 401); ok('selftest needs admin');

// static checks
assert.ok(!fs.existsSync('public/data'), 'public/data must not exist'); ok('no public/data folder');
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(d + '/' + e.name) : [d + '/' + e.name]);
for (const f of walk('public').filter(f => /\.(json|js|html)$/.test(f))) { const s = fs.readFileSync(f, 'utf8'); assert.ok(!s.includes('"centers"'), f + ' leaks center data'); assert.ok(!s.includes('01647820800'), f + ' has payment number'); }
ok('public/ has no center-level data or payment numbers');
console.log(`\n${n} checks passed`);
