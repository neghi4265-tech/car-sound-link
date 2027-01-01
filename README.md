# 이 소리 나요

차에서 나는 소리를 정비소에 들려주는 웹앱이에요. 정비소 앞에서 "끼익? 아니, 끼이이익?" 하고 흉내 내던 걸 링크 하나로 바꿨어요.

1. 끼익, 딱딱딱, 웅웅 같은 소리 8개 중 비슷한 것을 누르거나 입으로 흉내 내요.
2. 높이, 빠르기, 거친 정도를 내 차와 비슷하게 맞추고 언제 어디서 나는지 골라요.
3. 링크를 보내면 정비사가 버튼을 눌러 같은 소리를 들어요.
4. 보낼 곳이 없으면 지역을 골라요. AI 6곳의 답변을 읽어서 브레이크나 하체 얘기가 실제로 나온 정비소를 먼저 보여 줘요.

출처 GenRank.com

## 실행

Node.js 20 이상이 필요하고 설치할 패키지는 없어요.

```
GENRANK_API_KEY=grk_... npm start   # http://localhost:3000
npm test
```

Vercel에서는 저장소를 가져온 뒤 환경 변수 `GENRANK_API_KEY`만 넣으면 돼요. 키는 서버에서만 읽고 저장소와 화면에는 나오지 않아요.

## 사용한 GenRank API

| 경로 | 쓰는 곳 |
|---|---|
| `GET /api/v2/questions/services-auto-repair--{지역}/results` | 37개 지역의 정비소 이름, AI별 답변 원문, 측정 주 |
| `GET /api/v2/questions/auto-repair-best-brake-service/results` | 지역 측정이 없을 때 브레이크 소리 |
| `GET /api/v2/questions/auto-repair-shops-trusted-ko/results` | 지역 측정이 없을 때 나머지 소리 |

답은 최대 12시간 저장하고, 측정일인 일요일 낮 12시(한국 시간)가 지나면 다시 읽어요. 바뀌지 않았으면 ETag로 확인만 해요. 새로 읽지 못하면 저장한 답을 쓰고 화면에 알려요.

## 알아 둘 점

- 소리는 녹음 파일이 아니라 브라우저가 계산해서 만들어요(`public/sound.js`). 흉내 낸 녹음은 기기 밖으로 나가지 않아요.
- 고장을 진단하지 않아요. AI가 이름을 댔다는 것도 수리 실력 순서가 아니에요.
- AI 코딩 도구 Claude Code로 기획, 코드, 문구를 만들었어요.

MIT License
