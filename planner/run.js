/* The deep: 4,000 simulated runs as 4,000 lights. They arrive as they are worked out, circle like a bait ball,
   then sink to where their result belongs. Every light is one run of the model; tapping one shows what happened in it. */
(function () {
  'use strict';
  var SM = window.SM, N = 4000, cv, cx, W = 0, H = 0, D = 1, el, w, id = 0, data = null, ctx = null, d = null, eco = '';
  var X = new Float32Array(N * 2), Y = new Float32Array(N * 2), FX = new Float32Array(N * 2), FY = new Float32Array(N * 2), TX = new Float32Array(N * 2), TY = new Float32Array(N * 2), DL = new Float32Array(N * 2), CI = new Uint8Array(N * 2), CF = new Uint8Array(N * 2), ORB = [], born = new Float64Array(N);
  var PAL = ['#8ff0c0', '#4f7f9a', '#f0604d', '#f2a24a', '#38bccb', '#d6f0ea'], mode = 'idle', view = 'verdict', q = 0, t0 = 0, raf = 0, size = 3, pick = -1, inView = true, on = {}, names = ['', ''], sides = ['', ''], hud = {}, shown = 0, labels = [], motes = [];
  var calm = function () { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; };
  var ease = function (k) { return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
  (function () { var r = new SM.Rng(42); for (var i = 0; i < N; i++) { var R = Math.pow(r.u(), .55); ORB.push([R, r.u() * 6.2832, .55 + .75 * (1 - R) + r.u() * .15, (r.u() - .5) * (1 - R * .55), r.u()]); } for (i = 0; i < 70; i++) motes.push([r.u(), r.u(), .4 + r.u() * 1.5, .15 + r.u() * .5, r.u() * 6]); })();

  function fit() { if (!cv) return; var b = cv.getBoundingClientRect(); if (!b.width) return; D = Math.min(2, devicePixelRatio || 1); W = b.width; H = b.height; cv.width = Math.round(W * D); cv.height = Math.round(H * D); if (mode === 'still') { place(); X.set(TX); Y.set(TY); CI.set(CF); } paint(performance.now()); }
  function mount(stage, handlers) { el = stage; on = handlers; cv = stage.querySelector('canvas'); cx = cv.getContext('2d'); fit();
    addEventListener('resize', fit); if ('ResizeObserver' in window) new ResizeObserver(function () { var b = cv.getBoundingClientRect(); if (b.width && (Math.abs(b.width - W) > .5 || Math.abs(b.height - H) > .5)) fit(); }).observe(stage); /* the picture is redrawn, never stretched */
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { inView = e[e.length - 1].isIntersecting; if (inView) kick(); }).observe(stage);
    cv.addEventListener('pointermove', function (e) { if (mode !== 'still' || e.pointerType === 'touch') return; var i = near(e, 12); if (i !== pick && !on.pinned()) { pick = i; paint(0); } cv.style.cursor = i < 0 ? 'default' : 'pointer'; });
    cv.addEventListener('click', function (e) { if (mode !== 'still') return; var i = near(e, 24); pick = i; paint(0); if (i >= 0) on.story(i < N ? i : i - N, X[i], Y[i], q); else on.story(-1); });
    kick(); }
  function near(e, max) { var b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, best = max * max, hit = -1, m = view === 'verdict' ? N : N * 2; for (var i = 0; i < m; i++) { var a = X[i] - x, c = Y[i] - y, s = a * a + c * c; if (s < best) { best = s; hit = i; } } return hit; }
  function kick() { if (!raf) raf = requestAnimationFrame(loop); }
  function loop(t) { raf = 0; if (cv && step(t)) { if (inView) paint(t); kick(); } } /* a run finishes even if the reader scrolls on */

  function start(design, e, nm, tags) { d = design; eco = e; names = nm; sides = tags || ['More ' + nm[0] + ' alive', 'More ' + nm[1] + ' alive']; ctx = SM.prep(d); if (w) w.postMessage({ k: 'stop', id: id }); id++; data = { y: new Float32Array(N * 4), cls: new Uint8Array(N * 2), wx: new Float32Array(N * 4), n: 0, whole: false, extra: null, fan: null, world: 0, alt: ctx.par ? { y: new Float32Array(N * 4), cls: new Uint8Array(N * 2), none: null, fan: null, calm: null } : null }; shown = 0; pick = -1; view = 'verdict'; q = 0;
    if (!w) { w = new Worker('worker.js?v=20261224i'); w.onmessage = got; } w.postMessage({ k: 'run', id: id, d: d, n: N }); mode = 'swim'; t0 = performance.now(); hud = { n: 0, at: -1e9, text: '' }; for (var i = 0; i < N; i++) born[i] = 0; kick(); }
  function got(e) { var m = e.data; if (m.id !== id) return; if (m.k === 'part') { data.y.set(m.y, m.from * 4); data.cls.set(m.cls, m.from * 2); data.wx.set(m.wx, m.from * 4); if (m.y2) { data.alt.y.set(m.y2, m.from * 4); data.alt.cls.set(m.cls2, m.from * 2); } data.n = m.from + m.y.length / 4; } else if (m.k === 'done') { data.whole = true; data.extra = m.extra; data.none = m.none; if (m.more) { data.more = m.more; data.none = m.more[data.world].none; data.alt.none = m.more[1 - data.world].none; data.near = ![data.y, data.alt.y].some(function (y) { for (var j = 0; j < N * 4; j += 4) if (Math.abs(y[j] - y[j + 2]) > .52 || Math.abs(y[j + 1] - y[j + 3]) > .52) return true; return false; }); /* close results get a wider scale */ } } else if (m.k === 'fan') { var W2 = m.f2 && data.world; data.fan = W2 ? m.f2 : m.f; data.calm = W2 ? m.calm2 : m.calm; if (m.f2) { data.alt.fan = W2 ? m.f : m.f2; data.alt.calm = W2 ? m.calm : m.calm2; } data.area = m.area; data.breed = m.breed; if (on.fan) on.fan(m.f); } else if (m.k === 'assume' && on.assume) on.assume(m.i, m.lo, m.hi); else if (m.k === 'life' && m.req === req && on.life) on.life(m.f); else if (m.k === 'hold' && m.req === req && on.hold) on.hold(m.v); else if (m.k === 'alt' && on.alt) on.alt(m.i, m.r); else if (m.k === 'gap' && on.gap) on.gap(m.g); else if (m.k === 'naive' && on.naive) on.naive(m.v); }
  /* the same runs in the other world: with or without an effect of mixing. The lights move to where they then belong */
  function world(k) { if (!data || !data.alt || !data.whole || data.world === k) return; ['y', 'cls', 'none', 'fan', 'calm'].forEach(function (p) { var z = data[p]; data[p] = data.alt[p]; data.alt[p] = z; }); data.world = k; pick = -1; go(performance.now(), false); }
  var req = 0;
  function assume(list, n) { w.postMessage({ k: 'assume', id: id, list: list, n: n }); }
  function life(o, n) { req++; w.postMessage({ k: 'life', id: id, req: req, d: d, o: o, n: n }); }
  function alts(list, n, check, hi, p) { w.postMessage({ k: 'alts', id: id, d: d, list: list, n: n, q: check, hi: hi, p: p }); }

  function tale(i) { var v = SM.events(ctx, SM.luck(ctx, i), 1), s = []; if (eco === 'coral' && v.heat.length) s.push('Summers like ' + v.heat.map(function (h) { return h[1]; }).filter(function (y, k, a) { return a.indexOf(y) === k; }).join(', ').replace(/, (\d+)$/, ' and $1')); v.storms.forEach(function (h) { s.push('winds of ' + h[3] + ' knots in ' + h[0] + ', as in ' + h[1] + ' (' + h[2] + ')'); }); return 'Run ' + (i + 1).toLocaleString('en-US') + ': ' + (s.length ? low(s.join(', ')) + '.' : 'no storm winds at the Cayes.'); }
  function low(t) { return t.charAt(0).toLowerCase() + t.slice(1); }
  function step(t) {
    var i, R = Math.min(W * .4, H * .5), cy = H * .645, cX = W / 2;
    if (mode === 'idle') return inView && !calm();
    if (mode === 'swim') {
      var el2 = t - t0, need = calm() ? 0 : 3400, want = need ? Math.min(N, Math.floor(N * Math.pow(Math.min(1, el2 / need), 1.35))) : N; want = Math.min(want, data.n);
      for (i = shown; i < want; i++) born[i] = t; shown = want;
      if (t - hud.at > 620 && shown) { hud.at = t; hud.text = tale(shown - 1); } on.count(shown, hud.text);
      if (calm()) { if (shown === N && data.whole) settle(t); return true; }
      for (i = 0; i < shown; i++) { var o = ORB[i], a = o[1] + (t - t0) / 1000 * o[2] * 1.5, k = Math.min(1, (t - born[i]) / 1100), e = 1 - Math.pow(1 - k, 3), ox = cX + Math.cos(a) * R * (.3 + .7 * o[0]), oy = cy + Math.sin(a) * R * .3 * (.3 + .7 * o[0]) + o[3] * R * .72; X[i] = (cX + (i % 2 ? 24 : -24)) * (1 - e) + ox * e; Y[i] = -8 * (1 - e) + oy * e; CI[i] = k < .75 ? 3 + i % 2 : 5; DL[i] = Math.sin(a); }
      if (shown === N && data.whole && el2 > need + 900) settle(t); return true;
    }
    if (mode === 'sink') { var done = true, dur = first1 ? 1500 : 900; for (i = 0; i < N * 2; i++) { var kk = Math.min(1, Math.max(0, (t - t0 - DL[i]) / dur)); if (kk < 1) done = false; var ee = ease(kk); X[i] = FX[i] + (TX[i] - FX[i]) * ee; Y[i] = FY[i] + (TY[i] - FY[i]) * ee; if (kk > .45) CI[i] = CF[i]; } if (done) { mode = 'still'; X.set(TX); Y.set(TY); CI.set(CF); paint(t); if (on.settled) on.settled(); return false; } return true; }
    return false;
  }
  function settle(t) { on.done(data); go(t, true); }
  var first1 = true; function go(t, first) { first1 = !!first; place(); FX.set(X); FY.set(Y); for (var i = 0; i < N; i++) { if (first) { FX[N + i] = X[i]; FY[N + i] = Y[i]; CI[N + i] = 5; } DL[i] = first ? ORB[i][4] * 900 : ORB[i][4] * 260; DL[N + i] = DL[i]; } if (calm()) { X.set(TX); Y.set(TY); CI.set(CF); mode = 'still'; paint(t); if (on.settled) on.settled(); return; } mode = 'sink'; t0 = t; kick(); }
  function show(v, check) { if (!data || !data.whole) return; if (v) view = v; if (check !== undefined) q = check; pick = -1; go(performance.now(), false); }

  /* where every light belongs in each view */
  function place() {
    var i, small = W < 640, pad = small ? 14 : Math.max(24, (W - 1160) / 2), w0 = W - 2 * pad, base = H - (small && view === 'verdict' ? 84 : view === 'weather' ? 84 : 62), top = small ? 70 : 62; labels = []; if (view === 'weather') { pad += small ? 34 : 46; w0 = W - pad - (small ? 10 : Math.max(24, (W - 1160) / 2)); }
    var stack = function (val, arm, bins, lo, hi, y0, dir, room, color, order) {
      var bw = w0 / bins, B = []; for (i = 0; i < bins; i++) B.push([]); for (i = 0; i < N; i++) { var k = Math.min(bins - 1, Math.max(0, Math.floor((val(i) - lo) / (hi - lo) * bins))); B[k].push(i); }
      var most = Math.max.apply(null, B.map(function (b) { return b.length; })), s = 7; for (; s > 1.2; s -= .1) { var per = Math.max(1, Math.floor((bw - 1.5) / s)); if (Math.ceil(most / per) * s <= room) break; } size = Math.min(size, s); return { B: B, bw: bw, y0: y0, dir: dir, color: color, arm: arm, order: order };
    };
    var put = function (S) { var s = size, per = Math.max(1, Math.floor((S.bw - 1.5) / s)), off = (S.bw - per * s) / 2 + s / 2; S.B.forEach(function (b, k) { if (S.order) b.sort(function (u, v) { return S.order(u) - S.order(v); }); b.forEach(function (i, j) { var z = i + (S.arm ? N : 0); TX[z] = pad + k * S.bw + off + (j % per) * s; TY[z] = S.y0 - S.dir * (s / 2 + Math.floor(j / per) * s); CF[z] = S.color(i); }); }); };
    size = 9;
    if (view === 'verdict') {
      var diff = function (i) { return data.y[i * 4 + q] - data.y[i * 4 + 2 + q]; }, c = function (i) { return [1, 0, 2][data.cls[i * 2 + q]]; }; /* unclear, right, wrong */
      var lim = data.near ? .525 : 1.025, S = stack(diff, 0, data.near ? 21 : 41, -lim, lim, base, 1, base - top, c, function (i) { return [1, 0, 2][data.cls[i * 2 + q]]; }); put(S); for (i = 0; i < N; i++) { TX[N + i] = TX[i]; TY[N + i] = TY[i]; CF[N + i] = CF[i]; }
      var x0 = pad + w0 / 2; labels.push(['line', pad, base + 1, pad + w0, base + 1], ['tick', x0, base]); [-1, -.5, .5, 1].forEach(function (z) { var v = data.near ? z / 2 : z; labels.push(['text', pad + (v + lim) / (2 * lim) * w0, base + 20, String(Math.abs(v * 100)), z === -1 && small ? 'left' : z === 1 && small ? 'right' : 'center']); }); labels.push(['text', x0, base + 20, '0', 'center'], ['bold', pad, base + 44, sides[1], 'left', 4], ['bold', pad + w0, base + 44, sides[0], 'right', 3], ['text', x0, base + (small ? 66 : 44), 'Difference in survival (percentage points)', 'center']);
    } else if (view === 'alive') {
      var mid = top + (base - top) / 2, half = (base - top) / 2 - 16, a = stack(function (i) { return data.y[i * 4 + q]; }, 0, 41, 0, 1.0001, mid - 13, 1, half, function () { return 3; }), b = stack(function (i) { return data.y[i * 4 + 2 + q]; }, 1, 41, 0, 1.0001, mid + 13, -1, half, function () { return 4; }); put(a); put(b);
      [0, .25, .5, .75, 1].forEach(function (v) { labels.push(['text', pad + v * w0, mid + 5, Math.round(v * 100) + '%' + (v === 1 && !small ? ' alive' : ''), v === 0 ? 'left' : v === 1 ? 'right' : 'center']); }); labels.push(['bold', pad, top - 8, cap(names[0]), 'left', 3], ['bold', pad, base + 6, cap(names[1]), 'left', 4]);
    } else {
      var heat = eco === 'coral', cat = heat ? function (i) { var v = data.wx[i * 4 + q]; return v < 4 ? 0 : v < 8 ? 1 : v < 12 ? 2 : v < 16 ? 3 : 4; } : function (i) { var v = data.wx[i * 4 + 2 + q]; return v < 34 ? 0 : v < 64 ? 1 : 2; }, nm = heat ? ['Under 4', '4 to 8', '8 to 12', '12 to 16', '16 and up'] : ['No storm winds', '34 to 63 knots', '64 and up'], K = nm.length, sw = w0 / K, n = [], vals = []; for (i = 0; i < K; i++) { n.push(0); vals.push([[], []]); }
      size = small ? 2.2 : 3; for (i = 0; i < N; i++) { var k2 = cat(i); n[k2]++; for (var m = 0; m < 2; m++) { var v2 = data.y[i * 4 + 2 * m + q], u = ORB[i][4], u2 = (ORB[i][1] / 6.2832 + ORB[i][3] + 1) % 1; vals[k2][m].push(v2); TX[i + m * N] = pad + sw * (k2 + .5) + (m ? 1 : -1) * sw * (.05 + .36 * (.5 * u + .5 * u2)); TY[i + m * N] = base - 6 - v2 * (base - top - 14); CF[i + m * N] = 3 + m; } }
      [0, .5, 1].forEach(function (v) { var yy = base - 6 - v * (base - top - 14); labels.push(['grid', pad, yy, pad + w0, yy], ['text', pad - 8, yy + 5, Math.round(v * 100) + '%', 'right']); }); labels.push(['text', pad - 8, top - 12, 'Share alive', small ? 'left' : 'left']);
      nm.forEach(function (s, k) { var xx = pad + sw * (k + .5); labels.push(['bold', xx, base + 20, s, 'center'], ['text', xx, base + 40, n[k].toLocaleString('en-US') + (small ? '' : ' runs'), 'center']); vals[k].forEach(function (a, m) { if (a.length < 8) return; a.sort(function (u, v) { return u - v; }); var y = base - 6 - a[a.length >> 1] * (base - top - 14); labels.push(['med', xx + (m ? 1 : -1) * sw * .05, y, xx + (m ? 1 : -1) * sw * .42, y, Math.round(a[a.length >> 1] * 100) + '%', m]); }); });
      labels.push(['text', pad + w0 / 2, base + 66, heat ? 'Hottest summer before this survey (°C-weeks)' : small ? 'Strongest wind before this survey (knots)' : 'Strongest storm wind at the Cayes before this survey (knots)', 'center']);
    }
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  function paint(t) {
    if (!cx || !W) return; cx.setTransform(D, 0, 0, D, 0, 0); cx.clearRect(0, 0, W, H); var i, k;
    if (mode === 'idle' || mode === 'swim') { cx.fillStyle = '#cfeee6'; motes.forEach(function (m) { var y = (m[1] + t / 90000 * m[2]) % 1, x = m[0] + Math.sin(t / 4000 + m[4]) * .01; cx.globalAlpha = m[3] * (mode === 'idle' ? .8 : .35); cx.beginPath(); cx.arc(x * W, y * H, m[2], 0, 6.3); cx.fill(); }); cx.globalAlpha = 1; }
    if (mode === 'swim') { cx.globalCompositeOperation = 'lighter'; for (var b = 0; b < 5; b++) { cx.globalAlpha = [.22, .36, .52, .72, .95][b]; var z = 1.3 + b * .5; [3, 4, 5].forEach(function (c) { cx.fillStyle = PAL[c]; cx.beginPath(); for (i = 0; i < shown; i++) { if (CI[i] !== c) continue; k = Math.min(4, Math.floor((DL[i] + 1) * 2.5)); if (k !== b) continue; cx.moveTo(X[i] + z, Y[i]); cx.arc(X[i], Y[i], z, 0, 6.2832); } cx.fill(); }); } cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; return; }
    if (mode === 'sink' || mode === 'still') {
      var m = view === 'verdict' ? N : N * 2, s = Math.max(1.1, size - .7), soft = view === 'weather'; if (mode === 'sink' && view === 'verdict') m = N * 2;
      if (mode === 'still') under(); cx.globalAlpha = soft ? .62 : 1;
      for (var c = 0; c < 6; c++) { cx.fillStyle = PAL[c]; cx.beginPath(); for (i = 0; i < m; i++) if (CI[i] === c) { if (s > 2.6) { cx.moveTo(X[i] + s / 2, Y[i]); cx.arc(X[i], Y[i], s / 2, 0, 6.2832); } else cx.rect(X[i] - s / 2, Y[i] - s / 2, s, s); } cx.fill(); } cx.globalAlpha = 1;
      if (mode === 'still') { over(); if (pick >= 0) { cx.strokeStyle = '#fff'; cx.lineWidth = 2.5; cx.beginPath(); cx.arc(X[pick], Y[pick], Math.max(6, s), 0, 6.3); cx.stroke(); cx.fillStyle = PAL[CI[pick]]; cx.beginPath(); cx.arc(X[pick], Y[pick], Math.max(3.5, s / 2), 0, 6.3); cx.fill(); } }
    }
  }
  function under() { labels.forEach(function (l) { if (l[0] === 'grid' || l[0] === 'line') { cx.strokeStyle = l[0] === 'line' ? 'rgba(255,255,255,.5)' : 'rgba(255,255,255,.14)'; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(l[1], l[2] + .5); cx.lineTo(l[3], l[4] + .5); cx.stroke(); } }); }
  function over() {
    labels.forEach(function (l) {
      if (l[0] === 'text' || l[0] === 'bold') { cx.font = (l[0] === 'bold' ? '600 ' : '500 ') + (W < 640 ? 12.5 : 14) + 'px Inter, sans-serif'; cx.fillStyle = l[0] === 'bold' ? '#ffffff' : '#a9c4cd'; cx.textAlign = l[4]; var x = l[1]; if (l[5]) { var tw = cx.measureText(l[3]).width; cx.fillStyle = PAL[l[5]]; mk(l[4] === 'right' ? x - tw - 12 : x + 6, l[2] - 5, 5.5, l[5] === 4); cx.fillStyle = '#fff'; if (l[4] === 'left') x += 18; } cx.fillText(l[3], x, l[2]); }
      if (l[0] === 'tick') { cx.strokeStyle = 'rgba(255,255,255,.5)'; cx.lineWidth = 1.5; cx.setLineDash([5, 5]); cx.beginPath(); cx.moveTo(l[1], l[2]); cx.lineTo(l[1], 64); cx.stroke(); cx.setLineDash([]); }
      if (l[0] === 'med') { cx.strokeStyle = '#fff'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(l[1], l[2]); cx.lineTo(l[3], l[4]); cx.stroke(); cx.font = '600 ' + (W < 640 ? 12 : 14) + 'px Inter, sans-serif'; cx.textAlign = 'center'; cx.lineWidth = 4; cx.strokeStyle = 'rgba(6,34,51,.9)'; var mx = (l[1] + l[3]) / 2; cx.strokeText(l[5], mx, l[2] - 7); cx.fillStyle = '#fff'; cx.fillText(l[5], mx, l[2] - 7); }
    });
  }
  function mk(x, y, r, dia) { cx.beginPath(); if (dia) { cx.moveTo(x, y - r); cx.lineTo(x + r, y); cx.lineTo(x, y + r); cx.lineTo(x - r, y); } else cx.arc(x, y, r, 0, 6.3); cx.fill(); }
  function reset() { if (w) w.postMessage({ k: 'stop', id: id }); id++; mode = 'idle'; data = null; pick = -1; kick(); }
  window.RUN = { N: N, mount: mount, start: start, show: show, world: world, alts: alts, assume: assume, life: life, reset: reset, fit: fit, unpick: function () { pick = -1; paint(0); }, state: function () { return { mode: mode, view: view, q: q, data: data, ctx: ctx }; } };
})();
