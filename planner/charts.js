/* Charts for the planner. Each function returns an SVG string; numbers come from model.js and climate.js. */
(function () {
  'use strict';
  var SM = window.SM, C = window.CLIMATE, INK = '#0b2a3c', MUTE = '#4a606d', GRID = '#e3e6e4', COL = ['#c9731a', '#00737f'];
  var r1 = function (v) { return Math.round(v * 10) / 10; }, pct = function (v) { return Math.round(v * 100) + '%'; };
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); };
  function T(x, y, s, o) { o = o || {}; return '<text x="' + r1(x) + '" y="' + r1(y) + '"' + (o.a ? ' text-anchor="' + o.a + '"' : '') + (o.c ? ' class="' + o.c + '"' : '') + (o.f ? ' style="fill:' + o.f + '"' : '') + '>' + esc(s) + '</text>'; }
  function L(x1, y1, x2, y2, c, w, dash) { return '<line x1="' + r1(x1) + '" y1="' + r1(y1) + '" x2="' + r1(x2) + '" y2="' + r1(y2) + '" stroke="' + (c || GRID) + '" stroke-width="' + (w || 1) + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + '/>'; }
  function svg(w, h, inner, label) { return '<svg viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + esc(label) + '">' + inner + '</svg>'; }
  function dot(x, y, r, arm, o) { o = o || ''; return arm ? '<rect x="' + r1(x - r * .88) + '" y="' + r1(y - r * .88) + '" width="' + r1(r * 1.76) + '" height="' + r1(r * 1.76) + '" rx="' + r1(r * .25) + '" transform="rotate(45 ' + r1(x) + ' ' + r1(y) + ')" ' + o + '/>' : '<circle cx="' + r1(x) + '" cy="' + r1(y) + '" r="' + r1(r) + '" ' + o + '/>'; }
  function line(f, x0, x1, X, Y, k) { var d = ''; for (var i = 0; i <= (k || 60); i++) { var x = x0 + (x1 - x0) * Math.pow(i / (k || 60), 1.6); d += (i ? 'L' : 'M') + r1(X(x)) + ' ' + r1(Y(f(x))); } return d; }

  /* Survival curves for the two methods, with every published planting as a dot. */
  function survival(d, narrow, at) {
    var ms = d.arms.map(function (k) { return SM.method(d, k); }), W = narrow ? 320 : 580, H = narrow ? 290 : 350, l = 42, r = 12, t = 14, b = 46, tm = 6, i, s = '';
    var X = function (v) { return l + (W - l - r) * v / tm; }, Y = function (v) { return t + (H - t - b) * (1 - v); };
    [0, .25, .5, .75, 1].forEach(function (v) { s += L(l, Y(v), W - r, Y(v)) + T(l - 8, Y(v) + 4, pct(v), { a: 'end' }); });
    for (i = 0; i <= 6; i++) s += T(X(i), H - b + 20, i, { a: 'middle' }); s += T(X(3), H - 6, 'Years after planting', { a: 'middle' }) ;
    var bands = '', lines = '', dots = '';
    ms.forEach(function (m, a) {
      var up = line(function (x) { return SM.curve(m, x, -.6745); }, 0, tm, X, Y), dn = line(function (x) { return SM.curve(m, x, .6745); }, 0, tm, X, Y).slice(1).split('L').reverse().join('L');
      bands += '<path d="' + up + 'L' + dn + 'Z" fill="' + COL[a] + '" fill-opacity=".13"/>'; lines += '<path d="' + line(function (x) { return SM.curve(m, x, 0); }, 0, tm, X, Y) + '" fill="none" stroke="' + COL[a] + '" stroke-width="3" stroke-linecap="round"' + (m.own || !(window.METHOD[d.arms[a]] || { pts: [] }).pts.length ? ' stroke-dasharray="2 8"' : '') + '/>';
      var pts = d.arms[a].slice(0, 4) === 'own-' ? [] : window.METHOD[d.arms[a]].pts;
      pts.forEach(function (p) { var n = p[2], S = window.STUDY[p[3]], R = n ? Math.max(5, Math.min(11, 2.2 + Math.log10(n) * 2.3)) : 5.5; dots += '<g class="pt" tabindex="0" data-tip="' + esc('<b>' + S.c + '</b><br>' + pct(p[1]) + ' alive after ' + (p[0] < .1 ? 'a week' : p[0] < .95 ? Math.round(p[0] * 12) + ' months' : (Math.round(p[0] * 10) / 10) + (Math.round(p[0] * 10) === 10 ? ' year' : ' years')) + (n ? '<br>' + n.toLocaleString('en-US') + ' planted' : '') + '<br>' + S.w) + '" data-s="' + p[3] + '">' + '<circle cx="' + r1(X(Math.min(p[0], tm))) + '" cy="' + r1(Y(p[1])) + '" r="16" fill="transparent"/>' + dot(X(Math.min(p[0], tm)), Y(p[1]), R, a, 'fill="' + COL[a] + '" fill-opacity=".9" stroke="#fff" stroke-width="2"') + '</g>'; });
    });
    var mark = at === undefined ? '' : L(X(at), t, X(at), H - b, INK, 1.5) + '<circle cx="' + r1(X(at)) + '" cy="' + t + '" r="4" fill="' + INK + '"/>';
    return svg(W, H, s + bands + mark + lines + dots, 'Share of plantings alive against years after planting, for both methods, with published plantings as dots');
  }

  /* A hundred planted: how many are left */
  function waffle(share, arm, seed) {
    var s = '', order = [], i, R = new SM.Rng(seed || 5 + arm); for (i = 0; i < 100; i++) order.push(i); for (i = 99; i > 0; i--) { var j = Math.floor(R.u() * (i + 1)), t = order[i]; order[i] = order[j]; order[j] = t; }
    var live = Math.round(share * 100), rank = []; order.forEach(function (c, k) { rank[c] = k; });
    for (i = 0; i < 100; i++) { var x = 10 + (i % 10) * 20, y = 10 + Math.floor(i / 10) * 20, on = rank[i] < live; s += dot(x, y, on ? 7.6 : 3.2, arm, 'fill="' + (on ? COL[arm] : '#c3ccd0') + '" data-r="' + rank[i] + '"'); }
    return '<svg viewBox="0 0 200 200" role="img" aria-label="' + live + ' of 100 alive">' + s + '</svg>';
  }

  /* What happens when: ripe seasons, hurricane seasons, hot months, checks. */
  function timeline(d, names, narrow) {
    var y0 = 2027, y1 = 2031.2, W = narrow ? 340 : 1000, l = narrow ? 8 : 150, r = narrow ? 8 : 20, rowH = narrow ? 44 : 40, t = 34, ck = SM.checks(d), t0 = SM.T0[d.start], bh = narrow ? 14 : 20;
    var X = function (v) { return l + (W - l - r) * (v - y0) / (y1 - y0); }, rows = [], s = '', tags = '', y;
    var ripe = window.RIPE[d.sp], eco = SM.SP[d.sp].eco;
    if (ripe.seed) rows.push([eco === 'coral' ? (d.sp === 'brood' ? 'Larvae' : 'Spawning') : eco === 'seagrass' ? 'Ripe fruit' : 'Propagules', COL[0], ripe.seed]);
    rows.push(['Storm season', '#8296a0', [6, 11]]); if (eco === 'coral') rows.push(['Hottest weeks', '#d4552b', [9.3, 10.6]]);
    var H = t + rows.length * rowH + (narrow ? 84 : 74), yb = t + rows.length * rowH + (narrow ? 36 : 26);
    for (y = 2027; y <= 2031; y++) { s += L(X(y), t - 8, X(y), yb, '#d5dbdc') + T(X(y) + (narrow ? (y === 2031 ? 2 : 4) : 6), 18, narrow && y === 2031 ? '’31' : y, { c: 's' }); }
    rows.forEach(function (q, i) { var yy = t + i * rowH + (narrow ? 20 : 8); tags += T(narrow ? l : 0, narrow ? yy - 5 : yy + 14, q[0], { c: narrow ? 's halo' : 's' }); for (y = 2027; y <= 2030; y++) { var a = y + (q[2][0] - 1) / 12, b = y + q[2][1] / 12; s += '<rect x="' + r1(X(a)) + '" y="' + yy + '" width="' + r1(X(b) - X(a)) + '" height="' + bh + '" rx="' + (narrow ? 4 : 6) + '" fill="' + q[1] + '" fill-opacity=".82"/>'; } });
    if (!narrow) s += T(0, yb + 5, 'Your planting', { c: 's' }); s += L(X(t0), yb, X(t0 + ck[1]), yb, INK, 4);
    s += L(X(t0), t - 4, X(t0), yb, INK, 1.5) + '<circle cx="' + r1(X(t0)) + '" cy="' + yb + '" r="' + (narrow ? 7 : 9) + '" fill="#fff" stroke="' + INK + '" stroke-width="' + (narrow ? 3.4 : 4) + '"/>' + (narrow ? T(X(t0) + (d.start === '2027-09' ? 8 : -7), yb + 24, 'Planted', { c: 's', a: d.start === '2027-09' ? 'end' : 'start' }) : T(X(t0) - (t0 > 2027.5 ? 0 : 6), yb + 30, 'Planted', { c: 's', a: t0 > 2027.5 ? 'middle' : 'start' }));
    ck.forEach(function (c, i) { var x = X(t0 + c), an = i ? 'end' : narrow ? 'start' : 'middle', xx = narrow ? x + (i ? 7 : -7) : x; s += L(x, t - 4, x, yb, INK, 1.5, '4 4') + '<circle cx="' + r1(x) + '" cy="' + yb + '" r="' + (narrow ? 7 : 9) + '" fill="' + INK + '"/>' + T(xx, yb + (narrow ? 24 : 30), i ? 'Last check' : 'First check', { c: 's', a: an }) + T(xx, yb + (narrow ? 41 : 47), Math.round(c * 12) + ' months', { a: an }); });
    return svg(W, H, s + tags, 'Timeline from 2027 to 2031 with ripe seasons, storm seasons, planting and checks');
  }

  /* Every tropical storm and hurricane whose center passed within 100 km, 1951 to 2026 */
  function storms(narrow) {
    var W = narrow ? 340 : 1000, y1 = narrow ? 68 : 56, H = narrow ? 112 : 108, l = narrow ? 6 : 10, r = 10, k = narrow ? .68 : 1, X = function (y) { return l + (W - l - r) * (y - 1950) / 77; }, s = L(l, y1, W - r, y1, '#c9d3d6', 1.5), y;
    var AT = { Abby: ['end', narrow ? 3 : 2, 0], Hattie: ['start', narrow ? -14 : -4, narrow ? 1 : 0], Francelia: ['middle', 0, 0], Fifi: ['middle', 0, narrow ? 1 : 0], Greta: [narrow ? 'start' : 'middle', narrow ? -1 : 0, 0], Iris: ['middle', 0, 0], Nana: ['middle', 0, 0] };
    for (y = narrow ? 1960 : 1955; y <= 2025; y += narrow ? 20 : 10) s += L(X(y), y1 - 4, X(y), y1 + 4, '#8fa3ab', 1.5) + T(X(y), H - 8, y, { a: 'middle' });
    C.storms.forEach(function (q) { var big = q[2] >= 64, x = X(q[0]), g = AT[q[1]], ty = g ? (narrow ? 14 + g[2] * 17 : 22) : 0; if (narrow && big) s += L(x, ty + 5, x, y1 - 10, '#8fa3ab', 1); s += '<g data-tip="' + esc('<b>' + (big ? 'Hurricane ' : 'Tropical Storm ') + q[1] + ', ' + q[0] + '</b><br>Winds of ' + q[2] + ' knots within 100 km') + '"><circle cx="' + r1(x) + '" cy="' + y1 + '" r="' + (narrow ? 12 : 18) + '" fill="transparent"/>' + swirl(x, y1, (big ? 8 + q[2] / 13 : 8) * k, big ? INK : '#7d929c') + '</g>' + (big && g ? T(x + g[1], ty, q[1], { a: g[0], c: 's' }) : ''); });
    return svg(W, H, s, 'Storms within 100 km of the Snake Cayes, 1951 to 2026: ' + C.storms.map(function (q) { return q[1] + ' ' + q[0]; }).join(', '));
  }
  /* Highest heat stress of each year at the Snake Cayes */
  function heat(all, narrow) {
    var W = narrow ? 340 : 1000, H = narrow ? 220 : 270, l = narrow ? 24 : 44, r = narrow ? 9 : 8, t = 12, b = 30, y0 = 1985, n = C.heat.length, bw = (W - l - r) / n, s = '', mx = 19;
    var X = function (y) { return l + (y - y0 + .5) * bw; }, Y = function (v) { return t + (H - t - b) * (1 - v / mx); };
    if (!all) s += '<rect x="' + r1(X(2015) - bw / 2) + '" y="' + t + '" width="' + r1(bw * 12) + '" height="' + (H - b - t) + '" fill="#e9c46a" fill-opacity=".22" rx="6"/>';
    [0, 4, 8, 12, 16].forEach(function (v) { s += L(l, Y(v), W - r, Y(v)) + T(l - (narrow ? 5 : 8), Y(v) + 4, v, { a: 'end' }); });
    C.heat.forEach(function (v, i) { var yr = y0 + i, on = all || i >= n - 12, c = v >= 12 ? '#a32a1c' : v >= 8 ? '#d4552b' : v >= 4 ? '#e39a4c' : '#dcb878', h = Math.max(2, Y(0) - Y(v)), k = Math.min(4, h, bw * .3), w = bw * (narrow ? .78 : .72); s += '<g data-tip="' + esc('<b>' + yr + '</b><br>' + v + ' °C-weeks at the peak') + '"><rect x="' + r1(X(yr) - bw / 2) + '" y="' + t + '" width="' + r1(bw) + '" height="' + r1(H - b - t) + '" fill="transparent"/><path d="M' + r1(X(yr) - w / 2) + ' ' + r1(Y(0)) + 'v' + r1(k - h) + 'q0 ' + r1(-k) + ' ' + r1(k) + ' ' + r1(-k) + 'h' + r1(w - 2 * k) + 'q' + r1(k) + ' 0 ' + r1(k) + ' ' + r1(k) + 'v' + r1(h - k) + 'z" fill="' + c + '" opacity="' + (on ? 1 : .5) + '"/></g>'; });
    for (var y = 1985; y <= 2025; y += narrow ? 10 : 5) s += T(X(y), H - 8, y, { a: 'middle' });
    return svg(W, H, s, 'Yearly peak heat stress at the Snake Cayes, 1985 to 2026, in degree Celsius weeks');
  }
  function swirl(x, y, r, c) { return '<g transform="translate(' + r1(x) + ' ' + r1(y) + ') scale(' + r1(r / 10 * 10) / 10 + ')" fill="none" stroke="' + c + '" stroke-width="2.6" stroke-linecap="round"><circle r="2.8" fill="' + c + '" stroke="none"/><path d="M-6 1C-6 -5 0 -8 7 -7M6 -1C6 5 0 8 -7 7"/></g>'; }

  /* Share of fragments killed at each level of heat, with Belize's recent summers underneath */
  function dose(sp, narrow) {
    var q = SM.SP[sp], W = narrow ? 320 : 560, H = narrow ? 280 : 300, l = 42, r = 12, t = 14, b = 74, mx = 20, s = '', X = function (v) { return l + (W - l - r) * v / mx; }, Y = function (v) { return t + (H - t - b) * (1 - v); };
    [0, .25, .5, .75, 1].forEach(function (v) { s += L(l, Y(v), W - r, Y(v)) + T(l - 8, Y(v) + 4, pct(v), { a: 'end' }); });
    [0, 5, 10, 15, 20].forEach(function (v) { s += T(X(v), H - b + 20, v, { a: 'middle' }); });
    var lo = line(function (v) { return SM.heatLoss(q, v, .84); }, .05, mx, X, Y), hi = line(function (v) { return SM.heatLoss(q, v, 1.33); }, .05, mx, X, Y).slice(1).split('L').reverse().join('L');
    s += '<path d="' + lo + 'L' + hi + 'Z" fill="#d4552b" fill-opacity=".15"/><path d="' + line(function (v) { return SM.heatLoss(q, v, 1); }, .05, mx, X, Y) + '" fill="none" stroke="#d4552b" stroke-width="3"/>';
    C.heat.slice(-12).forEach(function (v, i) { s += '<g data-tip="' + esc('<b>' + (2015 + i) + '</b><br>' + v + ' °C-weeks at the Snake Cayes') + '"><rect x="' + r1(X(v) - 8) + '" y="' + (H - 47) + '" width="16" height="24" fill="transparent"/>' + L(X(v), H - 44, X(v), H - 27, '#a32a1c', 3) + '</g>'; });
    return svg(W, H, s + T(l, H - 8, narrow ? 'Red marks: the last 12 summers, °C-weeks' : 'Red marks: the last 12 summers at the Snake Cayes, in °C-weeks'), 'Share of corals killed against heat stress');
  }

  /* ---------- the planting plan ---------- */
  function plan(d, v, eco, o) {
    o = o || {}; var cw = 250 / SM.NC, ch = 200 / SM.NR, s = '<svg width="250" height="200" viewBox="0 0 250 200">' + window.ART.texture(eco, o.seed || 3) + '</svg>', i, tile = {}, rg = new SM.Rng(11 + (o.seed || 0)), P = '', B = '';
    v.cells.forEach(function (c, k) { var x = (k % SM.NC) * cw, y = Math.floor(k / SM.NC) * ch; if (!c.tr) return; if (c.tile >= 0) { var q = tile[c.tile] = tile[c.tile] || [x, y, x + cw, y + ch]; q[0] = Math.min(q[0], x); q[1] = Math.min(q[1], y); q[2] = Math.max(q[2], x + cw); q[3] = Math.max(q[3], y + ch); }
      var g = d.arr === 'blocks' ? 2.2 : 0, X = x + g, Yy = y + g, w = cw - 2 * g, h = ch - 2 * g, rx = d.arr === 'blocks' ? 3 : 0;
      if (c.tr === 'm') P += '<path d="M' + r1(X) + ' ' + r1(Yy) + 'h' + r1(w) + 'L' + r1(X) + ' ' + r1(Yy + h) + 'z" fill="#fbdcb8"/><path d="M' + r1(X + w) + ' ' + r1(Yy) + 'v' + r1(h) + 'h' + r1(-w) + 'z" fill="#bfe0e3"/>';
      else if (c.tr === 'c') P += '<rect x="' + r1(X + .7) + '" y="' + r1(Yy + .7) + '" width="' + r1(w - 1.4) + '" height="' + r1(h - 1.4) + '" rx="' + rx + '" fill="#fff" fill-opacity=".45" stroke="' + INK + '" stroke-opacity=".5" stroke-width="1.1" stroke-dasharray="3 3"/>';
      else P += '<rect x="' + r1(X) + '" y="' + r1(Yy) + '" width="' + r1(w + (rx ? 0 : .3)) + '" height="' + r1(h + (rx ? 0 : .3)) + '" rx="' + rx + '" fill="' + (c.tr === 'a' ? '#fbdcb8' : '#bfe0e3') + '"/>';
      var n = c.u.length, col = Math.ceil(Math.sqrt(n * w / h)) || 1, row = Math.ceil(n / col); c.u.forEach(function (u, j) { var px = X + (j % col + .5 + (rg.u() - .5) * .4) * w / col, py = Yy + (Math.floor(j / col) + .5 + (rg.u() - .5) * .4) * h / row, live = o.check === undefined || u[1] > o.check; B += dot(px, py, live ? Math.min(3.1, 13 / Math.sqrt(n + 2) + .6) : 1.1, u[0], 'fill="' + (live ? COL[u[0]] : '#7b8a90') + '"' + (live ? '' : ' fill-opacity=".75"')); }); });
    var fr = ''; for (i in tile) { var q = tile[i]; fr += '<rect x="' + r1(q[0] + (d.arr === 'blocks' ? .6 : 1.4)) + '" y="' + r1(q[1] + (d.arr === 'blocks' ? .6 : 1.4)) + '" width="' + r1(q[2] - q[0] - (d.arr === 'blocks' ? 1.2 : 2.8)) + '" height="' + r1(q[3] - q[1] - (d.arr === 'blocks' ? 1.2 : 2.8)) + '" rx="4" fill="none" stroke="' + INK + '" stroke-width="' + (d.arr === 'blocks' ? 1 : 1.6) + '" stroke-opacity="' + (d.arr === 'blocks' ? .55 : .8) + '"/>'; }
    var bar = o.mini ? '' : '<g transform="translate(6 206)"><path d="M0 0v5h50v-5" fill="none" stroke="' + INK + '" stroke-width="1.3"/><text x="56" y="7" style="font:500 8.5px Inter;fill:' + MUTE + '">5 m</text></g>';
    return '<svg viewBox="0 0 250 ' + (o.mini ? 200 : 216) + '" role="img" aria-label="' + esc(o.label || 'Planting plan') + '">' + s + P + fr + B + bar + '</svg>';
  }
  function thumb(k) {
    var s = '<rect width="150" height="100" fill="#eadfc6"/>', A = '#f0b878', B = '#7fc0c6', i, j;
    if (k === 'pair') s += '<rect x="6" y="6" width="66" height="88" rx="5" fill="' + A + '"/><rect x="78" y="6" width="66" height="88" rx="5" fill="' + B + '"/>';
    if (k === 'areas') [[0, 0, A], [1, 0, B], [0, 1, B], [1, 1, A], [0, 2, A], [1, 2, B]].forEach(function (q) { s += '<rect x="' + (6 + q[0] * 72) + '" y="' + (6 + q[1] * 30) + '" width="66" height="26" rx="4" fill="' + q[2] + '"/>'; });
    if (k === 'blocks') for (i = 0; i < 4; i++) for (j = 0; j < 3; j++) { var x = 6 + i * 35.6, y = 6 + j * 30.5, f = (i * 3 + j * 5) % 2; s += '<rect x="' + r1(x - 1) + '" y="' + (y - 1) + '" width="33" height="28" rx="4" fill="#fff" fill-opacity=".6"/><rect x="' + r1(x + 1.4) + '" y="' + (y + 1.6) + '" width="13.4" height="22.6" rx="2.5" fill="' + (f ? A : B) + '"/><rect x="' + r1(x + 16.4) + '" y="' + (y + 1.6) + '" width="13.4" height="22.6" rx="2.5" fill="' + (f ? B : A) + '"/>'; }
    return '<svg viewBox="0 0 150 100" aria-hidden="true">' + s + '</svg>';
  }

  /* ---------- results ---------- */
  /* fan: for each method, survival through time in the simulated seasons. f[arm] = [[t, p10, p25, p50, p75, p90], ...] */
  function fan(f, checks, narrow) {
    var W = narrow ? 320 : 540, H = narrow ? 290 : 340, l = 42, r = 12, t = 26, b = 46, tm = checks[1], s = '', X = function (v) { return l + (W - l - r) * v / tm; }, Y = function (v) { return t + (H - t - b) * (1 - v); };
    [0, .25, .5, .75, 1].forEach(function (v) { s += L(l, Y(v), W - r, Y(v)) + T(l - 8, Y(v) + 4, pct(v), { a: 'end' }); });
    for (var i = 0; i <= Math.floor(tm + .05); i++) s += T(X(i), H - b + 20, i, { a: 'middle' }); s += T(X(tm / 2), H - 6, 'Years after planting', { a: 'middle' });
    checks.forEach(function (c, i) { s += L(X(c), t - 6, X(c), H - b, '#5d717c', 1.5, '6 4') + T(i ? X(c) + 4 : X(c), 13, i ? 'Last check' : 'First check', { a: i ? 'end' : 'middle', c: 's' }); });
    var P = function (a, j) { return f[a].map(function (q) { return r1(X(q[0])) + ' ' + r1(Y(q[j])); }); };
    [0, 1].forEach(function (a) { s += '<path d="M' + P(a, 5).join('L') + 'L' + P(a, 1).reverse().join('L') + 'Z" fill="' + COL[a] + '" fill-opacity=".1"/><path d="M' + P(a, 4).join('L') + 'L' + P(a, 2).reverse().join('L') + 'Z" fill="' + COL[a] + '" fill-opacity=".17"/>'; });
    [0, 1].forEach(function (a) { s += '<path d="M' + P(a, 3).join('L') + '" fill="none" stroke="' + COL[a] + '" stroke-width="3" stroke-linejoin="round"/>'; });
    return svg(W, H, s, 'Share alive through time in the simulated seasons, for both methods');
  }
  /* one row: where most seasons end up */
  function strip(q, arm, narrow) {
    var W = narrow ? 300 : 520, w = W - 16, X = function (v) { return 8 + w * v; };
    var s = '<rect x="8" y="14" width="' + w + '" height="14" rx="7" fill="#eef1f0"/><rect x="' + r1(X(q[0])) + '" y="14" width="' + r1(Math.max(6, X(q[4]) - X(q[0]))) + '" height="14" rx="7" fill="' + COL[arm] + '" fill-opacity=".3"/><rect x="' + r1(X(q[1])) + '" y="14" width="' + r1(Math.max(6, X(q[3]) - X(q[1]))) + '" height="14" rx="7" fill="' + COL[arm] + '" fill-opacity=".55"/>' + dot(X(q[2]), 21, 11, arm, 'fill="' + COL[arm] + '" stroke="#fff" stroke-width="3"');
    [0, .25, .5, .75, 1].forEach(function (v) { s += T(X(v), 50, pct(v), { a: v === 0 ? 'start' : v === 1 ? 'end' : 'middle' }); });
    return svg(W, 54, s, 'Most seasons end between ' + pct(q[0]) + ' and ' + pct(q[4]));
  }
  window.CHART = { survival: survival, waffle: waffle, timeline: timeline, storms: storms, heat: heat, dose: dose, plan: plan, thumb: thumb, fan: fan, strip: strip, dot: dot, COL: COL, esc: esc, pct: pct };
})();
