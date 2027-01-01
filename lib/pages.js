const P = require('../public/paper.js'), { SITE, weekLabel } = require('./genrank'), { esc, ITEMS, TO } = P;
const FONT = { ok: 'Nanum+Pen+Script&family=Noto+Sans+KR:wght@500;700;900', call: 'IBM+Plex+Sans+KR:wght@500;700', gift: 'Bagel+Fat+One&family=Gothic+A1:wght@500;700;900', hub: 'Nanum+Pen+Script&family=IBM+Plex+Sans+KR:wght@500;700&family=Bagel+Fat+One&family=Noto+Sans+KR:wght@500;900' };
const NAME = '차마';
function layout(o) {
  const url = o.origin + o.path, img = `${o.origin}/og/${o.og}.png`;
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(o.title)}</title><meta name="description" content="${esc(o.desc)}"><link rel="canonical" href="${esc(url)}">${o.noindex ? '<meta name="robots" content="noindex">' : ''}
<meta property="og:type" content="website"><meta property="og:locale" content="ko_KR"><meta property="og:title" content="${esc(o.title)}"><meta property="og:description" content="${esc(o.desc)}"><meta property="og:url" content="${esc(url)}"><meta property="og:image" content="${esc(img)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${FONT[o.css]}&display=swap"><link rel="stylesheet" href="/${o.css}.css"></head><body>${o.body}${(o.js || []).map(x => `<script src="/${x}.js" defer></script>`).join('')}</body></html>`;
}
const foot = g => `<footer><p>출처 GenRank.com. ${g && g.url ? `<a href="${esc(g.url)}">AI 답변 원문</a>, ${g.week}${g.stale ? '. 새로 읽지 못해 지난번에 저장한 답이에요' : ''}` : '제품 이름과 AI 의견은 GenRank API로 읽어 와요'}.</p></footer>`;
const ok = (o, page, inner, g, i) => layout({ ...o, css: 'ok', og: 'ok', js: ['paper', 'ok'], body: `<main><a class="home" href="/">${NAME}</a><div id="ok" data-page="${page}"${i ? ` data-i="${i}"` : ''}>${inner}</div>${o.more || ''}</main>${foot(g)}` });
const write = (origin, d) => ok({ origin, path: '/ok', title: '여보 결재: 이거 사도 되는지 품의서로 물어보기', desc: '사고 싶은 걸 적으면 품의서가 돼요. 배우자는 승인이나 반려만 누르면 돼요.' }, '', P.write(d));
const receive = (origin, d, op, g) => ok({ origin, path: '/ok/d?' + P.query(d), noindex: true, title: `${TO[d.t][2]}, ${d.n} 결재 부탁해`, desc: `사유: ${d.w}` }, 'd', P.receive(d, op), g);
const result = (origin, d, op, g) => ok({ origin, path: '/ok/r?' + P.query(d), noindex: true, title: `${d.n}, ${d.s === 'y' ? '승인' : '반려'}`, desc: d.m || '도장이 찍혔어요.' }, 'r', P.result(d, op), g);
function item(origin, i, g) {
  const name = ITEMS[i][0], con = g.items.filter(x => x.con).length;
  return ok({ origin, path: '/ok/i/' + i, title: `${name} 사도 될까? AI의 찬성과 반대`, desc: `AI가 추천한 ${name} ${g.items.length}개의 찬성, 반대 의견을 보고 배우자에게 결재를 올려요.`,
    more: `<h2>AI는 뭐라고 했나</h2><p>${name} ${g.items.length}개 중 단점까지 적힌 건 ${con}개예요.</p><ul class="list">${g.items.slice(0, 20).map(x => `<li><h3>${esc(x.name)}</h3>${P.opinion(x, P.read(() => ''))}<a href="/ok?i=${i}&amp;n=${encodeURIComponent(x.name)}">이걸로 결재 올리기</a></li>`).join('')}</ul><p>${Object.entries(ITEMS).filter(x => x[0] !== i).map(([k, v]) => `<a href="/ok/i/${k}">${v[0]}</a>`).join(' ')}</p>` }, '', P.write(P.read(k => (k === 'i' ? i : ''))), g, i);
}
const LINES = [['ok', '이거 사도 돼?', '여보 결재', '품의서로 올리고 도장을 받아요'], ['call', '거기 얼마예요?', '이대로 읽어', '전화할 때 읽을 말을 적어 줘요'], ['gift', '나 이거 갖고 싶어', '눈치 테스트', '심리 테스트인 척 보내요']];
const hub = (origin, name = NAME, tag = '차마 못 한 말, 대신 해 드려요.', live = ['ok', 'call', 'gift']) => layout({ origin, path: '/', css: 'hub', og: 'ok', title: `${name}: 말 꺼내기 어려울 때`, desc: '이거 사도 돼, 거기 얼마예요, 나 이거 갖고 싶어. 말하기 어려운 걸 대신 전해 줘요.',
  body: `<header><h1>${name}</h1><p>${tag}</p></header><nav>${LINES.map(([k, say, n, how]) => `<${live.includes(k) ? `a href="/${k}"` : 'div'} class="${k}"><b>${say}</b><span>${n}</span><small>${live.includes(k) ? how : '만들고 있어요'}</small></${live.includes(k) ? 'a' : 'div'}>`).join('')}</nav><footer><p>출처 GenRank.com</p></footer>` });
const T = require('../public/talk.js'), H = require('../public/hint.js'), { REGIONS } = require('./regions');
const opts = (o, sel, f = x => x) => Object.entries(o).map(([k, v]) => `<option value="${k}"${k === sel ? ' selected' : ''}>${f(v)}</option>`).join('');
const source = (slug, t) => `<footer><p>출처 GenRank.com. ${t}은 <a href="${SITE}">GenRank</a> API로 읽어 와요.</p></footer>`;
function call(origin, s, page) {
  const shared = page === 'read', name = T.PLACES[s.p][0], f = (id, label, v, ph) => `<label id="f${id}"><span id="l${id}">${label}</span><input id="${id}" maxlength="60" value="${esc(v)}" placeholder="${esc(ph)}" autocomplete="off"></label>`;
  return layout({ origin, path: shared ? '/call/read?' + T.query(s) : '/call', noindex: shared, css: 'call', og: 'call', js: ['talk', 'send', 'call'], title: shared ? `${name}에 전화할 때 이대로 읽어` : '이대로 읽어: 전화하기 무서울 때 보는 대본', desc: '첫마디부터 끊는 말까지 적혀 있어요. 상대가 한 말을 고르면 다음에 할 말이 나와요.',
    body: `<main id="call" data-page="${shared ? 'read' : ''}"><a class="home" href="/">${NAME}</a><form id="form"${shared ? ' hidden' : ''}><h1>전화 걸기 전에 이대로 읽으세요</h1><p class="lead">첫마디부터 끊는 말까지 적어 드려요.</p>
<label>어디에 거나요?<select id="p">${opts(T.PLACES, s.p, v => v[0])}</select></label><label>왜 거나요?<select id="g">${opts(T.GOALS, s.g)}</select></label>
${f('x', '무슨 비용이에요?', s.x, T.PLACES[s.p][2])}${f('d', '언제예요?', s.d, '이번 토요일 오후 2시')}${f('n', '이름', s.n, '예약한 이름')}${f('y', '같이 알려 줄 것', s.y, T.PLACES[s.p][3])}<button class="main">대본 보기</button></form>
<section id="talk"${shared ? '' : ' hidden'}><p id="where">${name}에 전화할 때</p><p id="line" aria-live="polite">${shared ? esc(T.script(s).start[0]) : ''}</p><p id="q">뭐라고 해요?</p><div id="opts"></div>
<div id="pick"><h2>어디에 걸지 못 정했다면</h2><select id="r" aria-label="지역"><option value="">지역 고르기</option>${opts(REGIONS)}</select><div id="shops" style="margin-top:14px"></div></div><div class="two"><button type="button" id="back">대본 고치기</button><button type="button" id="share">친구에게 보내기</button></div><p id="said" role="status"></p></section></main>${source('', '가게 이름과 전화번호')}` });
}
function gift(origin, s, page) {
  const x = H.thing(s), base = { origin, css: 'gift', js: ['hint', 'send', 'gift'] };
  if (page === 'a') return layout({ ...base, js: [], path: '/gift/a?' + H.query(s), noindex: true, og: 'gift', title: `눈치챘음. ${H.SAY[s.a]}`, desc: '눈치 테스트 답장이 왔어요.', body: `<main><a class="home" href="/">${NAME}</a><p id="whose">${esc(H.josa(x, '을', '를'))} 보고 온 답장</p><h1>${H.SAY[s.a]}</h1><a class="btn" href="/gift">${s.a === 'money' ? '다른 걸로 다시 보내기' : '새로 만들기'}</a></main>` });
  const t = page === 't';
  return layout({ ...base, path: t ? '/gift/t?' + H.query(s) : '/gift', noindex: t, og: t ? 'test' : 'gift', title: t ? '눈치 테스트: 나는 얼마나 눈치가 빠를까' : '눈치 테스트: 갖고 싶은 걸 테스트인 척 보내기', desc: t ? '세 문제, 30초면 끝나요.' : '“아무거나”라고 말하기 싫을 때 보내세요. 세 문제를 풀면 갖고 싶은 게 들켜요.',
    body: `<main id="gift" data-page="${t ? 'test' : 'write'}">${t ? '' : `<a class="home" href="/">${NAME}</a>`}<section id="write"${t ? ' hidden' : ''}><h1>갖고 싶다고 말은 못 하겠고</h1><p>심리 테스트인 척 보내세요. 세 문제를 풀면 갖고 싶은 게 나와요.</p><form>
<label>뭐가 갖고 싶어요?<select id="i">${opts(H.ITEMS, s.i || 'jewelry-pieces-make-gifts-ko')}<option value="">목록에 없어요</option></select></label><label>콕 집어 말하면<input id="n" maxlength="30" value="${esc(s.n)}" placeholder="안 적어도 돼요" autocomplete="off"></label><label>받는 사람에게 나는<select id="w">${opts(H.WHO, s.w)}</select></label><label>언제까지<input id="d" type="date" value="${s.d}"></label><button>테스트인 척 보내기</button></form><p class="said" role="status"></p></section>
<section id="test"${t ? '' : ' hidden'}><p id="no">1 / 3</p><p id="ask"></p><div id="ans"></div></section>
<section id="done" hidden><p id="whose"></p><h1 id="res"></h1><p id="dday"></p><div id="ai"></div>${Object.entries(H.SAY).map(([k, v], n) => `<button type="button" data-a="${k}"${n ? ' class="line"' : ''}>${v}</button>`).join('')}<p class="said" role="status"></p></section></main>${t ? '<footer><p>출처 GenRank.com</p></footer>' : source('', '선물 의견')}` });
}
const missing = origin => layout({ origin, path: '/', css: 'ok', og: 'ok', noindex: true, title: '없는 주소예요', desc: '주소를 다시 확인해 주세요.', body: '<main><h1>없는 주소예요</h1><p>링크가 잘렸을 수 있어요. 보낸 사람에게 다시 받아 주세요.</p><a class="go" href="/">처음으로</a></main>' });
module.exports = { call, gift, hub, write, receive, result, item, missing, layout, weekLabel, NAME };
