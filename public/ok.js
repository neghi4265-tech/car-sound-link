(() => {
const $ = i => document.getElementById(i), P = window.PAPER, root = $('ok'), q = new URLSearchParams(location.search);
let ops = {};
const say = t => { const p = [...root.querySelectorAll('.said')].find(x => x.offsetParent !== null || !x.textContent); if (p) p.textContent = t; };
const url = (path, d) => `${location.origin}/ok/${path}?${P.query(d)}`;
// 미리보기에서는 주소를 옮기지 않고 그 자리에서 다음 화면을 그린다
const demo = window.PAPER_DEMO;
async function send(text, link) {
  if (navigator.share && !demo) { try { await navigator.share({ text, url: link }); return true; } catch (e) { if (e.name === 'AbortError') return false; } }
  try { await navigator.clipboard.writeText(text + '\n' + link); say('복사했어요. 카톡에 붙여 넣으세요.'); } catch { say(link); }
  return true;
}
async function load(slug) {
  if (!slug) return null; if (ops[slug]) return ops[slug];
  if (demo) return ops[slug] = demo[slug] || { items: [] };
  const r = await fetch('/api/ok/' + slug); if (!r.ok) throw 0; return ops[slug] = await r.json();
}
const find = (o, n) => { const k = n.replace(/\s/g, '').toLowerCase(); return o && k ? o.items.find(x => x.name.replace(/\s/g, '').toLowerCase() === k) || null : null; };
function write(d0) {
  const now = () => P.read(k => k === 'r' ? d0.r : k === 's' || k === 'm' ? '' : $(k).value); let tip = 0, deal = P.CONDS.findIndex(c => c[0] === d0.c);
  const opinion = () => { const d = now(); $('op').innerHTML = P.opinion(find(ops[d.i], d.n), d); };
  async function names() {
    const s = $('i').value; $('names').innerHTML = s ? '<span class="dim">AI가 말한 제품을 찾고 있어요.</span>' : ''; if (!s) return opinion();
    try { const o = await load(s); if ($('i').value !== s) return; $('names').innerHTML = ''; const all = o.items.slice(0, 12);
      if (!all.length) $('names').innerHTML = '<span class="dim">제품 이름을 직접 써 주세요.</span>';
      all.forEach((x, k) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = x.name; b.hidden = k > 3; b.onclick = () => { $('n').value = x.name; opinion(); }; $('names').append(b); });
      if (all.length > 4) { const b = document.createElement('button'); b.type = 'button'; b.className = 'plain'; b.textContent = '더 보기'; b.onclick = () => { $('names').querySelectorAll('button').forEach(x => x.hidden = false); b.remove(); }; $('names').append(b); }
    } catch { $('names').innerHTML = '<span class="dim">AI 답변을 못 읽었어요. 이름을 직접 써도 돼요.</span>'; } opinion();
  }
  $('write').addEventListener('input', () => { root.querySelector('.said').textContent = ''; }); $('write').addEventListener('submit', e => e.preventDefault());
  $('t').addEventListener('change', () => { const t = P.TO[$('t').value]; $('from').textContent = t[1]; root.querySelector('h1').textContent = t[2] + ', 이거 사도 돼?'; opinion(); });
  $('i').addEventListener('change', () => { tip = 0; $('n').value = ''; names(); }); $('n').addEventListener('input', opinion);
  $('a').addEventListener('input', () => { const n = $('a').value.replace(/\D/g, '').slice(0, 9); $('a').value = n ? (+n).toLocaleString('ko-KR') : ''; });
  $('idea').addEventListener('click', () => { const l = $('i').value ? P.ITEMS[$('i').value][1] : ['있으면 쓰고 없으면 계속 생각남', '이미 세 번 참았음', '사면 조용해지겠음']; $('w').value = l[tip++ % l.length]; });
  $('deal').addEventListener('click', () => { deal = (deal + 1) % P.CONDS.length; $('c').value = P.CONDS[deal][0]; });
  $('up').addEventListener('click', async () => {
    const d = now(); if (!d.n) { say('제품 이름부터 적어 주세요.'); return $('n').focus(); } if (!d.w) { say('사유가 비었어요. 핑계라도 하나 꺼내 보세요.'); return $('w').focus(); }
    try { localStorage.setItem('ok', P.query(d)); } catch {}
    const ok = await send(`${P.TO[d.t][2]}, ${d.n} 결재 부탁해`, url('d', d));
    if (ok && !$('peek')) { const b = document.createElement('button'); b.type = 'button'; b.id = 'peek'; b.className = 'go line'; b.textContent = '받은 사람 화면 보기'; b.onclick = () => go('d', now()); root.append(b); }
  });
  names();
}
function receive(d) {
  let s = ''; root.querySelectorAll('#judge button').forEach(b => b.addEventListener('click', () => {
    s = b.dataset.s; const box = root.querySelector('.sign>div:last-child'); box.querySelector('.stamp')?.remove(); box.insertAdjacentHTML('beforeend', `<i class="stamp hit ${s}">${s === 'y' ? '승인' : '반려'}</i>`);
    $('judge').hidden = true; $('word').hidden = false; $('ask').textContent = s === 'y' ? '승인하면서 한마디 남길까요?' : '왜 안 되는지 적어 주세요.'; $('m').value = ''; $('says').innerHTML = '';
    P.SAY[s].forEach(t => { const x = document.createElement('button'); x.type = 'button'; x.textContent = t; x.onclick = () => $('m').value = t; $('says').append(x); });
    root.querySelector('.paper').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
  $('undo').addEventListener('click', () => { root.querySelector('.hit')?.remove(); $('judge').hidden = false; $('word').hidden = true; });
  $('word').addEventListener('submit', async e => { e.preventDefault(); const r = P.read(k => ({ ...d, s, m: $('m').value })[k]);
    const ok = await send(s === 'y' ? `${d.n}, 승인` : `${d.n}, 반려`, url('r', r));
    if (ok && !$('peek')) { const b = document.createElement('button'); b.type = 'button'; b.id = 'peek'; b.className = 'go line'; b.textContent = '돌려보낸 화면 보기'; b.onclick = () => go('r', P.read(k => ({ ...d, s, m: $('m').value })[k])); $('word').append(b); } });
}
function result(d) {
  $('ics')?.addEventListener('click', () => { const t = new Date(Date.now() + P.daysOf(d.c) * 864e5), f = x => `${x.getFullYear()}${String(x.getMonth() + 1).padStart(2, '0')}${String(x.getDate()).padStart(2, '0')}`, n = new Date(+t + 864e5), c = x => x.replace(/[\\;,]/g, '\\$&');
    const s = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//chama//KO', 'BEGIN:VEVENT', `UID:${Date.now()}@chama`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART;VALUE=DATE:${f(t)}`, `DTEND;VALUE=DATE:${f(n)}`, `SUMMARY:${c(d.n + ' 조건 검사: ' + d.c)}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([s], { type: 'text/calendar' })); a.download = '조건-검사일.ics'; a.click(); say(`${t.getMonth() + 1}월 ${t.getDate()}일로 달력 파일을 받았어요.`); });
  if (demo && $("ics")) $("ics").hidden = true;
  if (demo) $('again')?.addEventListener('click', e => { e.preventDefault(); go('', { ...d, s: '', m: '', r: d.r + 1 }); });
}
async function go(page, d) {
  if (!demo) return location.href = '/ok' + (page ? '/' + page : '') + '?' + P.query(d);
  const op = find(await load(d.i), d.n); root.innerHTML = page === 'd' ? P.receive(d, op) : page === 'r' ? P.result(d, op) : P.write(d); ({ d: receive, r: result, '': write })[page](d); scrollTo(0, 0);
}
const d = P.read(k => q.get(k)); if (!d.i && root.dataset.i) d.i = root.dataset.i;
({ d: receive, r: result, '': write })[root.dataset.page](d);
})();
