const test = require('node:test'), assert = require('node:assert'), http = require('http');
const S = require('../public/sound.js');
const DOC = { question: { slug: 'services-auto-repair--yangsan', text: '양산 카센터 추천해 줘' }, week_start: '2026-12-27', models: [{ model_id: 'a', name: 'ChatGPT' }, { model_id: 'b', name: 'Claude' }],
  responses: [
    { model_id: 'a', status: 'ok', response_text: '1. **가나카센터**\n- 하체 소음 점검을 잘한다는 후기가 있어요.\n2. **다라모터스 양산점**\n- 엔진오일 교환이 빨라요.', entities: [{ id: '1', slug: 'gana', name: '가나카센터', rank: 1, role: 'answer' }, { id: '2', slug: 'dara', name: '다라모터스 양산점', rank: 2, role: 'answer' }] },
    { model_id: 'b', status: 'ok', response_text: '다라모터스 양산점과 <b>마바</b>정비가 있어요.', entities: [{ id: '2', slug: 'dara', name: '다라모터스 양산점', rank: 1, role: 'answer' }, { id: '3', slug: 'x', name: '<b>마바</b>정비', rank: 2, role: 'answer' }] },
    { model_id: 'c', status: 'failed', response_text: '', entities: [] }] };
let mode = 'ok', calls = 0, auth, api, app, base;
test.before(async () => {
  api = http.createServer((q, r) => { calls++; auth = q.headers.authorization; if (mode === '429') { r.writeHead(429); return r.end('{"code":"RATE_LIMITED"}'); } if (mode === 'empty') return r.end('{"responses":[]}'); r.end(JSON.stringify(DOC)); });
  await new Promise(d => api.listen(0, d)); process.env.GENRANK_BASE = 'http://127.0.0.1:' + api.address().port; process.env.GENRANK_API_KEY = 'grk_secret';
  app = http.createServer(require('../app.js')); await new Promise(d => app.listen(0, d)); base = 'http://127.0.0.1:' + app.address().port;
});
test.after(() => { api.close(); app.close(); });
const get = async p => { const r = await fetch(base + p); return { s: r.status, t: await r.text(), h: r.headers }; };

test('소리마다 값이 유한하고 서로 구분된다', () => {
  for (const k of Object.keys(S.KINDS)) for (const o of [{}, { pitch: 0, speed: 0, rough: 0 }, { pitch: 100, speed: 100, rough: 100, up: true }]) {
    const d = S.synth(k, o, 16000, 2); let m = 0; for (const v of d) { assert.ok(Number.isFinite(v)); m = Math.max(m, Math.abs(v)); } assert.ok(m > 0.5 && m <= 1, k + m);
  }
  const wrong = Object.keys(S.KINDS).filter(k => S.match(S.synth(k, { pitch: 58, speed: 45, rough: 35 }, 16000, 2.5), 16000).kind !== k);
  assert.deepEqual(wrong, []);
  assert.equal(S.match(new Float32Array(32000), 16000), null);
});
test('정비소: 관련 얘기가 나온 곳이 먼저 오고, 한 번 읽은 답은 다시 묻지 않는다', async () => {
  const a = await get('/r/yangsan/bump'); assert.equal(a.s, 200); assert.equal(auth, 'Bearer grk_secret');
  assert.ok(a.t.indexOf('e/gana') < a.t.indexOf('e/dara')); assert.match(a.t, /<mark>하체<\/mark> 소음 점검을 잘한다/); assert.match(a.t, /<b>1곳<\/b>/);
  assert.match(a.t, /2026년 12월 27일 측정 주/); assert.match(a.t, /출처 GenRank\.com/); assert.ok(!a.t.includes('<b>마바')); assert.ok(!a.t.includes('grk_'));
  const b = await get('/r/yangsan/start'); assert.ok(b.t.indexOf('e/dara') < b.t.indexOf('e/gana')); assert.equal(calls, 1);
});
test('오류와 빈 결과를 화면에 알린다', async () => {
  mode = '429'; const a = await get('/r/busan/brake'); assert.equal(a.s, 503); assert.match(a.t, /1분 뒤에/); assert.equal(a.h.get('cache-control'), 'no-store');
  mode = 'empty'; assert.match((await get('/r/daegu/brake')).t, /이름을 댄 정비소가 없어요/); mode = 'ok';
});
test('카드 주소의 값은 걸러서 쓴다', async () => {
  const a = await get('/card?k=ttak&p=999&w=steer&at=fl&car=' + encodeURIComponent('<script>x</script>')); assert.equal(a.s, 200); assert.match(a.t, /data-p="100"/); assert.ok(!a.t.includes('<script>x')); assert.match(a.t, /앞 왼쪽/);
  for (const p of ['/card', '/card?k=constructor', '/s/toString', '/r/none/brake', '/..%2fapp.js', '/%E0%A4%A']) assert.ok((await get(p)).s >= 400, p);
});
test('검색 로봇이 모든 주소를 볼 수 있다', async () => {
  assert.match((await get('/')).t, /딱딱딱/); assert.equal((await get('/sitemap.xml')).t.match(/<loc>/g).length, 1 + 8 + 38 * 6); assert.match((await get('/robots.txt')).t, /Allow: \//);
});
test('일요일 낮이 지나면 새로 읽는다', () => {
  const { freshUntil } = require('../lib/genrank'); const sat = Date.parse('2027-01-09T23:00:00Z'); // 일요일 오전 8시 KST
  assert.equal(new Date(freshUntil(sat)).toISOString(), '2027-01-10T03:00:00.000Z'); assert.equal(freshUntil(Date.parse('2027-01-10T04:00:00Z')), Date.parse('2027-01-10T16:00:00Z'));
});
test('일반 안내 문장을 가게 이야기로 잘못 붙이지 않는다', () => {
  const { notesFor } = require('../lib/genrank');
  const n = notesFor(`1. 경정비\n**가나서비스 본점** (중앙동)\n특징: 필요한 부분만 짚어 준다는 후기가 많습니다.\n기타 동네 카센터\n브레이크 패드는 집 근처에서 가는 편이 좋습니다.\n\n동쪽 — 다라모터스\n중앙로 1, 031-000-1234. 하체 소음 점검 후기가 있어요.\n\n마바공업사 / 사아공업사 | 보증 수리\n하체 소음은 사진을 보여 달라고 하세요.\n\n자차카: 평일에만 열고 예약을 받아요.\n\n방문 전 체크 팁\n하체 소음처럼 애매하면 먼저 물어보세요.`, ['가나서비스 본점', '다라모터스', '마바공업사', '사아공업사', '자차카']);
  assert.deepEqual(n.get('가나서비스 본점').length, 1); assert.ok(!n.get('가나서비스 본점').join().includes('브레이크'));
  assert.match(n.get('다라모터스').join(), /하체/); assert.ok(!n.has('마바공업사') && !n.has('사아공업사')); assert.equal(n.get('자차카').length, 1);
});
