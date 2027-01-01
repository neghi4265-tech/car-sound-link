// 소리 합성과 흉내 분석. 브라우저와 Node 테스트가 같은 파일을 쓴다.
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make();
  else root.CarSound = make();
})(typeof self !== 'undefined' ? self : this, function () {
  var TAU = Math.PI * 2;
  // f: 중심 음높이(Hz), rate: 1초에 반복되는 횟수(0이면 이어지는 소리), len: 한 번의 길이(초)
  var KINDS = {
    kkiik:    { f: 2300, rate: 1.1, len: 0.62 },
    kkirik:   { f: 1500, rate: 4.5, len: 0.11 },
    ttak:     { f: 1900, rate: 5,   len: 0.03 },
    deureuk:  { f: 620,  rate: 1.3, len: 0.55 },
    ung:      { f: 130,  rate: 0,   len: 0 },
    jjigeu:   { f: 520,  rate: 1.2, len: 0.5 },
    deolkeo:  { f: 260,  rate: 2.2, len: 0.16 },
    swik:     { f: 5200, rate: 0,   len: 0 }
  };
  function noise(seed) {
    var s = seed >>> 0 || 1;
    return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 2147483648 - 1; };
  }
  function bandpass(sr) {
    var x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    return function (x, f, q) {
      var w = TAU * Math.min(f, sr * 0.45) / sr, al = Math.sin(w) / (2 * q), a0 = 1 + al;
      var y = (al * x - al * x2 + 2 * Math.cos(w) * y1 - (1 - al) * y2) / a0;
      x2 = x1; x1 = x; y2 = y1; y1 = y; return y;
    };
  }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  // o.pitch, o.speed, o.rough: 0~100 (가운데 50). o.up: 달릴수록 빨라지는 소리
  function synth(kind, o, sr, seconds) {
    var k = KINDS[kind]; o = o || {}; sr = sr || 44100; seconds = seconds || 3;
    var p = Math.pow(2, (clamp(o.pitch == null ? 50 : +o.pitch, 0, 100) - 50) / 50);
    var v = Math.pow(2, (clamp(o.speed == null ? 50 : +o.speed, 0, 100) - 50) / 40);
    var g = clamp(o.rough == null ? 30 : +o.rough, 0, 100) / 100;
    var n = Math.floor(sr * seconds), out = new Float32Array(n), rnd = noise(7919), bp = bandpass(sr), bp2 = bandpass(sr);
    var beat = 0, ph = 0, idx = 0, peak = 0;
    for (var i = 0; i < n; i++) {
      var ramp = o.up ? 0.6 + 1.3 * (i / n) : 1;
      var r = k.rate * v * ramp;
      if (r) { beat += r / sr; if (beat >= 1) { beat -= 1; idx++; } }
      var t = r ? beat / r : i / sr;                       // 이번 한 번이 시작된 뒤 지난 시간
      var L = r ? Math.min(k.len, 0.85 / r) : 1, u = t / L, w = rnd(), x = 0, f = k.f * p;
      if (kind === 'kkiik') {
        f *= 1 + 0.05 * Math.sin(Math.PI * u) + 0.012 * Math.sin(TAU * 31 * t) + g * 0.05 * w; ph += f / sr;
        x = u < 1 ? (Math.sin(TAU * ph) + 0.45 * Math.sin(2 * TAU * ph) + 0.2 * Math.sin(3 * TAU * ph) + g * 0.5 * w) * Math.min(1, u * 12, (1 - u) * 6) : 0;
      } else if (kind === 'kkirik') {
        f *= 1 + 0.5 * u; ph += f / sr;
        x = u < 1 ? (Math.sin(TAU * ph) + 0.5 * Math.sin(2.01 * TAU * ph) + g * 0.8 * w) * Math.sin(Math.PI * u) : 0;
      } else if (kind === 'ttak') {
        x = bp(t < 0.004 ? w * 8 : 0, f, 5 - 3.5 * g) * 3 + (t < 0.05 ? g * 0.5 * w * Math.exp(-t * 120) : 0);
      } else if (kind === 'deureuk') {
        var chop = Math.pow(0.5 + 0.5 * Math.sin(TAU * 27 * v * t), 2);
        x = u < 1 ? (bp(w, f, 1.1) * 2.2 + g * 0.6 * bp2(w, f * 3.2, 1.5)) * (0.15 + chop) * Math.min(1, u * 15, (1 - u) * 8) : 0;
      } else if (kind === 'ung') {
        ph += f * ramp / sr;
        x = (Math.sin(TAU * ph) + 0.8 * Math.sin(2 * TAU * ph) + 0.55 * Math.sin(3 * TAU * ph) + 0.3 * Math.sin(5 * TAU * ph) + g * 0.9 * bp(w, f * 3, 0.9))
          * (0.62 + 0.38 * Math.sin(TAU * 1.7 * v * (i / sr)));
      } else if (kind === 'jjigeu') {
        var bend = u < 0.45 ? 1 + 1.1 * u : 1.5 - 0.9 * (u - 0.45); f *= bend * (1 + 0.1 * g * w); ph += f / sr;
        var saw = 2 * (ph % 1) - 1, grain = 0.35 + 0.65 * Math.abs(Math.sin(TAU * 21 * t));
        x = u < 1 ? bp(saw + g * w, f * 2, 1.6) * 1.8 * grain * (u > 0.4 && u < 0.5 ? 0.15 : 1) * Math.min(1, u * 14, (1 - u) * 6) : 0;
      } else if (kind === 'deolkeo') {
        var hit2 = t > 0.09 ? t - 0.09 : -1;
        x = Math.sin(TAU * f * t) * Math.exp(-t * 26) + 0.5 * Math.sin(TAU * f * 2.7 * t) * Math.exp(-t * 40)
          + (hit2 >= 0 ? 0.6 * Math.sin(TAU * f * 1.3 * hit2) * Math.exp(-hit2 * 30) : 0) + g * 0.8 * bp(w, f * 5, 1) * Math.exp(-t * 45);
      } else {
        x = bp(w, f, 1.3 - g * 0.8) * (0.85 + 0.15 * Math.sin(TAU * 2.3 * v * (i / sr)));
      }
      out[i] = x; x = Math.abs(x); if (x > peak) peak = x;
    }
    var fade = Math.floor(sr * 0.012);
    for (i = 0; i < n; i++) out[i] *= 0.85 / (peak || 1) * Math.min(1, i / fade, (n - 1 - i) / fade);
    return out;
  }
  // 화면에 그리는 선. 구간마다 가장 큰 값을 쓴다.
  function outline(data, bars) {
    var a = [], step = Math.floor(data.length / bars);
    for (var b = 0; b < bars; b++) { var m = 0; for (var i = b * step; i < (b + 1) * step; i++) m = Math.max(m, Math.abs(data[i])); a.push(m); }
    return a;
  }
  // 소리의 특징: 밝기(영교차), 음이 또렷한 정도, 1초에 친 횟수, 소리가 난 비율
  function features(d, sr) {
    var hop = Math.floor(sr * 0.01), env = [], max = 0, i, j;
    for (i = 0; i + hop <= d.length; i += hop) { var s = 0; for (j = 0; j < hop; j++) s += d[i + j] * d[i + j]; s = Math.sqrt(s / hop); env.push(s); if (s > max) max = s; }
    if (max < 0.004) return null;
    var on = 0, hits = 0, low = true, cross = 0, loud = 0, buf = [];
    for (i = 0; i < env.length; i++) {
      if (env[i] > max * 0.25) {
        on++;
        for (j = i * hop + 1; j < (i + 1) * hop; j++) { loud++; if ((d[j] >= 0) !== (d[j - 1] >= 0)) cross++; }
        if (low) { hits++; low = false; }
        if (env[i] > max * 0.4 && buf.length < sr * 0.4) for (j = i * hop; j < (i + 1) * hop; j++) buf.push(d[j]);
      } else if (env[i] < max * 0.14) low = true;
    }
    var bright = cross / 2 / (loud / sr), tone = 0, N = Math.min(1600, buf.length >> 1);
    for (var lag = Math.floor(sr / 4200); lag < Math.min(sr / 75, buf.length - N); lag++) {
      var ab = 0, aa = 0, bb = 0;
      for (i = 0; i < N; i += 2) { ab += buf[i] * buf[i + lag]; aa += buf[i] * buf[i]; bb += buf[i + lag] * buf[i + lag]; }
      tone = Math.max(tone, ab / (Math.sqrt(aa * bb) || 1));
    }
    return { bright: Math.max(40, bright), tone: tone, rate: hits / (d.length / sr), fill: on / env.length };
  }
  function distance(a, b) {
    var x = Math.log(a.bright / b.bright) / Math.LN2, r = Math.log((a.rate + 0.5) / (b.rate + 0.5)) / Math.LN2;
    return x * x * 1.1 + r * r * 0.9 + Math.pow((a.fill - b.fill) * 2.6, 2) + Math.pow((a.tone - b.tone) * 1.6, 2);
  }
  // 흉내와 가장 가까운 합성 소리를 찾는다.
  function match(d, sr) {
    var f = features(d, sr); if (!f) return null;
    var best = null;
    Object.keys(KINDS).forEach(function (kind) {
      [15, 50, 85].forEach(function (pitch) { [15, 50, 85].forEach(function (speed) {
        var g = features(synth(kind, { pitch: pitch, speed: speed, rough: 30 }, 16000, 2), 16000);
        var q = distance(f, g); if (!best || q < best.score) best = { kind: kind, pitch: pitch, speed: speed, score: q };
      }); });
    });
    return best;
  }
  return { KINDS: KINDS, synth: synth, outline: outline, features: features, match: match };
});
