const fs = require('fs'), path = require('path');
const P = require('./lib/pages'), { garages } = require('./lib/genrank'), { SOUNDS, WHENS, REGIONS } = require('./lib/content');
const PUB = path.join(__dirname, 'public'), TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml' };
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

module.exports = async function handle(req, res) {
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'localhost').replace(/[^\w.:-]/g, '');
  const origin = process.env.SITE_URL || (/^(localhost|127\.)/.test(host) ? 'http://' : 'https://') + host;
  const send = (code, body, type = 'text/html', cache = 'public, max-age=0, s-maxage=86400') => {
    res.writeHead(code, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': cache, 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin' });
    res.end(req.method === 'HEAD' ? undefined : body);
  };
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, 'GET only', 'text/plain', 'no-store');
    const u = new URL(req.url, 'http://x'), seg = u.pathname.split('/').filter(Boolean);
    if (!seg.length) return send(200, P.home(origin));
    if (seg[0] === 's' && seg.length === 2 && has(SOUNDS, seg[1])) return send(200, P.soundPage(origin, seg[1]));
    if (seg[0] === 'card') { const c = P.readCard(u.searchParams); return c.k ? send(200, P.card(origin, c)) : send(404, P.missing(origin)); }
    if (seg[0] === 'r' && seg.length === 3 && (seg[1] === 'all' || has(REGIONS, seg[1])) && has(WHENS, seg[2])) {
      const c = P.readCard(u.searchParams);
      try { const g = await garages(seg[1] === 'all' ? null : seg[1], WHENS[seg[2]]);
        return send(200, P.region(origin, seg[1], seg[2], c, g), 'text/html', g.stale ? 'no-store' : 'public, max-age=0, s-maxage=3600'); }
      catch (e) { if (!e.code) throw e; return send(e.status === 404 ? 404 : 503, P.region(origin, seg[1], seg[2], c, null, e), 'text/html', 'no-store'); }
    }
    if (u.pathname === '/robots.txt') return send(200, `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`, 'text/plain');
    if (u.pathname === '/sitemap.xml') {
      const urls = ['/', ...Object.keys(SOUNDS).map(k => '/s/' + k), ...['all', ...Object.keys(REGIONS)].flatMap(r => Object.keys(WHENS).map(w => `/r/${r}/${w}`))];
      return send(200, `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(x => `<url><loc>${origin}${x}</loc></url>`).join('')}</urlset>`, 'application/xml');
    }
    const file = path.normalize(path.join(PUB, decodeURIComponent(u.pathname))), type = TYPES[path.extname(file)];
    if (type && file.startsWith(PUB + path.sep) && fs.existsSync(file)) { res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'public, max-age=3600' }); return res.end(fs.readFileSync(file)); }
    return send(404, P.missing(origin));
  } catch (e) {
    console.error(e);
    return send(500, '<!doctype html><meta charset="utf-8"><title>잠시 안 돼요</title><p>화면을 만들지 못했어요. 잠시 뒤에 다시 열어 주세요.</p>', 'text/html', 'no-store');
  }
};
