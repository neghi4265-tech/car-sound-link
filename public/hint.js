// 눈치 테스트. 문제와 결과 문구를 서버와 브라우저가 같이 쓴다.
(function (root) {
  const ITEMS = { 'jewelry-pieces-make-gifts-ko': '목걸이', 'long-wallets-gifts-mom': '장지갑', 'fashion-bags-best-general': '가방', 'fashion-watches-best-automatic-watches': '시계', 'sports-running-best-general-2': '러닝화', 'electronics-speakers-best-general': '스피커', 'electronics-gaming-best-general-4': '휴대용 게임기', 'beauty-devices-best-led-mask': 'LED 마스크' };
  const WHO = { lover: '애인', wife: '아내', husband: '남편', friend: '친구', kid: '자식', parent: '부모님' };
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k), SAY = { ok: '접수했음', money: '예산 초과. 다른 걸로', done: '이미 샀는데 어떻게 알았어' };
  function read(get) { const t = String(get('d') || ''); return { i: own(ITEMS, get('i') || '') ? get('i') : '', n: String(get('n') || '').replace(/\s+/g, ' ').trim().slice(0, 30), w: own(WHO, get('w') || '') ? get('w') : 'lover', d: /^\d{4}-\d\d-\d\d$/.test(t) && !isNaN(new Date(t)) ? t : '', a: own(SAY, get('a') || '') ? get('a') : '' }; }
  const query = s => { const q = new URLSearchParams(); for (const k of ['i', 'n', 'w', 'd', 'a']) if (s[k]) q.set(k, s[k]); return q.toString(); };
  const thing = s => s.n || ITEMS[s.i] || '';
  const last = w => { const c = w.charCodeAt(w.length - 1); return c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 > 0 : /[013678lmnr]$/i.test(w); };
  const josa = (w, a, b) => w + (last(w) ? a : b);
  const quiz = s => { const x = thing(s), who = WHO[s.w]; return [
    [`${who}${last(who) ? '이' : '가'} 가게 앞에서 갑자기 멈췄어요. 왜일까요?`, ['다리가 아파서', '아는 사람을 봐서', `거기 ${josa(x, '이', '가')} 있어서`]],
    [`요즘 ${who} 휴대폰 검색창에 제일 많이 있을 말은?`, ['오늘 날씨', x, `${x} 후기`]],
    [`${who}${last(who) ? '이' : '가'} “아무거나 괜찮아”라고 했어요. 무슨 뜻일까요?`, [x, `역시 ${x}`, `아무튼 ${x}`]]
  ]; };
  const dday = (d, now) => Math.round((new Date(d + 'T00:00:00+09:00') - new Date(new Date(now + 324e5).toISOString().slice(0, 10) + 'T00:00:00+09:00')) / 864e5);
  const when = (s, now) => { if (!s.d) return ''; const n = dday(s.d, now), t = `${+s.d.slice(5, 7)}월 ${+s.d.slice(8)}일`; return n > 0 ? `${t}까지 ${n}일 남았어요.` : n === 0 ? '오늘이에요.' : `${t}이 지났어요. 늦어도 괜찮대요.`; };
  const api = { ITEMS, WHO, SAY, read, query, thing, josa, quiz, when }; if (typeof module === 'object') module.exports = api; else root.HINT = api;
})(this);
