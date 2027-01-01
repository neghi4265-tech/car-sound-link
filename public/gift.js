(() => {
const $ = i => document.getElementById(i), H = window.HINT, demo = window.GIFT_DEMO, root = $('gift'); let S = H.read(k => new URLSearchParams(location.search).get(k));
const say = t => { const p = root.querySelector('section:not([hidden]) .said'); if (p) p.textContent = t; }, show = id => { root.querySelectorAll('section').forEach(s => s.hidden = s.id !== id); scrollTo(0, 0); };
const peek = (box, text, f) => { if (box.querySelector('.peek')) return; const b = document.createElement('button'); b.type = 'button'; b.className = 'peek line'; b.textContent = text; b.onclick = f; box.append(b); };
function test() {
  show('test'); const Q = H.quiz(S); let n = 0;
  const draw = () => { $('no').textContent = `${n + 1} / ${Q.length}`; $('ask').textContent = Q[n][0]; $('ans').innerHTML = ''; Q[n][1].forEach(t => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = () => { n++; if (n < Q.length) draw(); else done(); }; $('ans').append(b); }); };
  draw();
}
async function done() {
  show('done'); const x = H.thing(S), who = H.WHO[S.w]; $('res').innerHTML = ''; $('whose').textContent = `테스트 결과, 당신의 ${who}${who === '부모님' || who === '자식' || who === '남편' || who === '애인' ? '은' : '는'}`; $('res').textContent = `${H.josa(x, '을', '를')} 갖고 싶어 합니다`; $('dday').textContent = `${H.when(S, Date.now())} 당신 성향은, 사실 안 물어봤어요.`.trim();
  $('ai').innerHTML = ''; if (!S.i) return;
  try { const o = demo ? demo[S.i] : await (await fetch('/api/gift/' + S.i)).json(); if (!o || !o.items) return; const l = o.items.filter(x => x.pro && x.pro.line && !/엄마|어머니|부모님/.test(x.pro.line)).slice(0, 3); if (!l.length) { const top = [...o.items].sort((a, b) => b.by.length - a.by.length).slice(0, 3), p = document.createElement('p'); p.textContent = `뭘 살지 모르겠다면 AI는 ${top.map(x => x.name).join(', ')} 쪽을 골랐어요.`; if (top.length) $('ai').append(p); return; }
    const h = document.createElement('h2'); h.textContent = `뭘 살지 모르겠다면`; $('ai').append(h); l.forEach(x => { const p = document.createElement('p'), b = document.createElement('b'); b.textContent = x.name; p.append(b, ` ${x.pro.line} (${x.pro.by})`); $('ai').append(p); });
  } catch {}
}
if (root.dataset.page === 'write') {
  show('write'); const now = () => H.read(k => k === 'a' ? '' : $(k).value);
  $('write').querySelector('form').addEventListener('submit', async e => { e.preventDefault(); S = now(); if (!H.thing(S)) return say('갖고 싶은 걸 골라 주세요.'); if (await window.SEND(say, '이거 해 봐 ㅋㅋ 30초면 끝나', `${location.origin}/gift/t?${H.query(S)}`, demo)) peek($('write'), '받은 사람 화면 보기', () => { S = now(); demo ? test() : location.href = '/gift/t?' + H.query(S); }); });
} else if (root.dataset.page === 'test') test();
root.querySelectorAll('[data-a]').forEach(b => b.addEventListener('click', async () => { S = H.read(k => ({ ...S, a: b.dataset.a })[k]); if (demo) { $('whose').textContent = '보낸 사람이 받는 답장'; $('res').textContent = H.SAY[S.a]; $('dday').textContent = ''; root.querySelectorAll('[data-a]').forEach(x => x.remove()); return scrollTo(0, 0); } await window.SEND(say, `눈치챘음. ${H.SAY[S.a]}`, `${location.origin}/gift/a?${H.query(S)}`, demo); }));
})();
