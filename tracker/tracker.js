#!/usr/bin/env node
/**
 * Godseye Affiliate Link Tracker
 * Self-hosted short-link redirect with click logging (SQLite) + optional Umami mirror.
 * Serves on 127.0.0.1:8899 behind nginx. Root '/' = the affiliate redirect.
 */
const http = require('http');

const PORT = 8899;
const DB_PATH = '/srv/godseye-tracker/tracker.db';
// Target the affiliate wants to drive clicks to
const TARGET = 'https://t.me/GodseyeXbot?start=_tgr_Se63Rv04ZTAx';
// Umami settings for mirroring (server-side, anonymous /api/send — no token needed).
// Website "Godseye Affiliate Tracker" id in Umami dashboard: 0d71c33a-fb0e-4afa-9564-68b9e5041a20
const UMAMI = {
  enable: true,
  baseUrl: 'http://127.0.0.1:13000',
  websiteId: '0d71c33a-fb0e-4afa-9564-68b9e5041a20',
  accessToken: '',
};

// ---- SQLite via bundled node:sqlite (Node 24 has experimental node:sqlite) ----
let db = null;
(async () => {
  try {
    const { DatabaseSync } = require('node:sqlite');
    db = new DatabaseSync(DB_PATH);
    db.exec(`CREATE TABLE IF NOT EXISTS clicks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ts TEXT NOT NULL,
      code TEXT NOT NULL,
      ip TEXT,
      ua TEXT,
      referer TEXT,
      country TEXT
    )`);
    db.exec(`CREATE INDEX IF NOT EXISTS idx_ts ON clicks(ts)`);
    console.log('[tracker] sqlite ready', DB_PATH);
  } catch (e) {
    console.error('[tracker] sqlite unavailable (need node:sqlite):', e.message);
  }
})();

function logClick(code, req) {
  if (!db) return;
  try {
    const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress || '';
    db.prepare('INSERT INTO clicks (ts, code, ip, ua, referer) VALUES (?,?,?,?,?)')
      .run(new Date().toISOString(), code, ip, (req.headers['user-agent']||'').slice(0,300), (req.headers['referer']||'').slice(0,500));
  } catch (e) { console.error('[tracker] log err', e.message); }
}

// Umami server-side mirror (v3 anonymous /api/send with x-umami-cache), non-blocking
function umamiMirror(req, code) {
  if (!UMAMI.enable) return;
  const clientIp = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress || '';
  const payload = {
    type: 'event',
    payload: {
      website: UMAMI.websiteId,
      hostname: req.headers.host || 'r.62.84.186.1.sslip.io',
      language: (req.headers['accept-language'] || 'en').slice(0, 8),
      screen: '0x0',
      title: 'Godseye Affiliate Click',
      url: '/',                       // tracked URL slug
      name: code === 'default' ? 'affiliate_click' : `affiliate_click_${code}`,
      referrer: req.headers['referer'] || '',
    },
    headers: { 'user-agent': req.headers['user-agent'] || '', 'x-forwarded-for': clientIp, ...(req.headers['accept-language'] ? {'accept-language': req.headers['accept-language']} : {}) },
  };
  const data = JSON.stringify(payload);
  const outHeaders = {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(data),
    // cache-buster required by Umami v2/v3 /api/send
    'x-umami-cache': String(Math.floor(Math.random() * 1e9)),
  };
  if (UMAMI.accessToken) outHeaders['Authorization'] = `Bearer ${UMAMI.accessToken}`;
  try {
    const req2 = http.request({
      host: '127.0.0.1', port: 13000, path: '/api/send', method: 'POST',
      headers: outHeaders,
    }, (res) => { res.resume(); });
    req2.on('error', (e) => { /* non-fatal */ });
    req2.write(data); req2.end();
  } catch (e) { /* never let Umami issues crash the tracker */ }
}

// Simple stats page so he can check clicks without DB access
function statsPage() {
  let rows = [];
  if (db) {
    try { rows = db.prepare('SELECT code, COUNT(*) c, MAX(ts) last FROM clicks GROUP BY code').all(); } catch(e){}
  }
  const total = rows.reduce((a,r)=>a+r.c,0);
  return `<!doctype html><meta charset=utf-8><title>Godseye Tracker</title>
<style>body{font-family:-apple-system,sans-serif;background:#0A0A0A;color:#eee;max-width:640px;margin:40px auto;padding:0 20px}h1{color:#C4A484}td,th{padding:6px 14px;border-bottom:1px solid #333;text-align:left}code{background:#1a1a1a;padding:2px 6px;border-radius:4px}</style>
<h1>Godseye Affiliate Tracker</h1>
<p>Total clicks: <b>${total}</b> &nbsp; target: <code>${TARGET}</code></p>
<table><tr><th>code</th><th>clicks</th><th>last hit</th></tr>
${rows.map(r=>`<tr><td><code>/${r.code}</code></td><td>${r.c}</td><td>${r.last||'-'}</td></tr>`).join('')||'<tr><td colspan=3>No clicks yet</td></tr>'}
</table>
<p style="color:#888;font-size:13px">Self-hosted on DigitalHustlerX VPS. Every hit redirects 302 to the Telegram bot after logging.</p>`;
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  const path = url.pathname;

  if (path === '/stats') {
    res.writeHead(200, {'Content-Type':'text/html; charset=utf-8'});
    res.end(statsPage());
    return;
  }
  if (path === '/health') {
    res.writeHead(200, {'Content-Type':'text/plain'});
    res.end('ok');
    return;
  }

  // Any other path (including '/') = affiliate redirect. Code = path segment or 'default'.
  const code = (path && path !== '/' ? path.replace(/^\//, '').split('/')[0] : 'default') || 'default';

  // Filter bot/scanner noise from stats (these aren't real affiliate clicks).
  const BOT_PATHS = /^\/(\.|api|graphql|debug|actuator|telescope|info\.php|trace\.axd|about|config\.json|wp-|admin|phpinfo|\.well-known)/i;
  const isBot = BOT_PATHS.test(path) || /\b(bot|crawl|spider|scanner|curl|wget|python|go-http|headless)\b/i.test(req.headers['user-agent'] || '');

  if (!isBot) {
    logClick(code, req);
    umamiMirror(req, code);   // async, non-blocking
  }
  res.writeHead(302, { 'Location': TARGET, 'Cache-Control':'no-store' });
  res.end();
});

server.listen(PORT, '127.0.0.1', () => console.log(`[tracker] listening 127.0.0.1:${PORT}`));
