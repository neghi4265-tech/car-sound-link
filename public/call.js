(() => {
const $ = i => document.getElementById(i), T = window.TALK, demo = window.CALL_DEMO, page = $('call').dataset.page; let S = T.read(k => new URLSearchParams(location.search).get(k));
const say = t => { $('said').textContent = t; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function fields() {
  const p = T.PLACES[$('p').value], g = $('g').value; $('x').placeholder = p[2]; $('y').placeholder = g === 'wrong' ? '받은 다음 날부터 또 아파요' : p[3];
  $('fx').hidden = g !== 'price'; $('fy').hidden = g === 'cancel'; $('fd').hidden = g === 'price'; $('fn').hidden = g === 'price'; $('ly').textContent = g === 'wrong' ? '무슨 일이 있었나요?' : '같이 알려 줄 것';
}
function talk() {
  const tree = T.script(S); let at = 'start', path = [];
  $('form').hidden = true; $('talk').hidden = false; $('where').textContent = `${T.PLACES[S.p][0]}에 전화할 때`;
  const draw = again => { const [t, next] = tree[at]; $('line').textContent = again ? '죄송한데, 다시 한번 말씀해 주시겠어요?' : t; $('line').classList.toggle('long', !again && t.length > 46); $('opts').innerHTML = '';
    $('q').textContent = again ? '다시 들었나요?' : next ? '뭐라고 해요?' : '이 말만 하고 끊으면 돼요.';
    const add = (x, f, c) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = x; if (c) b.className = c; b.onclick = f; $('opts').append(b); };
    if (again) add('네, 들었어요', () => draw()); else if (next) { next.forEach(([x, to]) => add(x, () => { path.push(at); at = to; draw(); })); add('못 들었어요', () => draw(true), 'thin'); } else add('처음부터 다시', () => { at = 'start'; path = []; draw(); }, 'thin');
    if (path.length && !again) add('앞 대사로', () => { at = path.pop(); draw(); }, 'thin'); scrollTo({ top: 0, behavior: 'smooth' }); };
  draw(); if (demo) $('pick').hidden = true;
}
async function shops() {
  const r = $('r').value; if (!r) return; $('shops').innerHTML = '<p>전화번호를 찾고 있어요.</p>';
  try { const o = await (await fetch(`/api/call/${S.p}/${r}`)).json(); if (!o.shops) throw 0;
    $('shops').innerHTML = `<p>${esc(o.name)} ${T.PLACES[S.p][0]} AI 답 ${o.answers}편 중 가격을 적은 답은 ${o.priced}편이에요.${o.priced * 2 <= o.answers ? ' 물어보는 게 맞아요.' : ''}</p>` + (o.shops.length ? o.shops.map(s => `<a class="tel" href="${s.tel ? 'tel:' + s.tel : 'https://map.naver.com/p/search/' + encodeURIComponent(o.name + ' ' + s.name)}"><b>${esc(s.name)}</b><span>${s.tel || '지도에서 번호 보기'}</span></a>`).join('') : '<p>이번 주 답변에 나온 곳이 없어요. 아는 번호로 걸어 주세요.</p>') + `<p class="fine">번호는 AI 답변에 적힌 거예요. 걸기 전에 지도에서 한 번 확인하세요. <a href="${esc(o.url)}">답변 원문</a></p>`;
  } catch { $('shops').innerHTML = '<p>번호를 못 읽었어요. 아는 번호로 걸어도 대본은 그대로 쓸 수 있어요.</p>'; }
}
['p', 'g'].forEach(i => $(i).addEventListener('change', fields));
$('form').addEventListener('submit', e => { e.preventDefault(); S = T.read(k => $(k).value); if (!demo) history.pushState(null, '', '/call/read?' + T.query(S)); talk(); });
$('r').addEventListener('change', shops);
$('back').addEventListener('click', () => { $('form').hidden = false; $('talk').hidden = true; $('shops').innerHTML = ''; $('r').value = ''; scrollTo(0, 0); });
$('share').addEventListener('click', () => window.SEND(say, `${T.PLACES[S.p][0]}에 전화할 때 이대로 읽어`, `${location.origin}/call/read?${T.query(S)}`, demo));
addEventListener('popstate', () => location.reload());
fields(); if (page === 'read') talk();
})();
