// 답변 원문에서 제품마다 찬성 한마디와 반대 한마디를 고른다.
const { notesFor, sentences, modelName } = require('./genrank');
const BAD = /단점|아쉬[운울워웠]|무거운|무겁(?!지)|비싼|비싸(?!지)|가격대?가 (?:높|있)|(?<![가-힣])고가|부담(?!을? ?(?:없|덜|이 (?:없|적)))|시끄|소음[이은]? ?(?:있|크|큰)|불편|부족|약[하한](?! 불)|약점|번거|어려[워울운]|어렵|호불호|느[리린]|떨어[지진]|짧[은아]|큰 편|까다/;
const SOFT = /부담 ?없|불편 ?없|줄여|줄인|덜어|덜하|적은 편|걱정 없|해결|보완|않아요|않습니다|않은 편|않고|불편함? ?없|최소화|개선|부담(?:을|이|되|된|스)[^.]{0,6}(?:낮|다면|때)|원하면/;
const ASIDE = /^다만|^단[,은]|지원하지 않|고려사항/;
const GOOD = /좋|편[하해한리]|가벼|가볍|추천|강[점한력]|인기|우수|뛰어|만족|적합|맞[아는습]|잘|탁월|무난|넉넉|장점|높은|유명|안정|저렴|가성비/;
// 다른 제품 이름이 나오는 문장은 누구 얘기인지 헷갈려서 버린다.
// 원문에서 한 문장으로 끝나는 짧은 말만 고른다. 뜻이 바뀔 수 있으면 null을 준다.
const END = [[/하지만$|하며$|하고$|합니다$|하다는 (?:장점|평가|평|후기)(?:이|가) (?:있|많)(?:습니다|어요)$/, '해요'], [/가볍(?:고|지만|습니다)$|가벼우며$/, '가벼워요'], [/무겁(?:고|지만|습니다)$|무거우며$/, '무거워요'], [/좋(?:고|지만|으며|습니다)$/, '좋아요'], [/높(?:고|지만|으며|습니다)$/, '높아요'], [/적(?:고|지만|으며|습니다)$/, '적어요'], [/있(?:고|지만|으며|습니다)$/, '있어요'], [/없(?:고|지만|으며|습니다)$/, '없어요'], [/않(?:고|지만|으며|습니다)$/, '않아요'], [/(되|됩니)(?:고|지만|며|다)$|되었습니다$/, '돼요'], [/편이(?:고|지만|며)$|편입니다$/, '편이에요'], [/([가-힣])입니다$/, (m, c) => c + ((c.charCodeAt(0) - 0xac00) % 28 ? '이에요' : '예요')]];
function short(t, name, want, not, others) {
  let s = t.replace(/\s+/g, ' ').replace(/면이 제품/, '면 이 제품').replace(/^특징 ?: ?/, '').replace(/\s*\[\d+\]/g, '').replace(/[*_`]/g, '').replace(/[.\s]+$/, '').replace(/^다만,?\s*/, '').trim();
  if (s.startsWith(name)) { s = s.slice(name.length); if (/^(?:와|과) 같은|^처럼|^보다/.test(s.trim())) s = s.replace(/^[^,]*, /, '') === s ? '' : '\0' + s.replace(/^[^,]*, /, ''); else s = s.replace(/^(?:은|는|이|가)(?= )/, '').trim(); }
  s = s.replace(/^\([^)]*\)(?: ?:|은|는)? ?/, '').replace(/^[가-힣 ]{2,6}: ?/, '').replace(/^[\d,.]+(?:원|kg)으로 /, '');
  const parts = s.replace('\0', '').split(/, /);
  // 앞말이 조건이면(‘좁은 집이라면,’) 떼어 냈을 때 뜻이 달라진다
  for (let i = 0; i < parts.length; i++) {
    if (i && !/(?:고|며|지만|[\dA-Za-z%])$/.test(parts[i - 1])) break;
    let x = parts[i].trim(); if (!want.test(x) || not.test(x) || /^(?:이|그|또|및|와|과) |소개|집계|위해$|두 제품|모두|살펴보세요|정도로 보는|(?:[가-힣]함|[있없좋]음) [가-힣]/.test(x) || others.some(o => x.includes(o))) continue;
    if (!/(?:요|음|함)$/.test(x)) { const e = END.find(([r]) => r.test(x)); if (!e) continue; x = x.replace(e[0], e[1]); }
    x = x.replace('용이해요', '쉬워요'); if (x.length >= 6 && x.length <= 38) return x;
  }
  return null;
}
const NEVER = /(?!)/, CON = new RegExp(BAD.source + '|지원하지 않|없');
function opinions(data) {
  const heads = [...new Set((data.responses || []).flatMap(r => (r.entities || []).map(e => e.name.split(/[ (]/)[0])).filter(x => x.length > 1))];
  const models = new Map((data.models || []).map(m => [m.model_id, m.name])), items = new Map(), said = new Set();
  for (const r of data.responses || []) {
    if (r.status && r.status !== 'ok') continue;
    const by = modelName(models.get(r.model_id) || r.model_id); said.add(by);
    const list = (r.entities || []).filter(e => !e.role || e.role === 'answer'), notes = notesFor(r.response_text, list.map(e => e.name));
    for (const e of list) {
      const it = items.get(e.name) || { name: e.name, slug: e.slug, by: new Set(), pro: null, con: null }; it.by.add(by);
      // ‘약하지만, 차에 쓰기 좋다’처럼 한 문장에 둘 다 있으면 나눠서 본다
      for (const raw of sentences(notes.get(e.name) || []).flatMap(x => BAD.test(x) ? x.split(/(?<=지만),? /) : [x])) {
        const t = raw.replace(e.name + ':', '').replace(/^[\s:,–—-]+/, '').trim(), bare = t.split(e.name).join('').replace(/^[^가-힣A-Za-z0-9]+/, '');
        if (bare.length < 8 || t.length > 120 || /[:：]$|\?$/.test(t)) continue;
        if (!it.con && (ASIDE.test(t) || (BAD.test(bare) && !SOFT.test(bare)))) it.con = { text: t, line: short(t, e.name, CON, NEVER, heads.filter(h => !e.name.includes(h))), by };
        else if (!it.pro && !ASIDE.test(t) && GOOD.test(bare) && !BAD.test(bare)) it.pro = { text: t, line: short(t, e.name, GOOD, BAD, heads.filter(h => !e.name.includes(h))), by };
      }
      items.set(e.name, it);
    }
  }
  return { asked: said.size, items: [...items.values()].map(x => ({ ...x, by: [...x.by] })).sort((a, b) => (!!b.pro + !!b.con) - (!!a.pro + !!a.con) || b.by.length - a.by.length) };
}
module.exports = { opinions };
