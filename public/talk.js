// 전화 대본. 서버와 브라우저가 같은 대본을 쓴다.
(function (root) {
  // [이름, GenRank 지역 질문, 보통 묻는 것, 알려 줄 것(예시), 먼저 드는 돈]
  const PLACES = {
    vet: ['동물병원', 'services-pets-vets', '스케일링', '강아지고 5살, 4킬로예요', '진료비'],
    dental: ['치과', 'services-health-dental', '사랑니 빼는', '아래쪽 사랑니예요', '검진비'],
    hair: ['미용실', 'services-beauty-hair', '머리 펴는', '어깨까지 오는 길이예요', '상담비'],
    move: ['이삿짐센터', 'services-logistics-moving', '이사', '원룸이고 짐은 1톤쯤이에요', '방문 견적비'],
    pipe: ['수도·배관 업체', 'services-home-plumbing', '막힌 싱크대 뚫는', '어제부터 물이 안 내려가요', '출장비'],
    food: ['식당', 'places-dining-korean', '단체 상차림', '어른 여덟 명이에요', '예약금']
  };
  const GOALS = { price: '얼마인지 물어보기', book: '예약 잡기', cancel: '예약 취소하기', wrong: '문제 있다고 말하기' };
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k), clean = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
  function read(get) {
    const p = own(PLACES, get('p') || '') ? get('p') : 'vet', g = own(GOALS, get('g') || '') ? get('g') : 'price';
    return { p, g, x: clean(get('x'), 40), y: clean(get('y'), 60), d: clean(get('d'), 30), n: clean(get('n'), 20) };
  }
  const query = s => { const q = new URLSearchParams(); for (const k of ['p', 'g', 'x', 'y', 'd', 'n']) if (s[k]) q.set(k, s[k]); return q.toString(); };
  const dot = t => t && !/[.!?]$/.test(t) ? t + '.' : t;
  // 대사마다 [읽을 말, 상대가 하는 말에 따라 갈 곳]
  function script(s) {
    const P = PLACES[s.p], what = s.x || P[2], tell = dot(s.y || P[3]), day = s.d || '이번 토요일 오후 2시', name = s.n || '(이름)';
    const start = { price: `안녕하세요. ${what} 비용 여쭤보려고요. ${tell}`, book: `안녕하세요. ${day}에 예약할 수 있을까요? ${tell}`, cancel: `안녕하세요. ${day}에 예약한 ${name}인데요. 못 가게 돼서 취소하려고요. 죄송합니다.`, wrong: `안녕하세요. ${day}에 이용한 ${name}인데요. 문제가 있어서 전화드렸어요. ${dot(s.y) || '(무슨 일인지 한 문장)'}` }[s.g];
    return {
      start: [start, { price: [['가격을 말해 줬어요', 'extra'], ['와 봐야 안대요', 'range'], ['예약할 거냐고 물어요', 'later']], book: [['된대요', 'name'], ['그 시간은 안 된대요', 'when'], ['이름이랑 번호를 달래요', 'name']], cancel: [['취소해 줬어요', 'bye'], ['수수료가 있대요', 'fee'], ['날짜를 바꾸겠냐고 물어요', 'next']], wrong: [['확인하고 연락 준대요', 'until'], ['어떻게 해 주길 바라냐고 물어요', 'want'], ['자기들 잘못이 아니래요', 'text']] }[s.g]],
      extra: ['거기서 더 붙는 비용도 있을까요?', [['더 있대요', 'sum'], ['그게 다래요', 'later'], ['예약할 거냐고 물어요', 'later']]],
      sum: ['다 합치면 얼마쯤 될까요?', [['금액을 말해 줬어요', 'later'], ['와 봐야 안대요', 'range']]],
      range: ['그럼 보통 얼마에서 얼마 사이인지만 알려 주실 수 있을까요?', [['범위를 말해 줬어요', 'extra'], ['그것도 안 된대요', 'first']]],
      first: [`그럼 ${P[4]}만 먼저 여쭤봐도 될까요?`, [['말해 줬어요', 'later'], ['없대요', 'later']]],
      later: ['네, 생각해 보고 다시 전화드릴게요. 감사합니다.', null],
      name: [`네, ${name}이고요. 연락처는 지금 이 번호예요.`, [['예약됐대요', 'check'], ['예약금을 내래요', 'deposit']]],
      deposit: ['네, 계좌를 문자로 보내 주시겠어요? 취소하면 돌려받을 수 있나요?', [['돌려준대요', 'check'], ['안 돌려준대요', 'later']]],
      check: [`네, ${day}로 알고 있을게요. 감사합니다.`, null],
      when: ['그럼 그날 되는 시간이 언제예요?', [['다른 시간을 말해 줬어요', 'name'], ['그날은 다 찼대요', 'next']]],
      next: ['그럼 다음 주에는 언제가 비어 있을까요?', [['되는 시간을 말해 줬어요', 'ok'], ['나중에 전화 달래요', 'bye']]],
      ok: ['네, 그 시간으로 해 주세요. 감사합니다.', null],
      fee: ['얼마인가요? 날짜를 바꾸면 안 내도 될까요?', [['바꾸면 안 내도 된대요', 'next'], ['그래도 내야 한대요', 'rule']]],
      rule: ['예약할 때 안내받은 내용인지 확인하고 다시 전화드릴게요.', null],
      until: ['네, 언제까지 연락 주실 수 있을까요?', [['날짜를 말해 줬어요', 'bye'], ['잘 모르겠대요', 'text']]],
      want: ['다시 해 주시거나 환불받고 싶어요. 어느 쪽이 될까요?', [['해 주겠대요', 'bye'], ['안 된대요', 'text']]],
      text: ['그러면 지금 말씀하신 내용을 문자로 남겨 주시겠어요?', [['보내 준대요', 'bye'], ['안 된대요', 'end']]],
      end: ['네, 알겠습니다. 저도 기록해 두고 다시 연락드릴게요.', null], bye: ['네, 감사합니다. 수고하세요.', null]
    };
  }
  const api = { PLACES, GOALS, read, query, script }; if (typeof module === 'object') module.exports = api; else root.TALK = api;
})(this);
