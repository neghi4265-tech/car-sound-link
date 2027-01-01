const fs = require('fs'), path = require('path');
const V = require('./lib/pages'), P = require('./public/paper.js'), { opinions } = require('./lib/opinion'), { load, weekLabel, SITE, notesFor, PHONE } = require('./lib/genrank');
const T = require('./public/talk.js'), H = require('./public/hint.js'), { REGIONS } = require('./lib/regions');
const PUB = path.join(__dirname, 'public'), TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml' };
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
async function ops(slug) { const d = await load(`/questions/${slug}/results?language=ko`); return { ...opinions(d), week: weekLabel(d.week_start), stale: !!d.stale, url: `${SITE}/q/${slug}` }; }
// 010은 개인 번호일 수 있어 지도에서 보게 한다.
// 지역 가게: 전화번호가 적힌 곳을 먼저 준다. 가격을 적은 답이 몇 편인지도 센다.
async function shops(place, region) {
  const slug = `${T.PLACES[place][1]}--${region}`, d = await load(`/questions/${slug}/results?language=ko&region_id=${region}`), m = new Map(), ok = (d.responses || []).filter(r => (!r.status || r.status === 'ok') && r.response_text);
  for (const r of ok) { const list = (r.entities || []).filter(e => !e.role || e.role === 'answer'), notes = notesFor(r.response_text, list.map(e => e.name)); for (const e of list) { const s = m.get(e.name) || { name: e.name, n: 0, tel: '' }, t = PHONE.exec((notes.get(e.name) || []).join(' ')); s.n++; if (t && !s.tel && t[1] !== '010') s.tel = t.slice(1).join('-'); m.set(e.name, s); } }
  return { name: REGIONS[region], answers: ok.length, priced: ok.filter(r => /\d\s?(?:만\s?)?원/.test(r.response_text)).length, shops: [...m.values()].sort((a, b) => !!b.tel - !!a.tel || b.n - a.n).slice(0, 6), week: weekLabel(d.week_start), url: `${SITE}/q/${slug}` };
}
const match = (g, n) => { const k = n.replace(/\s/g, '').toLowerCase(); return g ? g.items.find(x => x.name.replace(/\s/g, '').toLowerCase() === k) || null : null; };

module.exports = async function handle(req, res) {
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'localhost').replace(/[^\w.:-]/g, '');
  const origin = process.env.SITE_URL || (/^(localhost|127\.)/.test(host) ? 'http://' : 'https://') + host;
  const send = (code, body, type = 'text/html', cache = 'public, max-age=0, s-maxage=3600') => {
    res.writeHead(code, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': code < 400 ? cache : 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin' }); res.end(req.method === 'HEAD' ? undefined : body);
  };
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, 'GET only', 'text/plain');
    const u = new URL(req.url, 'http://x'), seg = u.pathname.split('/').filter(Boolean), d = P.read(k => u.searchParams.get(k));
    if (!seg.length) return send(200, V.hub(origin));
    const q = k => u.searchParams.get(k);
    if (seg[0] === 'call' && (seg.length === 1 || (seg.length === 2 && seg[1] === 'read'))) return send(200, V.call(origin, T.read(q), seg[1]));
    if (seg[0] === 'gift' && (seg.length === 1 || (seg.length === 2 && ['t', 'a'].includes(seg[1])))) { const s = H.read(q); return seg[1] && (!H.thing(s) || (seg[1] === 'a' && !s.a)) ? send(404, V.missing(origin)) : send(200, V.gift(origin, s, seg[1])); }
    if (seg[0] === 'api' && ((seg[1] === 'gift' && seg.length === 3 && has(H.ITEMS, seg[2])) || (seg[1] === 'call' && seg.length === 4 && has(T.PLACES, seg[2]) && has(REGIONS, seg[3])))) {
      try { return send(200, JSON.stringify(seg[1] === 'gift' ? await ops(seg[2]) : await shops(seg[2], seg[3])), 'application/json'); } catch (e) { if (!e.code) throw e; return send(503, JSON.stringify({ code: e.code }), 'application/json'); }
    }
    if (seg[0] === 'ok' && seg.length === 1) return send(200, V.write(origin, d));
    if (seg[0] === 'ok' && seg.length === 2 && (seg[1] === 'd' || seg[1] === 'r')) {
      if (!d.n || !d.w || (seg[1] === 'r' && !d.s)) return send(404, V.missing(origin));
      if (seg[1] === 'd') { d.s = ''; d.m = ''; }
      const g = d.i ? await ops(d.i).catch(() => null) : null;   // AI 의견을 못 읽어도 결재는 할 수 있다
      return send(200, V[seg[1] === 'd' ? 'receive' : 'result'](origin, d, match(g, d.n), g), 'text/html', 'no-store');
    }
    if (seg[0] === 'ok' && seg[1] === 'i' && seg.length === 3 && has(P.ITEMS, seg[2])) {
      try { return send(200, V.item(origin, seg[2], await ops(seg[2]))); } catch (e) { if (!e.code) throw e; return send(503, V.write(origin, { ...d, i: seg[2] })); }
    }
    if (seg[0] === 'api' && seg[1] === 'ok' && seg.length === 3 && has(P.ITEMS, seg[2])) {
      try { return send(200, JSON.stringify(await ops(seg[2])), 'application/json'); } catch (e) { if (!e.code) throw e; return send(503, JSON.stringify({ code: e.code }), 'application/json'); }
    }
    if (u.pathname === '/robots.txt') return send(200, `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`, 'text/plain');
    if (u.pathname === '/sitemap.xml') return send(200, `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['/', '/ok', '/call', '/gift', ...Object.keys(P.ITEMS).map(k => '/ok/i/' + k)].map(x => `<url><loc>${origin}${x}</loc></url>`).join('')}</urlset>`, 'application/xml');
    const file = path.normalize(path.join(PUB, decodeURIComponent(u.pathname))), type = TYPES[path.extname(file)];
    if (type && file.startsWith(PUB + path.sep) && fs.existsSync(file)) { res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'public, max-age=3600' }); return res.end(fs.readFileSync(file)); }
    return send(404, V.missing(origin));
  } catch (e) { console.error(e); return send(500, '<!doctype html><meta charset="utf-8"><title>잠시 안 돼요</title><p>화면을 만들지 못했어요. 잠시 뒤에 다시 열어 주세요.</p>'); }
};
