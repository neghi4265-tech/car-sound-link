(function () {
  var $ = function (s) { return document.querySelector(s); }, S = window.CarSound, ctx, src, SR = 44100;
  var say = function (t) { var e = $('#said'); if (e) e.textContent = t; };
  function play(kind, o, btn) {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); ctx.resume();
    if (src) { try { src.stop(); } catch (e) {} }
    var d = S.synth(kind, o, SR, 3), b = ctx.createBuffer(1, d.length, SR); b.copyToChannel(d, 0);
    var me = src = ctx.createBufferSource(); me.buffer = b; me.connect(ctx.destination); me.start();
    document.querySelectorAll('.on').forEach(function (e) { e.classList.remove('on'); });
    if (btn) btn.classList.add('on');
    me.onended = function () { if (btn && src === me) btn.classList.remove('on'); };
  }
  function copy(url, done) {
    var full = new URL(url, location.href).href;
    if (!navigator.clipboard) { window.prompt('이 주소를 복사하세요', full); return; }
    navigator.clipboard.writeText(full).then(function () { done(); }, function () { say('복사가 막혀 있어요. 주소: ' + full); });
  }
  var f = $('#maker');
  if (f) {
    var kind = f.dataset.kind, scope = $('#scope'), words = {};
    document.querySelectorAll('.sounds a').forEach(function (a) { words[a.dataset.kind] = a.querySelector('b').textContent; });
    words[kind] = words[kind] || $('#word').textContent;
    var opts = function () { return { pitch: +f.p.value, speed: +f.v.value, rough: +f.g.value, up: f.up.checked }; };
    var draw = function () {
      var c = scope.getContext('2d'), a = S.outline(S.synth(kind, opts(), 11025, 3), 180); c.clearRect(0, 0, 720, 150);
      c.strokeStyle = '#17493a'; c.lineWidth = 2.4; c.beginPath();
      a.forEach(function (v, i) { var h = Math.max(1, v * 70); c.moveTo(i * 4 + 2, 75 - h); c.lineTo(i * 4 + 2, 75 + h); }); c.stroke();
    };
    var query = function () { var q = new URLSearchParams(new FormData(f)); if (!f.car.value.trim()) q.delete('car'); return q.toString(); };
    var choose = function (k, keep) {
      kind = k; f.k.value = k; $('#word').textContent = words[k];
      document.querySelectorAll('.sounds a').forEach(function (a) { a.classList.toggle('sel', a.dataset.kind === k); });
      if (!keep) { f.p.value = 50; f.v.value = 50; f.g.value = 30; f.up.checked = false; }
      draw();
    };
    var WHEN = { kkiik: 'brake', kkirik: 'start', ttak: 'steer', deureuk: 'brake', ung: 'speed', jjigeu: 'bump', deolkeo: 'bump', swik: 'idle' };
    document.querySelectorAll('.sounds a').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); choose(a.dataset.kind); f.w.value = WHEN[a.dataset.kind]; play(kind, opts(), a); }); });
    $('#play').onclick = function () { play(kind, opts(), this); };
    ['p', 'v', 'g', 'up'].forEach(function (n) { f[n].addEventListener('input', draw); f[n].addEventListener('change', function () { play(kind, opts(), $('#play')); }); });
    var KEY = 'sounds', read = function () { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } };
    var keep = function () {
      var q = query(), now = new Date(), l = read().filter(function (x) { return x.q !== q; });
      l.unshift({ q: q, t: (now.getMonth() + 1) + '월 ' + now.getDate() + '일 ' + words[kind] });
      try { localStorage.setItem(KEY, JSON.stringify(l.slice(0, 5))); } catch (e) {}
    };
    var saved = $('#saved'), old = read();
    if (saved && old.length) {
      saved.hidden = false; saved.textContent = '전에 만든 소리 ';
      old.forEach(function (x) { var a = document.createElement('a'); a.href = '/card?' + x.q; a.textContent = x.t; saved.appendChild(a); });
    }
    $('#share').onclick = function () {
      var url = new URL('/card?' + query(), location.href).href, text = f.querySelector('[name=w]:checked').nextSibling.textContent + ' ' + words[kind] + ' 소리가 나요. 눌러서 들어 보세요.';
      keep();
      if (navigator.share) navigator.share({ text: text, url: url }).catch(function () {});
      else copy(url, function () { say('링크를 복사했어요. 정비소 채팅이나 문자에 붙여 넣으세요.'); });
    };
    f.addEventListener('submit', keep);
    $('#find').onclick = function () { var r = $('#region').value; if (!r) { say('지역을 먼저 골라 주세요.'); $('#region').focus(); return; } keep(); location.href = '/r/' + r + '/' + f.w.value + '?' + query(); };
    var mimic = $('#mimic');
    if (mimic) mimic.onclick = function () {
      var heard = $('#heard');
      if (!navigator.mediaDevices || !window.MediaRecorder) { heard.textContent = '이 브라우저에서는 마이크를 못 써요. 위에서 비슷한 소리를 골라 주세요.'; return; }
      navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }).then(function (st) {
        var rec = new MediaRecorder(st), parts = []; mimic.disabled = true; heard.textContent = '듣고 있어요. 지금 따라 해 보세요.';
        rec.ondataavailable = function (e) { parts.push(e.data); };
        rec.onstop = function () {
          st.getTracks().forEach(function (t) { t.stop(); }); heard.textContent = '비슷한 소리를 찾고 있어요.';
          new Blob(parts).arrayBuffer().then(function (b) { return new OfflineAudioContext(1, 16000, 16000).decodeAudioData(b); }).then(function (a) {
            var m = S.match(a.getChannelData(0), 16000); mimic.disabled = false;
            if (!m) { heard.textContent = '소리가 너무 작아요. 휴대폰을 입 가까이 대고 다시 해 보세요.'; return; }
            choose(m.kind); f.p.value = m.pitch; f.v.value = m.speed; f.w.value = WHEN[m.kind]; draw();
            heard.textContent = '‘' + words[m.kind] + '’에 가장 가까워요. 다르면 위에서 직접 골라 주세요.'; play(kind, opts(), $('.sounds .sel'));
          }).catch(function () { mimic.disabled = false; heard.textContent = '녹음을 읽지 못했어요. 위에서 비슷한 소리를 골라 주세요.'; });
        };
        rec.start(); setTimeout(function () { rec.stop(); }, 3000);
      }, function () { heard.textContent = '마이크가 꺼져 있어요. 위에서 비슷한 소리를 골라 주세요.'; });
    };
    choose(kind, true);
  }
  var cp = $('#cardplay');
  if (cp) cp.onclick = function () { play(cp.dataset.k, { pitch: cp.dataset.p, speed: cp.dataset.v, rough: cp.dataset.g, up: cp.dataset.up === '1' }, cp); say('안 들리면 무음 모드와 음량을 확인해 주세요.'); };
  var c = $('#copy'); if (c) c.onclick = function () { copy(c.dataset.url || location.href, function () { c.textContent = '복사했어요'; }); };
  var j = $('#jump'), go = function (r) { location.href = '/r/' + r + '/' + j.dataset.when + (j.dataset.qs ? '?' + j.dataset.qs : ''); };
  if (j) j.onchange = function () { if (j.value) go(j.value); };
  var n = $('#near');
  if (n) n.onclick = function () {
    if (!navigator.geolocation) { say('이 브라우저에서는 위치를 못 써요. 목록에서 골라 주세요.'); return; }
    say('위치를 확인하고 있어요.');
    navigator.geolocation.getCurrentPosition(function (p) {
      var best, R = window.CAR_REGIONS;
      Object.keys(R).forEach(function (k) { var dy = (R[k][1] - p.coords.latitude) * 111, dx = (R[k][2] - p.coords.longitude) * 89, d = Math.sqrt(dx * dx + dy * dy); if (!best || d < best.d) best = { k: k, d: d }; });
      if (best.d > 60) { say('60km 안에 측정한 지역이 없어요. 목록에서 골라 주세요.'); return; }
      if (j) go(best.k); else { $('#region').value = best.k; say(R[best.k][0] + '이 가장 가까워요. 약 ' + Math.round(best.d) + 'km 떨어져 있어요.'); }
    }, function () { say('위치가 꺼져 있어요. 목록에서 골라 주세요.'); }, { timeout: 8000 });
  };
})();
