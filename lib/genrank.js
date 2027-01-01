// GenRank API v2 읽기. 키는 서버 환경 변수에만 있다.
const BASE = process.env.GENRANK_BASE || 'https://www.genrank.com/api/v2';
const SITE = 'https://www.genrank.com/ko-kr';
const HALF_DAY = 12 * 3600e3, DAY = 86400e3, KST = 9 * 3600e3;
const store = new Map(), busy = new Map();

// 한국 지수는 일요일에 다시 잰다. 일요일 낮 12시(KST)가 지나면 저장해 둔 답을 버리고 새로 묻는다.
function freshUntil(now) {
  const k = new Date(now + KST), noon = Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate(), 12) - KST;
  let next = noon + ((7 - k.getUTCDay()) % 7) * DAY;
  if (next <= now) next += 7 * DAY;
  return Math.min(now + HALF_DAY, next);
}
class GenRankError extends Error { constructor(code, status) { super(code); this.code = code; this.status = status; } }

async function load(path) {
  const old = store.get(path), now = Date.now();
  if (old && old.until > now) return old.body;
  if (busy.has(path)) return busy.get(path);
  const job = (async () => {
    try {
      if (!process.env.GENRANK_API_KEY) throw new GenRankError('NO_KEY', 503);
      const headers = { Authorization: `Bearer ${process.env.GENRANK_API_KEY}` };
      if (old && old.etag) headers['If-None-Match'] = old.etag;
      const res = await fetch(BASE + path, { headers, signal: AbortSignal.timeout(9000) });
      if (res.status === 304 && old) { old.until = freshUntil(now); return old.body; }
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new GenRankError(body.code || 'HTTP_' + res.status, res.status);
      store.set(path, { body, etag: res.headers.get('etag'), until: freshUntil(now) });
      return body;
    } catch (e) {
      if (old) return { ...old.body, stale: true };   // 새로 못 읽으면 지난 답을 쓰고 화면에 알린다
      if (e instanceof GenRankError) throw e;
      throw new GenRankError(e.name === 'TimeoutError' ? 'TIMEOUT' : 'NETWORK', 503);
    } finally { busy.delete(path); }
  })();
  busy.set(path, job);
  return job;
}

const tidy = s => String(s || '').replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/https?:\/\/\S+/g, '').replace(/[*_#`>|]+/g, ' ').replace(/\[\d+\]/g, '').replace(/\p{Extended_Pictographic}/gu, '').replace(/\s+/g, ' ').replace(/ ([:,.)]|[을를은는이가] )/g, '$1').replace(/^(?:[-–•·]|\d+[.)])\s*/, '').trim();
const squash = s => String(s).replace(/\(주\)|㈜|주식회사|\s|[()·.,]/g, '').toLowerCase();

// 답변에서 가게마다 그 대상 이야기만 모은다. 남의 이야기가 섞이는 것보다 빠지는 편이 낫다.
// 한 줄에 가게가 둘 이상 나오면 버리고, 이름만 적힌 줄 뒤에서만 다음 줄을 이어 읽는다.
const GENERAL = /^(기타|참고|그 외|이 외|공통|방문 전|선택 시)|팁|체크|고려|알려\s?주시면|검색 후/;
function notesFor(text, names) {
  const out = new Map(), keys = names.map(n => [n, squash(n)]).filter(k => k[1].length > 1).sort((a, b) => b[1].length - a[1].length);
  let now = null, left = 0;
  for (const raw of String(text || '').split(/\n+/)) {
    const line = tidy(raw); if (!line) continue;
    let rest = squash(line); const here = [];
    for (const [n, k] of keys) if (rest.includes(k)) { here.push(n); rest = rest.split(k).join(''); }
    if (here.length) {
      now = here.length === 1 ? here[0] : null;
      left = rest.length <= 24 ? 3 : 0;
      if (now && rest.length > 6) out.set(now, [...(out.get(now) || []), line]);
    } else if (now && left > 0 && line.length > 12 && !GENERAL.test(line)) { left--; out.set(now, [...(out.get(now) || []), line]); }
    else now = null;
  }
  return out;
}
const sentences = lines => lines.flatMap(l => l.split(/(?<=[.!?。])\s+/)).filter(x => x.length > 8);
const PHONE = /(?<!\d)(0\d{1,2})[-. )]{1,2}(\d{3,4})[-. ](\d{4})(?!\d)/;

// API는 모델 이름을 영어로 준다. 사람이 아는 서비스 이름으로 바꾼다.
const SERVICES = [[/naver.*brief/i, '네이버 AI 브리핑'], [/naver.*tab/i, '네이버 AI탭'], [/google.*overview/i, '구글 AI 개요'], [/gpt/i, 'ChatGPT'], [/claude/i, 'Claude'], [/gemini/i, 'Gemini']];
const modelName = n => (SERVICES.find(x => x[0].test(n)) || [0, n])[1];

function weekLabel(start) {
  const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(start || '');
  return m ? `${m[1]}년 ${+m[2]}월 ${+m[3]}일 측정 주` : '측정 주 정보 없음';
}

module.exports = { load, notesFor, sentences, tidy, squash, modelName, weekLabel, freshUntil, PHONE, SITE, GenRankError, _clear: () => store.clear() };
