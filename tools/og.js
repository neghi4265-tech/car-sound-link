// 공유 이미지 만들기: node tools/og.js (playwright 필요)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const { SOUNDS } = require('../lib/content'), { wave } = require('../lib/pages');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } }), dir = path.join(__dirname, '../public/og'); fs.mkdirSync(dir, { recursive: true });
  for (const [k, big, sub] of [['home', '이 소리 나요', '차에서 나는 소리를 정비소에 들려주는 링크'], ...Object.entries(SOUNDS).map(([k, s]) => [k, s.word, '차에서 이 소리가 나요. 눌러서 들어 보세요'])]) {
    await p.setContent(`<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Do+Hyeon&display=block"><style>body{margin:0;background:#17493a;color:#fff;font-family:"Do Hyeon";padding:60px 70px;height:510px;display:flex;flex-direction:column;justify-content:space-between}b{font-weight:400;color:#ffd43b;font-size:${k === 'home' ? 190 : 250}px;line-height:1}svg{height:110px;width:100%}path{stroke:#ffd43b;stroke-width:1.7}p{font-size:46px;margin:0}</style><b>${big}</b>${wave(k === 'home' ? 'ttak' : k)}<p>${sub}</p>`, { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready); console.log(k, await p.evaluate(() => document.fonts.size)); await p.screenshot({ path: path.join(dir, k + '.png') });
  }
  await b.close();
})();
