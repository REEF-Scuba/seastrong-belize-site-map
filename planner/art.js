/* Pictures for the planting planner: one pane per species (side by side they join into a single shore-to-sea view),
   the growing plant or coral that marks each step, and the planting plan. Uses the hero's drawing tools. */
(function () {
  'use strict';
  var A = window.SSHero.art, rnd = A.rnd, n = A.n, P = A.P, path = A.path, g = A.g, cub = A.cub, taper = A.taper, smooth = A.smooth, wobble = A.wobble, scallop = A.scallop, leaf = A.leaf;
  var ID = 'art-', W = 400, H = 250;
  function url(k) { return 'url(#' + ID + k + ')'; }
  function grad(id, stops, x2, y2) { return '<linearGradient id="' + ID + id + '" x1="0" y1="0" x2="' + (x2 || 0) + '" y2="' + (y2 === undefined ? 1 : y2) + '">' + stops.map(function (s) { return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' + (s[2] !== undefined ? ' stop-opacity="' + s[2] + '"' : '') + '/>'; }).join('') + '</linearGradient>'; }
  /* Shared gradients live once in the page. */
  function install() {
    if (document.getElementById(ID + 'svg')) return;
    var d = document.createElement('div'); d.innerHTML = '<svg id="' + ID + 'svg" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">' +
      A.defs(ID).replace('</defs>', A.fishDefs(ID) + grad('mud', [[0, '#a08a6c'], [.25, '#8f7a5d'], [1, '#75634c']]) + grad('mud2', [[0, '#94805f'], [.3, '#7f6c50'], [1, '#695843']]) + grad('soil', [[0, '#a99a6d'], [.25, '#97845d'], [1, '#7a6a4c']]) +
        grad('sand', [[0, '#f1e2b9'], [.3, '#e8d5a4'], [1, '#d9c08c']]) + grad('rock', [[0, '#a8957a'], [.4, '#8d7d69'], [1, '#6c6a5f']]) +
        grad('lag', [[0, '#a9e2da'], [.5, '#7fcfcb'], [1, '#58b5b8']]) + grad('lag2', [[0, '#93d8d3'], [.5, '#62bdc0'], [1, '#3d9fa8']]) + grad('deep2', [[0, '#7dcdcd'], [.45, '#3f9fae'], [1, '#1d6a87']]) +
        grad('shallow', [[0, '#8fd6cf', .75], [1, '#5fb9b6', .85]]) + '</defs>') + '</svg>';
    document.body.insertBefore(d.firstChild, document.body.firstChild);
  }

  /* ---------- trees ---------- */
  var GREEN = { red: ['#3e4c24', '#56682e', '#6b7b3a', '#8b9a49', '#48592a', '#7f8f40'], black: ['#3b4b38', '#52654a', '#6a7d5d', '#93a583', '#46583f', '#a3b192'], white: ['#4b5a24', '#6b7d30', '#86983d', '#aab955', '#5a6c2a', '#b7c465'] };
  function crown(c, r, pal, k, len) {
    var shadow = '', base = '', mid = '', light = '', d1 = '', d2 = '', cl = [], tries = 0, i;
    while (cl.length < k && tries++ < 400) { var ux = r() * 2 - 1, uy = r() * 2 - 1; if (ux * ux + uy * uy <= 1) cl.push([c[0] + ux * c[2] * .76, c[1] + uy * c[3] * .62 - 2, (c[2] * .16 + r() * c[2] * .1)]); }
    cl.push([c[0] - c[2] * .84, c[1] + c[3] * .22, c[2] * .17], [c[0] + c[2] * .86, c[1] + c[3] * .18, c[2] * .17], [c[0], c[1] - c[3] * .72, c[2] * .2]);
    cl.forEach(function (C) { var q = C[2]; shadow += scallop(C[0] - 3, C[1] + 6, q, q * .86, 9, r, .3); base += scallop(C[0], C[1], q * .96, q * .82, 9, r, .3); if (C[1] < c[1] + c[3] * .25) mid += scallop(C[0] + 3, C[1] - 4, q * .74, q * .6, 8, r, .3); if (C[0] > c[0] - c[2] * .3 && C[1] < c[1]) light += scallop(C[0] + 6, C[1] - 8, q * .42, q * .32, 7, r, .3); });
    for (i = 0; i < 30; i++) { var an = Math.PI * (-.1 + r() * 1.2), lf = leaf(c[0] + Math.cos(an) * c[2] * (.86 + r() * .12), c[1] + Math.sin(an) * c[3] * (.9 + r() * .14) + 2, len + r() * 4, len * .3, an + (r() - .5) * .9); if (r() < .55) d1 += lf; else d2 += lf; }
    for (i = 0; i < 16; i++) d2 += leaf(c[0] + (r() * .9 - .1) * c[2] * .8, c[1] - r() * c[3] * .7, len, len * .28, -1.2 + r() * 1.6);
    return path(shadow, { fill: pal[0] }) + path(base, { fill: pal[1] }) + path(mid, { fill: pal[2] }) + path(light, { fill: pal[3], opacity: .9 }) + path(d1, { fill: pal[4] }) + path(d2, { fill: pal[5] });
  }
  function limbs(x, y0, c, col, w, r) { var s = path(taper(cub([x, y0], [x + 1, y0 - (y0 - c[1]) * .4], [c[0] - 2, c[1] + 34], [c[0], c[1] + 4], 12), w, w * .5), { fill: col }); for (var i = 0; i < 3; i++) { var a = [x + (c[0] - x) * .4, y0 - (y0 - c[1]) * (.42 + i * .12)], tx = c[0] + (i - 1) * c[2] * .55, ty = c[1] + 6 - r() * 12; s += path(taper(cub(a, [a[0] + (tx - a[0]) * .4, a[1] - 8], [tx, ty + 14], [tx, ty], 10), w * .45, 1.8), { fill: col }); } return s; }
  function propagule(x, y, len, tilt, tone) { var s = 'M' + P(-1.3, 0) + 'C' + P(-2.8, len * .4) + ' ' + P(-3, len * .8) + ' ' + P(0, len) + 'C' + P(3, len * .8) + ' ' + P(2.8, len * .4) + ' ' + P(1.3, 0) + 'Z'; return g(path(s, { fill: tone || url('prop'), stroke: '#4f5a25', 'stroke-width': .7 }) + path(wobble(0, 0, 2.8, 2.4, 7, rnd(3), .2), { fill: '#6b4a2b' }), { transform: 'translate(' + n(x) + ' ' + n(y) + ') rotate(' + (tilt || 0) + ')' }); }
  function stilt(x, top, ey, reach, side, w, r) { var ex = x + side * reach, l = cub([x + side * 2, top], [x + side * reach * .44, top - 12 - r() * 8], [ex - side * reach * .12, top + (ey(ex) - top) * .22], [ex, ey(ex) + 8], 18); return path(taper(l, w, w * .55), { fill: '#6c5141' }) + path(smooth(l.slice(1, 11), false), { fill: 'none', stroke: '#9b7b5f', 'stroke-width': 1, 'stroke-opacity': .55 }); }
  function seedlingR(x, y, h, r) { var s = path(taper(cub([x, y + 4], [x - 1, y - h * .3], [x + 1, y - h * .6], [x, y - h], 8), 4.6, 2.4), { fill: '#7a8a3b' }), L = ''; for (var k = 0; k < 3; k++) for (var q = -1; q <= 1; q += 2) L += leaf(x, y - h + k * h * .17, h * (.34 - k * .03), h * .07, (q < 0 ? Math.PI : 0) - q * (.62 - k * .2)); return s + path(L, { fill: '#7f8f40', stroke: '#48592a', 'stroke-width': .7 }) + (h > 30 ? stilt(x, y - h * .28, function () { return y; }, 10, -1, 2.6, r) + stilt(x, y - h * .24, function () { return y; }, 9, 1, 2.6, r) : ''); }
  function land(pts, fill, line) { var t = smooth(pts, false); return path(t + 'L' + W + ' ' + (H + 10) + 'L0 ' + (H + 10) + 'Z', { fill: fill }) + path(t, { fill: 'none', stroke: line, 'stroke-width': 2, 'stroke-opacity': .5 }); }
  function yAt(pts) { return function (x) { for (var i = 1; i < pts.length; i++) if (pts[i][0] >= x) { var a = pts[i - 1], b = pts[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return pts[pts.length - 1][1]; }; }
  function sway(inner, t, d) { return g(inner, { 'class': 'sway', style: '--t:' + n(t) + 's;--d:-' + n(d) + 's' }); }

  function red() {
    var r = rnd(12), G = [[-10, 236], [60, 233], [150, 226], [240, 216], [320, 205], [410, 194]], y = yAt(G), s = '<rect width="' + W + '" height="190" fill="' + url('sky') + '"/>', i, back = '', front = '';
    s += path('M-10 176C60 150 120 158 180 150S320 128 410 140V200H-10Z', { fill: '#b9cfc3', opacity: .8 }) + '<rect y="176" width="' + W + '" height="80" fill="' + url('shallow') + '"/>';
    for (i = 0; i < 11; i++) { var one = stilt(236, 148 - r() * 26, y, 34 + 88 * (i + r()) / 11, i % 2 ? 1 : -1, 6.4, r); if (r() < .4) front += one; else back += one; }
    s += back + limbs(236, 152, [238, 74, 118, 50], '#5d4637', 11, r) + land(G, url('mud'), '#5f4d38') + front + crown([238, 74, 118, 48], r, GREEN.red, 22, 9);
    s += propagule(178, 112, 30, 0) + propagule(262, 118, 34, 0) + propagule(306, 106, 27, 0);
    s += seedlingR(64, y(64), 46, r) + seedlingR(104, y(104), 34, r) + propagule(28, 179, 22, 78);
    s += path('M0 176H350L' + G.slice(1, 5).reverse().map(function (q) { return P(q[0], q[1] - 1); }).join('L') + 'L0 235Z', { fill: '#7fcac6', opacity: .28 }) + path('M-10 177Q15 173 40 177T90 177T140 177T190 177T240 177T290 177T336 178', { fill: 'none', stroke: '#eefaf7', 'stroke-width': 2.4, 'stroke-opacity': .9 });
    return s + g(A.fish(ID, 'juv', r, false), { transform: 'translate(140 212) scale(.95)' }) + g(A.fish(ID, 'juv', r, false), { transform: 'translate(118 205) scale(.8)' }) + g(A.fish(ID, 'juv', r, false), { transform: 'translate(160 203) scale(.78)' });
  }
  function black() {
    var r = rnd(33), G = [[-10, 195], [90, 190], [200, 187], [300, 182], [410, 176]], y = yAt(G), s = '<rect width="' + W + '" height="200" fill="' + url('sky') + '"/>' + path('M-10 142C80 126 160 138 230 130S340 118 410 124V200H-10Z', { fill: '#b9cfc3', opacity: .8 }), i, d = '', d2 = '';
    s += limbs(212, 190, [210, 76, 112, 52], '#4c4338', 15, r) + limbs(78, 194, [72, 122, 52, 30], '#564c40', 7, r) + crown([72, 120, 54, 28], r, GREEN.black, 13, 7) + crown([210, 74, 112, 50], r, GREEN.black, 22, 9);
    s += land(G, url('mud2'), '#4b3d2b');
    for (i = 0; i < 150; i++) { var x = r() * W, yy = y(x) + 2 + r() * 26, h = 8 + r() * 13; (r() < .5 ? d += 'M' + P(x, yy) + 'l' + P((r() - .5) * 2, -h) : d2 += 'M' + P(x, yy) + 'l' + P((r() - .5) * 2, -h)); }
    s += path(d2, { stroke: '#43382b', 'stroke-width': 3, 'stroke-linecap': 'round', fill: 'none' }) + path(d, { stroke: '#6f5f4a', 'stroke-width': 2.4, 'stroke-linecap': 'round', fill: 'none' });
    for (i = 0; i < 5; i++) s += path(wobble(40 + i * 82 + r() * 20, y(40 + i * 82) + 32 + r() * 10, 22 + r() * 10, 3, 9, r, .2), { fill: '#9fd3d0', opacity: .55 });
    return s;
  }
  function white() {
    var r = rnd(58), G = [[-10, 177], [90, 172], [200, 166], [300, 158], [410, 150]], y = yAt(G), s = '<rect width="' + W + '" height="190" fill="' + url('sky') + '"/>' + path('M-10 126C60 118 150 124 220 112S330 96 410 104V200H-10Z', { fill: '#b4ccba', opacity: .9 }), i, t = '';
    s += limbs(150, 172, [146, 72, 96, 48], '#7b6a55', 11, r) + limbs(168, 171, [186, 88, 60, 32], '#6f5f4b', 7, r) + limbs(330, 157, [334, 98, 48, 28], '#6b5a48', 6, r);
    s += crown([334, 96, 48, 27], r, GREEN.black, 12, 7) + crown([186, 88, 58, 30], r, GREEN.white, 12, 7) + crown([146, 70, 96, 46], r, GREEN.white, 21, 8) + land(G, url('soil'), '#6b5a3d');
    for (i = 0; i < 110; i++) { var x = r() * W, yy = y(x) + 2 + r() * r() * 50, h = 7 + r() * 11; t += 'M' + P(x, yy) + 'q' + P((r() - .4) * 4, -h * .6) + ' ' + P((r() - .35) * 9, -h); }
    return s + path(t, { stroke: '#8a9a48', 'stroke-width': 1.8, 'stroke-linecap': 'round', fill: 'none' }) + seedlingW(56, y(56) + 14, 28) + seedlingW(262, y(262) + 12, 24);
  }
  function seedlingW(x, y, h) { var L = ''; for (var k = 0; k < 3; k++) for (var q = -1; q <= 1; q += 2) L += leaf(x, y - h + k * h * .24, h * .38, h * .1, (q < 0 ? Math.PI : 0) - q * (.6 - k * .2)); return path(taper([[x, y + 2], [x, y - h * .5], [x, y - h]], 3, 1.8), { fill: '#7b6a45' }) + path(L, { fill: '#9fb04c', stroke: '#5a6c2a', 'stroke-width': .7 }); }

  /* ---------- seagrass ---------- */
  function sea(G, fill, top) { return '<rect width="' + W + '" height="' + H + '" fill="' + url(fill) + '"/>' + (top ? path('M-10 ' + top + 'Q20 ' + (top - 5) + ' 50 ' + top + 'T110 ' + top + 'T170 ' + top + 'T230 ' + top + 'T290 ' + top + 'T350 ' + top + 'T410 ' + top + 'V-10H-10Z', { fill: '#dcefe9' }) + path('M-10 ' + top + 'Q20 ' + (top - 5) + ' 50 ' + top + 'T110 ' + top + 'T170 ' + top + 'T230 ' + top + 'T290 ' + top + 'T350 ' + top + 'T410 ' + top, { fill: 'none', stroke: '#fff', 'stroke-width': 2.4 }) : '') + path('M70 0L128 0L58 250L-20 250ZM214 0L262 0L200 250L130 250ZM330 0L392 0L346 250L262 250Z', { fill: '#fff', opacity: .1 }); }
  function runner(G, w, col) { var y = yAt(G), p = []; for (var x = -10; x <= 410; x += 20) p.push([x, y(x) + 15 + Math.sin(x / 23) * 2]); var s = path(smooth(p, false), { fill: 'none', stroke: col, 'stroke-width': w, 'stroke-linecap': 'round' }), h = '', r = rnd(8); for (x = 4; x < 400; x += 11) h += 'M' + P(x, y(x) + 16) + 'q' + P((r() - .5) * 8, 9) + ' ' + P((r() - .5) * 12, 14 + r() * 14); return path(h, { fill: 'none', stroke: '#8a6f45', 'stroke-width': 1.1, 'stroke-opacity': .7 }) + s; }
  function turf(G, seed, step, blades, h0, h1, w, cols, round) {
    var r = rnd(seed), y = yAt(G), s = '';
    for (var x = 6; x < 398; x += step * (.75 + r() * .5)) { var d = ['', ''], k = blades[0] + Math.floor(r() * (blades[1] - blades[0] + 1)); for (var i = 0; i < k; i++) { var a = (i - (k - 1) / 2) * .13 + (r() - .5) * .12, h = h0 + r() * (h1 - h0), b = (r() - .5) * 14 + a * 26; d[r() < .5 ? 0 : 1] += 'M' + P((i - (k - 1) / 2) * w * .5, 4) + 'Q' + P(Math.sin(a) * h * .3 + b, -h * .55) + ' ' + P(Math.sin(a) * h + b * .4, -Math.cos(a) * h); } s += g(sway(path(d[0], { fill: 'none', stroke: cols[0], 'stroke-width': w, 'stroke-linecap': round ? 'round' : 'butt' }) + path(d[1], { fill: 'none', stroke: cols[1], 'stroke-width': w * .9, 'stroke-linecap': round ? 'round' : 'butt' }), 2.8 + r() * 1.2, x / 90), { transform: 'translate(' + n(x) + ' ' + n(y(x)) + ')' }); }
    return s;
  }
  function ripples(G, seed, k) { var r = rnd(seed), y = yAt(G), d = ''; for (var i = 0; i < k; i++) { var x = r() * W, yy = y(x) + 22 + r() * 30; d += 'M' + P(x, yy) + 'q' + P(9, -4) + ' ' + P(18, 0); } return path(d, { fill: 'none', stroke: '#c5a96d', 'stroke-width': 1.3, opacity: .7, 'stroke-linecap': 'round' }); }
  function shoal() { var G = [[-10, 192], [120, 196], [260, 201], [410, 207]]; return sea(G, 'lag', 34) + land(G, url('sand'), '#b08f55') + runner(G, 3, '#a58a4f') + turf(G, 5, 8, [3, 5], 26, 46, 2.3, ['#7fb86a', '#5fa060'], true) + ripples(G, 4, 12) + g(A.fish(ID, 'juv', rnd(2), true), { transform: 'translate(300 120)' }) + g(A.fish(ID, 'juv', rnd(2), true), { transform: 'translate(326 111) scale(.85)' }); }
  function turtle() {
    var G = [[-10, 206], [130, 210], [270, 213], [410, 217]], y = yAt(G), r = rnd(77), back = '', x;
    for (x = 0; x < 400; x += 5) back += 'M' + P(x, y(x) + 2) + 'q' + P((r() - .5) * 9, -30) + ' ' + P((r() - .5) * 10, -44 - r() * 34);
    var conch = path('M286 214C288 204 300 199 310 205L304 208C307 211 306 214 302 214Z', { fill: '#e9c9a0', stroke: '#a9805a', 'stroke-width': .9 });
    return sea(G, 'lag2', 14) + path(back, { fill: 'none', stroke: '#5f9d6d', 'stroke-opacity': .6, 'stroke-width': 4 }) + land(G, url('sand'), '#b08f55') + runner(G, 7, '#b0925a') + turf(G, 15, 13, [3, 5], 50, 92, 6.2, ['#4c9a5b', '#3a7c48'], true) + conch + ripples(G, 9, 10);
  }
  function manatee() {
    var G = [[-10, 216], [130, 219], [270, 224], [410, 230]], b = '#8b8378', d = '#5f584f';
    var m = path('M-92 4C-84 -26 -46 -40 -4 -38C32 -36 58 -26 74 -10C84 -8 92 0 91 8C90 16 80 20 70 18C54 28 20 34 -12 32C-48 30 -80 20 -92 4Z', { fill: b, stroke: d, 'stroke-width': 1.6 }) + path('M-86 6C-104 -8 -132 -14 -140 -2C-144 8 -128 22 -108 20C-98 19 -90 14 -86 6Z', { fill: '#7f776c', stroke: d, 'stroke-width': 1.6 }) +
      path('M22 24C18 38 26 54 38 56C46 56 46 44 42 34C40 28 34 22 22 24Z', { fill: '#7b7368', stroke: d, 'stroke-width': 1.4 }) + path('M-70 -14C-40 -30 10 -32 50 -20', { fill: 'none', stroke: '#b3aa9d', 'stroke-width': 5, 'stroke-opacity': .6, 'stroke-linecap': 'round' }) + path('M-40 26C-10 30 24 28 50 20', { fill: 'none', stroke: '#6b6459', 'stroke-width': 3, 'stroke-opacity': .5, 'stroke-linecap': 'round' }) +
      '<circle cx="66" cy="-6" r="2.4" fill="#26221d"/>' + path('M84 4q4 1 5 4M80 13q5 2 9 0', { fill: 'none', stroke: d, 'stroke-width': 1.4, 'stroke-linecap': 'round' });
    return sea(G, 'deep2') + g(m, { transform: 'translate(210 104) rotate(9) scale(.98)' }) + land(G, url('sand'), '#a98a55') + runner(G, 4.5, '#a98d57') + turf(G, 25, 9, [2, 4], 60, 118, 2.7, ['#5aa56b', '#7cbb74'], true) + ripples(G, 6, 8);
  }

  /* ---------- corals ---------- */
  function reefGround(G, seed) { var r = rnd(seed), y = yAt(G), d = '', p = ''; for (var i = 0; i < 26; i++) { var x = r() * W, yy = y(x) + 12 + r() * (H - y(x)); d += wobble(x, yy, 9 + r() * 14, 3 + r() * 4, 8, r, .35); if (r() < .5) p += wobble(x + 8, y(x) + 4 + r() * 10, 6 + r() * 7, 2.6 + r() * 2, 8, r, .3); } return land(G, url('rock'), '#55503f') + path(d, { fill: '#4c4a40', opacity: .3 }) + path(p, { fill: '#d98aa8', opacity: .6 }); }
  function staghorn() {
    var r = rnd(9), G = [[-10, 206], [100, 201], [220, 204], [320, 198], [410, 192]], y = yAt(G), s = sea(G, 'lag2', 18) + land(G, url('sand'), '#a98a55') + ripples(G, 7, 10);
    [[58, 74], [330, 66], [122, 98], [258, 104], [190, 118]].forEach(function (q) { s += A.staghorn(q[0], y(q[0]) + 8, q[1], r); });
    return s + [[96, 72, .9], [130, 58, 1], [170, 66, .85], [214, 52, .95], [120, 88, .8], [252, 70, .85]].map(function (f) { return g(A.fish(ID, 'juv', r, false), { transform: 'translate(' + f[0] + ' ' + f[1] + ') scale(' + f[2] + ')' }); }).join('');
  }
  function favia(x, y, s, r) { var dome = 'M' + P(x - s, y + 3) + 'C' + P(x - s, y - s * 1.15) + ' ' + P(x + s, y - s * 1.15) + ' ' + P(x + s, y + 3) + 'Z', p = '', i; for (i = 0; i < s * 1.5; i++) { var a = Math.PI * r(), q = Math.sqrt(r()) * .84; p += wobble(x + Math.cos(a) * s * q, y - Math.sin(a) * s * .82 * q - 1, 2.3, 1.9, 6, r, .2); } return path(dome, { fill: '#c9a24c', stroke: '#6e5620', 'stroke-width': 1.4 }) + path(p, { fill: '#8a6a26', opacity: .75 }) + path('M' + P(x - s * .5, y - s * .62) + 'Q' + P(x, y - s * .92) + ' ' + P(x + s * .5, y - s * .6), { fill: 'none', stroke: '#f0d88e', 'stroke-width': 2, 'stroke-opacity': .7, 'stroke-linecap': 'round' }); }
  function mustard(x, y, w, h, r) { var b = '', t = ''; for (var i = 0; i < 5; i++) { var lx = x - w / 2 + (i + .5) * w / 5, lh = h * (.6 + r() * .5); b += 'M' + P(lx - w * .15, y + 4) + 'C' + P(lx - w * .16, y - lh) + ' ' + P(lx + w * .16, y - lh) + ' ' + P(lx + w * .15, y + 4) + 'Z'; t += wobble(lx + 3, y - lh * .62, w * .05, h * .09, 7, r, .2); } return A.outlined(b, '#b9b14a', '#6d6824', 2.2) + path(b, { fill: url('polyp') }) + path(t, { fill: '#e6e08a', opacity: .7 }); }
  function brooders() {
    var r = rnd(21), G = [[-10, 193], [90, 190], [200, 186], [300, 181], [410, 172]], y = yAt(G), s = sea(G, 'lag2', 26) + reefGround(G, 4), l = '';
    s += mustard(116, y(116) + 6, 120, 64, r) + favia(236, y(236) + 6, 26, r) + favia(284, y(284) + 8, 18, r) + mustard(340, y(340) + 8, 74, 40, r) + favia(38, y(38) + 7, 21, r);
    for (var i = 0; i < 26; i++) { var x = 180 + r() * 150, yy = 70 + r() * 86; l += wobble(x, yy, 3.4, 2.1, 7, r, .2); }
    return s + path(l, { fill: '#ffd9b0', stroke: '#c9731a', 'stroke-width': .8 });
  }
  function elkhorn() {
    var r = rnd(53), G = [[-10, 171], [80, 158], [180, 146], [280, 148], [350, 160], [410, 178]], y = yAt(G), s = sea(G, 'lag2', 44);
    s += path('M150 44C190 20 240 12 288 26C270 26 262 34 270 44Z', { fill: '#fff', opacity: .92 }) + reefGround(G, 14);
    s += A.elkhorn(ID, 84, y(84) + 8, .92, r) + A.elkhorn(ID, 296, y(296) + 8, 1.02, r) + A.elkhorn(ID, 186, y(186) + 10, 1.28, r);
    return s + g(A.fish(ID, 'stoplight', r, true), { transform: 'translate(352 116) scale(.9)' });
  }
  /* Mountainous star coral: a big mound of overlapping bulges, dotted with polyps. */
  function mound(x, y, w, h, r) {
    var k = 9, d = '', hi = '', i, L = [];
    for (i = 0; i < k; i++) { var f = (i + .5) / k, env = Math.pow(Math.sin(Math.PI * (.08 + .84 * f)), .62), bx = x - w / 2 + f * w; L.push([bx, y - h * env * (.62 + r() * .1), w / k * (.95 + r() * .3), h * (.3 + r() * .08)]); }
    var body = 'M' + P(x - w / 2, y + 6) + 'C' + P(x - w * .56, y - h * .5) + ' ' + P(x - w * .34, y - h * .92) + ' ' + P(x, y - h * .94) + 'C' + P(x + w * .34, y - h * .92) + ' ' + P(x + w * .56, y - h * .5) + ' ' + P(x + w / 2, y + 6) + 'Z';
    L.forEach(function (b) { d += wobble(b[0], b[1], b[2], b[3], 12, r, .1); });
    for (i = 0; i < 15; i++) { var a = Math.PI * (.12 + .76 * r()), q = .35 + r() * .5, cx = x + Math.cos(a) * w / 2 * q, cy = y - Math.sin(a) * h * .9 * q, s1 = w * (.07 + r() * .03); d += wobble(cx, cy, s1 * 1.25, s1, 11, r, .1); hi += 'M' + P(cx - s1 * .7, cy - s1 * .35) + 'Q' + P(cx, cy - s1 * 1.05) + ' ' + P(cx + s1 * .7, cy - s1 * .4); }
    L.forEach(function (b) { hi += 'M' + P(b[0] - b[2] * .55, b[1] - b[3] * .5) + 'Q' + P(b[0], b[1] - b[3] * 1.02) + ' ' + P(b[0] + b[2] * .55, b[1] - b[3] * .55); });
    return path(body + d, { fill: '#6e6136', stroke: '#6e6136', 'stroke-width': 3, 'stroke-linejoin': 'round' }) + path(body, { fill: '#9a8a52' }) + path(d, { fill: '#a89758', stroke: '#7d6f3f', 'stroke-width': 1, 'stroke-opacity': .55 }) + path(body + d, { fill: url('polyp') }) + path(hi, { fill: 'none', stroke: '#e0d196', 'stroke-width': 2.2, 'stroke-opacity': .6, 'stroke-linecap': 'round' });
  }
  function star() {
    var r = rnd(83), G = [[-10, 178], [70, 184], [170, 194], [260, 206], [340, 222], [410, 240]], y = yAt(G), s = sea(G, 'deep2') + reefGround(G, 24);
    s += A.seafan(ID, 48, y(48) + 6, 92, 74, r, 8, 3) + mound(180, y(180) + 12, 182, 122, r) + A.tubes(286, y(286) + 8, [['#8d58a4', '#563066'], ['#d6b33f', '#8f7420']], r) + mound(348, y(348) + 12, 78, 52, r);
    return s + g(A.fish(ID, 'queen', r, false), { transform: 'translate(306 84)' }) + g(A.fish(ID, 'grunt', r, false), { transform: 'translate(92 62) scale(.85)' });
  }
  var PANE = { red: red, black: black, white: white, shoal: shoal, turtle: turtle, manatee: manatee, stag: staghorn, brood: brooders, elk: elkhorn, star: star };
  function pane(sp) { return '<svg class="pane" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">' + PANE[sp]() + '</svg>'; }

  /* ---------- the plant that grows as you decide: 6 stages, 64 by 64 ---------- */
  function stageM(k) {
    var r = rnd(k + 4), gy = function () { return 54; }, s = path('M4 54Q18 51 32 54T60 54V64H4Z', { fill: '#8f7a5d' });
    if (k === 1) return propagule(32, 10, 40, 24);
    if (k === 2) return s + path(leaf(32, 20, 13, 3.6, -.5) + leaf(32, 20, 13, 3.6, Math.PI + .5), { fill: '#7f8f40', stroke: '#48592a', 'stroke-width': .8 }) + propagule(32, 20, 38, 0) + path('M32 56q-6 3 -9 7M32 56q6 3 9 7', { stroke: '#6b4a2b', 'stroke-width': 1.6, fill: 'none', 'stroke-linecap': 'round' });
    if (k === 3) return s + seedlingR(32, 54, 38, r);
    var c = k === 4 ? [32, 22, 17, 10] : k === 5 ? [32, 20, 23, 13] : [32, 19, 28, 15], o = ''; for (var i = 0; i < k + 1; i++) o += stilt(32, 42 - (i % 3) * 3, gy, 8 + (k - 2) * 3.4 * (i + 1) / 3, i % 2 ? 1 : -1, 3, r);
    return (k === 6 ? '<rect x="2" y="46" width="60" height="16" rx="3" fill="#8fd6cf" opacity=".8"/>' : '') + o + limbs(32, 44, c, '#5d4637', 4 + k * .4, r) + s + crown(c, r, GREEN.red, 9 + k, 3.4);
  }
  function blade(x, h, a, w, col) { return path('M' + P(x, 52) + 'Q' + P(x + a * .2, 52 - h * .6) + ' ' + P(x + a, 52 - h), { fill: 'none', stroke: col, 'stroke-width': w, 'stroke-linecap': 'round' }); }
  function stageS(k) {
    var s = path('M4 52Q18 49 32 52T60 52V64H4Z', { fill: '#e2cd98' }), c = ['#4c9a5b', '#3a7c48', '#6aa762'], o = '', i;
    if (k === 1) return path('M32 14C42 18 46 30 42 40C39 48 25 48 22 40C18 30 22 18 32 14Z', { fill: '#7fa85a', stroke: '#3f6b34', 'stroke-width': 1.6 }) + path('M32 14C30 10 33 7 36 6', { fill: 'none', stroke: '#3f6b34', 'stroke-width': 2.4, 'stroke-linecap': 'round' }) + path('M30 22C26 28 26 36 29 41', { fill: 'none', stroke: '#c7dc9e', 'stroke-width': 2, 'stroke-linecap': 'round' });
    if (k === 2) return blade(31, 24, -5, 3.4, c[0]) + blade(33, 19, 6, 3.4, c[1]) + path(wobble(32, 53, 5, 3.6, 8, rnd(2), .1), { fill: '#7fa85a' }) + s + path('M32 56q-4 4 -6 7M33 56q3 4 5 7', { stroke: '#8a6f45', 'stroke-width': 1.4, fill: 'none', 'stroke-linecap': 'round' });
    var xs = k === 3 ? [32] : k === 4 ? [21, 43] : k === 5 ? [14, 27, 40, 52] : [9, 19, 29, 39, 49, 57];
    xs.forEach(function (x, j) { for (i = 0; i < 4; i++) o += blade(x + (i - 1.5) * 1.8, 24 + ((i * 7 + j * 5) % 15), (i - 1.5) * 4, 3.4, c[(i + j) % 3]); });
    return o + s + (k > 3 ? path('M' + (xs[0] - 4) + ' 58H' + (xs[xs.length - 1] + 4), { stroke: '#a58a4f', 'stroke-width': 3, 'stroke-linecap': 'round' }) : '') + (k === 6 ? g(A.fish(ID, 'juv', rnd(3), false), { transform: 'translate(34 16) scale(.8)' }) : '');
  }
  function stageC(k) {
    var r = rnd(k * 7 + 2), s = path('M4 54Q18 50 32 53T60 53V64H4Z', { fill: '#a08c70' }), y = 54;
    if (k === 1) return path(wobble(32, 32, 15, 9, 12, r, .06), { fill: '#ffd9b0', stroke: '#c9731a', 'stroke-width': 2 }) + path('M18 26l-5 -4M16 33h-6M19 39l-4 4M46 26l5 -4M48 33h6M45 39l4 4M28 23l-2 -6M37 23l2 -6M28 41l-2 6M37 41l2 6', { stroke: '#c9731a', 'stroke-width': 1.6, 'stroke-linecap': 'round', fill: 'none' });
    if (k === 2) { var t = ''; for (var i = 0; i < 7; i++) { var a = -Math.PI * (.12 + .76 * i / 6); t += 'M' + P(32 + Math.cos(a) * 7, 44 + Math.sin(a) * 5) + 'Q' + P(32 + Math.cos(a) * 13, 44 + Math.sin(a) * 14) + ' ' + P(32 + Math.cos(a) * 17, 44 + Math.sin(a) * 20); } return path(t, { fill: 'none', stroke: '#d9b36d', 'stroke-width': 3.4, 'stroke-linecap': 'round' }) + path('M22 54C22 42 26 40 32 40S42 42 42 54Z', { fill: '#c99c58', stroke: '#8a5f2e', 'stroke-width': 1.4 }) + s; }
    if (k === 3) return A.staghorn(32, y, 26, r) + s;
    if (k === 4) return A.elkhorn(ID, 31, y, .5, r) + s;
    if (k === 5) return A.elkhorn(ID, 31, y, .68, r) + s;
    return A.elkhorn(ID, 18, y, .46, r) + A.elkhorn(ID, 46, y, .5, r) + A.elkhorn(ID, 32, y + 2, .66, r) + s + g(A.fish(ID, 'juv', r, false), { transform: 'translate(47 12) scale(.72)' });
  }
  function stage(eco, k) { return '<svg class="stage-art" viewBox="0 0 64 64" aria-hidden="true" focusable="false">' + (eco === 'mangrove' ? stageM : eco === 'seagrass' ? stageS : stageC)(k) + '</svg>'; }

  /* ---------- the planting plan ---------- */
  var GROUND = { mangrove: ['#cbbb9b', '#b6a482', '#8fd6cf'], seagrass: ['#eddfb8', '#d8c48f', '#cfe9e6'], coral: ['#cfc3ad', '#b3a58c', '#cfe3e6'] };
  function texture(eco, seed) {
    var r = rnd(seed), d = '', i, c = GROUND[eco], x, y;
    if (eco === 'mangrove') { for (i = 0; i < 46; i++) { x = r() * 250; y = 24 + r() * 176; d += wobble(x, y, 4 + r() * 8, 2 + r() * 4, 8, r, .35); } return '<rect width="250" height="200" fill="' + c[0] + '"/>' + path(d, { fill: c[1], opacity: .5 }); }
    if (eco === 'seagrass') { for (i = 0; i < 60; i++) { x = r() * 236; y = r() * 196; d += 'M' + P(x, y) + 'q' + P(6, -3) + ' ' + P(12, 0) + 't12 0'; } return '<rect width="250" height="200" fill="' + c[0] + '"/>' + path(d, { fill: 'none', stroke: c[1], 'stroke-width': 1.1, opacity: .8, 'stroke-linecap': 'round' }); }
    var p = ''; for (i = 0; i < 70; i++) { x = r() * 250; y = r() * 200; d += wobble(x, y, 3 + r() * 9, 2 + r() * 6, 8, r, .45); if (r() < .25) p += wobble(r() * 250, r() * 200, 2 + r() * 4, 1.6 + r() * 3, 7, r, .4); } return '<rect width="250" height="200" fill="' + c[0] + '"/>' + path(d, { fill: c[1], opacity: .55 }) + path(p, { fill: '#d98aa8', opacity: .5 });
  }

  window.ART = { install: install, pane: pane, stage: stage, texture: texture, propagule: propagule };
})();
