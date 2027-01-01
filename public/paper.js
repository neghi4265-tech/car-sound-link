// 품의서. 서버와 브라우저가 같은 함수로 그린다.
(function (root) {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // [결재자, 올린 사람, 부르는 말]
  const TO = { wife: ['아내', '남편', '여보'], husband: ['남편', '아내', '여보'], lover: ['애인', '나', '자기야'], mom: ['엄마', '자식', '엄마'], dad: ['아빠', '자식', '아빠'], mate: ['룸메', '나', '야'] };
  const ITEMS = {
    'home-vacuums-best-cordless-stick-2': ['무선청소기', ['차 시트에 과자 가루가 많음. 내가 청소하겠음', '지금 쓰는 건 꺼내기 귀찮아서 안 쓰게 됨', '머리카락이 바닥보다 많음']],
    'home-appliances-small-best-air-fryer': ['에어프라이어', ['치킨 시키는 돈이 더 나감', '지금 것은 둘이 먹을 양이 안 들어감', '야식은 내가 만들겠음']],
    'electronics-gaming-best-general-4': ['휴대용 게임기', ['거실 TV를 돌려드리겠음', '술 약속보다 싸게 먹힘', '애 재우고 30분만 하겠음']],
    'sports-running-best-general-2': ['러닝화', ['대회 신청을 이미 했음', '무릎 병원비보다 쌈', '신던 건 밑창이 닳았음']],
    'sports-cycling-best-general-2': ['접이식 자전거', ['한 달 택시비를 보고 결심했음', '현관에 접어서 세워 두겠음', '주말에 장은 내가 봐 오겠음']],
    'fashion-watches-best-automatic-watches': ['시계', ['10년 차면 하나 있어도 된다고 봄', '나중에 물려주면 됨', '다음 생일 선물까지 합친 것으로 하겠음']],
    'fashion-bags-best-general': ['명품백', ['결혼식마다 같은 가방을 들고 감', '10년 들면 하루에 몇백 원임', '작년 기념일을 그냥 넘어갔음']],
    'beauty-devices-best-led-mask': ['LED 마스크', ['피부과 예약하는 것보다 쌈', '같이 쓰면 반값임', '요즘 거울을 안 보게 됨']],
    'sports-fishing-best-general-2': ['낚싯대', ['잡아 오면 저녁이 해결됨', '있던 건 부러졌음', '대신 일요일은 집에 있겠음']],
    'electronics-speakers-best-general': ['스피커', ['TV 소리가 안 들린다고 했음', '설거지할 때 틀겠음', '캠핑 갈 때마다 빌리기 미안함']],
    'electronics-drones-best-general': ['드론', ['가족 여행 사진에 내가 늘 없음', '하루 말고 매주 날리겠음', '애가 더 좋아할 것임']],
    'home-grills-best-gas-grill': ['캠핑 그릴', ['고기는 앞으로 내가 굽겠음', '번개탄 냄새가 차에서 안 빠짐', '펜션 한 번 안 가면 됨']],
    'home-appliances-major-best-induction': ['인덕션', ['가스 잠갔는지 확인하러 돌아온 적 있음', '여름에 불 앞에 서 있기 힘듦', '닦기가 쉬움. 내가 닦겠음']],
    'home-air-best-fan': ['서큘레이터', ['빨래에서 냄새가 남', '안방까지 에어컨 바람이 안 감', '겨울에도 쓸 수 있음']],
    'sports-racquet-best-general': ['테니스 라켓', ['빌려 쓰는 것도 한두 번임', '헬스장은 안 갔지만 이건 다름', '레슨비를 이미 냈음']],
    'sports-winter-best-general': ['스노보드', ['매번 빌리는 값이 아까움', '시즌권을 이미 샀음', '작년에 세 번 갔으면 많이 간 것임']]
  };
  const CONDS = [['한 달 안 쓰면 당근에 팔겠음', 30], ['설거지 2주는 내가 하겠음', 14], ['석 달 동안 다른 건 안 사겠음', 90], ['용돈에서 나눠 깎아도 됨', 0]];
  const SAY = { y: ['딱 이번만', '조건 지키나 보겠음', '대신 내 것도 하나'], n: ['작년에 산 것부터 쓰세요', '당근에서 먼저 찾아보세요', '사유가 약함. 다시 쓰세요'] };
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const LEN = { n: 40, w: 90, c: 60, m: 40 };
  function read(get) {
    const d = { t: own(TO, get('t') || '') ? get('t') : 'wife', i: own(ITEMS, get('i') || '') ? get('i') : '', s: /^[yn]$/.test(get('s') || '') ? get('s') : '' };
    for (const k in LEN) d[k] = String(get(k) || '').replace(/\s+/g, ' ').trim().slice(0, LEN[k]);
    d.a = Math.min(999999999, parseInt(String(get('a') || '').replace(/\D/g, '').slice(0, 12), 10) || 0); d.r = Math.min(99, Math.max(1, parseInt(get('r'), 10) || 1));
    return d;
  }
  const query = d => { const q = new URLSearchParams(); for (const k of ['t', 'i', 'n', 'a', 'w', 'c', 'r', 's', 'm']) if (d[k] && !(k === 'r' && d.r === 1)) q.set(k, d[k]); return q.toString(); };
  const won = a => a ? (a >= 10000 && a % 10000 === 0 ? (a / 10000).toLocaleString('ko-KR') + '만 원' : a.toLocaleString('ko-KR') + '원') : '아직 모름';
  const cut = t => t.length > 74 ? t.slice(0, 72) + '…' : t.replace(/지만$/, '지만…');
  const daysOf = c => (CONDS.find(x => x[0] === c) || [0, 0])[1];
  // op: 이 제품에 대한 AI 의견. null이면 AI 답변에 없는 제품이다.
  function opinion(op, d) {
    const boss = TO[d.t][0];
    if (!op) return d.n ? `<p>AI 답변에 이 제품 얘기가 없어요. ${boss}의 판단에 맡겨요.</p>` : '<p class="dim">품목을 고르면 여기에 적혀요.</p>';
    const line = (k, o) => o && o.line ? `<p><b>${k}</b> ${esc(o.line)} <small>${esc(o.by)}</small></p>` : '', all = line('찬성', op.pro) + line('반대', op.con);
    return all + (op.con ? '' : `<p>반대한 AI는 없어요. 반대는 ${boss}의 몫이에요.</p>`);
  }
  const stamp = (s, cls) => `<i class="stamp ${cls || ''} ${s}">${s === 'y' ? '승인' : s === 'n' ? '반려' : '올림'}</i>`;
  const head = (d, sel) => `<div class="top"><h2>${d.r > 1 ? d.r + '차 ' : ''}품의서</h2><div class="sign"><div><span id="from">${TO[d.t][1]}</span>${stamp('')}</div><div>${sel || `<span>${TO[d.t][0]}</span>`}${d.s ? stamp(d.s, 'hit') : ''}</div></div></div>`;
  const row = (k, v) => `<div class="tr"><dt>${k}</dt><dd>${v}</dd></div>`;
  const sheet = (d, op) => `<article class="paper">${head(d)}<dl>${row('품목', `<span class="pen">${esc(d.n)}</span>`)}${row('금액', `<span class="pen">${won(d.a)}</span>`)}${row('사유', `<span class="pen">${esc(d.w)}</span>`)}${opinion(op, d) ? row('AI 의견', opinion(op, d)) : ''}${d.c ? row('조건', `<span class="pen">${esc(d.c)}</span>`) : ''}${d.m ? row(TO[d.t][0] + ' 한마디', `<span class="pen red">${esc(d.m)}</span>`) : ''}</dl></article>`;
  function write(d) {
    return `<h1>${TO[d.t][2]}, 이거 사도 돼?</h1><p class="lead">${d.r > 1 ? `${d.r - 1}번 반려됐어요. 사유나 조건을 바꿔서 다시 올려 보세요.` : '말 꺼내기 어려우면 품의서로 올리세요. 받은 사람은 승인이나 반려만 누르면 돼요.'}</p>
<form id="write" class="paper" data-r="${d.r}">${head(d, `<select id="t" aria-label="누가 결재하나요">${Object.entries(TO).map(([k, v]) => `<option value="${k}"${k === d.t ? ' selected' : ''}>${v[0]}</option>`).join('')}</select>`)}
<dl>${row('품목', `<select id="i" aria-label="종류"><option value="">종류 고르기</option>${Object.entries(ITEMS).map(([k, v]) => `<option value="${k}"${k === d.i ? ' selected' : ''}>${v[0]}</option>`).join('')}</select><input id="n" class="pen" maxlength="40" value="${esc(d.n)}" placeholder="제품 이름" aria-label="제품 이름" autocomplete="off"><div id="names" class="tips"></div>`)}
${row('금액', `<input id="a" class="pen" inputmode="numeric" maxlength="13" value="${d.a ? d.a.toLocaleString('ko-KR') : ''}" placeholder="얼마예요?" aria-label="금액" autocomplete="off">`)}
${row('사유', `<textarea id="w" class="pen" rows="2" maxlength="90" placeholder="왜 사야 하나요?" aria-label="사유">${esc(d.w)}</textarea><button type="button" id="idea" class="mini">핑계 하나 꺼내기</button>`)}
${row('AI 의견', '<div id="op"><p class="dim">품목을 고르면 여기에 적혀요.</p></div>')}
${row('조건', `<textarea id="c" class="pen" rows="2" maxlength="60" placeholder="대신 뭘 하겠어요?" aria-label="조건">${esc(d.c)}</textarea><button type="button" id="deal" class="mini">조건 바꿔 보기</button>`)}</dl></form>
<button type="button" id="up" class="go">결재 올리기</button><p class="said" role="status"></p>`;
  }
  const receive = (d, op) => `<h1>${TO[d.t][2]}, 결재 부탁해</h1><p class="lead">${esc(d.n)}${d.a ? ', ' + won(d.a) : ''}${d.r > 1 ? `. 벌써 ${d.r}번째 올리는 거예요.` : ''}</p>${sheet(d, op)}
<div class="two" id="judge"><button type="button" data-s="y">승인</button><button type="button" data-s="n">반려</button></div>
<form id="word" hidden><p id="ask"></p><div class="tips" id="says"></div><input id="m" class="pen" maxlength="40" placeholder="직접 쓰기" aria-label="한마디" autocomplete="off"><button type="submit" class="go">도장 찍어서 돌려보내기</button><button type="button" id="undo" class="plain">다시 고르기</button><p class="said" role="status"></p></form>`;
  const result = (d, op) => `<h1>${d.s === 'y' ? '결재 났어요' : '반려됐어요'}</h1><p class="lead">${d.s === 'y' ? (d.c ? '조건도 같이 승인된 거예요.' : '마음 바뀌기 전에 사세요.') : '사유나 조건을 바꾸면 다시 올릴 수 있어요.'}</p>${sheet(d, op)}
${d.s === 'y' ? `<a class="go" href="https://search.shopping.naver.com/search/all?query=${encodeURIComponent(d.n)}">가격 찾아보기</a>${daysOf(d.c) ? '<button type="button" id="ics" class="go line">조건 검사일을 달력에 넣기</button>' : ''}` : `<a class="go" id="again" href="/ok?${esc(query({ ...d, s: '', m: '', r: d.r + 1 }))}">다시 올리기</a>`}<p class="said" role="status"></p>`;
  const api = { esc, TO, ITEMS, CONDS, SAY, read, query, won, daysOf, opinion, sheet, write, receive, result };
  if (typeof module === 'object') module.exports = api; else root.PAPER = api;
})(this);
