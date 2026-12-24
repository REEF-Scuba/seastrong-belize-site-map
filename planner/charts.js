/* Graphs for the planner. Every function returns an SVG string. Numbers come from model.js, climate.js and the caller.

   Points are measured, lines are modeled, shading is uncertainty.
   Method A (arm 0): amber circles. Method B (arm 1): teal diamonds. Hollow marks: number not reported, or after the project.
   narrow: true on a phone, false elsewhere, or the width of the box in pixels.
   Once a graph is on the page it redraws itself at the true width of its box, so its text stays at 13 px on any screen.
   Text, rings and hover states are styled in charts.css. */
(function () {
  'use strict';
  var root = window, doc = root.document, C = root.CLIMATE || { y0: 1985, heat: [], storms: [], s0: 1951, s1: 2026 };
  var INK = '#0b2a3c', GRID = '#e3e6e4', BASE = '#b9c4c9', DASH = '#5d717c', GREY = '#7d929c', GONE = '#9fb0b7', HOT = '#e9c46a', COL = ['#c9731a', '#00737f', '#3d5663']; /* the third color is for what belongs to neither method */
  var MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  /* ---------- small tools ---------- */
  function ok(v) { return typeof v === 'number' && isFinite(v); }
  function r1(v) { return Math.round(v * 10) / 10; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function pct(v) { return Math.round(v * 100) + '%'; }
  function pc(v) { return v > 0 && v < .005 ? '<1%' : v < 1 && v > .995 ? '>99%' : pct(v); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function cap(s) { s = String(s); return s.charAt(0).toUpperCase() + s.slice(1); }
  function num(v) { return Math.round(v).toLocaleString('en-US'); }
  /* two figures are enough for a modeled amount: 0.35, 1.4, 12, 1,350 */
  function two(v) { var a = Math.abs(v); return a >= 10 ? num(v) : String(+v.toFixed(a >= 1 ? 1 : 2)); }
  function plain(h) { return String(h).replace(/<br\s*\/?>/g, ', ').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&amp;/g, '&'); }
  function tint(c, k) { return '#' + [1, 3, 5].map(function (i) { return ('0' + Math.round(255 - (255 - parseInt(c.substr(i, 2), 16)) * k).toString(16)).slice(-2); }).join(''); }
  /* five steps of one ramp, at the levels NOAA uses: 4, 8, 12 and 16 °C-weeks */
  function heatColor(v) { return v >= 16 ? '#4f0f0c' : v >= 12 ? '#8a2519' : v >= 8 ? '#bf5a3c' : v >= 4 ? '#dda684' : '#e6d8ba'; }
  function month(t) { var y = Math.floor(t + 1e-6); return MONTH[clamp(Math.floor((t - y) * 12 + 1e-6), 0, 11)] + ' ' + y; }

  /* Letter widths of Inter at weights 500 and 600, in thousandths of the type size, from space to tilde.
     With them every label is measured before it is placed. */
  var W5 = '267 304 494 639 646 993 653 313 369 369 521 667 303 462 303 370 646 415 616 627 656 603 630 571 629 630 303 315 667 667 667 527 982 709 657 733 722 603 589 748 745 272 575 688 565 913 756 767 642 769 648 646 653 740 709 1003 701 696 641 369 370 369 477 463 337 568 618 577 618 587 379 620 602 252 252 559 252 888 602 604 618 618 387 539 340 602 575 829 557 575 559 440 346 440 667'.split(' ').map(Number);
  var W6 = '252 321 523 644 650 1004 663 326 373 373 540 673 319 465 319 379 660 423 623 636 666 612 640 576 640 640 319 329 673 673 673 543 999 728 659 737 722 605 588 749 746 277 580 703 565 922 759 769 645 773 652 650 660 736 728 1020 720 713 652 373 379 373 481 469 351 574 624 583 624 591 389 625 612 262 262 569 262 900 612 609 624 624 397 549 353 612 587 839 569 588 566 455 359 455 673'.split(' ').map(Number);
  function tw(s, bold, size) { s = String(s); var t = bold ? W6 : W5, n = 0, i, c; for (i = 0; i < s.length; i++) { c = s.charCodeAt(i); n += c === 8217 ? 290 : c === 176 || c === 178 ? 458 : t[c - 32] || 610; } return n * (size || 13) / 1000; }
  function wrap(s, w, bold) { var out = [], line = ''; String(s).split(' ').forEach(function (p) { var q = line ? line + ' ' + p : p; if (line && tw(q, bold) > w) { out.push(line); line = p; } else line = q; }); out.push(line); return out; }
  /* a long name goes on two lines, broken where the halves are most alike */
  function halve(s, w) { s = String(s); if (tw(s, 1) <= w) return [s]; var p = s.split(' '), best = [s], m = tw(s, 1), i; for (i = 1; i < p.length; i++) { var a = p.slice(0, i).join(' '), b = p.slice(i).join(' '), q = Math.max(tw(a, 1), tw(b, 1)); if (q < m) { m = q; best = [a, b]; } } return best; }

  /* ---------- drawing ---------- */
  function T(x, y, s, o) { o = o || {}; return '<text x="' + r1(x) + '" y="' + r1(y) + '"' + (o.a ? ' text-anchor="' + o.a + '"' : '') + (o.c ? ' class="' + o.c + '"' : '') + '>' + esc(s) + '</text>'; }
  /* upright and level lines are moved by up to half a pixel, so that thin ones stay sharp */
  function L(x1, y1, x2, y2, c, w, dash, more) {
    w = w || 1; var on = function (v) { return w <= 1.5 ? Math.floor(v) + .5 : w <= 2 ? Math.round(v) : v; }; if (x1 === x2) x1 = x2 = on(x1); else if (y1 === y2) y1 = y2 = on(y1);
    return '<line x1="' + r1(x1) + '" y1="' + r1(y1) + '" x2="' + r1(x2) + '" y2="' + r1(y2) + '" stroke="' + (c || GRID) + '" stroke-width="' + w + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + (more ? ' ' + more : '') + '/>';
  }
  function box(x, y, w, h, c, o) { return '<rect x="' + r1(x) + '" y="' + r1(y) + '" width="' + r1(Math.max(0, w)) + '" height="' + r1(Math.max(0, h)) + '" fill="' + c + '"' + (o ? ' ' + o : '') + '/>'; }
  function path(p, c, w, o) { return '<path d="M' + p.map(function (q) { return r1(q[0]) + ' ' + r1(q[1]); }).join('L') + '" fill="none" stroke="' + c + '" stroke-width="' + (w || 3) + '" stroke-linecap="round" stroke-linejoin="round"' + (o ? ' ' + o : '') + '/>'; }
  /* a smooth line through points in order of x. It never swings past a point (monotone cubic) */
  function smooth(p) {
    var n = p.length, d = [], m = [], i, h, s = r1(p[0][0]) + ' ' + r1(p[0][1]); if (n < 3) return p.map(function (q) { return r1(q[0]) + ' ' + r1(q[1]); }).join('L');
    for (i = 0; i < n - 1; i++) d[i] = (p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0] || 1);
    m[0] = d[0]; m[n - 1] = d[n - 2]; for (i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
    for (i = 0; i < n - 1; i++) { h = (p[i + 1][0] - p[i][0]) / 3; s += 'C' + [p[i][0] + h, p[i][1] + m[i] * h, p[i + 1][0] - h, p[i + 1][1] - m[i + 1] * h, p[i + 1][0], p[i + 1][1]].map(function (v) { return Math.round(v * 100) / 100; }).join(' '); }
    return s;
  }
  function shape(p, c, o) { return '<path d="M' + p.map(function (q) { return r1(q[0]) + ' ' + r1(q[1]); }).join('L') + 'Z" fill="' + c + '" fill-opacity="' + o + '"/>'; }
  /* circle for method A, diamond of the same area for method B */
  function dot(x, y, r, arm, o) { o = o || ''; return arm ? '<rect x="' + r1(x - r * .88) + '" y="' + r1(y - r * .88) + '" width="' + r1(r * 1.76) + '" height="' + r1(r * 1.76) + '" rx="' + r1(r * .25) + '" transform="rotate(45 ' + r1(x) + ' ' + r1(y) + ')" ' + o + '/>' : '<circle cx="' + r1(x) + '" cy="' + r1(y) + '" r="' + r1(r) + '" ' + o + '/>'; }
  function mark(x, y, r, arm) { return dot(x, y, r, arm, 'fill="' + COL[arm] + '" stroke="#fff" stroke-width="2"'); }
  /* a bar with a rounded top, square on the baseline */
  function bar(x, y0, w, h, c) { var k = Math.min(4.5, h, w / 2); return '<path class="m" d="M' + r1(x - w / 2) + ' ' + r1(y0) + 'v' + r1(k - h) + 'q0 ' + r1(-k) + ' ' + r1(k) + ' ' + r1(-k) + 'h' + r1(w - 2 * k) + 'q' + r1(k) + ' 0 ' + r1(k) + ' ' + r1(k) + 'v' + r1(h - k) + 'z" fill="' + c + '"/>'; }
  /* a mark with a tooltip; the arrow keys move from one to the next. wide: a bar or a row, lit up as a whole */
  function tip(html, inner, more, wide) { return '<g class="pt' + (wide ? ' area' : '') + '" tabindex="-1" role="img" aria-label="' + esc(plain(html)) + '" data-tip="' + esc(html) + '"' + (more || '') + '>' + inner + '</g>'; }
  /* horizontal grid lines with their labels, zero line a little darker */
  function grid(l, x2, Y, v, say, no) { return v.map(function (q) { return rule(l, r1(Y(q)), x2, r1(Y(q)), q ? GRID : BASE, 1, '', no) + (say(q) === '' ? '' : T(l - 9, Y(q) + 4.5, say(q), { a: 'end' })); }).join(''); }

  /* the box a label fills, and a straight line that leaves such boxes out, so that no line runs through text */
  function area4(x, y, s, bold, a) { var w = tw(s, bold), l = a === 'end' ? x - w : a === 'middle' ? x - w / 2 : x; return [l, y - 10.5, l + w, y + 3.5]; }
  function rule(x1, y1, x2, y2, c, w, dash, no) {
    var v = x1 === x2, at = v ? x1 : y1, a = v ? y1 : x1, b = v ? y2 : x2, s = '';
    var gaps = (no || []).filter(function (q) { return v ? q[0] - 3 < at && q[2] + 3 > at : q[1] < at && q[3] > at; }).map(function (q) { return v ? [q[1] - 2, q[3] + 2] : [q[0] - 4, q[2] + 4]; }).sort(function (m, n) { return m[0] - n[0]; });
    gaps.concat([[b, b]]).forEach(function (q) { var e = Math.min(q[0], b); if (e - a > (gaps.length ? 9 : 0)) s += v ? L(at, a, at, e, c, w, dash) : L(a, at, e, at, c, w, dash); a = Math.max(a, q[1]); }); return s;
  }
  /* slides boxes along one line until none touch and all stay between a and b. q: [{x: center, w: width}], in order */
  function spread(q, gap, a, b) { var i, k, o; for (k = 0; k < 60; k++) { for (i = 0; i < q.length; i++) q[i].x = clamp(q[i].x, a + q[i].w / 2, Math.max(a + q[i].w / 2, b - q[i].w / 2)); for (i = 1; i < q.length; i++) { o = (q[i - 1].w + q[i].w) / 2 + gap - (q[i].x - q[i - 1].x); if (o > .01) { q[i - 1].x -= o / 2; q[i].x += o / 2; } } } return q; }
  function lap(a, b) { return a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3] ? (Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * (Math.min(a[3], b[3]) - Math.max(a[1], b[1])) : 0; }
  /* finds places for several labels at once. q: for each label its possible places, best first, each with the boxes it fills; taken: boxes already in use.
     From several starts each label in turn moves to its best place until none can improve; the arrangement with the least overlap is kept. */
  function settle(q, taken, W) {
    var id = [], N = 0, own = q.map(function (c) { id.push(N); N += c.length; return c.map(function (t, r) { var v = r * .4; t.boxes.forEach(function (b) { if (b[0] < 0 || b[2] > W) v += 1e5; taken.forEach(function (u) { v += 6 * lap(b, u); }); }); return v; }); }), memo = [], best = null, low = 1e12, z = 7, k, w, i, j, r, v, m, at, pick, moved;
    var pair = function (i, r, j, s) { var a = id[i] + r, b = id[j] + s, k = a < b ? a * N + b : b * N + a; if (memo[k] === undefined) { var v = 0; q[i][r].boxes.forEach(function (x) { q[j][s].boxes.forEach(function (y) { v += 6 * lap(x, y); }); }); memo[k] = v; } return memo[k]; };
    for (k = 0; k < 40 && low > .01; k++) {
      at = q.map(function (c) { z = (z * 16807) % 2147483647; return k ? z % c.length : 0; });
      for (w = 0; w < 12; w++) { moved = false; for (i = 0; i < q.length; i++) { m = 1e12; pick = 0; for (r = 0; r < q[i].length; r++) { v = own[i][r]; for (j = 0; j < q.length && v < m; j++) if (j !== i) v += pair(i, r, j, at[j]); if (v < m - 1e-9) { m = v; pick = r; } } if (pick !== at[i]) { at[i] = pick; moved = true; } } if (!moved) break; }
      v = 0; for (i = 0; i < q.length; i++) { v += own[i][at[i]]; for (j = i + 1; j < q.length; j++) v += pair(i, at[i], j, at[j]); } if (v < low) { low = v; best = at.slice(); }
    }
    best = q.map(function (c, i) { return c[best[i]]; }); best.forEach(function (t) { t.boxes.forEach(function (b) { taken.push(b); }); }); return best;
  }
  /* marks too close to be picked apart share one hit area of at least 24 px. x: positions in order; gives [from, to, first, last] */
  function share(x) {
    var g = x.map(function (v, i) { return [v, v, i, i]; }), i, n, m;
    var span = function (i) { return [Math.max(g[i][0] - 14, i ? (g[i - 1][1] + g[i][0]) / 2 : -1e9), Math.min(g[i][1] + 14, i < g.length - 1 ? (g[i][1] + g[i + 1][0]) / 2 : 1e9)]; };
    for (;;) { n = -1; m = 24; g.forEach(function (q, i) { var s = span(i); if (s[1] - s[0] < m - .01) { m = s[1] - s[0]; n = i; } }); if (n < 0 || g.length < 2) break; i = n && (n === g.length - 1 || g[n][0] - g[n - 1][1] < g[n + 1][0] - g[n][1]) ? n - 1 : n; g.splice(i, 2, [g[i][0], g[i + 1][1], g[i][2], g[i + 1][3]]); }
    return g.map(function (q, i) { return span(i).concat(q[2], q[3]); });
  }
  /* points that would hide each other move sideways, at most 12 px. p: [{x, y, r}], largest first */
  function dodge(p) { var done = []; p.forEach(function (q) { var x0 = q.x, best = 0, top = -1; [0, 4, -4, 8, -8, 12, -12].some(function (d) { var m = 1e9; done.forEach(function (z) { m = Math.min(m, Math.hypot(x0 + d - z.x, q.y - z.y) / (q.r + z.r)); }); if (m > top + .02) { top = m; best = d; } return m >= .86; }); q.x = x0 + best; done.push(q); }); return p; }
  /* equal or close values are stacked, so that each mark keeps its place on the scale. up: stacked upward from the line, in the order given */
  function pile(p, h, up) { var done = []; (up ? p : p.slice().sort(function (a, b) { return a.x - b.x; })).forEach(function (q) { var y0 = q.y, k = (up ? [0, -1, -2, -3, -4] : [0, 1, -1, 2, -2, 3, -3]).filter(function (m) { return done.every(function (z) { return Math.hypot(q.x - z.x, y0 + m * h - z.y) >= .84 * (q.r + z.r); }); })[0] || 0; q.y = y0 + k * h; done.push(q); }); return p; }
  /* values and names to the right of the line ends, the first text level with the line end.
     q: [{y, t: [[text, class], ...], arm}]; near the floor the texts stand higher, so that they keep clear of the axis.
     tight: the lines end so close together that a label's place no longer tells whose it is, so each label starts with its marker */
  function ends(q, x, a, b, floor, tight) {
    q = q.filter(function (e) { return e && ok(e.y); }).sort(function (m, n) { return m.y - n.y || m.arm - n.arm; });
    var s = '', p = q.map(function (e) { var h = 16 * e.t.length, up = !tight && floor !== undefined && e.t.length > 1 && e.y - 8 + h > floor + 6; return { x: up ? e.y + 8 - h / 2 : e.y - 8 + h / 2, w: h, e: e, t: e.t }; });
    if (tight && floor !== undefined) b = Math.min(b, floor + 8);
    spread(p, 6, a, b).forEach(function (c) { var top = c.x - c.w / 2; if (tight) s += mark(x + 6.5, top + 8, c.e.arm ? 5.8 : 6.2, c.e.arm); c.t.forEach(function (t, i) { s += T(x + (tight ? 18 : 0), top + 12.5 + 16 * i, t[0], { c: t[1] }); }); });
    return s;
  }
  function near(y, lines) { return y.length === 2 && Math.abs(y[0] - y[1]) < 16 * lines - 4; }
  /* the methods by name in one row above a graph, or one under the other where the names are long: gives [height, drawing] */
  function legend(arms, names, W) {
    var q = arms.filter(function (a) { return names[a]; }), w = q.reduce(function (n, a) { return n + 39 + tw(names[a], 1); }, -18), x = 0, y = 0, s = '';
    q.forEach(function (a, i) { if (i && w > W) { x = 0; y += 21; } s += mark(x + 7.5, y + 9.5, a ? 6 : 6.4, a) + T(x + 21, y + 14, names[a], { c: 's' }); x += 39 + tw(names[a], 1); });
    return [q.length ? y + 27 : 0, s];
  }
  /* marker radius for a number of plants or colonies: 30 is small, 500 middle, 10,000 large */
  function size(n) { return n ? clamp(2.2 + Math.log(n) / Math.LN10 * 2.3, 4.6, 11) : 5; }
  /* a measured point: hollow when the number is not known, with an ink ring when it is from Belize */
  function point(x, y, r, arm, hollow, ring, pale) {
    if (arm === 2) { var c2 = COL[2]; if (pale) return dot(x, y, r, 0, 'class="m" fill="' + (hollow ? '#fff' : tint(c2, .38)) + '" stroke="' + (hollow ? tint(c2, .5) : '#fff') + '" stroke-width="' + (hollow ? 2.4 : 1.8) + '"'); return (ring ? dot(x, y, r + 3.8, 0, 'fill="#fff"') + dot(x, y, r + 2.1, 0, 'fill="' + (hollow ? '#fff' : c2) + '" stroke="' + INK + '" stroke-width="2"') : dot(x, y, r + 2, 0, 'fill="#fff"')) + dot(x, y, r, 0, 'class="m" fill="' + (hollow ? '#fff' : c2) + '" stroke="' + (hollow ? c2 : '#fff') + '" stroke-width="' + (hollow ? 2.4 : 1.6) + '"'); }
    if (pale) return dot(x, y, r, arm, 'class="m" fill="' + (hollow ? '#fff' : tint(COL[arm], .38)) + '" stroke="' + (hollow ? tint(COL[arm], .5) : '#fff') + '" stroke-width="' + (hollow ? 2.4 : 1.8) + '"');
    if (hollow) return (ring ? dot(x, y, r + 4, arm, 'fill="#fff"') + dot(x, y, r + 2.1, arm, 'class="m" fill="#fff" stroke="' + INK + '" stroke-width="2.2"') : dot(x, y, r + 2.2, arm, 'fill="#fff"')) + dot(x, y, r, arm, (ring ? '' : 'class="m" ') + 'fill="#fff" stroke="' + COL[arm] + '" stroke-width="2.4"');
    return (ring ? dot(x, y, r + 3.4, arm, 'fill="#fff"') : '') + dot(x, y, r, arm, 'class="m" fill="' + COL[arm] + '" stroke="' + (ring ? INK : '#fff') + '" stroke-width="' + (ring ? 2.8 : 1.8) + '"');
  }
  /* a round top for the value axis, a little above v, with its step */
  function nice(v, slack) { if (!(v > 0)) return [1, .2]; var e = Math.pow(10, Math.floor(Math.log(v) / Math.LN10 + 1e-9)), i, M = [[1, .2], [1.2, .3], [1.5, .5], [2, .5], [2.5, .5], [3, 1], [4, 1], [5, 1], [6, 2], [8, 2], [10, 2], [12, 3], [15, 5]]; for (i = 0; i < M.length - 1; i++) if (M[i][0] * e >= v * (slack || 1.03) - 1e-9) break; return [M[i][0] * e, M[i][0] * e === 100 ? 25 : M[i][1] * e]; }
  function steps(top, st) { var o = [], i, n = Math.round(top / st); for (i = 0; i <= n; i++) o.push(+(i * st).toPrecision(8)); return o; }

  /* calendar axis: a tick at each new year with the label in the middle of the year, or a label every five or ten years on a long axis */
  function years(X, a, z, y) {
    var s = '', v, k = X(1) - X(0), st = z - a <= 9 || z - a <= 12 && k > 30 ? 1 : k * 5 > 46 ? 5 : 10;
    if (st > 1) { for (v = Math.ceil(a / st) * st; v <= z; v += st) s += L(X(v), y, X(v), y + 6, BASE) + T(X(v), y + 23, v, { a: 'middle' }); return s; }
    var full = k > tw('2028') + 6; /* all years in one form: 2028 or ’28 */
    for (v = Math.floor(a); v < z; v++) { var p = Math.max(v, a), q = Math.min(v + 1, z), n = full ? v : '’' + String(v).slice(2); if (v > a) s += L(X(v), y, X(v), y + 6, BASE); if (X(q) - X(p) > tw(n) + 1) s += T((X(p) + X(q)) / 2, y + 23, n, { a: 'middle' }); }
    return s;
  }
  function hotWeeks(X, a, z, t, b) { var s = '', y; for (y = Math.floor(a); y < z; y++) { var p = Math.max(a, y + .692), q = Math.min(z, y + .883); if (q > p) s += box(X(p), t, X(q) - X(p), b - t, HOT, 'fill-opacity=".26"'); } return s; }

  /* ---------- fitting a graph to its box ---------- */
  var live = {}, seq = 0;
  function inside(g) { return g[1].replace('tabindex="-1"', 'tabindex="0"'); }
  function fit(narrow, n, w, draw) {
    var W = typeof narrow === 'number' ? Math.max(200, Math.round(narrow)) : narrow ? n : w, id = 'g' + (++seq), g = draw(W, W < 480); live[id] = draw;
    return '<svg class="ch" data-g="' + id + '" viewBox="0 0 ' + W + ' ' + Math.round(g[0]) + '" role="img" aria-label="' + esc(g[2]) + '">' + inside(g) + '</svg>';
  }
  function refit(el) {
    var d = live[el.getAttribute('data-g')], w = Math.round(el.clientWidth || el.getBoundingClientRect().width); if (!d || w < 160 || Math.abs(w - el.viewBox.baseVal.width) < 2) return;
    var g = d(w, w < 480); el.setAttribute('viewBox', '0 0 ' + w + ' ' + Math.round(g[0])); el.setAttribute('aria-label', g[2]); el.innerHTML = inside(g);
  }
  if (doc && root.MutationObserver && root.ResizeObserver) {
    var seen = [], ro = new ResizeObserver(function (l) { l.forEach(function (e) { refit(e.target); }); });
    var look = function () {
      var on = {}; seen = seen.filter(function (e) { if (e.isConnected) return true; ro.unobserve(e); return false; });
      [].forEach.call(doc.querySelectorAll('svg[data-g]'), function (e) { if (seen.indexOf(e) < 0) { seen.push(e); refit(e); ro.observe(e); } });
      seen.forEach(function (e) { on[e.getAttribute('data-g')] = 1; }); Object.keys(live).forEach(function (k) { if (!on[k] && +k.slice(1) < seq - 80) delete live[k]; });
    };
    new MutationObserver(look).observe(doc.documentElement, { childList: true, subtree: true });
    doc.addEventListener('keydown', function (e) {
      var g = e.target.closest && e.target.closest('svg.ch [data-tip]'), k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, Home: -1e4, End: 1e4 }[e.key]; if (!g || !k) return;
      var all = [].map.call(g.ownerSVGElement.querySelectorAll('[data-tip]'), function (q) { var r = q.getBoundingClientRect(); return [q, Math.round(r.left + r.width / 2), r.top]; }), i = 0; if (!g.ownerSVGElement.querySelector('.tb')) all.sort(function (a, b) { return a[1] - b[1] || a[2] - b[2]; }); all.forEach(function (q, j) { if (q[0] === g) i = j; });
      e.preventDefault(); g.setAttribute('tabindex', '-1'); g = all[clamp(i + k, 0, all.length - 1)][0]; g.setAttribute('tabindex', '0'); g.focus({ preventScroll: true });
    });
  }

  /* ---------- published plantings ---------- */
  function nameOf(d, a) { var k = d.arms[a], m = root.METHOD && root.METHOD[k]; if (m) return m.short; var s = root.SM.SP[d.sp], e = s && s.eco; return k === 'own-seed' ? (e === 'coral' ? 'bred corals' : 'seedlings') : e === 'mangrove' ? 'rooted branches' : e === 'seagrass' ? 'shoots' : 'fragments'; }
  function after(t) { return t <= 0 ? 'planting day' : t < .1 ? 'a week' : t < .95 ? Math.round(t * 12) + ' months' : r1(t) + (r1(t) === 1 ? ' year' : ' years'); }
  /* Survival of the published plantings, with the modeled median site and the range of half of all sites for both methods */
  function survival(d, narrow, at) {
    var SM = root.SM, S = root.STUDY || {}, M = root.METHOD || {}, tm = 6;
    return fit(narrow, 330, 580, function (W, sm) {
      var ms = d.arms.map(function (k) { return SM.method(d, k); }), nm = ms.map(function (_, a) { return cap(nameOf(d, a)); }), short = nm.map(function (n) { return halve(n, 96); });
      var l = 45, t = at === undefined ? 14 : 34, b = 54, H = t + (sm ? 236 : 272) + b, i, Y = function (v) { return t + (H - t - b) * (1 - v); }, y0 = Y(0), tight = near(ms.map(function (m) { return Y(SM.curve(m, tm, 0)); }), Math.max(short[0].length, short[1].length) + .2);
      var r = sm ? 15 : (tight ? 40 : 26) + Math.max.apply(0, short.map(function (n) { return Math.max.apply(0, n.map(function (s) { return tw(s, 1); })); })), X = function (v) { return l + (W - l - r) * v / tm; }, s = grid(l, X(tm), Y, [0, .25, .5, .75, 1], pct), bands = '', lines = '', P = [], say = [];
      for (i = 0; i <= tm; i++) s += T(X(i), y0 + 25, i, { a: 'middle' }); s += T(X(tm / 2), y0 + 46, 'Years after planting', { a: 'middle' });
      ms.forEach(function (m, a) {
        var k = [], j, c = function (z) { return k.map(function (x) { return [X(x), Y(SM.curve(m, x, z))]; }); }, q = M[d.arms[a]], pts = q && q.pts || [];
        for (j = 0; j <= 64; j++) k.push(tm * Math.pow(j / 64, 1.7));
        bands += shape(c(-.6745).concat(c(.6745).reverse()), COL[a], .15);
        lines += path(c(0), COL[a], 3, m.own || !pts.length ? 'stroke-dasharray="1 8"' : '');
        pts.forEach(function (p) { if (ok(p[0]) && ok(p[1])) P.push({ x: X(Math.min(p[0], tm)), y: Y(clamp(p[1], 0, 1)), r: size(p[2]), a: a, p: p }); });
        say.push(nm[a] + ': about ' + pc(SM.curve(m, 1, 0)) + ' alive after one year at the median site, ' + pc(SM.curve(m, tm, 0)) + ' after six' + (pts.length ? ', with ' + pts.length + ' published point' + (pts.length > 1 ? 's' : '') : ', without a published planting'));
      });
      P.sort(function (m, n) { return n.r - m.r; }); dodge(P);
      var dots = P.map(function (q) {
        var p = q.p, u = S[p[3]] || { c: '', w: '' }, out = p[0] > tm ? path([[q.x + q.r + 3, q.y - 4], [q.x + q.r + 7, q.y], [q.x + q.r + 3, q.y + 4]], COL[q.a], 2) : '';
        return tip('<b>' + esc(u.c) + '</b><br>' + pct(p[1]) + ' alive after ' + after(p[0]) + '<br>' + (p[2] ? num(p[2]) + (/^Wild|^The same seedlings/.test(p[4] || '') ? ' followed' : ' planted') : 'Number not given') + (p[4] ? '<br>' + esc(p[4]) : '') + (p[5] === 1 ? '<br>Not used for the line' : '') + '<br>' + esc(u.w), '<circle cx="' + r1(q.x) + '" cy="' + r1(q.y) + '" r="' + r1(Math.max(13, q.r + 3)) + '" fill="transparent"/>' + point(q.x, q.y, q.r, q.a, !p[2], false, p[5] === 1) + out, ' data-s="' + esc(p[3]) + '"');
      }).join('');
      var hand = at === undefined ? '' : L(X(at), t - 8, X(at), y0, DASH, 1.4, '5 4') + T(clamp(X(at), tw(after(at), 1) / 2, W - tw(after(at), 1) / 2), t - 15, at >= 1 && at % .5 ? at + ' years' : after(at), { a: 'middle', c: 's' });
      var names = sm ? '' : ends(ms.map(function (m, a) { return { y: Y(SM.curve(m, tm, 0)), arm: a, t: short[a].map(function (n) { return [n, 's']; }) }; }), X(tm) + (tight ? 17 : 20), t - 8, y0 + 8, y0, tight);
      return [H, s + bands + hand + lines + names + dots, 'Share alive against years after planting, zero to six. ' + say.join('. ') + '.'];
    });
  }

  /* A hundred planted: how many are left */
  function waffle(share, arm, seed) {
    var s = '', order = [], i, R = new root.SM.Rng(seed || 5 + arm); for (i = 0; i < 100; i++) order.push(i); for (i = 99; i > 0; i--) { var j = Math.floor(R.u() * (i + 1)), t = order[i]; order[i] = order[j]; order[j] = t; }
    var n = Math.round(share * 100), rank = []; order.forEach(function (c, k) { rank[c] = k; });
    for (i = 0; i < 100; i++) { var x = 10 + (i % 10) * 20, y = 10 + Math.floor(i / 10) * 20, on = rank[i] < n; s += dot(x, y, on ? 7.6 : 3, arm, 'fill="' + (on ? COL[arm] : GONE) + '" data-r="' + rank[i] + '"'); }
    return '<svg viewBox="0 0 200 200" role="img" aria-label="' + n + ' of 100 alive">' + s + '</svg>';
  }

  /* ---------- time, heat and storms ---------- */
  /* What happens when: ripe seasons, storm seasons, the hottest weeks, planting, surveys and the time for the analysis */
  function timeline(d, names, narrow) {
    return fit(narrow, 330, 1000, function (W, sm) {
      var SM = root.SM, ck = SM.checks(d), t0 = SM.T0[d.start], eco = SM.SP[d.sp].eco, ripe = (root.RIPE && root.RIPE[d.sp] || {}).seed, a = 2027, s1 = t0 + ck[0], s2 = t0 + ck[1], z = 2031 + 59 / 365, R = [], s = '', y;
      if (ripe) R.push([eco === 'coral' ? (d.sp === 'brood' ? 'Larvae' : 'Spawning') : eco === 'seagrass' ? 'Ripe fruit' : 'Propagule season', COL[0], (ripe[0] - 1) / 12, ripe[1] / 12]);
      R.push(['Storm season', '#8fa3ab', 5 / 12, 11 / 12]); if (eco === 'coral') R.push(['Hottest weeks', '#dfb04a', .692, .883]);
      var l = Math.ceil(Math.max.apply(0, R.map(function (q) { return tw(q[0]); }).concat([tw('Field work', 1), tw('Analysis', 1)]))) + (sm ? 12 : 26), r = sm ? 6 : 34, t = 28, rh = sm ? 32 : 36, bh = sm ? 13 : 16, X = function (v) { return l + (W - l - r) * (v - a) / (z - a); }, k = X(1) - X(0), yb = t + R.length * rh + 20, ya = yb + 82, H = ya + 40;
      for (y = a; y < z; y++) { var full = y + 1 <= z, lab = k > 38 ? y : '’' + String(y).slice(2), w = tw(lab); s += L(X(y), t - 8, X(y), yb, GRID); if (full) s += T(X(y + .5), 13, lab, { a: 'middle' }); }
      /* the seasons matter until the last survey */
      R.forEach(function (q, i) { var y1 = t + i * rh + (rh - bh) / 2; s += T(0, y1 + bh / 2 + 4.5, q[0], { c: 'i' }); for (y = a; y < s2; y++) { var p = y + q[2], e = Math.min(s2, y + q[3]); if (e > p) s += box(X(p), y1, X(e) - X(p), bh, q[1], 'rx="' + (sm ? 4 : 5) + '"'); } });
      s += T(0, yb + 4.5, 'Field work', { c: 's' }) + L(X(t0), t - 8, X(t0), yb, INK, 1.4) + [s1, s2].map(function (c) { return L(X(c), t - 8, X(c), yb, DASH, 1.4, '5 4'); }).join('') + L(X(t0), yb, X(s1), yb, INK, 4) + L(X(s1), yb, X(s2), yb, INK, 2, '3 5');
      s += '<circle cx="' + r1(X(t0)) + '" cy="' + yb + '" r="7.5" fill="#fff" stroke="' + INK + '" stroke-width="3.6"/><circle cx="' + r1(X(s1)) + '" cy="' + yb + '" r="8" fill="' + INK + '" stroke="#fff" stroke-width="1.6"/><circle cx="' + r1(X(s2)) + '" cy="' + yb + '" r="6.8" fill="#fff" stroke="' + INK + '" stroke-width="2" stroke-dasharray="3 2.6"/>';
      var mo = function (v) { var m = month(v); return sm ? m.slice(0, 3) + m.slice(-5) : m; }, q = [['Planted', mo(t0), t0], [sm ? 'Survey' : 'Follow-up survey', mo(s1), s1], [sm ? 'Optional' : 'Optional survey', mo(s2), s2]];
      spread(q.map(function (e) { return { x: X(e[2]), w: Math.max(tw(e[0], 1), tw(e[1])), q: e }; }), sm ? 8 : 14, 0, W).forEach(function (e) { s += T(e.x, yb + 28, e.q[0], { a: 'middle', c: 's' }) + T(e.x, yb + 46, e.q[1], { a: 'middle' }); });
      /* what is left for the analysis */
      s += T(0, ya + 4.5, 'Analysis', { c: 's' }) + box(X(s1), ya - bh / 2, X(z) - X(s1), bh, '#a9d6da', 'rx="' + (sm ? 4 : 5) + '"') + T(X(z), ya + bh / 2 + 19, 'Project ends, ' + (sm ? 'Feb 2031' : 'February 2031'), { a: 'end' });
      return [H, s, 'Timeline from 2027 to 2031. Planted in ' + month(t0) + ', follow-up survey in ' + month(s1) + ' after ' + Math.round(ck[0] * 12) + ' months, optional survey in ' + month(s2) + ' after ' + Math.round(ck[1] * 12) + ' months. Analysis from the first survey until the project ends in February 2031. Each year: ' + R.map(function (e) { return e[0].toLowerCase() + ', ' + (e[0] === 'Hottest weeks' ? 'mid September to mid November' : MONTH[Math.round(e[2] * 12)] + ' to ' + MONTH[Math.ceil(e[3] * 12) - 1]); }).join('; ') + '.'];
    });
  }

  /* the weather symbol: filled for a hurricane, open for a tropical storm */
  function swirl(x, y, big, k) { var c = big ? INK : GREY; return '<g transform="translate(' + r1(x) + ' ' + r1(y) + ') scale(' + k + ')" fill="none" stroke="' + c + '" stroke-width="2.5" stroke-linecap="round"><circle r="8.4" fill="#fff" stroke="none"/><circle r="' + (big ? 3.4 : 2.9) + '" fill="' + (big ? c : '#fff') + '" stroke-width="' + (big ? 0 : 2.2) + '"/><path d="M-6 1C-6 -5 0 -8 7 -7M6 -1C6 5 0 8 -7 7"/></g>'; }
  /* Every tropical storm and hurricane whose center passed within 100 km: year against highest wind */
  /* say: more words for the note on a storm, given its wind */
  function storms(narrow, say) {
    return fit(narrow, 330, 1000, function (W, sm) {
      var a = (C.s0 || 1951) - 2.5, z = (C.s1 || 2026) + 1.5, l = 38, r = 6, t = 12, b = 30, top = 150, H = t + (sm ? 186 : 200) + b, X = function (v) { return l + (W - l - r) * (v - a) / (z - a); }, Y = function (v) { return r1(t + (H - t - b) * (1 - Math.min(v, top) / top)); }, y0 = Y(0), y, i, big = function (e) { return e[2] >= 64; };
      var s = '', st = sm ? 20 : 10, stems = '', marks = '', kb = sm ? 1 : 1.12, ks = sm ? .72 : .82, q = C.storms.slice().sort(function (m, n) { return n[2] - m[2]; }), H5 = q.filter(big), taken = [[l, Y(64) - 1, W, Y(64) + 1]];
      q.forEach(function (e) { var x = X(e[0]), v = Y(e[2]), k = 8.6 * (big(e) ? kb : ks); taken.push([x - k, v - k, x + k, v + k], [x - 1.5, v, x + 1.5, y0]); });
      var names = settle(H5.map(function (e) {
        var x = X(e[0]), v = Y(e[2]), w = tw(e[1], 1), g = 8.6 * kb, at = function (x1, y1, an, up) { var c = area4(x1, y1, e[1], 1, an); return { x: x1, y: y1, a: an, e: e, up: up ? [x, v - g - 1, y1 + 5] : null, boxes: [[c[0] - 2, c[1], c[2] + 2, c[3]]].concat(up ? [[x - 2, y1 + 4, x + 2, v - g]] : []) }; };
        return [at(x, v - g - 5, 'middle'), at(x + w * .28, v - g - 5, 'middle'), at(x - w * .28, v - g - 5, 'middle'), at(x + 7, v - g - 5, 'end'), at(x - 7, v - g - 5, 'start'), at(x + 1.5, v - g - 5, 'end'), at(x - 1.5, v - g - 5, 'start'), at(x + g + 5, v + 4.5, 'start'), at(x - g - 5, v + 4.5, 'end'), at(x + g + 4, v + 1, 'start'), at(x - g - 4, v + 1, 'end'), at(x, v - g - 22, 'middle', 1), at(x - w * .28, v - g - 22, 'middle', 1), at(x + w * .28, v - g - 22, 'middle', 1), at(x, v - g - 38, 'middle', 1), at(x - w * .28, v - g - 38, 'middle', 1), at(x + w * .28, v - g - 38, 'middle', 1), at(x + 4, v - g - 22, 'end', 1), at(x - 4, v - g - 22, 'start', 1), at(x + 4, v - g - 38, 'end', 1), at(x - 4, v - g - 38, 'start', 1)];
      }), taken, W);
      /* the hurricane line is named where there is room above it */
      var lab = sm ? '64 knots, hurricane' : '64 knots, hurricane strength', tries = []; for (i = 0; i <= 45; i++) [.52 + i * .01, .52 - i * .01].forEach(function (f) { var x = l + (W - l - r) * f, c = area4(x, Y(64) - 6, lab, 0, 'middle'); if (c[0] > l + 2 && c[2] < W - r) tries.push({ x: x, boxes: [[c[0] - 4, c[1], c[2] + 4, c[3] + .5]] }); });
      var busy = taken.slice(), name = tries.length ? settle([tries], taken, W)[0] : null, clear = name && !busy.some(function (b) { return lap(name.boxes[0], b) > 0; }), no = names.map(function (p) { return p.boxes[0]; });
      s += grid(l, W - r, Y, [0, 50, 100, 150], String, no) + T(l - 9, y0 + 23, 'Year', { a: 'end' }); for (y = Math.ceil(a / st) * st; y < z; y += st) if (X(y) - tw(y) / 2 > l) s += L(X(y), y0, X(y), y0 + 6, BASE) + T(X(y), y0 + 23, y, { a: 'middle' });
      s += rule(l, Y(64), W - r, Y(64), DASH, 1.4, '5 4', no) + (clear ? T(name.x, Y(64) - 6, lab, { a: 'middle' }) : no.some(function (b) { return lap(b, [l - 28, Y(64) - 7, l - 6, Y(64) + 7]) > 0; }) ? '' : T(l - 9, Y(64) + 4.5, '64', { a: 'end', c: 's' }));
      q.forEach(function (e) { var x = X(e[0]), v = Y(e[2]); stems += L(x, v + 7, x, y0, big(e) ? DASH : BASE, 1.6);
        marks += tip('<b>' + (big(e) ? 'Hurricane ' : 'Tropical Storm ') + esc(e[1]) + ', ' + e[0] + '</b><br>' + e[2] + ' knots (' + num(e[2] * 1.852) + ' km/h) at the Cayes' + (say ? say(e[2]) : ''), box(x - 12, v - 13, 24, y0 - v + 13, 'transparent', 'rx="6"') + swirl(x, v, big(e), big(e) ? kb : ks), '', 1); });
      return [H, s + stems + marks + names.map(function (p) { return (p.up ? L(p.up[0], p.up[1], p.up[0], p.up[2], BASE, 1.3) : '') + T(p.x, p.y, p.e[1], { a: p.a, c: 's' }); }).join(''), 'Strongest storm wind at the Snake Cayes in each year, ' + (C.s0 || 1951) + ' to ' + (C.s1 || 2026) + '. ' + q.length + ' years with 34 knots or more, ' + H5.length + ' of them with 64 or more: ' + C.storms.map(function (e) { return e[1] + ' ' + e[0] + ', ' + e[2] + ' knots'; }).join('; ') + '.'];
    });
  }

  /* Highest heat stress of each year at the Snake Cayes, with the years the model draws from shaded */
  /* mode: 'nino', 'recent' or 'all'. Circles mark the summers after a winter with an El Niño index of .5 or more; filled ones are those that stand for 2027. */
  function heat(mode, narrow) {
    var all = mode === 'all', drawn = mode === 'nino' ? C.nino || [] : [];
    return fit(narrow, 330, 1000, function (W, sm) {
      var h = C.heat, n = h.length, y1 = C.y0 || 1985, l = 38, r = 2, t = all ? 12 : 32, b = 30, k = (W - l - r) / n, top = Math.max(20, Math.ceil(Math.max.apply(0, h) / 4) * 4), H = t + (sm ? 190 : 230) + b;
      var X = function (y) { return l + (y - y1 + .5) * k; }, Y = function (v) { return t + (H - t - b) * (1 - v / top); }, y0 = Y(0), s = '', bars = '', y, from = n - 12, st = k * 5 > 40 ? 5 : 10;
      if (!all) s += box(l + from * k, t - 8, 12 * k, y0 - t + 8, '#e6f0f2', 'rx="5"') + T(W - r, t - 17, drawn.length ? 'Years drawn for 2028 and later' : 'Years the model draws from', { a: 'end', c: 's' });
      s += grid(l, W - r, Y, steps(top, 4), String) + T(l - 9, y0 + 23, 'Year', { a: 'end' });
      for (y = Math.ceil(y1 / st) * st; y < y1 + n; y += st) if (X(y) - tw(y) / 2 > l + 3) s += T(Math.min(X(y), W - 16), y0 + 23, y, { a: 'middle' });
      var ng = k > 16 ? n : Math.max(1, Math.floor(n * k / 24)), i, p, e, say, b1, hw; for (i = 0; i < ng; i++) { p = Math.round(i * n / ng); e = Math.round((i + 1) * n / ng); say = b1 = ''; for (y = p; y < e; y++) if (ok(h[y])) { say += ng === n ? '<b>' + (y1 + y) + '</b><br>' + h[y] + ' °C-weeks at the peak' + (C.oni && C.oni[y] >= .5 ? '<br>After an El Niño winter (index +' + C.oni[y].toFixed(1) + ' °C)' : '') + (drawn.indexOf(y1 + y) >= 0 ? '<br>Drawn for the summer of 2027' : '') : (say ? '<br>' : '') + '<b>' + (y1 + y) + '</b> ' + h[y] + ' °C-weeks'; b1 += bar(X(y1 + y), y0, Math.min(24, k * (sm ? .8 : .72)), Math.max(1.5, y0 - Y(h[y])), heatColor(h[y])) + (C.oni && C.oni[y] >= .5 ? '<circle cx="' + r1(X(y1 + y)) + '" cy="' + r1(Math.min(y0 - 1.5, Y(h[y])) - (sm ? 6 : 9)) + '" r="' + (sm ? 2.3 : 3.8) + '" fill="' + (drawn.indexOf(y1 + y) >= 0 ? INK : '#fff') + '" stroke="' + INK + '" stroke-width="' + (sm ? 1.4 : 1.8) + '"/>' : ''); } hw = Math.max(24, k * (e - p)); if (b1) bars += tip(say, box(l + (p + e) / 2 * k - hw / 2, t - 8, hw, y0 - t + 8, 'transparent', 'rx="4"') + b1, '', 1); }
      var hot = h.filter(function (v) { return v >= 12; }).length, mx = Math.max.apply(0, h);
      return [H, s + bars, 'Yearly peak heat stress at the Snake Cayes, ' + y1 + ' to ' + (y1 + n - 1) + ', in degree Celsius weeks. Highest: ' + mx + ' in ' + (y1 + h.indexOf(mx)) + '. ' + hot + ' years reached 12 or more, the first in ' + (y1 + h.findIndex(function (v) { return v >= 12; })) + '. Summers after an El Niño winter: ' + (C.oni || []).map(function (v, i) { return v >= .5 ? y1 + i : ''; }).filter(String).join(', ') + (drawn.length ? '. Those of ' + drawn.join(', ') + ' stand for 2027' : '') + '.'];
    });
  }

  /* Share killed in each of the last summers, one row of bars for each method. rows: [{year, heat, m: [[p10, p50, p90], ...]}] */
  function toll(rows, names, narrow, o) {
    o = o || {}; rows = rows || []; names = names || [];
    return fit(narrow, 330, 640, function (W, sm) {
      var n = 0, arms = [], a, s = '', say = []; rows.forEach(function (q) { n = Math.max(n, (q.m || []).length); });
      for (a = 0; a < n; a++) if (rows.some(function (q) { return q.m && q.m[a]; })) arms.push(a);
      var l = 45, r = 2, ph = sm ? 104 : W > 800 ? 144 : 124, k = (W - l - r) / Math.max(1, rows.length), bw = Math.min(30, k * .72), y = 0, step = k < 21 ? 2 : 1, full = k > 37;
      arms.forEach(function (a, i) {
        var arm = n === 1 && o.arm !== undefined ? o.arm : a, t = y + 32, y0 = t + ph, Y = function (v) { return t + ph * (1 - v); }, nm = cap(names[a] || (n === 1 && names[arm]) || 'Method ' + 'AB'[arm]), last = i === arms.length - 1, m = [];
        s += mark(7.5, y + 9.5, arm ? 6 : 6.4, arm) + T(21, y + 14, nm, { c: 's' }) + grid(l, W - r, Y, [0, .25, .5, .75, 1], function (v) { return v % .5 ? '' : pct(v); });
        rows.forEach(function (q, j) {
          var v = q.m && q.m[a], x = l + (j + .5) * k, hw = Math.max(24, k), g = box(x - hw / 2, t - 6, hw, ph + (last ? 34 : 12), 'transparent', 'rx="5"'), mid = v && v[1];
          if (last && !((rows.length - 1 - j) % step)) s += T(x, y0 + 21, full ? q.year : '’' + String(q.year).slice(2), { a: 'middle', c: k < 25 ? 'z' : '' });
          if (!ok(mid)) { s += tip('<b>Summer ' + q.year + '</b><br>No value', g + L(x - 4, y0 - 7, x + 4, y0 - 7, GREY, 2), '', 1); return; }
          mid = clamp(mid, 0, 1); m.push([mid, q.year]); g += bar(x, y0, bw, Math.max(1.5, ph * mid), heatColor(q.heat));
          if (ok(v[0]) && ok(v[2]) && (v[2] - v[0]) * ph > 3) { var lo = Y(clamp(v[0], 0, 1)), hi = Y(clamp(v[2], 0, 1)), x1 = Math.round(x); g += L(x1, lo, x1, hi, '#fff', 4.6, '', 'stroke-linecap="round"') + L(x1, lo, x1, hi, INK, 1.7, '', 'stroke-linecap="round"'); }
          s += tip('<b>Summer ' + q.year + '</b><br>' + q.heat + ' °C-weeks<br>' + esc(nm) + ': ' + pc(mid) + ' killed' + (ok(v[0]) && ok(v[2]) ? '<br>Four in five Cayes and summers: ' + pc(v[0]) + ' to ' + pc(v[2]) : ''), g, '', 1);
        });
        /* rings: what was counted in single summers; those that would touch stand side by side */
        if (o.seen && o.seen.indexOf(a) >= 0) rows.forEach(function (q, j) { var R = sm ? 3.7 : 4.6, at = [], S = (q.seen || []).slice().sort(function (p, z) { return p[0] - z[0]; }); S.forEach(function (z) { var x = l + (j + .5) * k, yy = Y(clamp(z[0], 0, 1)), dx = 0; [0, 1, -1, 2, -2].some(function (d) { dx = d * (R + .9) * 2; return !at.some(function (u) { return Math.hypot(u[0] - x - dx, u[1] - yy) < 2 * R + 1; }); }); at.push([x + dx, yy]); s += tip('<b>Belize, summer ' + q.year + '</b><br>' + esc(z[1]) + (z[0] > 0 && z[0] < 1 && z[0] !== .015 ? '<br>' + pc(z[0]) + ' lost' : ''), '<circle cx="' + r1(x + dx) + '" cy="' + r1(yy) + '" r="' + R + '" fill="#fff" stroke="' + INK + '" stroke-width="2"/>', '', 1); }); });
        m.sort(function (p, q) { return q[0] - p[0]; }); if (m.length) say.push(nm + ': from ' + pc(m[m.length - 1][0]) + ' in ' + m[m.length - 1][1] + ' to ' + pc(m[0][0]) + ' in ' + m[0][1]);
        if (last) s += T(l - 9, y0 + 21, 'Year', { a: 'end' }); y = y0 + (last ? 28 : 22);
      });
      return [Math.max(y, 40), s, 'Modeled share killed in each summer' + (rows.length ? ', ' + rows[0].year + ' to ' + rows[rows.length - 1].year : '') + '. ' + say.join('. ') + '.'];
    });
  }

  /* Share killed against heat stress. curves: [{arm, mid, lo, hi, name}], points: [{x, y, n, arm, tip, near}], marks: [[year, heat], ...] */
  var HEATAX = { from: 0, to: 22, ticks: [0, 4, 8, 12, 16, 20], label: 'Peak heat stress of the summer (°C-weeks)', unit: '°C-weeks', what: 'Share killed in one summer against its peak heat stress, 0 to 22 °C-weeks. ', last: function (n) { return 'The last ' + n + ' summers at the Snake Cayes'; }, any: 'any heat shown', col: heatColor };
  var WINDAX = { from: 20, to: 130, ticks: [34, 50, 64, 80, 100, 120], label: 'Strongest sustained wind at the site (knots)', unit: 'knots', what: 'Share lost in a storm against the strongest wind at the site, 20 to 130 knots. ', last: function (n) { return 'The winds of the ' + n + ' years with 34 knots or more at the Snake Cayes since 1951'; }, any: 'any wind shown', lost: 'lost', col: function (v) { return v >= 64 ? '#12313f' : '#8fa3ab'; } };
  function dose(curves, points, marks, narrow, ax) {
    ax = ax || HEATAX; curves = Array.isArray(curves) ? curves : []; points = points || []; marks = marks || [];
    return fit(narrow, 330, 580, function (W, sm) {
      var l = 45, r = 10, t = 16, mn = ax.from, mx = ax.to, rug = marks.length ? 26 : 6, ph = sm ? 236 : 276, H = t + ph + rug + 52, names = '', no = [], C2 = curves.filter(function (c) { return c && (c.mid || []).length > 1; });
      var X = function (v) { return l + (W - l - r) * (clamp(v, mn, mx) - mn) / (mx - mn); }, Y = function (v) { return t + ph * (1 - clamp(v, 0, 1)); }, y0 = Y(0), s = '', bands = '', lines = '', say = [], P;
      var pts = function (p) { return (p || []).filter(function (q) { return q && ok(q[0]) && ok(q[1]) && q[0] <= mx; }).map(function (q) { return [X(q[0]), Y(q[1])]; }); };
      var spots = function () { P = points.filter(function (p) { return p && ok(p.x) && ok(p.y); }).map(function (p) { return { x: X(p.x), y: Y(p.y), r: size(p.n), p: p }; }).sort(function (m, n) { return n.r - m.r; }); dodge(P); };
      spots();
      /* the names stand beside the curves where there is room between the points, otherwise at the ends of the lines */
      if (C2.length && C2.every(function (c) { return c.name; })) {
        var beside = function (gap) {
          var M = C2.map(function (c) { return pts(c.mid); }), taken = [[-99, -99, l + 3, H], [X(mx) + 1, -99, W + 99, H], [-99, y0 - 2, W + 99, H]];
          M.forEach(function (m) { m.forEach(function (q, i) { if (!i) return; var a = m[i - 1], n = Math.max(1, Math.ceil(Math.hypot(q[0] - a[0], q[1] - a[1]) / 5)), j; for (j = 0; j < n; j++) { var x1 = a[0] + (q[0] - a[0]) * j / n, x2 = a[0] + (q[0] - a[0]) * (j + 1) / n, v1 = a[1] + (q[1] - a[1]) * j / n, v2 = a[1] + (q[1] - a[1]) * (j + 1) / n; taken.push([Math.min(x1, x2) - 3, Math.min(v1, v2) - 3, Math.max(x1, x2) + 3, Math.max(v1, v2) + 3]); } }); });
          P.forEach(function (q) { var k = q.r + 8; taken.push([q.x - k, q.y - k, q.x + k, q.y + k]); });
          var order = M.map(function (m, i) { var x = 1e9; m.some(function (q) { if (q[1] <= Y(.5)) { x = q[0]; return true; } }); return [x, i]; }).sort(function (a, b) { return a[0] - b[0]; }).map(function (q) { return q[1]; });
          var want = C2.map(function (c, i) {
            var nm = cap(c.name), out = [], left = order.length > 1 && order[0] === i;
            [.5, .56, .44, .62, .38, .68, .32, .74, .26, .8, .2, .86, .14].forEach(function (v) {
              var y = Y(v), m = M[i], x = null; m.some(function (q, j) { if (j && m[j - 1][1] > y && q[1] <= y) { x = m[j - 1][0] + (q[0] - m[j - 1][0]) * (y - m[j - 1][1]) / (q[1] - m[j - 1][1] || 1); return true; } }); if (x === null) return;
              (left ? [-1, 1] : [1, -1]).forEach(function (d) { [gap, gap + 7].forEach(function (g) { var b = area4(x + d * g, y + 4.5, nm, 1, d < 0 ? 'end' : 'start'); out.push({ x: x + d * g, y: y + 4.5, a: d < 0 ? 'end' : 'start', s: nm, d: d === (left ? -1 : 1) ? 0 : 1, boxes: [b] }); }); });
            });
            return out.sort(function (a, b) { return a.d - b.d; });
          });
          if (want.some(function (q) { return !q.length; })) return null;
          var busy = taken.slice(), got = settle(want, taken, W), fine = got.every(function (p, i) { return !busy.some(function (u) { return lap(p.boxes[0], u) > 3; }) && !got.some(function (q, j) { return j < i && lap(p.boxes[0], q.boxes[0]) > 0; }); });
          return fine ? got : null;
        };
        var got = beside(12), nm = C2.map(function (c) { return halve(cap(c.name), 96); }), tight;
        if (got) names = got.map(function (p) { no.push(p.boxes[0]); return T(p.x, p.y, p.s, { a: p.a, c: 's' }); }).join('');
        else if (!sm) {
          tight = near(C2.map(function (c) { var m = pts(c.mid); return m[m.length - 1][1]; }), Math.max.apply(0, nm.map(function (n) { return n.length; })) + .2); r = (tight ? 35 : 22) + Math.max.apply(0, nm.map(function (n) { return Math.max.apply(0, n.map(function (s) { return tw(s, 1); })); })); spots();
          names = ends(C2.map(function (c, i) { var m = pts(c.mid); return { y: m[m.length - 1][1], arm: c.arm, t: nm[i].map(function (n) { return [n, 's']; }) }; }), X(mx) + (tight ? 12 : 14), t - 10, y0 + 8, y0, tight);
        }
      }
      s += grid(l, X(mx), Y, [0, .25, .5, .75, 1], pct, no);
      ax.ticks.forEach(function (v) { s += T(X(v), y0 + rug + 18, v, { a: 'middle' }); }); wrap(ax.label, Math.min(300, W - 8)).forEach(function (z, i) { var w = tw(z) / 2; s += T(clamp(X((mn + mx) / 2), w, W - w), y0 + rug + 40 + 16 * i, z, { a: 'middle' }); if (i) H += 16; });
      C2.forEach(function (c) {
        var lo = pts(c.lo), hi = pts(c.hi), col = COL[c.arm]; if (lo.length > 1 && hi.length > 1) bands += '<path d="M' + smooth(lo) + 'L' + smooth(hi.reverse()) + 'Z" fill="' + col + '" fill-opacity=".15"/>'; lines += '<path d="M' + smooth(pts(c.mid)) + '" fill="none" stroke="' + col + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>';
        var half = null; c.mid.forEach(function (q, i, z) { if (i && half === null && z[i - 1][1] < .5 && q[1] >= .5) half = z[i - 1][0] + (q[0] - z[i - 1][0]) * (.5 - z[i - 1][1]) / (q[1] - z[i - 1][1]); }); say.push((c.name ? cap(c.name) : c.arm === 2 ? 'Model' : 'Method ' + 'AB'[c.arm]) + ': ' + (half === null ? 'fewer than half ' + (ax.lost || 'killed') + ' at ' + ax.any : 'half ' + (ax.lost || 'killed') + ' at about ' + r1(half) + ' ' + ax.unit)); });
      /* the summers of the record, as ticks under the axis; those too close to pick apart share one tooltip */
      var ticks = '', R = marks.filter(function (m) { return m && ok(m[1]); }).sort(function (m, n) { return m[1] - n[1]; });
      share(R.map(function (m) { return X(m[1]); })).forEach(function (g) { var m = R.slice(g[2], g[3] + 1); ticks += tip('<b>Snake Cayes</b>' + m.map(function (e) { return '<br>' + e[0] + ': ' + e[1] + ' ' + ax.unit; }).join(''), box(g[0], y0 + 7, g[1] - g[0], 25, 'transparent') + m.map(function (e) { return L(X(e[1]), y0 + 14, X(e[1]), y0 + 26, ax.col(e[1]), 3.2, '', 'class="m" stroke-linecap="round"'); }).join('')); });
      var dots = P.map(function (q) { var p = q.p; return tip(p.tip || '<b>' + pct(p.y) + ' killed</b><br>' + r1(p.x) + ' ' + ax.unit + (p.n ? '<br>' + num(p.n) + ' counted' : ''), '<circle cx="' + r1(q.x) + '" cy="' + r1(q.y) + '" r="' + r1(Math.max(13, q.r + 3)) + '" fill="transparent"/>' + point(q.x, q.y, q.r, p.arm === 2 ? 2 : p.arm ? 1 : 0, !p.n, p.near, p.pale) + (p.x > mx ? path([[q.x + q.r + 3, q.y - 4], [q.x + q.r + 7, q.y], [q.x + q.r + 3, q.y + 4]], COL[p.arm === 2 ? 2 : p.arm ? 1 : 0], 2) : '')); }).join('');
      return [H, s + bands + lines + names + ticks + dots, ax.what + say.join('. ') + (say.length ? '. ' : '') + P.length + ' measured counts' + (marks.length ? '. ' + ax.last(marks.length) + ' ranged from ' + Math.min.apply(0, marks.map(function (m) { return m[1]; })) + ' to ' + Math.max.apply(0, marks.map(function (m) { return m[1]; })) + ' ' + ax.unit : '') + '.'];
    });
  }

  /* ---------- the planting plan ---------- */
  function plan(d, v, eco, o) {
    o = o || {}; var SM = root.SM, cw = 250 / SM.NC, ch = 200 / SM.NR, s = '<svg width="250" height="200" viewBox="0 0 250 200" style="overflow:hidden">' + (root.ART ? root.ART.texture(eco, o.seed || 3) : '') + '</svg>', i, tile = {}, rg = new SM.Rng(11 + (o.seed || 0)), P = '', B = '', blocks = d.arr === 'blocks';
    v.cells.forEach(function (c, k) { var x = (k % SM.NC) * cw, y = Math.floor(k / SM.NC) * ch; if (!c.tr) return; if (c.tile >= 0) { var q = tile[c.tile] = tile[c.tile] || [x, y, x + cw, y + ch]; q[0] = Math.min(q[0], x); q[1] = Math.min(q[1], y); q[2] = Math.max(q[2], x + cw); q[3] = Math.max(q[3], y + ch); }
      var g = blocks ? 2.2 : 0, X = x + g, Y = y + g, w = cw - 2 * g, h = ch - 2 * g, rx = blocks ? 3 : 0;
      if (c.tr === 'm') P += box(X, Y, w, h, '#bfe0e3', 'rx="' + rx + '"') + '<path d="M' + r1(X) + ' ' + r1(Y + rx) + 'q0 ' + -rx + ' ' + rx + ' ' + -rx + 'h' + r1(w - 1.55 * rx) + 'L' + r1(X) + ' ' + r1(Y + h - .55 * rx) + 'z" fill="#fbdcb8"/>';
      else if (c.tr === 'c') P += box(X + .7, Y + .7, w - 1.4, h - 1.4, '#fff', 'rx="' + rx + '" fill-opacity=".5" stroke="' + INK + '" stroke-opacity=".5" stroke-width="1.1" stroke-dasharray="3 3"');
      else P += box(X, Y, w + (rx ? 0 : .3), h + (rx ? 0 : .3), c.tr === 'a' ? '#fbdcb8' : '#bfe0e3', 'rx="' + rx + '"');
      var n = c.u.length, col = Math.ceil(Math.sqrt(n * w / h)) || 1, row = Math.ceil(n / col); c.u.forEach(function (u, j) { var m = blocks ? 2 : 1.5, px = X + m + (j % col + .5 + (rg.u() - .5) * .34) * (w - 2 * m) / col, py = Y + m + (Math.floor(j / col) + .5 + (rg.u() - .5) * .34) * (h - 2 * m) / row, on = o.check === undefined || u[1] > o.check; B += dot(px, py, on ? Math.min(3.1, 13 / Math.sqrt(n + 2) + .6) : 1.1, u[0], 'fill="' + (on ? (o.kin ? KINC[o.kin[u[2]]] : COL[u[0]]) : '#6f8189') + '"' + (on ? '' : ' fill-opacity=".8"')); });
      if (o.kin && c.p !== undefined && !o.mini) B += '<circle cx="' + r1(X + w / 2) + '" cy="' + r1(Y + h / 2) + '" r="4.6" fill="#fff" fill-opacity=".92"/><text x="' + r1(X + w / 2) + '" y="' + r1(Y + h / 2 + 2.5) + '" text-anchor="middle" style="font:700 7px Inter,sans-serif;fill:' + INK + '">' + letter(c.p) + '</text>'; });
    var fr = ''; for (i in tile) { var q = tile[i], e = blocks ? .6 : 1.4; fr += box(q[0] + e, q[1] + e, q[2] - q[0] - 2 * e, q[3] - q[1] - 2 * e, 'none', 'rx="4" stroke="' + INK + '" stroke-width="' + (blocks ? 1 : 1.6) + '" stroke-opacity="' + (blocks ? .55 : .8) + '"'); }
    /* the plan is drawn in quarter meters, so the size of its one label depends on the screen */
    var small = o.narrow === undefined ? (root.innerWidth || 1000) < 761 : o.narrow, z = small ? 11 : 6.4, scale = o.mini ? '' : '<g transform="translate(1 206)"><path d="M0 0v5h50v-5" fill="none" stroke="' + INK + '" stroke-width="' + (small ? 1.3 : .8) + '"/><text x="55" y="' + (small ? 8 : 5.6) + '" style="font:500 ' + z + 'px Inter,sans-serif;fill:#4a606d">5 meters</text></g>';
    return '<svg viewBox="0 0 250 ' + (o.mini ? 200 : small ? 217 : 213) + '" role="img" aria-label="' + esc(o.label || 'Planting plan') + '">' + s + P + fr + B + scale + '</svg>';
  }
  function thumb(k) {
    var s = '<rect width="150" height="100" fill="#eadfc6"/>', A = '#f0b878', B = '#7fc0c6', i, j;
    if (k === 'pair') s += box(6, 6, 66, 88, A, 'rx="5"') + box(78, 6, 66, 88, B, 'rx="5"');
    if (k === 'areas') [[0, 0, A], [1, 0, B], [0, 1, B], [1, 1, A], [0, 2, A], [1, 2, B]].forEach(function (q) { s += box(6 + q[0] * 72, 6 + q[1] * 30, 66, 26, q[2], 'rx="4"'); });
    if (k === 'blocks') for (i = 0; i < 4; i++) for (j = 0; j < 3; j++) { var x = 6 + i * 35.6, y = 6 + j * 30.5, f = (i * 3 + j * 5) % 2; s += box(x - 1, y - 1, 33, 28, '#fff', 'rx="4" fill-opacity=".6"') + box(x + 1.4, y + 1.6, 13.4, 22.6, f ? A : B, 'rx="2.5"') + box(x + 16.4, y + 1.6, 13.4, 22.6, f ? B : A, 'rx="2.5"'); }
    return '<svg viewBox="0 0 150 100" aria-hidden="true">' + s + '</svg>';
  }

  /* ---------- results through time ---------- */
  /* Median line and the range of half of all runs for each method. f[arm] = [[t, p10, p25, p50, p75, p90], ...].
     Shared by fan (share alive), area (living area) and cycle (numbers in the decades after). */
  function series(f, narrow, q) {
    var o = q.o || {}, t0 = q.t0 || 0, num0 = function (r) { return r && ok(r[0]); }, good = function (r) { return ok(r[3]); };
    var R = [0, 1].map(function (a) { var r = (f && f[a] || []).filter(num0); if (!ok(q.last)) return r; /* nothing is drawn past the last survey */
      var i = r.findIndex(function (e) { return e[0] > q.last + 1e-6; }); if (i < 1) return i < 0 ? r : []; var p = r[i - 1], n = r[i], k = (q.last - p[0]) / (n[0] - p[0]); return r.slice(0, i).concat(k > 1e-6 ? [p.map(function (v, j) { return ok(v) && ok(n[j]) ? v + (n[j] - v) * k : null; })] : []); });
    var F = R.map(function (r) { return r.filter(good); }), arms = [0, 1].filter(function (a) { return F[a].length; }), NM = [0, 1].map(function (a) { return o.names && o.names[a] ? cap(o.names[a]) : ''; }), who = function (a) { return NM[a] || 'Method ' + 'AB'[a]; };
    var at = function (a, t, j) { var r = F[a], i = 0; while (i < r.length - 1 && r[i + 1][0] < t) i++; var p = r[i], n = r[Math.min(i + 1, r.length - 1)], k = n[0] > p[0] ? clamp((t - p[0]) / (n[0] - p[0]), 0, 1) : 0; return ok(p[j]) && ok(n[j]) ? p[j] + (n[j] - p[j]) * k : p[j]; };
    var hole = function (a, t) { var r = R[a], i = 0; while (i < r.length - 1 && r[i + 1][0] < t) i++; return !r[i] || t < r[0][0] - 1e-6 || !good(r[i]) || t > r[i][0] + 1e-6 && (!r[i + 1] || !good(r[i + 1])); };
    var first = Math.min.apply(0, arms.map(function (a) { return F[a][0][0]; }).concat(arms.length ? [] : [0])), last = ok(q.last) ? q.last : Math.max.apply(0, arms.map(function (a) { return F[a][F[a].length - 1][0]; }).concat(arms.length ? [] : [1]));
    var high = 0; arms.forEach(function (a) { F[a].forEach(function (r) { high = Math.max(high, ok(r[4]) ? r[4] : r[3]); }); });
    var N = q.top ? [q.top, q.step] : nice(high, q.slack), top = N[0], tick = steps(top, N[1]), val = q.val, long = !q.cal && !t0;
    /* two lines that run on top of each other are drawn as one line in both colors */
    var same = arms.length === 2 && F[0].every(function (e) { return Math.abs(e[3] - at(1, e[0], 3)) < top * .004; });
    return fit(narrow, 330, 560, function (W, sm) {
      /* the methods are named at the ends of their lines, or above the graph where the box is narrow. On a phone (narrow = true) the key of the page names them */
      var A = t0 + first - (q.pad || 0), Z = t0 + last, lines = q.lines || [], marks = q.marks || [last], who1 = legend(sm && narrow !== true ? arms : [], NM, W), t = who1[0] + (lines.length ? 36 : 14), ph = sm ? 226 : W > 800 ? 320 : 270, H = t + ph + (long ? 54 : 32), Y = function (v) { return t + ph * (1 - v / top); }, yc = function (a, u, j) { return Y(Math.min(at(a, u, j), top)); }, y0 = Y(0), k;
      var end = function (a) { return val(at(a, last, 3)); }, nm = arms.map(function (a) { return sm || !NM[a] ? [] : halve(NM[a], 96); }), tight = near(arms.map(function (a) { return yc(a, last, 3); }), 1 + Math.max.apply(0, [0].concat(nm.map(function (n) { return n.length; })))), l = Math.max(38, 10 + Math.max.apply(0, tick.map(function (v) { return tw(q.tick(v)); }))), r = (tight ? 31 : 15) + Math.max.apply(0, [20].concat(arms.map(function (a, i) { return Math.max.apply(0, [tw(end(a), 1)].concat(nm[i].map(function (s) { return tw(s); }))); })));
      var X = function (v) { return l + (W - l - r) * (v - A) / (Z - A); }, s = who1[1], back = arms.slice().reverse(), id = 'k' + (++seq);
      /* labels come first, so that every line can leave room for them */
      var no = [], words = '', heads = spread(lines.map(function (c) { return { x: X(t0 + c[0]), w: tw(c[1], 1), s: c[1] }; }), 10, 0, W), pins = [], taken = heads.map(function (c) { return area4(c.x, t - 15, c.s, 1, 'middle'); }), want = []; taken.push([-99, y0 - 1, W + 99, H + 99], [-99, t - 12, l - 6, y0 + 9]);
      if (o.unit && l - 5 + tw(o.unit) < (lines.length ? X(t0 + lines[0][0]) : W) - 8) { words += T(l - 5, t + 4.5, o.unit); no.push(area4(l - 5, t + 4.5, o.unit)); }
      arms.forEach(function (a) { marks.concat(q.start ? [first] : []).forEach(function (c) { var x = X(t0 + c), y = yc(a, c, 3); taken.push([x - 8.5, y - 8.5, x + 8.5, y + 8.5]); pins.push([x - 8, y - 8, x + 8, y + 8]); }); for (var x0 = X(t0 + first), y0a = yc(a, first, 3); x0 < X(Z); x0 += 3) { var y1a = yc(a, (x0 + 3 - l) / (W - l - r) * (Z - A) + A - t0, 3); taken.push([x0, Math.min(y0a, y1a) - 2.5, x0 + 3, Math.max(y0a, y1a) + 2.5]); y0a = y1a; } });
      marks.slice(0, -1).forEach(function (c) { arms.slice().sort(function (m, n) { return at(n, c, 3) - at(m, c, 3); }).forEach(function (a) { var x = X(t0 + c), y = yc(a, c, 3), v = val(at(a, c, 3)); want.push([[x, y - 13, 'middle'], [x + 5, y - 13, 'middle'], [x - 5, y - 13, 'middle'], [x + 9, y - 13, 'middle'], [x - 9, y - 13, 'middle'], [x, y + 22, 'middle'], [x + 12, y - 9, 'start'], [x + 12, y + 18, 'start'], [x - 12, y - 9, 'end'], [x - 12, y + 18, 'end'], [x + 12, y + 4.5, 'start'], [x - 12, y + 4.5, 'end']].map(function (p) { return { x: p[0], y: p[1], a: p[2], s: v, c: 's', boxes: [area4(p[0], p[1], v, 1, p[2])] }; })); }); });
      if (q.start && !q.mute && arms.length && X(t0 + marks[0]) - X(t0 + first) > 44) { var x0 = X(t0 + first) - 6.5, ys = arms.map(function (a) { return yc(a, first, 3); }), y1 = Math.min.apply(0, ys), y2 = Math.max.apply(0, ys), tries = []; [0, 5, 10, 15, 20, 26].forEach(function (d) { tries.push([x0, y1 - 14 - d]); if (d < 11) tries.push([x0, y2 + 22 + d], [x0, y1 + 22 + d], [x0, y2 - 14 - d]); }); want.unshift(tries.map(function (p) { return { x: p[0], y: p[1], a: 'start', s: 'planted', c: 'i', boxes: [area4(p[0], p[1], 'planted', 0, 'start').map(function (v, i) { return i === 2 ? v + 9 : v; })] }; })); }
      /* the point where one method overtakes the other */
      var rings = ''; if (arms.length === 2) (q.cross || []).filter(function (c) { return c[0] > first + .02 && c[0] < last - .02; }).slice(0, 3).forEach(function (c, i) {
        var x = X(t0 + c[0]), y = yc(0, c[0], 3); rings += '<circle cx="' + r1(x) + '" cy="' + r1(y) + '" r="9.5" fill="#fff" fill-opacity=".35" stroke="' + INK + '" stroke-width="2.2"/>'; taken.push([x - 11, y - 11, x + 11, y + 11]); pins.push([x - 11, y - 11, x + 11, y + 11]);
        if (!i) { var tries = []; [16, 30, 46, 64, 84, 106].forEach(function (d) { tries.push([x + 13, y - d, 'start'], [x, y - d - 4, 'middle'], [x + 13, y + d + 9, 'start'], [x - 13, y - d, 'end']); }); want.unshift(tries.map(function (p) { return { x: p[0], y: p[1], a: p[2], s: 'Lines cross', c: 's', boxes: [area4(p[0], p[1], 'Lines cross', 1, p[2])] }; })); }
      });
      /* a label that finds no free place is left out; its value is still in the tooltip */
      var busy = taken.slice(); settle(want, taken, W).forEach(function (p) { var b = p.boxes[0]; if (b[0] < l - 8 || b[2] > W || busy.some(function (u) { return lap(b, u) > 5; })) return; busy.push(b); words += T(p.x, p.y, p.s, { a: p.a, c: p.c }); no.push(b); });

      if (o.hot && !long) s += hotWeeks(X, A, Z, t, y0);
      s += grid(l, X(Z), Y, tick, q.tick, no);
      if (long) { for (k = 0; k <= last + .05; k++) s += T(X(k), y0 + 25, k, { a: 'middle' }); s += T(X((A + Z) / 2), y0 + 46, 'Years after planting', { a: 'middle' }); } else s += years(X, A, Z, y0) + T(l - 9, y0 + 23, 'Year', { a: 'end' });
      /* shading, cut at the top of the axis */
      var tone = function (a, i, j, c) { var out = '', p = [], n = [], close = function () { if (p.length > 1) out += shape(p.concat(n.reverse()), COL[a], c); p = []; n = []; }; R[a].forEach(function (e) { if (!ok(e[i]) || !ok(e[j])) return close(); p.push([X(t0 + e[0]), Y(e[j])]); n.push([X(t0 + e[0]), Y(e[i])]); }); close(); return out; };
      var shade = back.map(function (a) { return tone(a, 2, 4, .2); }).join('');
      s += shade + lines.map(function (c) { return rule(X(t0 + c[0]), t - 8, X(t0 + c[0]), y0, DASH, 1.4, '5 4', no.concat(pins)); }).join('') + heads.map(function (c) { return T(c.x, t - 15, c.s, { a: 'middle', c: 's' }); }).join('');
      s += back.map(function (a) { var out = '', p = [], close = function () { if (p.length) out += path(p, COL[a], 3, same && !a ? 'stroke-dasharray="9 12"' : ''); p = []; }; R[a].forEach(function (e) { if (good(e)) p.push([X(t0 + e[0]), Y(Math.min(e[3], top))]); else close(); }); close(); return out; }).join('');
      /* markers; two in the same place stand side by side */
      s += back.map(function (a) { return marks.concat(q.start ? [first] : []).map(function (c, i) { var y = yc(a, c, 3), dx = arms.length === 2 && Math.abs(y - yc(1 - a, c, 3)) < 11 ? (i === marks.length - 1 ? (a ? 0 : -13) : i >= marks.length ? (a ? 13 : 0) : a ? 6.5 : -6.5) : 0; return mark(X(t0 + c) + dx, y, a ? 6.9 : 6.7, a); }).join(''); }).join('');
      s += rings; var tail = ends(arms.map(function (a, i) { return { y: yc(a, last, 3), arm: a, t: [[end(a), 's']].concat(nm[i].map(function (n) { return [n, '']; })) }; }), X(Z) + 13, t - 9, H - 2, y0, tight);
      /* upright slices at least 24 px wide, so that any moment can be read. In yearly data each stands on a year of the data */
      var u0 = t0 + first, slices = [], sl = '', n = Math.max(3, Math.floor((X(Z) - X(u0)) / 26)), w = (Z - u0) / n, g, e = q.whole && arms.length ? F[arms[0]].map(function (r) { return t0 + r[0]; }) : [], px = 12 / (X(1) - X(0));
      if (e.length > 1) { n = e.length - 1; g = Math.min(n, Math.ceil(24 * n / (X(Z) - X(u0)))); while (n % g) g++; for (k = 0; k <= n; k += g) slices.push([k ? (e[k] + e[k - g]) / 2 : e[0] - px, k < n ? (e[k] + e[k + g]) / 2 : Z + px, e[k]]); }
      else for (k = 0; k < n; k++) slices.push([u0 + w * k, u0 + w * (k + 1), u0 + w * (k + .5)]);
      if (arms.length) slices.forEach(function (e, i) {
        var p = e[0], w = e[1] - p, m = e[2], name = ''; if (q.start && !i) { m = p; name = 'at planting'; } if (!q.whole) lines.forEach(function (c) { var u = t0 + c[0]; if (u >= p - 1e-6 && u <= p + w + 1e-6) { m = u; name = c[1]; } });
        sl += tip('<b>' + (long ? r1(m) + ' years after planting' : q.whole ? Math.floor(m + 1e-6) : month(m)) + '</b>' + (name ? ', ' + name.toLowerCase() : '') + arms.map(function (a) { if (hole(a, m - t0)) return '<br>' + esc(who(a)) + ': no value'; var g = function (j) { return esc(val(at(a, m - t0, j))); }; return '<br>' + esc(who(a)) + ': ' + g(3) + (o.unit ? ' ' + esc(o.unit) : '') + (ok(at(a, m - t0, 2)) ? ' (' + g(2) + ' to ' + g(4) + ')' : ''); }).join('') + '<br>' + (q.foot || 'Median run (middle half of the runs)'), box(X(p), t, X(p + w) - X(p), ph, 'transparent') + L(X(m), t, X(m), y0, INK, 1.2, '', 'class="hair"'));
      });
      return [H, s + words + tail + sl, q.say + ' ' + arms.map(function (a) { return who(a) + ': ' + (q.start ? val(F[a][0][3]) + ' at planting, ' : '') + marks.map(function (c, i) { return val(at(a, c, 3)) + (q.when ? q.when(c, i) : ' in ' + Math.floor(t0 + c + 1e-6)); }).join(', ') + ' in the median run, middle half of the runs ' + val(at(a, last, 2)) + ' to ' + val(at(a, last, 4)) + ' at the end'; }).join('. ') + '.' + (o.unit ? ' Unit: ' + o.unit + '.' : '')];
    });
  }
  var WHEN = function (c, i) { return i ? ' in March 2029' : ' in August 2028'; };
  function checksOf(c) { return (c || []).filter(ok); }
  function named(c) { return c.map(function (v, i) { return [v, i ? 'Optional survey' : 'Survey']; }); }
  /* Share alive through time */
  function fan(f, checks, narrow, o) { o = o || {}; var c = checksOf(checks); return series(f, narrow, { o: o, t0: o.t0, pad: o.t0 ? .14 : 0, top: 1, step: .25, tick: pct, val: pc, when: c.length ? WHEN : null, marks: c.length ? c : null, lines: named(c), last: c[c.length - 1], say: 'Modeled share alive ' + (o.t0 ? 'after planting in ' + month(o.t0) : 'against years after planting') + '.' }); }
  /* The years after planting, in calendar years. f[arm] = [[year, p10, p25, p50, p75, p90], ...]. whole: living area with deaths, growth and new corals counted. cycle: numbers alive. grown: size of a survivor */
  var NUM = function (v) { return v >= 1000 ? num(v) : String(v); };
  function whole(f, narrow, o) { o = o || {}; return series(f, narrow, { o: o, cal: true, start: true, mute: true, slack: 1, tick: NUM, val: two, marks: null, last: o.last, lines: o.lines, cross: o.cross, say: 'Living area for every 100 planted by year, with deaths, growth and reproduction counted.' + ((o.cross || []).length ? ' The lines cross in ' + month(o.cross[0][0]) + '.' : '') }); }
  function cycle(f, narrow, o) { o = o || {}; return series(f, narrow, { o: o, cal: true, slack: 1, tick: NUM, val: two, marks: null, last: o.last, lines: o.lines, say: 'Number alive for every 100 planted, by year.' }); }
  function grown(f, narrow, o) { o = o || {}; return series(f, narrow, { o: o, cal: true, start: true, mute: true, slack: 1, tick: NUM, val: two, marks: null, last: o.last, lines: o.lines, foot: 'Typical survivor (middle half)', say: 'Size of a survivor, by year.' }); }

  /* One row: where most runs end up. q = [p10, p25, p50, p75, p90] */
  function strip(q, arm, narrow) {
    return fit(narrow, 330, 520, function (W) {
      var a = 9, w = W - 18, X = function (v) { return a + w * clamp(v, 0, 1); }, y = 34, c = COL[arm], v = pc(q[2]), h = tw(v, 1) / 2, s = '';
      [0, .25, .5, .75, 1].forEach(function (k) { s += L(X(k), y - 13, X(k), y + 13, GRID) + T(clamp(X(k), tw(pct(k)) / 2, W - tw(pct(k)) / 2), y + 31, pct(k), { a: 'middle' }); });
      s += L(X(0), y, X(1), y, BASE) + box(X(q[0]), y - 7, Math.max(4, X(q[4]) - X(q[0])), 14, '#fff', 'rx="7"') + box(X(q[0]), y - 7, Math.max(4, X(q[4]) - X(q[0])), 14, c, 'rx="7" fill-opacity=".24"') + box(X(q[1]), y - 7, Math.max(4, X(q[3]) - X(q[1])), 14, c, 'rx="7" fill-opacity=".5"');
      s += mark(X(q[2]), y, 9, arm) + T(clamp(X(q[2]), h, W - h), y - 17, v, { a: 'middle', c: 's halo' });
      return [y + 36, tip('<b>' + esc(v) + '</b> in the median run<br>Middle half of the runs: ' + esc(pc(q[1])) + ' to ' + esc(pc(q[3])) + '<br>Four in five runs: ' + esc(pc(q[0])) + ' to ' + esc(pc(q[4])), box(0, y - 20, W, 42, 'transparent') + s), 'Share alive: ' + v + ' in the median run, middle half of the runs ' + pc(q[1]) + ' to ' + pc(q[3]) + ', four in five runs ' + pc(q[0]) + ' to ' + pc(q[4])];
    });
  }

  /* ---------- reproduction and life cycle ---------- */
  /* From planting to first reproduction. rows: [{name, sub, start, first, last, note, arm, on}] */
  function repro(rows, narrow, o) {
    o = o || {}; rows = rows || []; var A = o.from || 2027, Z = o.to || 2036, E = o.end;
    return fit(narrow, 330, 860, function (W, sm) {
      var col = sm ? 0 : Math.min(W * .34, 28 + Math.max.apply(0, [80].concat(rows.map(function (q) { return Math.max(tw(q.name, 1) * 1.02, tw(q.sub || '')); })))), l = sm ? 1 : col, r = 12, X = function (v) { return l + (W - l - r) * (v - A) / (Z - A); }, k = X(1) - X(0), t = 26, y = t, no = [], bars = '', top = '', s = '', v, say = [];
      rows.forEach(function (q) {
        var on = q.on && (q.arm === 0 || q.arm === 1), c = on ? COL[q.arm] : GREY, arm = q.arm === 1 ? 1 : 0, note = q.note || '', has = ok(q.first), a = ok(q.start) ? q.start : A, early = has && ok(E) && q.first <= E, far = ok(q.last) ? Math.max(q.last, q.first) : q.first, out = has && far > Z, late = has && q.first > Z, one = '', two = 0, w = tw(q.name, 1) * 1.02;
        if (sm) {
          two = q.sub && w + 6 + tw(q.sub) > W - 4 ? 16 : 0; one = '<text x="0" y="' + r1(y + 13) + '" class="b">' + esc(q.name) + (q.sub && !two ? '<tspan class="q" dx="6">' + esc(q.sub) + '</tspan>' : '') + '</text>' + (two ? T(0, y + 29, q.sub) : '');
          no.push([0, y + 2, w + (q.sub && !two ? 7 + tw(q.sub) : 0), y + 17]); if (two) no.push([0, y + 18, tw(q.sub), y + 33]);
        }
        var y1 = y + (sm ? 30 : 14.5) + two, yn = y + (sm ? 52 : 37) + two, h = (sm ? (has && note ? 74 : 54) : 52) + two, x; if (!sm) { var z1 = wrap(q.name, (col - 24) / 1.02, 1), z2 = q.sub ? wrap(q.sub, col - 24) : []; one = z1.map(function (e, i) { return T(0, y + 19 + 16 * i, e, { c: 'b' }); }).join('') + z2.map(function (e, i) { return T(0, y + 37 + 16 * (z1.length - 1 + i), e); }).join(''); h += 16 * Math.max(0, z1.length + z2.length - 2); }
        if (has) {
          bars += box(X(a), y1 - 5.5, Math.min(X(Z), X(far)) - X(a), 11, tint(c, .27), 'rx="5.5"');
          if (ok(q.last) && !late && far > q.first) bars += box(X(q.first), y1 - 5.5, Math.min(X(Z), X(far)) - X(q.first), 11, tint(c, .62), 'rx="5.5"');
          if (out) one += path([[X(Z) + 4, y1 - 4.5], [X(Z) + 8.5, y1], [X(Z) + 4, y1 + 4.5]], c, 2.4);
          if (!late) one += dot(X(q.first), y1, arm ? 9 : 8.8, arm, 'fill="#fff"') + dot(X(q.first), y1, arm ? 7 : 6.8, arm, 'class="m" fill="' + (early ? c : '#fff') + '" stroke="' + c + '" stroke-width="2.4"');
          /* the note stands under its marker and keeps clear of the line at the project end */
          if (note) { if (late) note += ', ' + Math.floor(q.first); w = tw(note); x = late ? W - w : X(q.first) - 8; if (ok(E) && x - 6 < X(E) && x + w + 6 > X(E)) x = q.first <= E ? X(E) - 7 - w : X(E) + 7; x = clamp(x, l, W - w); one += T(x, yn, note, { c: 'i' }); no.push(area4(x, yn, note)); }
        } else if (note) { x = X(a); one += T(x, y1 + 4.5, note); no.push(area4(x, y1 + 4.5, note)); }
        top += tip('<b>' + esc(q.name) + '</b>' + (q.sub ? ', ' + esc(q.sub) : '') + '<br>Planted ' + month(a) + (has ? '<br>' + esc(cap(q.note || 'first reproduction')) + ': ' + month(q.first) + (ok(q.last) ? ' at the earliest, usually by ' + month(q.last) : '') : '<br>' + esc(cap(q.note || 'no date found'))), box(0, y - 3, W, h - (sm ? 10 : 4), 'transparent', 'rx="7"') + one, '', 1);
        say.push(q.name + (q.sub ? ', ' + q.sub : '') + (has ? ': ' + (q.note || 'first reproduction') + ' from ' + month(q.first) : ': ' + (q.note || 'no date found'))); y += h;
      });
      y -= sm ? 12 : 8; for (v = Math.ceil(A); v <= Z; v++) s += rule(r1(X(v)), t - 8, r1(X(v)), y, GRID, 1, '', no) + (v < Z ? T(X(v + .5), 13, k > 40 ? v : '’' + String(v).slice(2), { a: 'middle' }) : '');
      if (ok(E)) { var e = 'Project ends, ' + month(E - .001), q = tw(e, 1) / 2; bars += rule(r1(X(E)), t - 8, r1(X(E)), y + 4, DASH, 1.4, '5 4', no); top += T(clamp(X(E), q, W - q), y + 19, e, { a: 'middle', c: 's' }); }
      return [y + (ok(E) ? 25 : 4), s + bars + top, 'Expected first reproduction, ' + A + ' to ' + Z + '. ' + say.join('. ') + '.' + (ok(E) ? ' The project ends in ' + month(E - .001) + '.' : '')];
    });
  }

  /* an arrow as thick as the yearly share it stands for, and a loop that comes back to its own box */
  function wide(v) { return 1.5 + 8 * clamp(v, 0, 1); }
  function head(x, y, a, w, c) { var h = 6 + w * .85, b = 3.8 + w * .75, X = x - h * Math.cos(a), Y = y - h * Math.sin(a); return '<path d="M' + r1(x) + ' ' + r1(y) + 'L' + r1(X - b * Math.sin(a)) + ' ' + r1(Y + b * Math.cos(a)) + 'L' + r1(X + b * Math.sin(a)) + ' ' + r1(Y - b * Math.cos(a)) + 'Z" fill="' + c + '" stroke="' + c + '" stroke-width="1" stroke-linejoin="round"/>'; }
  function arrow(x1, y1, x2, y2, w, c) { var a = Math.atan2(y2 - y1, x2 - x1), h = 5 + w * .85; return L(x1, y1, x2 - h * Math.cos(a), y2 - h * Math.sin(a), c, r1(w)) + head(x2, y2, a, w, c); }
  /* a dotted path with rounded corners */
  function bend(p, c) { var d = 'M' + r1(p[0][0]) + ' ' + r1(p[0][1]), i; for (i = 1; i < p.length - 1; i++) { var a = p[i - 1], b = p[i], e = p[i + 1], u = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, v = Math.hypot(e[0] - b[0], e[1] - b[1]) || 1, q = Math.min(11, u, v / 2); d += 'L' + r1(b[0] - (b[0] - a[0]) / u * q) + ' ' + r1(b[1] - (b[1] - a[1]) / u * q) + 'Q' + r1(b[0]) + ' ' + r1(b[1]) + ' ' + r1(b[0] + (e[0] - b[0]) / v * q) + ' ' + r1(b[1] + (e[1] - b[1]) / v * q); } return '<path d="' + d + 'L' + r1(p[i][0]) + ' ' + r1(p[i][1]) + '" fill="none" stroke="' + c + '" stroke-width="2.2" stroke-dasharray=".1 5.4" stroke-linecap="round"/>'; }
  /* Life cycle by size. stages: [{name, size, stay, up, down, die}], yearly shares; o = {breaks, breed, recruits}.
     Neither the arrows nor the boxes use the colors of the two methods. */
  function life(stages, narrow, o) {
    o = o || {}; var st = stages || [], n = st.length, UP = INK, DOWN = '#6b8591', STAY = '#c2ced3', DIE = '#a7b5bb', list = function (v, d) { return Array.isArray(v) ? v.map(function (q, i) { return q === true ? i : q; }).filter(ok) : ok(v) ? st.map(function (_, i) { return i; }).slice(v) : d; };
    var breed = o.recruits || o.breed !== undefined ? list(o.breed, [n - 1]) : [], B = o.breaks, from = B ? list(B.from, [n - 1]) : [], into = B && ok(B.to) ? B.to : 0; from = from.filter(function (i) { return i > into; }); breed = breed.filter(function (i) { return i > 0; });
    var per = function (v) { v *= 100; return v < 1 ? 'under 1' : v < 10 ? String(r1(v)) : num(v); }, tale = function (v, word, who) { return typeof v === 'string' ? v : word + (ok(v) ? ', ' + per(v) + ' a year per 100 ' + who : ''); };
    var newer = breed.length ? tale(o.recruits, o.newWord || 'new corals from spawning', o.adultWord || 'breeding colonies') : '', broke = from.length ? tale(ok(B) || typeof B === 'string' ? B : B.v, o.brokeWord || 'broken pieces that reattach', o.largeWord || 'large colonies') : '';
    var say = 'Life cycle by size, yearly shares. ' + st.map(function (q) { return q.name + ': ' + [[q.stay, 'stay'], [q.up, 'grow'], [q.down, 'shrink'], [q.die, 'die']].filter(function (p) { return ok(p[0]) && p[0] > 0; }).map(function (p) { return pc(p[0]) + ' ' + p[1]; }).join(', '); }).join('. ') + (newer ? '. ' + cap(newer) : '') + (broke ? '. ' + cap(broke) : '') + '.';
    return fit(narrow, 330, 760, function (W, sm) {
      var has = function (v) { return ok(v) && v > 0; }, bw = clamp(24 + Math.max.apply(0, [50].concat(st.map(function (q) { return Math.max(tw(q.name, 1), tw(q.size || '')); }))), 92, 158), g = n > 1 ? (W - n * bw - 2) / (n - 1) : 0, s = '', top = '';
      var node = function (x, y, w, h, q) { var z = q.size ? wrap(q.size, w - 10) : [], m = y + h / 2 + 4.5 - 8.5 * z.length; return box(x, y, w, h, '#e4eff1', 'rx="14"') + T(x + w / 2, m, q.name, { a: 'middle', c: 's' }) + z.map(function (e, i) { return T(x + w / 2, m + 17 * (i + 1) - (i ? 1 : 0), e, { a: 'middle' }); }).join(''); };
      if (!sm && (g >= 60 || n === 1)) {
        /* left to right, small to large */
        if (g > 124) { bw = Math.min(190, (W - 2 - (n - 1) * 124) / n); g = n > 1 ? Math.min(150, (W - n * bw - 2) / (n - 1)) : 0; }
        var gap = (W - n * bw - (n - 1) * g) / 2, tall = function (i) { return 46 + (n > 1 ? 28 * i / (n - 1) : 0); }, y0 = (newer ? 46 : 0) + 48, cy = y0 + tall(n - 1) / 2, x = function (i) { return gap + i * (bw + g); }, H = cy + tall(n - 1) / 2 + 47, bus = 27, low = H + 13, side = function (i) { return x(i) + 17; };
        st.forEach(function (q, i) {
          var a = cy - tall(i) / 2, b = cy + tall(i) / 2, mid = x(i) + bw / 2, cu = newer && (!i || breed.indexOf(i) >= 0) ? Math.max(mid, side(i) + 41) : mid, cd = broke && (i === into || from.indexOf(i) >= 0) ? Math.max(mid, side(i) + 38) : mid, w; s += node(x(i), a, bw, tall(i), q);
          if (has(q.stay)) { w = wide(q.stay); s += '<path d="M' + r1(cu - 11) + ' ' + r1(a - 3) + 'V' + r1(a - 13) + 'A11 11 0 0 1 ' + r1(cu + 11) + ' ' + r1(a - 13) + 'V' + r1(a - 3 - 5 - w * .85) + '" fill="none" stroke="' + STAY + '" stroke-width="' + r1(w) + '"/>' + head(cu + 11, a - 2.5, Math.PI / 2, w, STAY) + T(cu, a - 30 - w / 2, pc(q.stay) + ' stay', { a: 'middle', c: 'i' }); }
          if (has(q.die)) s += arrow(cd, b + 3, cd, b + 27, wide(q.die), DIE) + T(cd, b + 43, pc(q.die) + ' die', { a: 'middle', c: 'i' });
          if (i < n - 1) { var m = x(i) + bw + g / 2, d = has(st[i + 1].down); if (has(q.up)) s += arrow(x(i) + bw + 5, cy - (d ? 9 : 0), x(i) + bw + g - 5, cy - (d ? 9 : 0), wide(q.up), UP) + T(m, cy - (d ? 36 : 28), 'grow', { a: 'middle' }) + T(m, cy - (d ? 20 : 12), pc(q.up), { a: 'middle', c: 's' }); if (d) s += arrow(x(i) + bw + g - 5, cy + 9, x(i) + bw + 5, cy + 9, wide(st[i + 1].down), DOWN) + T(m, cy + 30, pc(st[i + 1].down), { a: 'middle', c: 's' }) + T(m, cy + 46, 'shrink', { a: 'middle' }); }
        });
        var word = function (txt, a, b, y) { var w = tw(txt) / 2; return T(clamp((a + b) / 2, w, W - w), y, txt, { a: 'middle', c: 'i' }); };
        if (newer) { breed.forEach(function (i, j) { var far = i === Math.max.apply(0, breed); top += bend(far ? [[side(i), cy - tall(i) / 2 - 4], [side(i), bus], [side(0), bus], [side(0), cy - tall(0) / 2 - 13]] : [[side(i), cy - tall(i) / 2 - 4], [side(i), bus + 5]], INK); }); top += head(side(0), cy - tall(0) / 2 - 3, Math.PI / 2, 2, INK) + word(newer, side(0), side(Math.max.apply(0, breed)), 14); }
        if (broke) { from.forEach(function (i) { var far = i === Math.max.apply(0, from); top += bend(far ? [[side(i), cy + tall(i) / 2 + 4], [side(i), low], [side(into), low], [side(into), cy + tall(into) / 2 + 13]] : [[side(i), cy + tall(i) / 2 + 4], [side(i), low - 5]], DOWN); }); top += head(side(into), cy + tall(into) / 2 + 3, -Math.PI / 2, 2, DOWN) + word(broke, side(into), side(Math.max.apply(0, from)), low + 21); H = low + 26; }
        return [H, top + s, say];
      }
      /* on a phone: small at the bottom, large at the top, so that growth goes up */
      var lane = newer && broke ? 38 : newer || broke ? 24 : 1, by = [], yy = 1, i; bw = Math.min(Math.max(bw, W * .42), 170, W - lane - 98);
      for (i = n - 1; i >= 0; i--) { by[i] = [yy, 50 + (n > 1 ? 12 * i / (n - 1) : 0) + (st[i].size ? 16 * (wrap(st[i].size, bw - 10).length - 1) : 0)]; yy += by[i][1] + (i ? 52 : 0); }
      var xb = lane, xr = lane + bw, cx = xb + bw * .28, mid = function (i) { return by[i][0] + by[i][1] / 2; };
      st.forEach(function (q, i) {
        var a = by[i][0], h = by[i][1], c = a + h / 2, w; s += node(xb, a, bw, h, q);
        if (has(q.stay)) { w = wide(q.stay) * .8; s += '<path d="M' + r1(xr + 3) + ' ' + r1(c - 22) + 'H' + r1(xr + 15) + 'A8 8 0 0 1 ' + r1(xr + 15) + ' ' + r1(c - 6) + 'H' + r1(xr + 8 + w * .85) + '" fill="none" stroke="' + STAY + '" stroke-width="' + r1(w) + '"/>' + head(xr + 2.5, c - 6, Math.PI, w, STAY) + T(xr + 36, c - 9.5, pc(q.stay) + ' stay', { c: 'i' }); }
        if (has(q.die)) s += arrow(xr + 3, c + 13, xr + 29, c + 13, wide(q.die) * .8, DIE) + T(xr + 36, c + 17.5, pc(q.die) + ' die', { c: 'i' });
        if (i < n - 1) { var d = has(st[i + 1].down), u = by[i + 1][0] + by[i + 1][1], m = (u + a) / 2; if (has(q.up)) s += arrow(cx - (d ? 9 : 0), a - 4, cx - (d ? 9 : 0), u + 4, wide(q.up), UP); if (d) s += arrow(cx + 9, u + 4, cx + 9, a - 4, wide(st[i + 1].down), DOWN); s += (has(q.up) ? T(cx + 27, m + (d ? -4 : 4.5), pc(q.up) + ' grow', { c: 'i' }) : '') + (d ? T(cx + 27, m + 13.5, pc(st[i + 1].down) + ' shrink', { c: 'i' }) : ''); }
      });
      var x1 = 4, x2 = newer && broke ? 19 : 4, end = yy + 4, put = function (txt, c) { wrap(cap(txt), W - 32).forEach(function (z, j) { if (!j) top += bend([[2, end + 16], [12, end + 16], [24, end + 16]], c); top += T(32, end + 20.5, z, { c: 'i' }); end += 17; }); end += 6; };
      if (newer) { breed.forEach(function (i) { top += bend(i === Math.max.apply(0, breed) ? [[xb - 4, mid(i) - 8], [x1, mid(i) - 8], [x1, mid(0) + 9], [xb - 13, mid(0) + 9]] : [[xb - 4, mid(i) - 8], [x1 + 5, mid(i) - 8]], INK); }); top += head(xb - 3, mid(0) + 9, 0, 2, INK); }
      if (broke) { from.forEach(function (i) { top += bend(i === Math.max.apply(0, from) ? [[xb - 4, mid(i) + 8], [x2, mid(i) + 8], [x2, mid(into) - 9], [xb - 13, mid(into) - 9]] : [[xb - 4, mid(i) + 8], [x2 + 5, mid(i) + 8]], DOWN); }); top += head(xb - 3, mid(into) - 9, 0, 2, DOWN); }
      if (newer) put(newer, INK); if (broke) put(broke, DOWN);
      return [end + 2, top + s, say];
    });
  }

  /* ---------- what moves the result ---------- */
  /* One bar for each assumption, from its low to its high setting, around the result as it stands. rows: [{label, lo: {v, t}, hi: {v, t}, trust: [level, why]}].
     trust: three small bars after the label for the strength of the evidence, with the reason as their tooltip */
  function tornado(rows, base, narrow, o) {
    o = o || {}; rows = (rows || []).filter(function (q) { return q && (q.lo && ok(q.lo.v) || q.hi && ok(q.hi.v)); }); var f = o.fmt || pct, c = o.arm === 0 || o.arm === 1 ? COL[o.arm] : '#5f7f8c', word = o.mid === undefined ? 'As it stands' : o.mid;
    return fit(narrow, 330, 760, function (W, sm) {
      var all = [base]; rows.forEach(function (q) { [q.lo, q.hi].forEach(function (e) { if (e && ok(e.v)) all.push(e.v); }); }); all = all.filter(ok); var mn = Math.min.apply(0, all), mx = Math.max.apply(0, all); if (!(mx > mn)) { mn -= .05; mx += .05; }
      var room = function (q) { return q.trust && LEVEL[q.trust[0]] ? 23 : 0; }, col = sm ? 0 : Math.min(W * .36, 18 + Math.max.apply(0, [60].concat(rows.map(function (q) { return tw(q.label) + room(q); })))), lab = rows.map(function (q) { var l = wrap(q.label, (sm ? W : col - 16) - room(q)); return l.length === 2 ? halve(q.label, 1) : l; });
      var raw = (mx - mn) / (sm ? 3 : 5), e = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10)), stp = [1, 2, 2.5, 5, 10].map(function (k) { return k * e; }).filter(function (k) { return k >= raw * .8 && (f !== pct || Math.abs(k * 100 - Math.round(k * 100)) < 1e-6); })[0] || e * 10, d0 = Math.floor(mn / stp + 1e-9) * stp, d1 = Math.ceil(mx / stp - 1e-9) * stp; if (mn >= 0 && mn < (mx - mn) * .5) d0 = 0;
      /* what stands at the two ends of each bar. On a phone long words take two lines, so that the bars keep their length */
      var side = rows.map(function (q) {
        var p = [q.lo, q.hi].filter(function (z) { return z && ok(z.v); }).map(function (z) { return { v: z.v, t: z.t || '' }; }).sort(function (m, n) { return m.v - n.v; }), none = { v: base, t: '' };
        if (p.length === 1) p = p[0].v < base ? [p[0], none] : [none, p[0]];
        else if (p[1].v < base) p = [{ v: p[0].v, t: [p[0].t, p[1].t].filter(Boolean).join(', ') }, none]; else if (p[0].v > base) p = [none, { v: p[1].v, t: [p[0].t, p[1].t].filter(Boolean).join(', ') }];
        return p.map(function (z) { var l = z.t ? sm ? halve(z.t, 64) : [z.t] : []; return { v: z.v, l: l, w: Math.max.apply(0, [0].concat(l.map(function (e) { return tw(e); }))) }; });
      });
      /* the scale gives way until these words fit beside their bars */
      var tick = steps(d1 - d0, stp).map(function (v) { return +(v + d0).toPrecision(8); }), a = col + Math.max(4, tw(f(d0)) / 2), b = W - tw(f(d1)) / 2, a0 = a, b0 = b, X = function (v) { return a + (b - a) * (v - d0) / (d1 - d0 || 1); }, k;
      for (k = 0; k < 60; k++) side.forEach(function (p) { var lx = X(Math.min(p[0].v, base)) - 9 - p[0].w - col, rx = W - X(Math.max(p[1].v, base)) - 9 - p[1].w; if (lx < 0 && b - a > (b0 - a0) * .45) a -= lx * .5; if (rx < 0 && b - a > (b0 - a0) * .45) b += rx * .5; });
      var t = 34, y = t, g = '', bars = '', no = [], say = [], xb = r1(X(base));
      rows.forEach(function (q, i) {
        var p = side[i], n = lab[i].length, two = p[0].l.length > 1 || p[1].l.length > 1, h = sm ? 16 * n + (two ? 46 : 34) : Math.max(38, 16 * n + 14), y1 = sm ? y + 16 * n + (two ? 18 : 11) : y + h / 2, one = '', lo = q.lo && ok(q.lo.v) ? q.lo.v : base, hi = q.hi && ok(q.hi.v) ? q.hi.v : base, far = Math.abs(lo - base) >= Math.abs(hi - base), trusted = false, row;
        var seg = function (v, k) { var x = X(v), l = Math.min(xb, x), w = Math.max(Math.abs(x - xb), v === base ? 0 : 1.5), e = Math.min(4, w); return '<path d="' + (x < xb ? 'M' + r1(l + w) + ' ' + r1(y1 - 7.5) + 'h' + r1(e - w) + 'q' + -e + ' 0 ' + -e + ' ' + e + 'v' + (15 - 2 * e) + 'q0 ' + e + ' ' + e + ' ' + e + 'h' + r1(w - e) : 'M' + r1(l) + ' ' + r1(y1 - 7.5) + 'h' + r1(w - e) + 'q' + e + ' 0 ' + e + ' ' + e + 'v' + (15 - 2 * e) + 'q0 ' + e + ' ' + -e + ' ' + e + 'h' + r1(e - w)) + 'z" fill="' + tint(c, k) + '"/>'; };
        /* light for the low setting, dark for the high one; the longer bar goes underneath when both fall on one side */
        if (lo !== hi || lo !== base) bars += far ? seg(lo, .42) + seg(hi, .82) : seg(hi, .82) + seg(lo, .42);
        lab[i].forEach(function (z, j) {
          var yy = sm ? y + 13 + 16 * j : y1 + 4.5 + 16 * (j - (n - 1) / 2), w = tw(z), b = area4(0, yy, z), e = q.trust || [], why = e[1]; one += T(0, yy, z, { c: 'i' });
          if (j === n - 1 && room(q)) { b[2] += 23; trusted = trusted || !!why; one += '<g class="tb" transform="translate(' + r1(w + 7) + ' ' + r1(yy - 11.5) + ')" role="img" aria-label="' + esc('Evidence: ' + e[0] + (why ? '. ' + why : '')) + '"' + (why ? ' tabindex="-1" data-tip="' + esc('<b>Evidence: ' + e[0] + '</b><br>' + esc(why)) + '"' : '') + '><rect x="-5" y="-6" width="24.2" height="25" rx="6" fill="transparent"/>' + three(LEVEL[e[0]], INK) + '</g>'; }
          no.push(b);
        });
        var put = function (z, x, an) { z.l.forEach(function (e, j) { var yy = y1 + 4.5 + 15 * (j - (z.l.length - 1) / 2); one += T(x, yy, e, { a: an }); no.push(area4(x, yy, e, 0, an)); }); };
        put(p[0], Math.max(Math.min(X(p[0].v), xb) - 9, col + p[0].w), 'end'); put(p[1], Math.min(Math.max(X(p[1].v), xb) + 9, W - p[1].w));
        row = tip('<b>' + esc(q.label) + '</b>' + [q.lo, q.hi].map(function (z) { return z && ok(z.v) ? '<br>' + esc(cap(z.t || '')) + ': ' + esc(f(z.v)) : ''; }).join('') + '<br>' + esc(word || 'Now') + ': ' + esc(f(base)), box(0, y, W, h - 2, 'transparent', 'rx="7"') + one, '', 1);
        g += room(q) ? row.replace('role="img"', 'role="group"') : row; /* a row that holds a second mark is a group, so that both can be read out */
        say.push(q.label + ', ' + [q.lo, q.hi].filter(function (z) { return z && ok(z.v); }).map(function (z) { return (z.t ? z.t + ' ' : '') + f(z.v); }).join(' to ')); y += h;
      });
      var wide1 = Math.max.apply(0, tick.map(function (v) { return tw(f(v)); })), skip = tick.length > 1 && X(tick[1]) - X(tick[0]) < wide1 + 7 ? 2 : 1, s = tick.map(function (v, i) { var x = r1(X(v)); return i % skip ? '' : rule(x, t - 4, x, y + 3, GRID, 1, '', no) + T(clamp(x, tw(f(v)) / 2, W - tw(f(v)) / 2), y + 21, f(v), { a: 'middle' }); }).join('');
      var top = (word ? word + ', ' : '') + f(base), hw = tw(top, 1) / 2;
      return [y + 27, s + bars + rule(xb, t - 8, xb, y + 3, '#fff', 4.4, '', no) + rule(xb, t - 8, xb, y + 3, INK, 1.8, '', no) + T(clamp(xb, hw, W - hw), t - 15, top, { a: 'middle', c: 's' }) + g, 'Effect of each assumption. ' + (word || 'Now') + ': ' + f(base) + '. ' + say.join('. ') + '.'];
    });
  }

  /* ---------- small marks for text and keys ---------- */
  var LEVEL = { strong: 3, fair: 2, thin: 1 };
  function three(n, c) { return [0, 1, 2].map(function (i) { return '<rect x="' + r1(i * 5.2) + '" y="' + (8 - i * 4) + '" width="3.8" height="' + (5 + i * 4) + '" rx="1.2" fill="' + c + '"' + (i < n ? '' : ' fill-opacity=".24"') + '/>'; }).join(''); }
  /* How far a number can be trusted: three bars, filled 3 for strong, 2 for fair, 1 for thin. why: the reason, shown as a tooltip */
  function trust(level, why) {
    var n = LEVEL[level] || 0, s = three(n, 'currentColor'), word = n ? 'Evidence: ' + level : 'Evidence: none found';
    return '<svg class="trust" viewBox="0 0 14.2 13" role="img" aria-label="' + esc(word + (why ? '. ' + why : '')) + '"' + (why ? ' tabindex="0" data-tip="' + esc('<b>' + word + '</b><br>' + esc(why)) + '"' : '') + '><rect x="-5" y="-6" width="24" height="25" fill="transparent"/>' + s + '</svg>';
  }
  /* one entry of a key, drawn exactly as in the graphs */
  function glyph(k) {
    var w = 18, h = 16, s = '', g = function (r, a, h, c) { return dot(9, 8, r, a, h ? 'fill="#fff" stroke="' + (c || COL[a]) + '" stroke-width="2.2"' : 'fill="' + (c || COL[a]) + '"'); }, sw = function (c, o) { return box(0, 2.5, 18, 11, c, 'rx="4"' + (o ? ' fill-opacity="' + o + '"' : '')); };
    if (k === 'a' || k === 'b') s = g(6.4, k === 'b' ? 1 : 0); if (k === 'open-a' || k === 'open-b') s = g(5.4, k === 'open-b' ? 1 : 0, 1);
    if (k === 'near') { w = 38; s = dot(9, 8, 5.4, 0, 'fill="' + COL[0] + '" stroke="' + INK + '" stroke-width="2.4"') + dot(28, 8, 5.4, 1, 'fill="' + COL[1] + '" stroke="' + INK + '" stroke-width="2.4"'); }
    if (k === 'size') { w = 59; h = 22; s = dot(5.6, 11, size(30), 0, 'fill="' + GREY + '"') + dot(23, 11, size(500), 0, 'fill="' + GREY + '"') + dot(46, 11, size(1e4), 0, 'fill="' + GREY + '"'); }
    if (k === 'solid') s = dot(9, 8, 6.2, 0, 'fill="' + INK + '"'); if (k === 'slate') s = dot(9, 8, 6.2, 0, 'fill="' + COL[2] + '"'); if (k === 'open-s') s = dot(9, 8, 5.4, 0, 'fill="#fff" stroke="' + COL[2] + '" stroke-width="2.4"'); if (k === 'near-s') s = dot(9, 8, 6.6, 0, 'fill="#fff" stroke="' + INK + '" stroke-width="2"') + dot(9, 8, 3.6, 0, 'fill="' + COL[2] + '"'); if (k === 'wind') { w = 14; s = [0, 1, 2].map(function (i) { return L(2 + i * 5, 2.5, 2 + i * 5, 13.5, i === 2 ? INK : '#8fa3ab', 3.2, '', 'stroke-linecap="round"'); }).join(''); }
    if (k === 'nino' || k === 'nino3') s = '<circle cx="9" cy="8" r="4" fill="' + (k === 'nino3' ? INK : '#fff') + '" stroke="' + INK + '" stroke-width="1.9"/>';
    if (k === 'ring') s = '<circle cx="9" cy="8" r="4.8" fill="#fff" stroke="' + INK + '" stroke-width="2"/>';
    if (k === 'near-a' || k === 'near-b') s = dot(9, 8, 5.4, k === 'near-b' ? 1 : 0, 'fill="' + COL[k === 'near-b' ? 1 : 0] + '" stroke="' + INK + '" stroke-width="2.4"');
    if (k === 'gone') s = dot(9, 8, 3, 0, 'fill="' + GONE + '"'); if (k === 'open') s = dot(9, 8, 5.4, 0, 'fill="#fff" stroke="' + GREY + '" stroke-width="2.4"'); if (k === 'pale') s = dot(9, 8, 6.2, 0, 'fill="' + tint(GREY, .45) + '"');
    if (k === 'beyond') s = path([[7, 3.5], [11.5, 8], [7, 12.5]], GREY, 2.2); if (k === 'dots') s = L(2, 8, 17, 8, DASH, 3, '1 6.5', 'stroke-linecap="round"'); if (k === 'hur' || k === 'ts') s = swirl(9, 8, k === 'hur', .86);
    if (k === 'low') s = sw('#5f7f8c', .42); if (k === 'high') s = sw('#5f7f8c', .82); if (k === 'now') { w = 8; s = L(4, 0, 4, 16, INK, 2.2); } if (k === 'usual') { w = 8; s = L(4, 1, 4, 15, '#5d717c', 1.6, '3 2.6'); } if (k === 'up') s = sw('#2e7d4f'); if (k === 'same') s = sw('#8fa9b3');
    if (k === 'hot') s = sw(HOT, .5); if (k === 'draw') s = sw('#d5e6e9'); if (k === 'half') s = sw('#5d717c', .42); if (k === 'most') s = sw('#5d717c', .2);
    if (/^h\d+$/.test(k)) s = sw(heatColor(+k.slice(1))); if (k === 'range') { w = 12; s = box(1, 7, 10, 9, '#bf5a3c', 'rx="2"') + L(6, 2, 6, 14, '#fff', 4.6, '', 'stroke-linecap="round"') + L(6, 2, 6, 14, INK, 1.7, '', 'stroke-linecap="round"'); } if (k === 'tick') { w = 14; s = [4, 9, 13].map(heatColor).map(function (c, i) { return L(2 + i * 5, 2.5, 2 + i * 5, 13.5, c, 3.2, '', 'stroke-linecap="round"'); }).join(''); }
    if (k === 'line') s = L(1, 8, 17, 8, DASH, 3, '', 'stroke-linecap="round"'); if (k === 'wait') s = box(0, 3, 18, 10, DASH, 'rx="5" fill-opacity=".28"'); if (k === 'window') s = box(0, 3, 18, 10, DASH, 'rx="5" fill-opacity=".62"'); if (k === 'before') s = g(6, 0, 0, DASH); if (k === 'later') s = g(5.4, 0, 1, DASH);
    return '<svg class="kg" width="' + w + '" height="' + h + '" style="width:' + w + 'px;height:' + h + 'px" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true">' + s + '</svg>';
  }
  /* the entries of a key: [[glyph, words], ...] */
  function key(list) { return list.map(function (q) { return '<span>' + glyph(q[0]) + esc(q[1]) + '</span>'; }).join(''); }

  /* ---------- one parent or many ---------- */
  /* Each parent colony has a letter and a color. The letter is what the divers write down, the color is the individual behind it. */
  var KINC = ['#1f5f99', '#b3261e', '#2e7d4f', '#7b3fa0', '#8a5a00', '#c2407e', '#44545e', '#0e7490', '#9c4a21', '#4a49b5', '#5d6b00', '#8c1d56'];
  function letter(i) { return String.fromCharCode(65 + i); }
  /* which individual stands behind each of n parents, when a share of them are copies of others */
  function kin(n, share) { var k = Math.max(1, Math.round(1 + (n - 1) * (1 - share))), o = [], i; for (i = 0; i < n; i++) o.push(i < k ? i : (i * 5 + 1) % k); return o; }
  /* a small branched coral */
  function twig(x, y, c, k) { return '<path transform="translate(' + r1(x) + ' ' + r1(y) + ') scale(' + (k || 1) + ')" d="M0 8V1M0 4L-5 -2V-7M0 1L4.6 -4V-8M-2.6 .8L-7.4 -1.6M0 1V-6" fill="none" stroke="' + c + '" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"/>'; }
  /* a coral raised from spawn: a small round polyp */
  function polyp(x, y, c) { var s = '', i; for (i = 0; i < 8; i++) { var a = i * Math.PI / 4; s += 'M' + r1(x + 3.4 * Math.cos(a)) + ' ' + r1(y + 3.4 * Math.sin(a)) + 'L' + r1(x + 7.6 * Math.cos(a)) + ' ' + r1(y + 7.6 * Math.sin(a)); } return '<path d="' + s + '" stroke="' + c + '" stroke-width="2.4" stroke-linecap="round" fill="none"/><circle cx="' + x + '" cy="' + y + '" r="4.2" fill="' + c + '"/><circle cx="' + x + '" cy="' + y + '" r="1.5" fill="#fff"/>'; }
  /* the two questions of the method step: many individuals on the left, copies of one on the right */
  function ask(k) {
    var s = box(0, 0, 240, 96, '#eadfc6') + box(8, 8, 108, 80, '#fbdcb8', 'rx="8"') + box(124, 8, 108, 80, '#bfe0e3', 'rx="8"'), i;
    for (i = 0; i < 8; i++) { var x = i % 4 * 25, y = Math.floor(i / 4) * 36; s += k === 'bred' ? polyp(24.5 + x, 30 + y, KINC[i]) : twig(24.5 + x, 30 + y, KINC[i]); s += twig(140.5 + x, 30 + y, KINC[0]); }
    return '<svg viewBox="0 0 240 96" aria-hidden="true">' + s + '</svg>';
  }
  /* where the parents come from: 0 side by side, 1 spread over one reef, 2 one from each reef */
  function reefs(k, ids) {
    var s = box(0, 0, 200, 112, '#cfe5e6'), n = ids.length, i, P = [], blob = function (x, y, a, b) { return '<path d="M' + (x - a) + ' ' + y + 'c0 ' + -b * .9 + ' ' + a * .7 + ' ' + -b * 1.2 + ' ' + a + ' ' + -b + 's' + a * 1.1 + ' ' + b * .2 + ' ' + a + ' ' + b + 's' + -a * .5 + ' ' + b * 1.1 + ' ' + -a + ' ' + b + 's' + -a + ' ' + -b * .1 + ' ' + -a + ' ' + -b + 'z" fill="#e8dbbd" stroke="#cbb98d" stroke-width="1.4"/>'; };
    if (k < 2) s += blob(100, 56, 86, 44); if (k === 2) { var cols = n > 8 ? 4 : n > 4 ? Math.ceil(n / 2) : n, rows = Math.ceil(n / cols); for (i = 0; i < n; i++) { var x = 200 * (i % cols + .5) / cols + (Math.floor(i / cols) % 2 ? 5 : -5), y = 112 * (Math.floor(i / cols) + .5) / rows + (i % 2 ? 4 : -4); s += blob(x, y, Math.min(19, 78 / cols), Math.min(16, 44 / rows)); P.push([x, y]); } }
    if (k === 0) for (i = 0; i < n; i++) { var a = i * 2.4, r = 5.2 * Math.sqrt(i + .4) * 1.75; P.push([92 + r * Math.cos(a), 56 + r * .8 * Math.sin(a)]); }
    if (k === 1) for (i = 0; i < n; i++) { var c1 = Math.ceil(n / 2), up = i < c1, m = up ? c1 : n - c1, j = up ? i : i - c1; P.push([100 + (m > 1 ? (j / (m - 1) - .5) * (up ? 124 : 112) : 0), up ? 42 + (j % 2 ? -6 : 3) : 71 + (j % 2 ? 6 : -2)]); }
    return '<svg viewBox="0 0 200 112" aria-hidden="true">' + s + P.map(function (p, i) { return twig(p[0], p[1], KINC[ids[i]], n > 8 && k === 2 ? .82 : .95); }).join('') + '</svg>';
  }
  /* how many of the colonies sampled were copies. pts: [share, place, counts, study]; other: the same for the other species, drawn hollow */
  function copies(pts, other, narrow) {
    return fit(narrow, 300, 300, function (W) {
      var a = 9, w = W - 18, X = function (v) { return a + w * v; }, all = pts.map(function (p) { return [p, 0]; }).concat(other.map(function (p) { return [p, 1]; })), P = pile(all.map(function (q) { return { x: X(q[0][0]), y: 0, r: q[1] ? 5.5 : 7, q: q }; }), 12, 1), y = 12 + Math.max.apply(0, P.map(function (p) { return Math.abs(p.y); })), s = L(X(0), y, X(1), y, BASE);
      [0, .5, 1].forEach(function (v) { s += L(X(v), y - 11, X(v), y + 11, GRID) + T(clamp(X(v), tw(pct(v)) / 2, W - tw(pct(v)) / 2), y + 29, pct(v), { a: 'middle' }); });
      s += P.map(function (p) { var e = p.q[0], cy = r1(p.y + y); return tip('<b>' + pct(e[0]) + ' were copies</b><br>' + e[1] + '<br>' + e[2], '<circle cx="' + r1(p.x) + '" cy="' + cy + '" r="12" fill="transparent"/><circle class="m" cx="' + r1(p.x) + '" cy="' + cy + '" r="' + p.r + '" ' + (p.q[1] ? 'fill="#fff" stroke="' + GREY + '" stroke-width="2"' : 'fill="' + INK + '" stroke="#fff" stroke-width="1.8"') + '/>'); }).join('');
      return [y + 34, s, 'Share of the colonies sampled that were copies of another: ' + pts.map(function (e) { return pct(e[0]) + ' at ' + e[1]; }).join(', ')];
    });
  }
  /* four blocks, each with a mixed plot and a plot of one parent. ids: the individual behind each letter; one: the same parent in every block */
  function kinds(ids, one, per, narrow) {
    return fit(narrow, 330, 960, function (W, sm) {
      var n = ids.length, cols = sm ? 2 : 4, gap = sm ? 14 : 22, bw = (W - gap * (cols - 1)) / cols, pw = (bw - 14) / 2, m = Math.max(3, Math.min(8, per)), rc = pw > 84 ? 3 : 2, rr = Math.ceil(m / rc), r = Math.min(10.5, (pw - 8) / rc / 2 - 1.5), ph = rr * (2 * r + 5) + 12, s = '', b, i, t = 0, bh = ph + 34;
      var coral = function (x, y, k, arm) { return (arm ? dot(x, y, r * 1.04, 1, 'fill="' + KINC[ids[k]] + '" stroke="#fff" stroke-width="1.3"') : dot(x, y, r, 0, 'fill="' + KINC[ids[k]] + '" stroke="#fff" stroke-width="1.3"')) + '<text x="' + r1(x) + '" y="' + r1(y + 4.2) + '" text-anchor="middle" style="fill:#fff;font-weight:650;font-size:' + (r < 9 ? 11 : 12) + 'px">' + letter(k) + '</text>'; };
      for (b = 0; b < 4; b++) {
        var x0 = (b % cols) * (bw + gap), y0 = Math.floor(b / cols) * (bh + 16), p = one ? 0 : b % n;
        s += box(x0, y0, bw, bh, '#f3ecdc', 'rx="10"');
        [0, 1].forEach(function (arm) { var x1 = x0 + 5 + arm * (pw + 4), y1 = y0 + 5; s += box(x1, y1, pw, ph, arm ? '#bfe0e3' : '#fbdcb8', 'rx="7"') + T(x1 + pw / 2, y1 + ph + 18, arm ? (sm ? 'Parent ' : 'One parent, ') + letter(p) : 'Mixed', { a: 'middle', c: 'i' }); for (i = 0; i < m; i++) { var k = arm ? p : t++ % n; s += coral(x1 + 4 + (i % rc + .5) * (pw - 8) / rc, y1 + 6 + (Math.floor(i / rc) + .5) * (ph - 12) / rr, k, arm); } });
      }
      return [Math.ceil(4 / cols) * (bh + 16) - 14, s, 'Four blocks. Each holds a mixed plot with fragments of ' + n + ' parents in turn and a plot of a single parent' + (one ? ', the same one in every block.' : ', a different one in each block.')];
    });
  }
  /* survival by parent colony in published plantings: one row for each planting, one mark for each parent */
  function byparent(rows, narrow) {
    return fit(narrow, 330, 640, function (W, sm) {
      var l = sm ? 0 : Math.min(W * .46, 300), a = l + 9, w = W - a - 12, X = function (v) { return a + w * v; }, rh = sm ? 98 : 64, y = 4, s = '', say = [];
      [0, .25, .5, .75, 1].forEach(function (v) { s += L(X(v), 4, X(v), 4 + rows.length * rh, v ? GRID : BASE) + T(clamp(X(v), l + tw(pct(v)) / 2, W - tw(pct(v)) / 2), 4 + rows.length * rh + 20, pct(v), { a: 'middle' }); });
      rows.forEach(function (q, i) {
        var y0 = y + i * rh, yc = sm ? y0 + 68 : y0 + rh / 2, t = wrap(q.sub, sm ? W : l - 14), v = q.v.slice().sort(function (m, n) { return m - n; }), top = sm ? y0 + 15 : yc - (t.length * 16) / 2 + 4; if (i) s += L(0, y0, W, y0, GRID);
        s += '<g>' + (sm ? box(0, y0 + 2, W, 16 * t.length + 20, '#fff', 'fill-opacity=".9"') : '') + T(0, top, q.name + ', ' + q.n.split(',')[0], { c: 's' }) + t.map(function (z, j) { return T(0, top + 16 * (j + 1), z); }).join('') + '</g>' + L(X(v[0]), yc, X(v[v.length - 1]), yc, tint(INK, .35), 2.4);
        s += pile(v.map(function (e) { return { x: X(e), y: yc, r: 6 }; }), 11).map(function (p, j) { return tip('<b>' + pct(v[j]) + ' alive</b><br>' + (q.ends ? (j ? 'The best of eight parents' : 'The poorest of eight parents') : 'One of ' + q.n) + '<br>' + q.name + ', ' + q.sub, '<circle cx="' + r1(p.x) + '" cy="' + r1(p.y) + '" r="12" fill="transparent"/><circle class="m" cx="' + r1(p.x) + '" cy="' + r1(p.y) + '" r="' + (q.ends ? 7 : 6) + '" fill="' + (q.ends ? '#fff' : INK) + '" stroke="' + (q.ends ? INK : '#fff') + '" stroke-width="' + (q.ends ? 2.4 : 1.8) + '"/>'); }).join('');
        say.push(q.name + ', ' + q.sub + ': ' + pct(v[0]) + ' to ' + pct(v[v.length - 1]) + ' alive, depending on the parent');
      });
      return [4 + rows.length * rh + 26, s, say.join('. ') + '.'];
    });
  }
  /* plots by the share of their corals alive. h[arm]: shares of plots with none, under a quarter, to half, to three quarters, over three quarters alive */
  function plotsBy(h, names, narrow) {
    return fit(narrow, 330, 620, function (W, sm) {
      var N = sm ? ['None', 'Under 25', '25 to 50', '50 to 75', 'Over 75'] : ['None', 'Under 25%', '25% to 50%', '50% to 75%', 'Over 75%'], leg = legend([0, 1], names, W), t = leg[0] + 12, l = 42, ph = 168, y0 = t + ph, top = nice(Math.max.apply(0, h[0].concat(h[1])), 1.12), Y = function (v) { return y0 - ph * v / top[0]; }, k = (W - l) / 5, bw = Math.min(34, k * .36), s = leg[1] + grid(l, W, Y, steps(top[0], top[1]), pct);
      N.forEach(function (n, i) { var x = l + (i + .5) * k; s += T(x, y0 + 21, n, { a: 'middle', c: k < 58 ? 'z' : '' }); [0, 1].forEach(function (a) { var v = h[a][i], bx = x + (a ? 1 : -1) * (bw / 2 + 1); s += tip('<b>' + esc(pc(v)) + ' of the plots</b><br>' + esc(names[a]) + '<br>Alive: ' + n.toLowerCase() + (sm && i ? '%' : ''), box(bx - bw / 2 - 1, t, bw + 2, ph, 'transparent') + (v > 0 ? bar(bx, y0, bw, Math.max(1.5, y0 - Y(v)), COL[a]) : ''), '', 1) + (v > .03 ? T(bx, Y(v) - 6, Math.round(v * 100), { a: 'middle', c: 'z' }) : ''); }); });
      return [y0 + (sm ? 46 : 30), s + (sm ? T(l + (W - l) / 2, y0 + 41, 'Share of the plot alive (%)', { a: 'middle' }) : ''), 'Plots by share alive. ' + [0, 1].map(function (a) { return names[a] + ': ' + N.map(function (n, i) { return n + ' ' + pc(h[a][i]); }).join(', '); }).join('. ') + '.'];
    });
  }
  /* one simulated run, parent by parent. rows: [{k: letter index, id, a: [alive, planted] in mixed plots, b: the same in plots of its own}] */
  function perParent(rows, names, narrow) {
    return fit(narrow, 330, 620, function (W, sm) {
      var leg = legend([0, 1], names, W), t = leg[0] + 6, rh = 27, l = 34, a = l + 9, w = W - a - 12, X = function (v) { return a + w * v; }, yb = t + rows.length * rh, s = leg[1];
      [0, .25, .5, .75, 1].forEach(function (v) { s += L(X(v), t, X(v), yb, v ? GRID : BASE) + T(clamp(X(v), a + tw(pct(v)) / 2 - 9, W - tw(pct(v)) / 2), yb + 20, pct(v), { a: 'middle' }); });
      rows.forEach(function (q, i) { var y = t + (i + .5) * rh, sh = function (z) { return z && z[1] ? z[0] / z[1] : null; }, u = [sh(q.a), sh(q.b)], in2 = [q.a, q.b]; s += '<circle cx="11" cy="' + r1(y) + '" r="10.5" fill="' + KINC[q.id] + '"/><text x="11" y="' + r1(y + 4.4) + '" text-anchor="middle" style="fill:#fff;font-weight:650;font-size:12px">' + letter(q.k) + '</text>' + (ok(u[0]) && ok(u[1]) ? L(X(u[0]), y, X(u[1]), y, tint(INK, .3), 2.4) : '');
        [0, 1].forEach(function (b) { if (!ok(u[b])) return; s += tip('<b>Parent ' + letter(q.k) + ': ' + pct(u[b]) + ' alive</b><br>' + in2[b][0] + ' of ' + in2[b][1] + ' ' + esc(names[b].toLowerCase()), '<circle cx="' + r1(X(u[b])) + '" cy="' + r1(y) + '" r="12" fill="transparent"/>' + mark(X(u[b]), y, b ? 6.4 : 6.8, b)); }); });
      return [yb + 26, s, 'Share alive by parent. ' + rows.map(function (q) { return letter(q.k) + ': ' + [q.a, q.b].map(function (z, i) { return z && z[1] ? pct(z[0] / z[1]) + (i ? ' alone' : ' in the mix') : ''; }).filter(Boolean).join(', '); }).join('. ') + '.'];
    });
  }

  root.CHART = { survival: survival, waffle: waffle, timeline: timeline, storms: storms, heat: heat, toll: toll, dose: dose, WINDAX: WINDAX, plan: plan, thumb: thumb, fan: fan, whole: whole, grown: grown, two: two, month: month, strip: strip, repro: repro, cycle: cycle, life: life, tornado: tornado, kin: kin, letter: letter, ask: ask, reefs: reefs, copies: copies, kinds: kinds, byparent: byparent, plotsBy: plotsBy, perParent: perParent, trust: trust, key: key, glyph: glyph, dot: dot, COL: COL, esc: esc, pct: pct };
})();
