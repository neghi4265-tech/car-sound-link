// 보내기: 공유 창이 있으면 열고, 없으면 복사한다
window.SEND = async (say, text, link, demo) => {
  if (demo) { say('미리보기라 링크는 아직 안 나가요.'); return true; }
  if (navigator.share) { try { await navigator.share({ text, url: link }); return true; } catch (e) { if (e.name === 'AbortError') return false; } }
  try { await navigator.clipboard.writeText(text + '\n' + link); say('복사했어요. 카톡에 붙여 넣으세요.'); } catch { say(link); }
  return true;
};
