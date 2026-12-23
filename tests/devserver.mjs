// স্থানীয় টেস্ট সার্ভার: public/ স্ট্যাটিক + /api/* ফাংশন (মেমরি-স্টোর), netlify.toml-এর CSP সহ
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
process.env.USE_MEM_STORE = '1'; process.env.ADMIN_KEY ||= 'testkey12345';
const { default: api } = await import('../netlify/functions/api.mjs');
const toml = fs.readFileSync('netlify.toml', 'utf8');
const CSP = toml.match(/Content-Security-Policy = "([^"]+)"/)[1];
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json; charset=utf-8' };
const root = path.resolve('public');
http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://localhost');
  if (u.pathname.startsWith('/api/')) {
    const chunks = []; for await (const c of req) chunks.push(c);
    const r = await api(new Request('http://localhost' + req.url, { method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks) }), { ip: req.socket.remoteAddress });
    res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer())); return;
  }
  let p = path.join(root, decodeURIComponent(u.pathname)); if (u.pathname === '/') p = path.join(root, 'index.html');
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end('404'); return; }
  res.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'content-security-policy': CSP });
  res.end(fs.readFileSync(p));
}).listen(8899, () => console.log('http://localhost:8899'));
