/* SEASTRONG planting planner: the model. Plain script, used by the page, the worker and the tests.
   Every number that comes from a paper is marked with the key of its entry in evidence.js. */
(function (root) {
  'use strict';
  var logit = function (p) { p = Math.min(.998, Math.max(.002, p)); return Math.log(p / (1 - p)); };
  var expit = function (z) { return 1 / (1 + Math.exp(-z)); };

  /* ---------- materials: how survival falls with time ----------
     wb: S(t) = exp(-exp(a + z*sd) * t^k), t in years, z = how good the site is (0 = typical)
     es: loss to 9 months at S9, then a steady yearly loss */
  var MATERIALS = {
    stagFrag: { eco: 'coral', sp: 'stag', name: 'Nursery fragments', short: 'Fragments', kind: 'asexual', f: { t: 'wb', a: -1.104, k: .92, sd: 1.61 }, grade: 'good', ev: ['ware', 'carneStag'], grow: 'gomp', piece: 'fragment', cap: 1 },
    stagBred: { eco: 'coral', sp: 'stag', name: 'Bred corals, raised about 3 years', short: 'Bred corals', kind: 'sexual', age: 3, f: { t: 'wb', a: -5.64, k: 1, sd: 1.61 }, grade: 'borrowed', ev: ['mendoza', 'miller'], grow: 'elkB', piece: 'colony', cap: 1, borrowed: 'No multi-year field figure for bred staghorn turned up in our search, so this uses elkhorn.' },
    elkFrag: { eco: 'coral', sp: 'elk', name: 'Transplanted fragments', short: 'Fragments', kind: 'asexual', f: { t: 'wb', a: -3.58, k: 1, sd: 1.61 }, grade: 'thin', ev: ['carneElk', 'bowden'], grow: 'elk', piece: 'fragment', cap: 1 },
    elkBred: { eco: 'coral', sp: 'elk', name: 'Bred corals, raised about 3 years', short: 'Bred corals', kind: 'sexual', age: 3, f: { t: 'wb', a: -5.64, k: 1, sd: 1.61 }, grade: 'fair', ev: ['mendoza', 'miller'], grow: 'elkB', piece: 'colony', cap: 1 },
    elkSettle: { eco: 'coral', sp: 'elk', name: 'Bred settlers, planted at 2 weeks', short: 'Settlers', kind: 'sexual', age: .04, f: { t: 'wb', a: .76, k: .5, sd: .8 }, grade: 'thin', ev: ['chamberland', 'nixon'], grow: 'settle', piece: 'settler', cap: 1 },
    shoot1: { eco: 'seagrass', sp: 'thal', name: 'Units of 1 shoot', short: '1-shoot units', kind: 'asexual', f: { t: 'es', s9: .33, late: .039, sd: .95 }, grade: 'fair', ev: ['tomasko', 'tampa', 'uhrin'], grow: 'sod', piece: 'unit', cap: 1 },
    shoot2: { eco: 'seagrass', sp: 'thal', name: 'Units of 2 shoots', short: '2-shoot units', kind: 'asexual', f: { t: 'es', s9: .60, late: .039, sd: .95 }, grade: 'fair', ev: ['tomasko', 'tampa', 'uhrin'], grow: 'sod', piece: 'unit', cap: 2 },
    shoot4: { eco: 'seagrass', sp: 'thal', name: 'Units of 4 shoots', short: '4-shoot units', kind: 'asexual', f: { t: 'es', s9: .85, late: .039, sd: .95 }, grade: 'fair', ev: ['tomasko', 'tampa', 'uhrin'], grow: 'sod', piece: 'unit', cap: 4 },
    sod: { eco: 'seagrass', sp: 'thal', name: 'Sods, 30 by 30 cm', short: 'Sods', kind: 'asexual', f: { t: 'es', s9: .955, late: .039, sd: .95 }, grade: 'good', ev: ['peerj', 'uhrin'], grow: 'sod', piece: 'sod', cap: 99 },
    seedling: { eco: 'seagrass', sp: 'thal', name: 'Seedlings', short: 'Seedlings', kind: 'sexual', f: { t: 'wb', a: -.14, k: .89, sd: .95 }, grade: 'fair', ev: ['whitfield'], grow: null, piece: 'seedling', cap: 1 },
    prop: { eco: 'mangrove', sp: 'rhiz', name: 'Propagules planted directly', short: 'Propagules', kind: 'sexual', f: { t: 'wb', a: -.11, k: .15, sd: 2.0 }, grade: 'good', ev: ['mckee', 'lewis', 'chiapas', 'brazil'], grow: 'mang', h0: 11, piece: 'propagule', cap: 1 },
    nursery: { eco: 'mangrove', sp: 'rhiz', name: 'Nursery-raised seedlings', short: 'Nursery seedlings', kind: 'sexual', f: { t: 'wb', a: -1.58, k: .36, sd: 1.3 }, grade: 'good', ev: ['lewis', 'chiapas', 'brazil'], grow: 'mang', h0: 32, piece: 'seedling', cap: 1 },
    airlayer: { eco: 'mangrove', sp: 'rhiz', name: 'Air-layered branches', short: 'Air-layered', kind: 'asexual', f: { t: 'wb', a: -1.58, k: .36, sd: 1.3 }, grade: 'none', ev: [], grow: null, piece: 'branch', cap: 1, borrowed: 'No field survival figure turned up for air-layered red mangrove. The curve copies nursery seedlings only so that you can try a layout. Set your own number.' }
  };
  var SPECIES = {
    elk: { eco: 'coral', name: 'Elkhorn coral', sci: 'Acropora palmata', e50: 7.8, e95: 17.65, onset: 3, ev: 'manzello' },
    stag: { eco: 'coral', name: 'Staghorn coral', sci: 'Acropora cervicornis', e50: 10.8, e95: 17.65, onset: 4, ev: 'manzello' },
    thal: { eco: 'seagrass', name: 'Turtle grass', sci: 'Thalassia testudinum' },
    rhiz: { eco: 'mangrove', name: 'Red mangrove', sci: 'Rhizophora mangle' }
  };
  var DEADLINE = 2028 + 60 / 366, END = 2031 + 59 / 365; /* 29 Feb 2028; 28 Feb 2031 */
  var START = { '2027-03': 2027 + 59 / 365, '2027-09': 2027 + 243 / 365, '2028-03': 2028 + 60 / 366 };
  var SUMMERS = [2027, 2028, 2029, 2030], PEAK = 258 / 365; /* mid-September */
  var SEA_LOSS = [0, 0, .33, 1];

  function base(m, t, z) {
    var f = m.f; if (t <= 0) return 1;
    if (f.t === 'wb') return Math.exp(-Math.exp(f.a - z * f.sd) * Math.pow(t, f.k));
    var h = -Math.log(f.s9) * Math.exp(-z * f.sd);
    return Math.exp(-h * Math.min(t, .75) / .75) * Math.pow(1 - f.late, Math.max(0, t - .75));
  }
  function heatDeath(sp, d) {
    if (d <= 0) return 0;
    var b = Math.log(19) / Math.log(sp.e95 / sp.e50);
    return 1 / (1 + Math.pow(d / sp.e50, -b));
  }
  /* bred corals: relative risk 10/76 while young, 32/74 by age 10 (Miller 2024) */
  function bredRisk(age, protect) {
    var r = age <= 4 ? .13 : age >= 10 ? .43 : .13 + (age - 4) / 6 * .30;
    return 1 - (1 - r) * protect;
  }
  function survival(c, key, t, zOver) {
    var m = MATERIALS[key], sp = SPECIES[m.sp], z = zOver === undefined ? c.z : zOver;
    var S = base(m, t, z) * Math.pow(1 - c.other / 100, Math.max(0, t));
    var t0 = START[c.start], worst = 0;
    SUMMERS.forEach(function (y, i) {
      var te = y + PEAK - t0, lv = c.sum[i]; if (te <= 0 || !lv) return;
      var ramp = Math.min(1, Math.max(0, (t - te + .06) / .16)), d = 0;
      if (m.eco === 'coral') {
        var M = heatDeath(sp, lv), Mp = heatDeath(sp, worst);
        d = (1 - c.hard) * M + c.hard * (M > Mp ? (M - Mp) / (1 - Mp) : 0);
        if (m.kind === 'sexual') d *= bredRisk(m.age + te, c.protect);
        worst = Math.max(worst, lv);
      } else if (m.eco === 'seagrass') d = SEA_LOSS[lv];
      else d = lv / 100;
      S *= 1 - d * ramp;
    });
    return S;
  }
  function size(c, key, t) { /* {v, unit} of an average survivor, or null */
    var m = MATERIALS[key]; if (!m.grow) return null;
    if (m.grow === 'gomp') return 50.88 * Math.exp(-1.363 * Math.exp(-.0017 * 365 * t));
    if (m.grow === 'elk' || m.grow === 'elkB') return 10 + 6.7 * t;
    if (m.grow === 'settle') return .1 + 2.6 * Math.min(t, 3) + 6.7 * Math.max(0, t - 3);
    if (m.grow === 'sod') { var pause = 0, t0 = START[c.start]; SUMMERS.forEach(function (y, i) { var te = y + PEAK - t0; if (te > 0 && te < t && c.sum[i] >= 1) pause += .25; }); return 100 * Math.exp(.775 * Math.max(0, t - pause)); }
    var g = c.z <= 0 ? 29 * Math.pow(1.4 / 29, -c.z / .6745) : 29 * Math.pow(69 / 29, c.z / .6745);
    return m.h0 + Math.min(500, g * t);
  }
  var UNIT = { coral: ['cm across', 'Width of an average survivor'], seagrass: ['% of planted area', 'Area of an average surviving unit'], mangrove: ['cm tall', 'Height of an average survivor'] };
  function pAt(c, arm) { return c.own ? (arm ? c.own2 : c.own1) / 100 : survival(c, arm ? c.m2 : c.m1, c.check / 12); }

  /* ---------- random numbers and the t distribution ---------- */
  function Rng(seed) { var s = seed >>> 0, sp = null;
    this.u = function () { s = (s + 0x6D2B79F5) >>> 0; var t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    this.n = function () { if (sp !== null) { var q = sp; sp = null; return q; } var a = 1 - this.u(), b = this.u(), r = Math.sqrt(-2 * Math.log(a)); sp = r * Math.sin(6.283185307179586 * b); return r * Math.cos(6.283185307179586 * b); }; }
  var tc = {};
  function tcrit(df) { if (tc[df]) return tc[df];
    var g = function (x) { var c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, .1208650973866179e-2, -.5395239384953e-5], y = x, t = x + 5.5; t -= (x + .5) * Math.log(t); var s = 1.000000000190015; c.forEach(function (v) { s += v / ++y; }); return -t + Math.log(2.5066282746310005 * s / x); };
    var K = Math.exp(g((df + 1) / 2) - g(df / 2)) / Math.sqrt(df * Math.PI);
    var tail = function (x) { /* P(|T|>x) by Simpson on x = tan */ var n = 2000, a = Math.atan(x / Math.sqrt(df)), h = (Math.PI / 2 - a) / n, s = 0; for (var i = 0; i <= n; i++) s += (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * Math.pow(Math.cos(a + i * h), df - 1); return 2 * K * Math.sqrt(df) * s * h / 3; };
    var lo = 0, hi = 60; for (var i = 0; i < 60; i++) { var m = (lo + hi) / 2; if (tail(m) > .05) lo = m; else hi = m; } return (tc[df] = hi); }

  /* ---------- the site: 25 by 20 m, 48 cells (as in the report's Figure 6) ---------- */
  var NC = 8, NR = 6, N = 48, chol = {}, idx = function (r, c) { return r * NC + c; };
  function field(rng, s, out) { if (!s) { out.fill(0); return; }
    var L = chol[s]; if (!L) { L = chol[s] = new Float64Array(N * N); var X = [], i, j, k; for (i = 0; i < N; i++) X.push([(i % NC + .5) * 25 / NC, (Math.floor(i / NC) + .5) * 20 / NR]);
      for (i = 0; i < N; i++) for (j = 0; j <= i; j++) { var v = s * s * Math.exp(-Math.hypot(X[i][0] - X[j][0], X[i][1] - X[j][1]) / 8) + (i === j ? 1e-10 : 0); for (k = 0; k < j; k++) v -= L[i * N + k] * L[j * N + k]; L[i * N + j] = i === j ? Math.sqrt(v) : v / L[j * N + j]; } }
    var z = new Float64Array(N), a, b, t; for (a = 0; a < N; a++) z[a] = rng.n(); for (a = 0; a < N; a++) { t = 0; for (b = 0; b <= a; b++) t += L[a * N + b] * z[b]; out[a] = t; } }
  function tiles(a, b) { var o = []; for (var r = 0; r < NR; r += a) for (var c = 0; c < NC; c += b) { var q = []; for (var i = r; i < r + a; i++) for (var j = c; j < c + b; j++) q.push(idx(i, j)); o.push(q); } return o; }
  var G = { pair: tiles(6, 4), a2: tiles(3, 4), a3: tiles(2, 4), a4: tiles(3, 2), b2: tiles(2, 1), b3: tiles(3, 1), b4: tiles(2, 2) };
  function blockSize(c) { return 2 + (c.control ? 1 : 0) + (c.layered ? 1 : 0); }
  function maxReps(c) { return c.arr === 'pair' ? 1 : c.arr === 'areas' ? 4 : 48 / blockSize(c); }
  function reps(c) { return c.arr === 'pair' ? 1 : Math.min(c.arr === 'areas' ? Math.max(2, c.reps) : Math.max(3, c.reps), maxReps(c)); }
  function shuffle(rng, a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rng.u() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function split(t, k) { var o = []; for (var i = 0; i < k; i++) o.push(Math.floor(t / k) + (i < t % k ? 1 : 0)); return o; }
  var TAU = .6;

  /* one site; q = [p1,p2] in logits; returns rows of replicate values. keep: also what stands in each cell */
  function site(rng, c, q, gen, keep) {
    var f = new Float64Array(N); field(rng, c.patch, f);
    var lat = new Float64Array(N), i; for (i = 0; i < N; i++) lat[i] = f[i] + TAU * rng.n();
    var s0 = c.between ? c.between * rng.n() : 0, gap = c.between ? c.between / 2 * rng.n() : 0, Q = [q[0] + s0 + gap / 2, q[1] + s0 - gap / 2];
    var cells = keep ? Array.from({ length: N }, function () { return { tr: null, u: [], tile: -1 }; }) : null;
    var plant = function (cell, arm, n) { var al = 0; for (var k = 0; k < n; k++) { var e = gen[arm] ? gen[arm][Math.floor(rng.u() * gen[arm].length)] : c.gsd * rng.n(); var ok = rng.u() < expit(Q[arm] + lat[cell] + e) ? 1 : 0; al += ok; if (keep) cells[cell].u.push([arm, ok]); } return al; };
    var P = c.pieces, r = reps(c), v = { a: [], b: [], d: [], pc: [], la: [], l1: [], l2: [], cells: cells };
    if (c.arr !== 'blocks') {
      var g = c.arr === 'pair' ? G.pair : G['a' + r], who = shuffle(rng, g.map(function (_, k) { return k < g.length / 2 ? 0 : 1; })), sh = [split(P, r), split(P, r)], used = [0, 0];
      g.forEach(function (t, k) { var arm = who[k], n = sh[arm][used[arm]++], per = split(n, t.length), al = 0; shuffle(rng, per); t.forEach(function (cl, j) { if (keep) { cells[cl].tr = arm ? 'b' : 'a'; cells[cl].tile = k; } al += plant(cl, arm, per[j]); }); (arm ? v.b : v.a).push(n ? al / n : 0); });
      return v;
    }
    var bs = blockSize(c), all = G['b' + bs], pick = shuffle(rng, all.map(function (_, k) { return k; })).slice(0, r).sort(function (x, y) { return x - y; });
    var single = c.layered ? Math.round(P * 2 / 3) : P, u = split(single, r), w = c.layered ? split(P - single, r).reverse() : null;
    pick.forEach(function (k, bi) {
      var o = shuffle(rng, all[k].slice()), A = o[0], B = o[1], L = c.layered ? o[2] : -1, C = c.control ? o[o.length - 1] : -1;
      if (keep) { all[k].forEach(function (x) { cells[x].tile = k; }); cells[A].tr = 'a'; cells[B].tr = 'b'; if (L >= 0) cells[L].tr = 'l'; if (C >= 0) cells[C].tr = 'c'; }
      var a = plant(A, 0, u[bi]), b = plant(B, 1, u[bi]), na = u[bi], nb = na;
      if (L >= 0) { a += plant(L, 0, w[bi]); b += plant(L, 1, w[bi]); na += w[bi]; nb += w[bi]; }
      v.a.push(a / na); v.b.push(b / nb); v.d.push(a / na - b / nb);
      var ya = f[A] + rng.n(), yb = f[B] + rng.n();
      if (C >= 0) v.pc.push((ya + yb) / 2 - (f[C] + rng.n()) + c.eff);
      if (L >= 0) { var yl = f[L] + rng.n() + c.eff; v.la.push(yl - (ya + yb) / 2); }
    });
    return v;
  }
  function pairedHit(d) { var n = d.length; if (n < 2) return null; var m = 0, s = 0, i; for (i = 0; i < n; i++) m += d[i]; m /= n; for (i = 0; i < n; i++) s += (d[i] - m) * (d[i] - m); return Math.abs(m) / (Math.sqrt(s / (n - 1) / n) + 1e-12) > tcrit(n - 1); }
  function areasHit(S) { var ma = 0, mb = 0, na = 0, ss = 0, A = [], B = []; S.forEach(function (v) { var m = 0, n = v.a.length + v.b.length; v.a.concat(v.b).forEach(function (x) { m += x / n; }); v.a.forEach(function (x) { A.push(x - m); }); v.b.forEach(function (x) { B.push(x - m); }); }); na = A.length; A.forEach(function (x) { ma += x / na; }); B.forEach(function (x) { mb += x / na; }); A.forEach(function (x) { ss += (x - ma) * (x - ma); }); B.forEach(function (x) { ss += (x - mb) * (x - mb); }); var df = 2 * na - S.length - 1; return Math.abs(ma - mb) / (Math.sqrt(ss / df * 2 / na) + 1e-12) > tcrit(df); }
  function genets(rng, c) { return [c.m1, c.m2].map(function (k) { if (!c.gsd) return [0]; if (MATERIALS[k].kind === 'sexual') return null; var o = [], i; for (i = 0; i < c.genets; i++) o.push(c.gsd * rng.n()); return o; }); }
  function season(rng, c, p, keep) { var gen = genets(rng, c), q = [logit(p[0]), logit(p[1])], S = []; for (var i = 0; i < c.sites; i++) S.push(site(rng, c, q, gen, keep)); return S; }
  function verdict(c, S) { if (c.arr === 'pair') return pairedHit(S.map(function (v) { return v.a[0] - v.b[0]; })); if (c.arr === 'areas') return areasHit(S); return pairedHit([].concat.apply([], S.map(function (v) { return v.d; }))); }
  function power(c, p, n, seed) {
    var rng = new Rng(seed || 20261222), h = 0, pc = 0, la = 0, valid = !(c.arr === 'pair' && c.sites < 2);
    if (!valid) return { diff: null };
    for (var i = 0; i < n; i++) { var S = season(rng, c, p); if (verdict(c, S)) h++; if (c.arr === 'blocks') { if (c.control && pairedHit([].concat.apply([], S.map(function (v) { return v.pc; })))) pc++; if (c.layered && pairedHit([].concat.apply([], S.map(function (v) { return v.la; })))) la++; } }
    return { diff: h / n, plant: c.arr === 'blocks' && c.control ? pc / n : null, layer: c.arr === 'blocks' && c.layered ? la / n : null };
  }
  /* no real difference, every piece counted as a replicate: how often is one "found"? */
  function naive(c, p, n) { var rng = new Rng(77), h = 0; for (var i = 0; i < n; i++) { var S = season(rng, c, [p, p]), a = 0, b = 0; S.forEach(function (v) { var ma = 0, mb = 0; v.a.forEach(function (x) { ma += x / v.a.length; }); v.b.forEach(function (x) { mb += x / v.b.length; }); a += ma / S.length; b += mb / S.length; }); var m = (a + b) / 2, nn = c.pieces * c.sites; if (Math.abs(a - b) / Math.sqrt(m * (1 - m) * 2 / nn + 1e-12) > 1.96) h++; } return h / n; }
  /* smallest gap below the better method that is found 80% of the time */
  function smallestGap(c, p, n) { var hi = Math.max(p[0], p[1]), lo = .01, up = hi, f = function (q) { return power(c, [hi, q], n, 5).diff; }; if (hi < .05) return null; var w = f(lo); if (w === null || w < .8) return null; for (var i = 0; i < 7; i++) { var m = (lo + up) / 2; if (f(m) >= .8) lo = m; else up = m; } return { from: hi, to: lo }; }
  function plots(c) { return c.sites * (c.arr === 'pair' ? 2 : c.arr === 'areas' ? 2 * reps(c) : reps(c) * blockSize(c)); }
  function effort(c) { var yrs = c.check / 12, visits = Math.max(1, Math.round(c.visits * yrs)), trips = visits * c.sites; return { plots: plots(c), pieces: 2 * c.pieces * c.sites, trips: trips, cost: trips * c.boat }; }

  root.SM = { MATERIALS: MATERIALS, SPECIES: SPECIES, START: START, SUMMERS: SUMMERS, PEAK: PEAK, DEADLINE: DEADLINE, END: END, UNIT: UNIT, survival: survival, size: size, heatDeath: heatDeath, pAt: pAt, power: power, naive: naive, smallestGap: smallestGap, season: season, verdict: verdict, Rng: Rng, reps: reps, maxReps: maxReps, blockSize: blockSize, plots: plots, effort: effort, tcrit: tcrit, NC: NC, NR: NR };
})(typeof self !== 'undefined' ? self : globalThis);
