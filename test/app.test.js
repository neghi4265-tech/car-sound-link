const test = require('node:test'), assert = require('node:assert'), http = require('http');
let opinions; const P = require('../public/paper.js');
const E = n => ({ id: n, slug: n, name: n, role: 'answer' });
const DOC = { week_start: '2026-12-27', models: [{ model_id: 'a', name: 'Claude' }, { model_id: 'b', name: 'GPT-6' }], responses: [
  { model_id: 'a', status: 'ok', response_text: '- **가나 핸디**: 흡입력은 약하지만, 차 청소에 잘 맞는 선택지로 소개됩니다.\n- **다라 슬림**: 가벼워서 쓰기 편하다는 후기가 많아요. 다만 자동 비움은 지원하지 않습니다.\n- **마바 & 슬림**: 손목 부담 없이 쓰기 좋은 제품이에요.', entities: [E('가나 핸디'), E('다라 슬림'), E('마바 & 슬림')] },
  { model_id: 'b', status: 'failed', response_text: '', entities: [] }] };
let fail = false, calls = 0, api, app, base;
test.before(async () => { api = http.createServer((q, r) => { calls++; if (fail) { r.writeHead(429); return r.end('{"code":"RATE_LIMITED"}'); } r.end(JSON.stringify(DOC)); }); await new Promise(d => api.listen(0, d));
  process.env.GENRANK_BASE = 'http://127.0.0.1:' + api.address().port; process.env.GENRANK_API_KEY = 'grk_secret'; ({ opinions } = require('../lib/opinion')); app = http.createServer(require('../app.js')); await new Promise(d => app.listen(0, d)); base = 'http://127.0.0.1:' + app.address().port; });
test.after(() => { api.close(); app.close(); });
const get = async p => { const r = await fetch(base + p); return { s: r.status, t: await r.text(), h: r.headers }; };
const S = 'home-vacuums-best-cordless-stick-2', q = o => new URLSearchParams(o).toString();

test('찬성과 반대를 나눠 읽고, 부담 없다는 말은 반대로 세지 않는다', () => {
  const o = Object.fromEntries(opinions(DOC).items.map(x => [x.name, x]));
  assert.equal(o['가나 핸디'].con.line, '흡입력은 약해요'); assert.equal(o['가나 핸디'].pro.line, null); assert.match(o['가나 핸디'].pro.text, /잘 맞는/); assert.match(o['다라 슬림'].con.text, /^다만/); assert.match(o['다라 슬림'].pro.text, /편하다/); assert.equal(o['마바 & 슬림'].con, null); assert.ok(o['마바 & 슬림'].pro);
});
test('받은 화면: AI 의견이 같이 나오고 주소로 들어온 도장은 지운다', async () => {
  const a = await get('/ok/d?' + q({ i: S, n: '다라 슬림', a: 189000, w: '<script>x</script>', s: 'y', m: '몰래 승인' })); assert.equal(a.s, 200); assert.match(a.t, /189,000원/); assert.match(a.t, /<b>반대<\/b> 자동 비움은 지원하지 않아요 /); assert.ok(!a.t.includes('<script>x')); assert.ok(!a.t.includes('몰래 승인')); assert.ok(!/class="stamp hit/.test(a.t)); assert.ok(!a.t.includes('grk_')); assert.match(a.t, /noindex/);
});
test('반려는 다음 차수로 다시 올리고, 승인은 살 곳으로 보낸다', async () => {
  const d = { i: S, n: '가나 핸디', w: '필요함', c: P.CONDS[0][0] }; const n = await get('/ok/r?' + q({ ...d, s: 'n', m: '사유가 약함' })); assert.match(n.t, /r=2/); assert.match(n.t, /사유가 약함/); const y = await get('/ok/r?' + q({ ...d, s: 'y' })); assert.match(y.t, /search\.shopping\.naver/); assert.match(y.t, /id="ics"/);
});
test('AI 답을 못 읽어도 결재는 된다', async () => {
  fail = true; const a = await get('/ok/d?' + q({ i: 'electronics-drones-best-general', n: '드론', w: '재밌음' })); assert.equal(a.s, 200); assert.match(a.t, /판단에 맡겨요/); assert.equal((await get('/api/ok/electronics-drones-best-general')).s, 503); fail = false;
});
test('빈 결재와 이상한 주소는 막고, 모든 품목이 검색에 잡힌다', async () => {
  for (const p of ['/ok/d', '/ok/r?n=a&w=b', '/ok/i/constructor', '/api/ok/toString', '/..%2fapp.js', '/%E0%A4%A']) assert.ok((await get(p)).s >= 400, p);
  assert.equal((await get('/sitemap.xml')).t.match(/<loc>/g).length, 4 + 16); const c = calls; await get('/ok/i/' + S); await get('/ok/i/' + S); assert.ok(calls - c <= 1); assert.match((await get('/')).t, /이거 사도 돼/);
});

test('대본은 어느 길로 가도 끊는 말까지 이어진다', () => {
  const T = require('../public/talk.js'); for (const p of Object.keys(T.PLACES)) for (const g of Object.keys(T.GOALS)) { const t = T.script(T.read(k => ({ p, g })[k])); const seen = new Set(['start']), go = ['start']; while (go.length) { const [line, next] = t[go.pop()]; assert.ok(line && !line.includes('undefined')); for (const [, to] of next || []) { assert.ok(t[to], to); if (!seen.has(to)) { seen.add(to); go.push(to); } } } assert.ok([...seen].some(k => !t[k][1])); }
});
test('눈치 테스트: 받침에 맞는 조사, 날짜, 막아야 할 주소', async () => {
  const H = require('../public/hint.js'); assert.equal(H.josa('장지갑', '을', '를'), '장지갑을'); assert.equal(H.josa('목걸이', '을', '를'), '목걸이를'); const now = Date.parse('2027-01-01T13:00:00Z'); assert.match(H.when({ d: '2027-01-20' }, now), /19일 남았어요/); assert.match(H.when({ d: '2027-01-01' }, now), /오늘/);
  for (const p of ['/gift/t', '/gift/a?n=a', '/gift/a?n=a&a=toString', '/api/call/vet/none', '/api/gift/constructor']) assert.ok((await get(p)).s >= 400, p); const a = await get('/gift/t?n=' + encodeURIComponent('<b>x')); assert.equal(a.s, 200); assert.ok(!a.t.includes('<b>x'));
  const c = await get('/call/read?p=vet&g=price&y=' + encodeURIComponent('<i>고양이')); assert.match(c.t, /동물병원에 전화할 때/); assert.ok(!c.t.includes('<i>고양이'));
});
test('반대가 아닌 말과 남의 얘기를 반대로 적지 않는다', () => {
  const d = t => opinions({ models: [], responses: [{ model_id: 'x', status: 'ok', response_text: t, entities: [E('가나 백'), E('다라 백')] }] }).items.find(x => x.name === '가나 백');
  assert.equal(d('- **가나 백**: 로고가 드러나지 않는 가방을 찾으면 좋아요.\n- **다라 백**: 좋아요.').con, null);
  assert.equal(d('- **가나 백**: 예산이 부담된다면 나일론 제품부터 시작해도 좋아요.\n- **다라 백**: 좋아요.').con, null);
  assert.equal(d('- **가나 백**: 이 가격이면 다라 백을 추천해요.\n- **다라 백**: 좋아요.').pro?.line ?? null, null);
  assert.equal(d('- **가나 백**: 특징: 안감이 튼튼해서 쓰기 좋습니다.\n- **다라 백**: 좋아요.').pro.line, '안감이 튼튼해서 쓰기 좋아요');
});
