const { SOUNDS, WHENS, PLACES, REGIONS } = require('./content');
const { synth, outline } = require('../public/sound.js');
const { SITE } = require('./genrank');
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (v, d) => { const n = parseInt(v, 10); return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : d; };

// 주소에 담긴 소리 정보. 모르는 값은 버린다.
function readCard(q) {
  const own = (o, k) => (k && Object.prototype.hasOwnProperty.call(o, k) ? k : null);
  const k = own(SOUNDS, q.get('k'));
  return { k, p: num(q.get('p'), 50), v: num(q.get('v'), 50), g: num(q.get('g'), 30), up: q.get('up') === '1',
    w: own(WHENS, q.get('w')) || (k ? SOUNDS[k].when : null), at: own(PLACES, q.get('at')) || 'x', car: (q.get('car') || '').replace(/\s+/g, ' ').trim().slice(0, 30) };
}
function cardQuery(c) {
  const q = new URLSearchParams({ k: c.k, p: c.p, v: c.v, g: c.g, w: c.w, at: c.at });
  if (c.up) q.set('up', '1'); if (c.car) q.set('car', c.car);
  return q.toString();
}
const waves = {};
function wave(k, o) {
  const key = k + JSON.stringify(o || {});
  if (waves[key]) return waves[key];
  const a = outline(synth(k, o || {}, 11025, 2.4), 96);
  const d = a.map((v, i) => `M${i * 3 + 1.5} ${(20 - Math.max(0.6, v * 20)).toFixed(1)}V${(20 + Math.max(0.6, v * 20)).toFixed(1)}`).join('');
  const svg = `<svg class="wave" viewBox="0 0 288 40" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/></svg>`;
  if (Object.keys(waves).length < 200) waves[key] = svg;
  return svg;
}
const FONT = 'https://fonts.googleapis.com/css2?family=Do+Hyeon&family=IBM+Plex+Sans+KR:wght@400;600&display=swap';

function layout(o) {
  const url = o.origin + o.path, img = `${o.origin}/og/${o.og || 'home'}.png`;
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(o.title)}</title><meta name="description" content="${esc(o.desc)}"><link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="website"><meta property="og:locale" content="ko_KR"><meta property="og:title" content="${esc(o.title)}"><meta property="og:description" content="${esc(o.desc)}"><meta property="og:url" content="${esc(url)}"><meta property="og:image" content="${esc(img)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#17493a"><link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="${FONT}"><link rel="stylesheet" href="/style.css">
</head><body class="${o.cls || ''}"><header class="top"><a href="/">이 소리 나요</a></header>
<main>${o.body}</main>
<footer><p>출처 GenRank.com. 정비소 이름과 AI 답변은 <a href="${SITE}/c/services-auto-repair">GenRank 자동차 정비소 지수</a>를 API로 읽어 와요.</p>
<p>소리는 이 기기 안에서 만들어요. 흉내 낸 녹음도 서버로 보내지 않아요.</p></footer>
<script>window.CAR_REGIONS=${JSON.stringify(REGIONS)}</script><script src="/sound.js" defer></script><script src="/app.js" defer></script></body></html>`;
}

const whenRadios = sel => Object.entries(WHENS).map(([k, w]) => `<label><input type="radio" name="w" value="${k}"${k === sel ? ' checked' : ''}><span>${w.text}</span></label>`).join('');
const regionOptions = sel => `<option value="">지역 고르기</option>${Object.entries(REGIONS).map(([k, r]) => `<option value="${k}"${k === sel ? ' selected' : ''}>${r[0]}</option>`).join('')}<option value="all"${sel === 'all' ? ' selected' : ''}>서울·그 밖의 지역</option>`;

function maker(k) {
  const s = SOUNDS[k];
  return `<form id="maker" class="maker" action="/card" method="get" data-kind="${k}">
<input type="hidden" name="k" value="${k}">
<section class="tune" aria-labelledby="t1"><h2 id="t1"><span id="word">${s.word}</span> 소리를 내 차와 비슷하게 맞추세요</h2>
<div class="scope"><canvas id="scope" width="720" height="150" aria-hidden="true"></canvas><button type="button" id="play" class="play">들어 보기</button></div>
<label class="slide"><span>낮게</span><input type="range" name="p" min="0" max="100" value="50" aria-label="소리 높이"><span>높게</span></label>
<label class="slide"><span>느리게</span><input type="range" name="v" min="0" max="100" value="50" aria-label="반복 빠르기"><span>빠르게</span></label>
<label class="slide"><span>매끈하게</span><input type="range" name="g" min="0" max="100" value="30" aria-label="거친 정도"><span>거칠게</span></label>
<label class="check"><input type="checkbox" name="up" value="1"> 속도를 올리면 소리도 빨라져요</label></section>
<section class="where"><h2>언제 어디서 나요?</h2><div class="chips" role="radiogroup" aria-label="소리가 나는 때">${whenRadios(s.when)}</div>
<div class="carmap" role="radiogroup" aria-label="소리가 나는 자리">
<svg viewBox="0 0 320 150" aria-hidden="true"><path d="M26 42Q30 20 62 19H258Q292 22 298 50V100Q292 128 258 131H62Q30 130 26 108Z"/><path d="M92 30Q78 75 92 120M210 30Q228 75 210 120M92 30H210M92 120H210M150 30V120"/><path class="tire" d="M58 12H96M58 138H96M222 12H260M222 138H260"/></svg>
${Object.entries(PLACES).map(([p, t]) => `<label class="at-${p}"><input type="radio" name="at" value="${p}"${p === 'x' ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div>
<label class="car">차종과 연식 <input type="text" name="car" maxlength="30" placeholder="안 적어도 돼요" autocomplete="off"></label></section>
<section class="send"><h2>정비소에 보내세요</h2><p>받은 사람이 링크를 열고 버튼을 누르면 방금 맞춘 소리가 나요.</p>
<div class="row"><button type="button" id="share" class="main">소리 링크 보내기</button><button type="submit" class="sub">받는 화면 미리 보기</button></div><p id="said" role="status"></p>
<h3>보낼 정비소가 없다면</h3><div class="row"><select id="region" aria-label="지역">${regionOptions('')}</select><button type="button" id="near" class="sub">내 위치로 고르기</button></div>
<button type="button" id="find" class="main wide">AI가 이름을 댄 정비소 보기</button></section></form>`;
}

function home(origin) {
  return layout({ origin, path: '/', cls: 'home', title: '이 소리 나요: 차에서 나는 소리를 정비소에 들려주는 링크', desc: '차에서 나는 끼익, 딱딱딱, 웅웅 소리를 골라 비슷하게 맞추면 링크가 나와요. 정비사가 열면 그 소리가 들려요.',
    body: `<section class="pick"><h1>차에서 무슨 소리가 나요?</h1><p class="lead">가장 비슷한 소리를 눌러 맞추면, 정비소에서 그대로 들을 수 있는 링크가 나와요.</p>
<ul class="sounds">${Object.entries(SOUNDS).map(([k, s]) => `<li><a href="/s/${k}" data-kind="${k}"><b>${s.word}</b>${wave(k)}<small>${s.like}</small></a></li>`).join('')}</ul>
<div class="mimic"><button type="button" id="mimic">입으로 흉내 내서 찾기</button><p id="heard" role="status">마이크에 3초만 따라 해 보세요.</p></div><div id="saved" hidden></div></section>
${maker('kkiik')}` });
}
function soundPage(origin, k) {
  const s = SOUNDS[k], w = WHENS[s.when];
  return layout({ origin, path: '/s/' + k, og: k, title: `차에서 ${s.word} 소리가 날 때 정비소에 들려주기`, desc: `${s.like}. ${s.ask}`,
    body: `<section class="pick one"><p class="crumb"><a href="/">다른 소리 고르기</a></p><h1>${s.word}</h1><p class="lead">${s.like}</p>${wave(k)}
<p><strong>정비소에 같이 말할 것</strong><br>${s.ask}</p>${s.note ? `<p>${s.note} <a class="src" href="${s.src.url}">${s.src.name}</a></p>` : ''}</section>${maker(k)}
<section class="links"><h2>${w.text} 나는 소리, 지역별 정비소</h2><p>${Object.entries(REGIONS).map(([r, v]) => `<a href="/r/${r}/${s.when}">${v[0]}</a>`).join(' ')}</p></section>` });
}
const danger = c => c.w === 'brake' || c.k === 'deolkeo' ? `<p class="stop"><strong>이럴 땐 몰고 가지 마세요.</strong> 쇠 부딪히는 소리가 갑자기 커지거나, 브레이크를 밟을 때 핸들이 쏠리면 안전한 곳에 세우고 견인을 부르세요. <a class="src" href="${SOUNDS.ung.src.url}">${SOUNDS.ung.src.name}</a></p>` : '';

function card(origin, c) {
  const s = SOUNDS[c.k], qs = cardQuery(c);
  const bits = [WHENS[c.w].text, c.at === 'x' ? '자리는 잘 모름' : PLACES[c.at], c.up ? '속도를 올리면 빨라짐' : ''].filter(Boolean);
  return layout({ origin, path: '/card?' + qs, og: c.k, cls: 'receipt', title: `${c.car ? c.car + ', ' : ''}${WHENS[c.w].text} ${s.word} 소리가 나요`, desc: '버튼을 누르면 차주가 맞춰 둔 소리가 들려요.',
    body: `<section class="heard"><p>손님 차에서 나는 소리예요</p><h1>${s.word}</h1>${wave(c.k, { pitch: c.p, speed: c.v, rough: c.g, up: c.up })}
<button type="button" id="cardplay" class="play big" data-k="${c.k}" data-p="${c.p}" data-v="${c.v}" data-g="${c.g}" data-up="${c.up ? 1 : 0}">소리 듣기</button><p id="said" role="status"></p></section>
<dl>${c.car ? `<dt>차</dt><dd>${esc(c.car)}</dd>` : ''}<dt>언제</dt><dd>${bits[0]}</dd><dt>어디서</dt><dd>${bits[1]}</dd>${c.up ? '<dt>달릴 때</dt><dd>속도를 올리면 소리도 빨라져요</dd>' : ''}<dt>손님에게 물어볼 것</dt><dd>${s.ask.replace(/ 알려 주세요\.$/, '')}</dd></dl>
<p class="fine">차주가 기억으로 맞춘 소리라 실제와 조금 다를 수 있어요.</p>${danger(c)}
<section class="next"><h2>차주라면</h2><div class="row"><button type="button" id="copy" class="main">이 링크 복사</button><a class="sub btn" href="/r/all/${c.w}?${esc(qs)}">정비소 찾기</a></div></section>` });
}

const WHY = { NO_KEY: 'GenRank API 키가 아직 연결되지 않았어요.', TIMEOUT: 'GenRank 응답이 9초 넘게 오지 않았어요.', RATE_LIMITED: '1분에 읽을 수 있는 횟수를 넘었어요. 1분 뒤에 다시 열어 주세요.', QUOTA_EXCEEDED: '오늘 읽을 수 있는 횟수를 다 썼어요. 자정이 지나면 다시 열려요.', NOT_FOUND: '이 지역 정비소 측정 결과가 아직 없어요.', WEEK_NOT_MEASURED: '이번 주 측정이 아직 끝나지 않았어요.' };
function region(origin, r, w, c, res, err) {
  const name = r === 'all' ? '전국' : REGIONS[r][0], W = WHENS[w], qs = c.k ? cardQuery({ ...c, w }) : '', q = qs ? '?' + esc(qs) : '';
  let list;
  if (err) list = `<div class="empty"><p>${WHY[err.code] || 'GenRank에서 정비소를 읽지 못했어요.'}</p><p>소리 링크는 그대로 쓸 수 있어요. 가까운 정비소는 <a href="https://map.naver.com/p/search/${encodeURIComponent((r === 'all' ? '' : name + ' ') + '자동차 정비소')}">네이버 지도</a>에서 찾아보세요.</p><p><a href="/r/${r}/${w}${q}">다시 읽기</a></p></div>`;
  else if (!res.shops.length) list = `<div class="empty"><p>이번 측정에서 AI가 이름을 댄 정비소가 없어요.</p><p>근처 다른 지역을 골라 보세요.</p></div>`;
  else list = `<p class="found">AI ${res.answered}곳이 정비소 ${res.shops.length}곳의 이름을 댔어요. ${res.matched ? `그중 답변에 ${W.part} 얘기가 같이 나온 곳은 <b>${res.matched}곳</b>이에요.` : `${W.part} 얘기가 같이 나온 곳은 <b>한 곳도 없어요.</b> 전화로 먼저 물어보세요.`}</p>
<p class="meta"><a href="${esc(res.url)}">GenRank에서 답변 원문 보기</a> ${res.week}${res.stale ? '. 지금은 새로 읽지 못해서 지난번에 저장한 결과예요.' : ''}</p>
<ol class="shops">${res.shops.slice(0, 20).map(s => `<li${s.hit ? ' class="hit"' : ''}><h3><a href="${SITE}/e/${encodeURIComponent(s.slug || s.id)}">${esc(s.name)}</a></h3>
${s.quote ? `<blockquote>${s.quote.word ? esc(s.quote.text).split(s.quote.word).join(`<mark>${s.quote.word}</mark>`) : esc(s.quote.text)}<cite>${esc(s.quote.by)} 답변</cite></blockquote>` : ''}<p>이름을 댄 AI: ${s.by.map(esc).join(', ')}</p>
<div class="row">${s.tel ? `<a class="btn main" href="tel:${s.tel}">${s.tel} 전화</a>` : ''}<a class="btn sub" href="https://map.naver.com/p/search/${encodeURIComponent((r === 'all' ? '' : name + ' ') + s.name)}">지도에서 보기</a></div></li>`).join('')}</ol>
<p class="fine">AI가 답변에 이름을 적었다는 뜻이고 수리 실력 순서는 아니에요. 전화번호도 AI 답변에 적힌 것이라 지도와 한 번 맞춰 보세요. ${W.part} 얘기가 나온 곳을 먼저, 그다음은 이름을 댄 AI가 많은 곳부터 적었어요.</p>`;
  return layout({ origin, path: `/r/${r}/${w}`, title: `${name} 자동차 정비소, ${W.text} 소리가 날 때`, desc: `${name}에서 AI가 이름을 댄 자동차 정비소 가운데 답변에 ${W.part} 얘기가 나온 곳을 먼저 보여 줘요.`, cls: 'region',
    body: `<section class="head"><p class="crumb"><a href="${c.k ? '/card' + q : '/'}">${c.k ? '내 소리로 돌아가기' : '내 차 소리 만들기'}</a></p><h1>${name} 정비소</h1><p class="lead">${W.text} 소리가 난다면</p>
<nav class="chips">${Object.entries(WHENS).map(([k, x]) => `<a href="/r/${r}/${k}${c.k ? '?' + esc(cardQuery({ ...c, w: k })) : ''}"${k === w ? ' aria-current="page"' : ''}>${x.text}</a>`).join('')}</nav>
<div class="row"><select id="jump" data-when="${w}" data-qs="${esc(qs)}" aria-label="지역">${regionOptions(r)}</select><button type="button" id="near" class="sub">내 위치로 고르기</button></div><p id="said" role="status"></p></section>
${r === 'all' ? '<p class="fine">GenRank가 서울 등 일부 지역의 정비소는 아직 따로 재지 않아서 전국 질문의 답을 보여 드려요. 체인 이름이 많아요.</p>' : ''}${list}${danger({ w })}
${c.k ? `<div class="bar"><button type="button" id="copy" data-url="/card${q}" class="main">${SOUNDS[c.k].word} 소리 링크 복사</button></div>` : ''}` });
}
const missing = origin => layout({ origin, path: '/', title: '없는 주소예요', desc: '주소를 다시 확인해 주세요.', body: '<section class="pick one"><h1>없는 주소예요</h1><p>링크가 잘렸을 수 있어요. 보낸 사람에게 다시 받아 주세요.</p><p><a href="/">처음으로</a></p></section>' });
module.exports = { home, soundPage, card, region, missing, readCard, cardQuery, wave };
