/* SEASTRONG planting planner: the simulation model. Plain script used by the page, the worker and the tests.

   One simulated run = one full experiment:
     1. draw how well each method does, from the spread and the gaps in the published plantings
     2. draw four real summers of heat and four real storm seasons (climate.js), and how hard each summer hits for its satellite heat
     3. draw the Cayes: some are better than others, some hold more heat than the satellite shows, and a method can do better at one than at another
     4. plant every piece in its plot, in a patchy site, and count which are alive at each check
     5. run the statistical test that fits the layout
   Run i always meets the same weather and chance, whatever the design, so differences between designs come from the design.
   Any assumption can be moved with d.tw (see TWEAK), which is how the page ranks them. */
(function (root) {
  'use strict';
  var C = root.CLIMATE;
  var logit = function (p) { p = Math.min(1 - 1e-9, Math.max(1e-9, p)); return Math.log(p / (1 - p)); };
  var expit = function (z) { return 1 / (1 + Math.exp(-z)); };

  /* ---------- methods ----------
     Survival without extreme weather: S(t) = exp(-exp(a) * t^k), t in years after planting.
     sd: how much plantings of the same kind differ. se: how uncertain the typical planting is. Both act on a.
     storm: share lost at a wind of 75 knots at the place, the middle 80% of what was found, and gust: how much the log odds of loss rise with every 10 knots, .7 where it is not given (see GUST). young: years old when planted (bred corals).
     Each published planting counts once. Red mangrove: the later losses of Lewis et al. 2025 hold a weak hurricane, so half of them (on the log scale) are left out of the curve.
     Elkhorn fragments of 10 cm, of 30 cm and bred corals share one fit (refit/calm/calm3.py): 21 groups on ten reefs, with a spread between reefs, one between plantings, an effect of size and one of being bred. It counts part of the good record of the bred corals as that of their reefs, because no reef is known that held both.
     Elkhorn settlers: eight plantings fitted together (none of 276 lived a year in Belize), counts at half weight because settlers of a tile share its fate. Counts before six months are left out: 18% were alive after six weeks in Belize, 8% by the curve. In Curacao about a quarter of the yearlings of one planting were alive after 2.6 years and 24 of 26 of two others after 2.3 years, so k is 0.21 (80% range 0.16 to 0.28).
     The shape k is 0.2 for all mangroves. It gives losses of about 6% a year between the first and the third year, as counted in Belize and on Grand Bahama (7% a year each, McKee 1995, Lewis et al. 2025). */
  var MAT = {
    redProp: { sp: 'red', kind: 'seed', a: -.55, k: .2, sd: 1.5, se: .27, storm: [.02, .65] },
    redNurs: { sp: 'red', kind: 'seed', a: -1.37, k: .2, sd: 1.1, se: .49, storm: [.02, .65] },
    redRoot: { sp: 'red', kind: 'clone', a: .7, k: .2, sd: 1.2, se: 1.2, storm: [.02, .65] },
    blackProp: { sp: 'black', kind: 'seed', a: 1.32, k: .2, sd: .8, se: .5, storm: [.02, .65] },
    blackNurs: { sp: 'black', kind: 'seed', a: -.3, k: .2, sd: 1.1, se: .45, storm: [.02, .65] },
    whiteProp: { sp: 'white', kind: 'seed', a: 1.47, k: .2, sd: 1.1, se: .65, storm: [.02, .65] },
    whiteNurs: { sp: 'white', kind: 'seed', a: -.55, k: .2, sd: 1.54, se: .75, storm: [.02, .65] },
    whiteRoot: { sp: 'white', kind: 'clone', a: -.85, k: .2, sd: 1.6, se: 1, storm: [.02, .65] },
    turtSeed: { sp: 'turtle', kind: 'seed', a: .32, k: .9, sd: 1.2, se: .6, storm: [.05, .8], gust: .6 },
    turtShoot2: { sp: 'turtle', kind: 'clone', a: -.5, k: .4, sd: 1, se: .3, storm: [.1, .9], gust: .6 },
    turtShoot4: { sp: 'turtle', kind: 'clone', a: -1.5, k: .4, sd: 1, se: .4, storm: [.1, .9], gust: .6 },
    turtSod: { sp: 'turtle', kind: 'clone', a: -2.88, k: .5, sd: 1, se: .5, storm: [.01, .4], gust: .15 },
    manShoot: { sp: 'manatee', kind: 'clone', a: 0, k: .4, sd: 2.6, se: .8, storm: [.1, .9], gust: .6 },
    shoalShoot: { sp: 'shoal', kind: 'clone', a: -.5, k: .4, sd: 1.9, se: .45, storm: [.1, .9], gust: .6 },
    elkFrag: { sp: 'elk', kind: 'clone', a: -1.13, k: .7, sd: .95, se: .38, storm: [.01, .65] },
    elkLarge: { sp: 'elk', kind: 'clone', a: -2.75, k: .7, sd: .95, se: .5, storm: [.01, .5] },
    elkBred: { sp: 'elk', kind: 'seed', a: -3.63, k: .7, sd: .95, se: .75, storm: [.01, .65], young: 3 },
    elkSettle: { sp: 'elk', kind: 'seed', a: 1.48, k: .21, sd: .5, se: .24, storm: [.05, .85], young: 0 },
    stagFrag: { sp: 'stag', kind: 'clone', a: -1.65, k: 1, sd: .95, se: .2, storm: [.03, .8], gust: .95 },
    stagBred: { sp: 'stag', kind: 'seed', a: -1.8, k: 1, sd: 1.2, se: .8, storm: [.03, .8], gust: .95, young: 1.2 },
    starMicro: { sp: 'star', kind: 'clone', a: -2.1, k: 1, sd: 1.3, se: .6, storm: [.01, .65], gust: .6 },
    starSettle: { sp: 'star', kind: 'seed', a: 1.53, k: .3, sd: .6, se: .4, storm: [.05, .85], young: 0 },
    broodLarv: { sp: 'brood', kind: 'seed', a: .13, k: .3, sd: .8, se: .5, storm: [.05, .85], young: 0 }
  };
  /* Heat. heat50: °C-weeks at which half the cloned corals of a middle reef in southern Belize die in a middle summer. slope: how fast deaths climb around that point.
     lt: doubt about heat50 (natural log), middle and spread. reef: how much single Cayes differ (log). year: how much summers of the same satellite heat differ in what they kill (log), the same for all Cayes and methods.
     adv: how much better young bred corals do at the same heat (log odds of living), middle and doubt; it fades evenly from age five to none at ten.
     Elkhorn and staghorn values are a joint fit (refit/heat4) to the final counts of 68 reefs in Florida in 2023 (open table of Manzello et al. 2025), to the losses on five Florida reefs in 2015 (Pausch et al. 2018), to counts at four cayes in southern Belize after the summers of 2023 and 2024 (Fragments of Hope 2024, 2025), and to losses on about a dozen reefs elsewhere.
     Regions, summers and reefs each have a tolerance of their own. Without a value for each summer the fit fails: at the same cayes and nearly the same satellite heat 4% to 18% died in 2023 and 67% to 100% in 2024.
     The advantage comes out at 1.4 from deaths alone and at 2.5 from all health classes; 1.6 with a wide doubt is used. Star and brooding corals are estimates, set beside the few counts found. */
  var SP = {
    red: { eco: 'mangrove' }, black: { eco: 'mangrove' }, white: { eco: 'mangrove' },
    turtle: { eco: 'seagrass' }, manatee: { eco: 'seagrass' }, shoal: { eco: 'seagrass' },
    elk: { eco: 'coral', heat50: 17.7, slope: 7.9, lt: [0, .17], reef: .22, year: .32, adv: [1.6, 1] }, stag: { eco: 'coral', heat50: 17, slope: 7.9, lt: [0, .18], reef: .22, year: .32, adv: [1.2, 1.2] },
    star: { eco: 'coral', heat50: 25, slope: 4.2, lt: [0, .3], reef: .27, year: .3, adv: [0, .9] }, brood: { eco: 'coral', heat50: 14, slope: 4.2, lt: [0, .3], reef: .27, year: .3, adv: [0, .4] }
  };
  var T0 = { '2027-03': 2027 + 74 / 365, '2027-09': 2027 + 258 / 365, '2028-03': 2028 + 75 / 366 }; /* mid-month */
  /* When the plots are counted again. August 2028: the follow-up survey of the second field season. March 2029: a second survey that is not planned; it is about the latest that leaves time for the analysis.
     Later dates are left out on purpose: the project ends in February 2031, and the results have to be worked out and published before then. */
  var CHECKS = [2028 + 228 / 366, 2029 + 74 / 365];
  var Q = [-.6745, 0, .6745]; /* the poorer, middle and better quarter marks of published sites */
  var PATCH = [0, .5, 1], TAU = .6;
  var SHARED = .7, SITE = .5, TOUGH = .5; /* share of planting-to-planting spread common to both methods; share that is between Cayes rather than between runs; how far the survivors of a hot summer are the tougher ones */
  /* Losses in a storm depend on the strongest sustained wind at the place. The ranges of MAT come from one fit (review/storms/fit71.py) to 44 counts and descriptions between 1961 and 2022,
     each set against the wind at its own reef or shore, which was worked out from the track and the size of the storm: a logistic curve for each kind of organism, slopes drawn together, and a spread between places
     of 1.8 on the log odds (80% range 1.5 to 2.1). Slopes: elkhorn .70, staghorn .96, star corals .55, young mangroves .73, grown mangroves .63, turtle grass beds .13. Young and grown mangroves did not differ clearly, so they share one range.
     Under 34 knots nothing is lost beyond the usual. Counts from reefs hit by the swell of a hurricane far away are not used, because the barrier reef lies between the Snake Cayes and the open sea.
     Settlers, seagrass seedlings and loose shoots: no count was found, so their ranges are assumptions. */
  var GUST = 75, FRESH = 34;

  /* ---------- one parent or many ----------
     Fragments only. Arm 0: plots that mix fragments of all parents. Arm 1: plots cut from one parent. Both kinds draw on the same parents, so their average survival is the same unless mixing itself changes it (FX, log odds of living).
     base: how much parents differ in calm years (standard deviation, log odds of living). heat: how much they differ in living through a summer that kills half. reef: how much one parent does better at one Caye than at another.
     Own estimates for calm years, from the open data of van Woesik et al. 2021 (21,822 staghorn of 262 parents in 158 plantings, Florida 2012 to 2017): parents differ by .33 on the log hazard, .14 to .52 in single programs, and by another .55 from one planting to the next.
     The fit was tested on made-up data and found the values that were put in. Ten parents on nine reefs in one calm year give 0.8 (open data of Million et al. 2022). Two smaller trials found no clear difference (Drury et al. 2017, Goergen and Gilliam 2018).
     After a severe summer: 1.5 (4 parents on 6 reefs, Pausch et al. 2018). .3, .5 and 1.6 together give about 1.3 after such a summer.
     same: chance that a chosen parent is a copy of another one, by the distance between them: close neighbors, the same reef, separate reefs (Irwin et al. 2017, Porto-Hannes et al. 2015, Canty et al. 2021, Drury et al. 2019).
     FX: none, as in both field experiments with corals (Ladd et al. 2017, Clements et al. 2026), or as strong as the fall in disease in one nursery, from 43% to 26% (Brown et al. 2022).
     The benefit needs variety. It grows with the chance that two corals of a mixed plot are different individuals, and has its full size with eight different parents (VAR8). */
  var PAR = { elk: { base: .3, heat: 1.6, reef: .5, same: [.7, .1, 0] }, stag: { base: .3, heat: 1.6, reef: .5, same: [.9, .4, 0] } }, FX = [0, .75];
  var VAR8 = 1 - 1 / 8;
  /* the chance that two corals of the mix are different individuals, compared with eight different parents. o: the individual behind each parent */
  function variety(o) { var s = 0; o.forEach(function (e, i) { if (o.indexOf(e) !== i) return; var k = o.filter(function (v) { return v === e; }).length / o.length; s += k * k; }); return (1 - s) / VAR8; }
  function isPar(d) { return /(Many|One)$/.test(d.arms[0] || ''); }

  function checks(d) { var t0 = T0[d.start]; return CHECKS.map(function (c) { return c - t0; }); }
  function curve(m, t, z) { return t <= 0 ? 1 : Math.exp(-Math.exp(m.a + (z || 0) * m.sd) * Math.pow(t, m.k)); }
  /* share killed in a summer of dhw °C-weeks, at log tolerance lt and with the bred corals' advantage adv (0 for clones) */
  function heatLoss(sp, dhw, lt, adv, f) { return !sp.heat50 || dhw <= 0 ? 0 : 1 / (1 + Math.exp((adv || 0) - sp.slope * (f || 1) * (Math.log(dhw / sp.heat50) - (lt || 0)))); }
  function fading(age) { return age <= 5 ? 1 : age >= 10 ? 0 : (10 - age) / 5; }
  function advantage(sp, n, tw) { return Math.max(0, sp.adv[0] + (tw && tw.adv !== undefined ? tw.adv : n) * sp.adv[1]); }

  /* ---------- random numbers, t distribution ---------- */
  function Rng(seed) { var s = seed >>> 0, sp = null;
    this.u = function () { s = (s + 0x6D2B79F5) >>> 0; var t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    this.n = function () { if (sp !== null) { var q = sp; sp = null; return q; } var a = 1 - this.u(), b = this.u(), r = Math.sqrt(-2 * Math.log(a)); sp = r * Math.sin(6.283185307179586 * b); return r * Math.cos(6.283185307179586 * b); }; }
  function mix(a) { a = Math.imul(a ^ 0x9E3779B9, 0x85EBCA6B); a ^= a >>> 13; a = Math.imul(a, 0xC2B2AE35); return (a ^ (a >>> 16)) >>> 0; }
  var tc = {};
  function tcrit(df) { if (tc[df]) return tc[df];
    var g = function (x) { var c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, .1208650973866179e-2, -.5395239384953e-5], y = x, t = x + 5.5; t -= (x + .5) * Math.log(t); var s = 1.000000000190015; c.forEach(function (v) { s += v / ++y; }); return -t + Math.log(2.5066282746310005 * s / x); };
    var K = Math.exp(g((df + 1) / 2) - g(df / 2)) / Math.sqrt(df * Math.PI);
    var tail = function (x) { var n = 2000, a = Math.atan(x / Math.sqrt(df)), h = (Math.PI / 2 - a) / n, s = 0; for (var i = 0; i <= n; i++) s += (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * Math.pow(Math.cos(a + i * h), df - 1); return 2 * K * Math.sqrt(df) * s * h / 3; };
    var lo = 0, hi = 60; for (var i = 0; i < 60; i++) { var m = (lo + hi) / 2; if (tail(m) > .05) lo = m; else hi = m; } return (tc[df] = hi); }

  /* ---------- the site: 25 by 20 m, 48 cells ---------- */
  var NC = 8, NR = 6, N = 48, chol = {}, at = function (r, c) { return r * NC + c; };
  function field(rng, s, out) { if (!s) { out.fill(0); return; }
    var L = chol[s]; if (!L) { L = chol[s] = new Float64Array(N * N); var X = [], i, j, k; for (i = 0; i < N; i++) X.push([(i % NC + .5) * 25 / NC, (Math.floor(i / NC) + .5) * 20 / NR]);
      for (i = 0; i < N; i++) for (j = 0; j <= i; j++) { var v = s * s * Math.exp(-Math.hypot(X[i][0] - X[j][0], X[i][1] - X[j][1]) / 8) + (i === j ? 1e-10 : 0); for (k = 0; k < j; k++) v -= L[i * N + k] * L[j * N + k]; L[i * N + j] = i === j ? Math.sqrt(v) : v / L[j * N + j]; } }
    var z = new Float64Array(N), a, b, t; for (a = 0; a < N; a++) z[a] = rng.n(); for (a = 0; a < N; a++) { t = 0; for (b = 0; b <= a; b++) t += L[a * N + b] * z[b]; out[a] = t; } }
  function tiles(a, b) { var o = []; for (var r = 0; r < NR; r += a) for (var c = 0; c < NC; c += b) { var q = []; for (var i = r; i < r + a; i++) for (var j = c; j < c + b; j++) q.push(at(i, j)); o.push(q); } return o; }
  var G = { pair: tiles(6, 4), a2: tiles(3, 4), a3: tiles(2, 4), a4: tiles(3, 2), b2: tiles(2, 1), b3: tiles(3, 1), b4: tiles(2, 2) };
  function blockSize(d) { return 2 + (d.control ? 1 : 0) + (d.mixed ? 1 : 0); }
  function maxReps(d) { return d.arr === 'pair' ? 1 : d.arr === 'areas' ? 4 : 48 / blockSize(d); }
  function reps(d) { return d.arr === 'pair' ? 1 : Math.min(d.arr === 'areas' ? Math.max(2, d.reps) : Math.max(3, d.reps), maxReps(d)); }
  function shuffle(rng, a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rng.u() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function split(t, k) { var o = []; for (var i = 0; i < k; i++) o.push(Math.floor(t / k) + (i < t % k ? 1 : 0)); return o; }

  /* Plant one site. P[arm][check] = survival at this Caye. Returns, for each check, the plot values the test uses. */
  function site(rng, c, P, gen, keep) {
    var nt = P[0].length, f = new Float64Array(N), lat = new Float64Array(N), i, t; field(rng, c.patch, f); for (i = 0; i < N; i++) lat[i] = f[i] + TAU * rng.n();
    var L = P.map(function (p) { return p.map(logit); });
    var cells = keep ? Array.from({ length: N }, function () { return { tr: null, u: [], tile: -1 }; }) : null;
    var v = { a: [], b: [], d: [], pc: [], la: [], n: [0, 0], alive: [[], []], cells: cells }; for (t = 0; t < nt; t++) { v.a.push([]); v.b.push([]); v.d.push([]); v.alive[0].push(0); v.alive[1].push(0); }
    var plant = function (cell, arm, n) { var al = nt === 2 ? [0, 0] : [0]; for (var k = 0; k < n; k++) { var e = gen[arm] ? gen[arm][Math.floor(rng.u() * gen[arm].length)] : c.gsd * rng.n(), u = rng.u(), s = lat[cell] + e, last = 0; for (var q = 0; q < nt; q++) if (u < expit(L[arm][q] + s)) { al[q]++; last = q + 1; } if (keep) cells[cell].u.push([arm, last]); } v.n[arm] += n; for (var q2 = 0; q2 < nt; q2++) v.alive[arm][q2] += al[q2]; return al; };
    var M = c.pieces, r = c.r;
    if (c.arr !== 'blocks') {
      var g = c.arr === 'pair' ? G.pair : G['a' + r], who = shuffle(rng, g.map(function (_, k) { return k < g.length / 2 ? 0 : 1; })), sh = [split(M, r), split(M, r)], used = [0, 0];
      g.forEach(function (tl, k) { var arm = who[k], n = sh[arm][used[arm]++], per = split(n, tl.length), al = nt === 2 ? [0, 0] : [0]; shuffle(rng, per); tl.forEach(function (cl, j) { if (keep) { cells[cl].tr = arm ? 'b' : 'a'; cells[cl].tile = k; } var x = plant(cl, arm, per[j]); for (var q = 0; q < nt; q++) al[q] += x[q]; }); for (var q3 = 0; q3 < nt; q3++) (arm ? v.b : v.a)[q3].push(n ? al[q3] / n : 0); });
      return v;
    }
    var bs = c.bs, all = G['b' + bs], pick = shuffle(rng, all.map(function (_, k) { return k; })).slice(0, r).sort(function (x, y) { return x - y; });
    var single = c.mixed ? Math.round(M * 2 / 3) : M, u1 = split(single, r), w = c.mixed ? split(M - single, r).reverse() : null;
    pick.forEach(function (k, bi) {
      var o = shuffle(rng, all[k].slice()), A = o[0], B = o[1], X = c.mixed ? o[2] : -1, K = c.control ? o[o.length - 1] : -1;
      if (keep) { all[k].forEach(function (x) { cells[x].tile = k; }); cells[A].tr = 'a'; cells[B].tr = 'b'; if (X >= 0) cells[X].tr = 'm'; if (K >= 0) cells[K].tr = 'c'; }
      var a = plant(A, 0, u1[bi]), b = plant(B, 1, u1[bi]), n = u1[bi];
      if (X >= 0) { var a2 = plant(X, 0, w[bi]), b2 = plant(X, 1, w[bi]); n += w[bi]; for (var q = 0; q < nt; q++) { a[q] += a2[q]; b[q] += b2[q]; } }
      for (var q4 = 0; q4 < nt; q4++) { v.a[q4].push(a[q4] / n); v.b[q4].push(b[q4] / n); v.d[q4].push((a[q4] - b[q4]) / n); }
      if (c.extra) { var ya = f[A] + rng.n(), yb = f[B] + rng.n(); if (K >= 0) v.pc.push((ya + yb) / 2 - (f[K] + rng.n()) + 1); if (X >= 0) v.la.push(f[X] + rng.n() + 1 - (ya + yb) / 2); }
    });
    return v;
  }
  /* 0 = no clear difference; 1 or -1 = a clear one, with its direction (method A minus method B) */
  function paired(d) { var n = d.length; if (n < 2) return 0; var m = 0, s = 0, i; for (i = 0; i < n; i++) m += d[i]; m /= n; for (i = 0; i < n; i++) s += (d[i] - m) * (d[i] - m); return Math.abs(m) / (Math.sqrt(s / (n - 1) / n) + 1e-12) > tcrit(n - 1) ? (m > 0 ? 1 : -1) : 0; }
  function areas(S, q) { var ma = 0, mb = 0, ss = 0, A = [], B = []; S.forEach(function (v) { var m = 0, n = v.a[q].length + v.b[q].length; v.a[q].concat(v.b[q]).forEach(function (x) { m += x / n; }); v.a[q].forEach(function (x) { A.push(x - m); }); v.b[q].forEach(function (x) { B.push(x - m); }); });
    var na = A.length; A.forEach(function (x) { ma += x / na; }); B.forEach(function (x) { mb += x / na; }); A.forEach(function (x) { ss += (x - ma) * (x - ma); }); B.forEach(function (x) { ss += (x - mb) * (x - mb); }); var df = 2 * na - S.length - 1; return Math.abs(ma - mb) / (Math.sqrt(ss / df * 2 / na) + 1e-12) > tcrit(df) ? (ma > mb ? 1 : -1) : 0; }
  function join(S, key, q) { return [].concat.apply([], S.map(function (v) { return q === undefined ? v[key] : v[key][q]; })); }
  function test(c, S, q) { return c.arr === 'pair' ? paired(S.map(function (v) { return v.a[q][0] - v.b[q][0]; })) : c.arr === 'areas' ? areas(S, q) : paired(join(S, 'd', q)); }
  function genets(rng, c) { return c.m.map(function (m) { if (!c.gsd) return [0]; if (m && m.kind === 'seed') return null; var o = [], i; for (i = 0; i < c.parents; i++) o.push(c.gsd * rng.n()); return o; }); }

  /* ---------- a design, ready to run ---------- */
  function method(d, key) { if (/(Many|One)$/.test(key)) return MAT[key.replace(/(Many|One)$/, 'Frag')]; if (key.slice(0, 4) !== 'own-') return MAT[key]; var kind = key.slice(4), sp = d.sp, p = Math.min(.97, Math.max(.03, (d.own && d.own[kind] || 50) / 100)); return { sp: sp, kind: kind, a: Math.log(-Math.log(p)), k: .4, sd: 1.2, se: .7, storm: [.05, .8], own: true, young: 0 }; }
  function prep(d) {
    var tw = d.tw || {}, ms = d.arms.map(function (k, i) { var m = method(d, k), o = Object.assign({}, m); if (tw.a && tw.a[i] !== undefined) { o.a = m.a - tw.a[i] * m.se; o.se = 0; } if (tw.storm !== undefined) { var hit = expit(logit(m.storm[0]) + tw.storm * (logit(m.storm[1]) - logit(m.storm[0]))); o.storm = [hit, hit]; } if (tw.k !== undefined) o.k = m.k * tw.k; return o; });
    var par = isPar(d) ? PAR[d.sp] : null, mul = tw.par === undefined ? 1 : tw.par, gsd = par ? Math.sqrt(par.base * par.base + par.reef * par.reef) * mul : d.gsd === undefined ? .5 : d.gsd;
    if (par) par = { n: Math.max(2, d.parents), one: !!d.one, same: d.chk ? 0 : par.same[d.gap === undefined ? 2 : d.gap], fx: tw.fx !== undefined ? tw.fx : FX[d.fx || 0], b: par.base * mul, h: par.heat * mul, x: par.reef * mul, f: Math.sqrt(1 + .346 * par.heat * par.heat * mul * mul) };
    if (par) { par.mean = (1 - 1 / par.n) / VAR8; if (par.same) { var pg = { par: par, sp: SP[d.sp] }, sum = 0; for (var pi = 0; pi < 400; pi++) sum += parentsOf(pg, pi).mix; par.mean = sum / 400; } }
    return { d: d, par: par, m: ms, sp: SP[d.sp], t0: T0[d.start], T: checks(d), sites: d.sites, arr: d.arr, pieces: d.pieces, r: reps(d), bs: blockSize(d), control: d.arr === 'blocks' && d.control, mixed: d.arr === 'blocks' && d.mixed, parents: d.parents, gsd: gsd, patch: PATCH[d.patch], z: tw.z !== undefined ? tw.z : Q[d.quality], extra: d.arr === 'blocks' && (d.control || d.mixed), tw: tw, lift: Math.sqrt(1 + .346 * (Math.pow(PATCH[d.patch], 2) + TAU * TAU + gsd * gsd)) };
  }
  /* The draws that every design shares in run i: always the same number, always first. */
  /* rec: which summers may come. 'nino': 2027 from the summers after an El Niño winter, later ones from the last 12 in sequence. 'recent': four in sequence from the last 12. 'all': the same from all years. One draw serves all three, so that the rest of a run stays as it is. */
  function draw(rng, rec) {
    var H = C.heat.length, n = rec === 'all' ? H : 12, o = H - n, u = rng.u(), s = Math.floor(u * n), j, w = { hy: [], st: [], sv: [] };
    if (rec === 'nino') { var k = Math.floor(u * C.nino.length); s = Math.floor((u * C.nino.length - k) * 12); w.hy.push(C.nino[k] - C.y0); for (j = 0; j < 3; j++) w.hy.push(o + (s + j) % 12); }
    else for (j = 0; j < 4; j++) w.hy.push(o + (s + j) % n);
    for (j = 0; j < 4; j++) { w.st.push(C.s0 + Math.floor(rng.u() * (C.s1 - C.s0 + 1))); w.sv.push(rng.u()); }
    w.tol = rng.n(); rng.u(); w.adv = rng.n(); /* the unused draw keeps every run as it was */
    w.e = [rng.n(), rng.n()]; w.U = rng.n(); w.V = [rng.n(), rng.n()]; w.site = []; for (j = 0; j < 6; j++) w.site.push([rng.n(), rng.n(), rng.n(), rng.n()]);
    w.g = [rng.n(), rng.n()];
    return w;
  }
  /* fragments against fragments: the same material, so the same luck in both arms */
  function even(c, w) { if (c.par) { w.e[1] = w.e[0]; w.V[1] = w.V[0]; w.site.forEach(function (q) { q[2] = q[1]; }); } return w; }
  /* the strength of the four summers of run i, from a generator of its own, so that all other draws stay as they are */
  function years(i) { var r = new Rng(mix(5303 + i * 104729)); return [r.n(), r.n(), r.n(), r.n()]; }
  var stormOf = {}; C.storms.forEach(function (s) { stormOf[s[0]] = s; });
  /* log heat tolerance at Caye s, or at an average Caye when s is undefined. year: what the summer adds (see summerEffect) */
  function tolerance(c, w, s, year) { var sp = c.sp, t = c.tw; if (!sp.heat50) return 0; return sp.lt[0] + (t.lt !== undefined ? t.lt : w.tol) * sp.lt[1] + (s === undefined ? 0 : (t.reef !== undefined ? t.reef : sp.reef) * w.site[s % 6][3]) + (year || 0); }
  /* how much milder (+) or harsher (-) summer j of this run is than its satellite heat suggests */
  function summerEffect(c, w, j) { return (c.sp.year || 0) * (c.tw.year !== undefined ? c.tw.year : w.year[j]); }
  /* the normal deviate that belongs to a share u (Acklam 2003, good to nine digits) */
  function deviate(u) {
    u = Math.min(1 - 1e-9, Math.max(1e-9, u)); var q, r;
    if (u < .02425 || u > .97575) { q = Math.sqrt(-2 * Math.log(u < .5 ? u : 1 - u)); r = (((((-7.784894002430293e-3 * q - .3223964580411365) * q - 2.400758277161838) * q - 2.549732539343734) * q + 4.374664141464968) * q + 2.938163982698783) / ((((7.784695709041462e-3 * q + .3224671290700398) * q + 2.445134137142996) * q + 3.754408661907416) * q + 1); return u < .5 ? r : -r; }
    q = u - .5; r = q * q;
    return (((((-39.69683028665376 * r + 220.9460984245205) * r - 275.9285104469687) * r + 138.357751867269) * r - 30.66479806614716) * r + 2.506628277459239) * q / (((((-54.47609879822406 * r + 161.5858368580409) * r - 155.6989798598866) * r + 66.80131188771972) * r - 13.28068155288572) * r + 1);
  }
  /* Share that a storm takes at a wind of kt knots at the place. u: how hard it hits for that wind, from 0 to 1. At .1 and .9 and 75 knots it takes the two values of the method. */
  function stormLoss(m, u, kt) { if (!(kt >= FRESH)) return 0; var lo = logit(m.storm[0]), hi = logit(m.storm[1]); return expit((lo + hi) / 2 + (hi - lo) / 2.5631 * deviate(u) + (m.gust || .7) * (kt - GUST) / 10); }
  /* share left after the heat and storms that come before time T (years after planting). passed: the largest share a summer has taken so far; the survivors have stood that much */
  function weather(c, m, w, T, s, dt, f) { /* dt, f: heat tolerance of one parent and the steeper curve of single corals */
    var S = 1, passed = 0, j, sp = c.sp, tough = c.tw.tough === undefined ? TOUGH : c.tw.tough;
    for (j = 0; j < 4; j++) {
      var y = 2027 + j - c.t0, te = y + C.peakDay / 365, dhw = C.heat[w.hy[j]];
      if (sp.heat50 && te > 0 && te <= T) {
        var adv = m.kind === 'seed' ? advantage(sp, w.adv, c.tw) * fading((m.young || 0) + te) : 0, M = heatLoss(sp, dhw, tolerance(c, w, s, summerEffect(c, w, j)) + (dt || 0), adv, f);
        S *= 1 - ((1 - tough) * M + tough * (M > passed ? (M - passed) / (1 - passed) : 0)); passed = Math.max(passed, M);
      }
      var st = stormOf[w.st[j]]; if (st) { te = y + st[3] / 365; if (te > 0 && te <= T) S *= 1 - stormLoss(m, w.sv[j], st[2]); }
    }
    return S;
  }
  var A1 = Math.sqrt(1 - SITE), A2 = Math.sqrt(SITE), B1 = Math.sqrt(SHARED), B2 = Math.sqrt(1 - SHARED);
  function siteA(c, w, arm, s) { var m = c.m[arm], q = w.site[s % 6]; return m.a + m.se * w.e[arm] - c.z * m.sd + m.sd * (A1 * (B1 * w.U + B2 * w.V[arm]) + A2 * (B1 * q[0] + B2 * q[1 + arm])); }
  function alive(a, k, T) { return T <= 0 ? 1 : Math.exp(-Math.exp(a) * Math.pow(T, k)); }
  function survivalAt(c, w, arm, s, T) { return alive(siteA(c, w, arm, s), c.m[arm].k, T) * weather(c, c.m[arm], w, T, s); }
  /* what each method would do at an average Caye in this run: the answer the experiment is looking for. The run's own luck counts, that of the single Cayes does not. */
  function truth(c, w, arm, T) { var m = c.m[arm]; return alive(m.a + m.se * w.e[arm] - c.z * m.sd + m.sd * A1 * (B1 * w.U + B2 * w.V[arm]), m.k, T) * weather(c, m, w, T); }

  function season(c, i, keep) {
    if (c.par) return seasonP(c, i, keep);
    var rng = new Rng(mix(20261222 + i * 7919)), w = Object.assign(draw(rng, c.d.record), { year: years(i) }), gen = genets(rng, c), S = [], s, q, y = [[0, 0], [0, 0]], none = [[0, 0], [0, 0]], n = [0, 0], cls = [0, 0], T = c.T;
    for (s = 0; s < c.sites; s++) { var P = [0, 1].map(function (arm) { return T.map(function (t) { return expit(logit(survivalAt(c, w, arm, s, t)) * c.lift); }); }); /* pieces differ, which would pull the average toward one half; the stretch keeps it where the studies put it */ var v = site(rng, c, P, gen, keep); S.push(v); for (var a = 0; a < 2; a++) { n[a] += v.n[a]; for (q = 0; q < 2; q++) { y[a][q] += v.alive[a][q]; if (!v.alive[a][q]) none[a][q]++; } } }
    for (q = 0; q < 2; q++) { var hit = test(c, S, q); if (hit) cls[q] = hit === (truth(c, w, 0, T[q]) >= truth(c, w, 1, T[q]) ? 1 : -1) ? 1 : 2; }
    return { y: [[y[0][0] / n[0], y[0][1] / n[0]], [y[1][0] / n[1], y[1][1] / n[1]]], cls: cls, none: none, w: w, S: keep ? S : null, extra: c.extra ? [c.control ? paired(join(S, 'pc')) : null, c.mixed ? paired(join(S, 'la')) : null] : null };
  }
  /* ---------- one parent or many: one run ---------- */
  /* the parents of run i, from a generator of their own: calm effect, heat tolerance, effect at each Caye. Then the order in which they take the plots of one parent */
  function parentsOf(c, i) {
    var g = new Rng(mix(7411 + i * 15485)), p = c.par, o = [], k, j; for (k = 0; k < p.n; k++) { var e = [p.b * g.n(), p.h * g.n() / (c.sp.slope * p.f), []], u = g.u(), z = g.u(); for (j = 0; j < 6; j++) e[2].push(p.x * g.n()); o.push(k && u < p.same ? o[Math.floor(z * k)] : e); }
    return { p: o, order: shuffle(g, o.map(function (_, k) { return k; })), mix: variety(o) };
  }
  /* L[parent][check]: log odds of living at this Caye. Arm 0 mixes the parents in turn, arm 1 gives each plot one parent. */
  function siteP(rng, c, L, s, order, keep, mix) {
    var gain = c.par.fx * (mix === undefined ? 1 : mix), n = c.par.n, f = new Float64Array(N), lat = new Float64Array(N), i, q, r = c.r, M = c.pieces, turn = s * M; field(rng, c.patch, f); for (i = 0; i < N; i++) lat[i] = f[i] + TAU * rng.n();
    var cells = keep ? Array.from({ length: N }, function () { return { tr: null, u: [], tile: -1 }; }) : null, v = { a: [[], []], b: [[], []], d: [[], []], pc: [], la: [], n: [0, 0], alive: [[0, 0], [0, 0]], cells: cells, st: [], by: [] };
    var one = function (k) { return c.par.one ? order[0] : order[(s * r + k) % n]; };
    var plant = function (cell, arm, k, al, p) { var t = arm ? null : { N: k, n: new Array(n).fill(0), m: [0, 0], a: [new Array(n).fill(0), new Array(n).fill(0)] }; for (var j = 0; j < k; j++) { var g = arm ? p : turn++ % n, u = rng.u(), e = lat[cell] + (arm ? 0 : gain), last = 0; if (t) t.n[g]++; for (var q = 0; q < 2; q++) if (u < expit(L[g][q] + e)) { al[q]++; last = q + 1; if (t) { t.a[q][g]++; t.m[q]++; } } if (keep) cells[cell].u.push([arm, last, g]); } if (t) v.st.push(t); v.n[arm] += k; };
    var add = function (arm, al) { for (var q = 0; q < 2; q++) v.alive[arm][q] += al[q]; };
    if (c.arr !== 'blocks') {
      var g0 = c.arr === 'pair' ? G.pair : G['a' + r], who = shuffle(rng, g0.map(function (_, k) { return k < g0.length / 2 ? 0 : 1; })), sh = [split(M, r), split(M, r)], used = [0, 0];
      g0.forEach(function (tl, k) { var arm = who[k], p = one(used[1]), z = sh[arm][used[arm]++], per = split(z, tl.length), al = [0, 0]; if (arm) v.by.push(p); shuffle(rng, per); tl.forEach(function (cl, j) { if (keep) { cells[cl].tr = arm ? 'b' : 'a'; cells[cl].tile = k; if (arm) cells[cl].p = p; } plant(cl, arm, per[j], al, p); }); add(arm, al); for (var q = 0; q < 2; q++) (arm ? v.b : v.a)[q].push(z ? al[q] / z : 0); });
      return v;
    }
    var all = G['b' + c.bs], pick = shuffle(rng, all.map(function (_, k) { return k; })).slice(0, r).sort(function (x, y) { return x - y; }), u1 = split(M, r);
    pick.forEach(function (k, bi) {
      var o = shuffle(rng, all[k].slice()), A = o[0], B = o[1], K = c.control ? o[o.length - 1] : -1, p = one(bi), a = [0, 0], b = [0, 0]; v.by.push(p);
      if (keep) { all[k].forEach(function (x) { cells[x].tile = k; }); cells[A].tr = 'a'; cells[B].tr = 'b'; cells[B].p = p; if (K >= 0) cells[K].tr = 'c'; }
      plant(A, 0, u1[bi], a, p); plant(B, 1, u1[bi], b, p); add(0, a); add(1, b);
      for (q = 0; q < 2; q++) { v.a[q].push(a[q] / u1[bi]); v.b[q].push(b[q] / u1[bi]); v.d[q].push((a[q] - b[q]) / u1[bi]); }
    });
    return v;
  }
  /* upper point of the F distribution, from the incomplete beta function */
  var fc = {};
  function fcrit(a, b, p) { var key = a + ',' + b + ',' + p; if (fc[key]) return fc[key];
    var lg = function (x) { var c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, .1208650973866179e-2, -.5395239384953e-5], y = x, t = x + 5.5, s = 1.000000000190015; t -= (x + .5) * Math.log(t); c.forEach(function (v) { s += v / ++y; }); return -t + Math.log(2.5066282746310005 * s / x); };
    var cf = function (a, b, x) { var qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap, h, m; if (Math.abs(d) < 1e-30) d = 1e-30; d = 1 / d; h = d; for (m = 1; m < 200; m++) { var m2 = 2 * m, aa = m * (b - m) * x / ((qam + m2) * (a + m2)); d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30; c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30; d = 1 / d; h *= d * c; aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2)); d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30; c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30; d = 1 / d; var e = d * c; h *= e; if (Math.abs(e - 1) < 1e-12) break; } return h; };
    var ib = function (a, b, x) { if (x <= 0) return 0; if (x >= 1) return 1; var bt = Math.exp(lg(a + b) - lg(a) - lg(b) + a * Math.log(x) + b * Math.log(1 - x)); return x < (a + 1) / (a + b + 2) ? bt * cf(a, b, x) / a : 1 - bt * cf(b, a, 1 - x) / b; };
    var lo = 0, hi = 1000; for (var i = 0; i < 70; i++) { var m = (lo + hi) / 2; if (1 - ib(a / 2, b / 2, a * m / (a * m + b)) > p) lo = m; else hi = m; } return (fc[key] = hi); }
  /* Do the parents differ? Test of Cochran, Mantel and Haenszel: within every mixed plot, does the share alive depend on the parent? The plots are the strata, so good and bad spots cancel out. */
  function parentsDiffer(c, S, q) { var n = c.par.n, k = n - 1, U = new Array(k).fill(0), V = [], i, j, r; for (i = 0; i < k; i++) V.push(new Array(k + 1).fill(0));
    S.forEach(function (v) { v.st.forEach(function (t) { var m = t.m[q], M = t.N; if (M < 2 || !m || m === M) return; var f = m * (M - m) / (M * M * (M - 1)); for (i = 0; i < k; i++) { if (!t.n[i]) continue; U[i] += t.a[q][i] - t.n[i] * m / M; for (j = 0; j < k; j++) V[i][j] += f * ((i === j ? t.n[i] * M : 0) - t.n[i] * t.n[j]); } }); });
    for (i = 0; i < k; i++) V[i][k] = U[i]; for (i = 0; i < k; i++) { var p = i; for (r = i + 1; r < k; r++) if (Math.abs(V[r][i]) > Math.abs(V[p][i])) p = r; var z = V[i]; V[i] = V[p]; V[p] = z; if (Math.abs(V[i][i]) < 1e-9) return 0; for (r = 0; r < k; r++) if (r !== i) { var g = V[r][i] / V[i][i]; for (j = i; j <= k; j++) V[r][j] -= g * V[i][j]; } }
    var x = 0; for (i = 0; i < k; i++) x += U[i] * V[i][k] / V[i][i]; return x > chi(k) ? 1 : 0; }
  function chi(df) { return df * fcrit(df, 1e6, .05); }
  /* Do plots of one parent vary more than mixed plots? Pairs: Pitman and Morgan. Patches: ratio of the two variances. The mean of each Caye is taken out first. 1 yes, -1 the other way, 0 no */
  function moreVaried(c, S, q) { if (c.arr === 'pair') return null; var A = [], B = []; S.forEach(function (v) { [[v.a[q], A], [v.b[q], B]].forEach(function (z) { var m = z[0].reduce(function (x, y) { return x + y; }, 0) / z[0].length; z[0].forEach(function (x) { z[1].push(x - m); }); }); });
    var sp = 0, sa = 0, sb = 0, n = A.length, k = S.length; if (c.arr === 'areas') { A.forEach(function (x, i) { sa += x * x; sb += B[i] * B[i]; }); var F = fcrit(n - k, n - k, .025); return sb > F * sa + 1e-12 ? 1 : sa > F * sb + 1e-12 ? -1 : 0; }
    A.forEach(function (x, i) { var p = B[i] + x, e = B[i] - x; sp += p * e; sa += p * p; sb += e * e; }); var r = sp / Math.sqrt(sa * sb + 1e-12), df = n - k - 1, t = r * Math.sqrt(df / (1 - r * r + 1e-12)); return Math.abs(t) > tcrit(df) ? (t > 0 ? 1 : -1) : 0; }
  function seasonP(c, i, keep) {
    var rng = new Rng(mix(20261222 + i * 7919)), w = even(c, Object.assign(draw(rng, c.d.record), { year: years(i) })), pa = parentsOf(c, i), m = c.m[0], S = [], s, q, a, y = [[0, 0], [0, 0]], none = [[0, 0], [0, 0]], n = [0, 0], cls = [0, 0], more = { par: [null, null], spread: [null, null], cls5: [[], []] };
    for (s = 0; s < c.sites; s++) { var A = siteA(c, w, 0, s), L = pa.p.map(function (p) { return c.T.map(function (t) { return logit(alive(A, m.k, t) * weather(c, m, w, t, s, p[1], c.par.f)) * c.lift + p[0] + p[2][s % 6]; }); }), v = siteP(rng, c, L, s, pa.order, keep, pa.mix); S.push(v); for (a = 0; a < 2; a++) { n[a] += v.n[a]; for (q = 0; q < 2; q++) { y[a][q] += v.alive[a][q]; if (!v.alive[a][q]) none[a][q]++; } } }
    for (q = 0; q < 2; q++) { var hit = test(c, S, q); if (hit) cls[q] = c.par.fx * pa.mix > 0 && hit === 1 ? 1 : 2; more.par[q] = parentsDiffer(c, S, q); more.spread[q] = moreVaried(c, S, q);
      for (a = 0; a < 2; a++) { var h = [0, 0, 0, 0, 0]; S.forEach(function (v) { (a ? v.b : v.a)[q].forEach(function (x) { h[x === 0 ? 0 : x < .25 ? 1 : x < .5 ? 2 : x < .75 ? 3 : 4]++; }); }); more.cls5[a].push(h); } }
    return { y: [[y[0][0] / n[0], y[0][1] / n[0]], [y[1][0] / n[1], y[1][1] / n[1]]], cls: cls, none: none, w: w, S: keep ? S : null, extra: null, more: more, pa: keep ? pa : null };
  }
  /* the hottest summer and the strongest storm a planting lives through before each survey */
  function events(c, w, q) { var T = c.T[q], o = { dhw: 0, kt: 0, heat: [], storms: [] }; for (var j = 0; j < 4; j++) { var y = 2027 + j - c.t0, te = y + C.peakDay / 365; if (te > 0 && te <= T) { o.dhw = Math.max(o.dhw, C.heat[w.hy[j]]); o.heat.push([2027 + j, C.y0 + w.hy[j], C.heat[w.hy[j]], w.year[j]]); } var st = stormOf[w.st[j]]; if (st) { te = y + st[3] / 365; if (te > 0 && te <= T) { o.kt = Math.max(o.kt, st[2]); o.storms.push([2027 + j, st[1], st[0], st[2]]); } } } return o; }

  /* the weather and chance of run i, without planting it */
  function luck(c, i) { return even(c, Object.assign(draw(new Rng(mix(20261222 + i * 7919)), c.d.record), { year: years(i) })); }
  /* a benefit of mixing, seen on the average of a Caye. Parents and spots differ, which weakens an effect on the log odds by the factor lift */
  function mixed(c, a, v) { return c.par && c.par.fx && !a && v > 0 && v < 1 ? expit(logit(v) + c.par.fx * c.par.mean / c.lift) : v; }
  /* survival through time across the first n runs: [t, 10%, 25%, 50%, 75%, 90%] for each method */
  function fan(c, n, k) {
    var out = [[], []], tm = c.T[1], j, i, a, s, W = [], G = [c.T[0]]; for (i = 0; i < n; i++) W.push(luck(c, i)); for (j = 0; j <= k; j++) G.push(tm * j / k); G.sort(function (x, y) { return x - y; });
    for (j = 0; j < G.length; j++) { var t = G[j]; for (a = 0; a < 2; a++) { var v = new Float32Array(n); for (i = 0; i < n; i++) { var x = 0; for (s = 0; s < c.sites; s++) x += mixed(c, a, survivalAt(c, W[i], a, s, t)); v[i] = x / c.sites; } v.sort(); out[a].push([t, v[Math.floor(.1 * n)], v[Math.floor(.25 * n)], v[n >> 1], v[Math.floor(.75 * n)], v[Math.floor(.9 * n)]]); } }
    return out;
  }
  /* the median run at each check if no extreme heat or storm came: [[A check 1, A check 2], [B ...]] */
  function calm(c, n) { return [0, 1].map(function (a) { return c.T.map(function (t) { var v = new Float32Array(n); for (var i = 0; i < n; i++) { var w = luck(c, i), x = 0; for (var s = 0; s < c.sites; s++) x += mixed(c, a, alive(siteA(c, w, a, s), c.m[a].k, t)); v[i] = x / c.sites; } v.sort(); return v[n >> 1]; }); }); }
  /* medians and test results at both checks, for ranking the assumptions */
  /* A changed design is run fewer times than the present one. Both meet the same weather and chance in run i, so the luck of the first n runs is known: it is how far the present design stands from its full result in them.
     It is taken off as far as the two designs share it (a control variate). hit: in how many of the first n runs the changed design reported, both: in how many of them both did, F: whether the present design reported, for all its runs */
  function fair(hit, both, F, n) { if (!F) return hit / n; var X = 0, x = 0, i, y = hit / n; for (i = 0; i < F.length; i++) { X += F[i]; if (i < n) x += F[i]; } X /= F.length; x /= n; var v = x * (1 - x); return !v ? y : Math.max(0, Math.min(1, y + (both / n - y * x) / v * (X - x))); }
  function summary(d, n, F) { var c = prep(d), v = [[[], []], [[], []]], k = [[0, 0, 0], [0, 0, 0]], pp = [0, 0], jr = [0, 0], jp = [0, 0], i, q; for (i = 0; i < n; i++) { var s = season(c, i); for (q = 0; q < 2; q++) { k[q][s.cls[q]]++; if (F && s.cls[q] === 1) jr[q] += F.right[q][i]; if (s.more && s.more.par[q] === 1) { pp[q]++; if (F) jp[q] += F.par[q][i]; } v[0][q].push(s.y[0][q]); v[1][q].push(s.y[1][q]); } } var med = function (a) { a.sort(function (x, y) { return x - y; }); return a[n >> 1]; }; var fr = function (h, j, w) { return [0, 1].map(function (t) { return fair(h[t], j[t], F && F[w][t], n); }); }; return { a: v[0].map(med), b: v[1].map(med), right: fr([k[0][1], k[1][1]], jr, 'right'), wrong: [k[0][2] / n, k[1][2] / n], par: fr(pp, jp, 'par') }; }
  /* quick summary of many runs, for comparing designs */
  function quick(d, n, q, F) { var c = prep(d), r = 0, x = 0, i, ya = [], yb = [], pp = 0, sp = 0, jr = 0, jp = 0; for (i = 0; i < n; i++) { var s = season(c, i); if (s.cls[q] === 1) { r++; if (F) jr += F.right[q][i]; } else if (s.cls[q] === 2) x++; if (s.more) { if (s.more.par[q] === 1) { pp++; if (F) jp += F.par[q][i]; } if (s.more.spread[q] === 1) sp++; } ya.push(s.y[0][q]); yb.push(s.y[1][q]); } var med = function (a) { a.sort(function (u, v) { return u - v; }); return a[n >> 1]; }; return { right: fair(r, jr, F && F.right[q], n), wrong: x / n, a: med(ya), b: med(yb), par: fair(pp, jp, F && F.par[q], n), spread: sp / n }; }

  /* ---------- fixed survival, no weather: used to test the layouts and for the smallest gap. With differences between Cayes the average is stretched as in a full run ---------- */
  function power(c, p, n, seed) {
    var rng = new Rng(seed || 20261222), h = 0, pc = 0, la = 0, k = { sites: c.sites, arr: c.arr, pieces: c.pieces, r: reps(c), bs: blockSize(c), control: c.arr === 'blocks' && c.control, mixed: c.arr === 'blocks' && c.mixed, parents: c.parents || 10, gsd: c.gsd || 0, patch: c.patch, m: [null, null], extra: c.arr === 'blocks' }, up = c.between ? Math.sqrt(1 + .346 * (c.patch * c.patch + TAU * TAU + k.gsd * k.gsd)) : 1;
    for (var i = 0; i < n; i++) { var S = [], g = genets(rng, k); for (var s = 0; s < c.sites; s++) { var e = c.between ? [c.between * rng.n(), c.between * .65 * rng.n()] : [0, 0]; S.push(site(rng, k, [[expit(logit(p[0]) * up + e[0] + e[1] / 2)], [expit(logit(p[1]) * up + e[0] - e[1] / 2)]], g)); } if (test(k, S, 0)) h++; if (k.control && paired(join(S, 'pc'))) pc++; if (k.mixed && paired(join(S, 'la'))) la++; }
    return { diff: h / n, plant: k.control ? pc / n : null, mix: k.mixed ? la / n : null };
  }
  function naive(c, p, n) { var rng = new Rng(77), h = 0, k = { sites: c.sites, arr: c.arr, pieces: c.pieces, r: reps(c), bs: blockSize(c), parents: 10, gsd: 0, patch: c.patch, m: [null, null] }; for (var i = 0; i < n; i++) { var a = 0, b = 0; for (var s = 0; s < c.sites; s++) { var v = site(rng, k, [[p], [p]], [[0], [0]]); a += v.alive[0][0] / v.n[0] / c.sites; b += v.alive[1][0] / v.n[1] / c.sites; } var m = (a + b) / 2; if (Math.abs(a - b) / Math.sqrt(m * (1 - m) * 2 / (c.pieces * c.sites) + 1e-12) > 1.96) h++; } return h / n; }
  /* how far below the better method the other must fall for the test to notice 8 times in 10, at typical Cayes */
  function smallestGap(d, hi, n) { if (d.arr === 'pair' && d.sites < 2) return null; var c = { sites: d.sites, arr: d.arr, pieces: d.pieces, reps: d.reps, control: d.control, mixed: d.mixed, parents: d.parents, gsd: .5, patch: PATCH[d.patch], between: .85 }, f = function (q) { return power(c, [hi, q], n, 5).diff; }; if (hi < .08 || f(.01) < .8) return null; var lo = .01, up = hi; for (var i = 0; i < 6; i++) { var m = (lo + up) / 2; if (f(m) >= .8) lo = m; else up = m; } return { from: hi, to: lo }; }
  /* one parent or many: how much better the mixed fragments would have to survive for the test to notice 8 times in 10 */
  function smallestBenefit(d, n, q) { if (d.arr === 'pair' && d.sites < 2) return null; var f = function (v) { return quick(Object.assign({}, d, { fx: 1, tw: Object.assign({}, d.tw, { fx: v }) }), n, q); }, lo = 0, hi = 4, r = f(hi); if (r.right < .8) return null; for (var i = 0; i < 7; i++) { var m = (lo + hi) / 2, z = f(m); if (z.right >= .8) { hi = m; r = z; } else lo = m; } return { from: r.b, to: r.a }; }
  function plots(d) { return d.sites * (d.arr === 'pair' ? 2 : d.arr === 'areas' ? 2 * reps(d) : reps(d) * blockSize(d)); }

  root.SM = { PAR: PAR, FX: FX, isPar: isPar, fcrit: fcrit, parentsOf: parentsOf, variety: variety, MAT: MAT, SP: SP, T0: T0, CHECKS: CHECKS, Q: Q, PATCH: PATCH, NC: NC, NR: NR, checks: checks, curve: curve, heatLoss: heatLoss, fading: fading, advantage: advantage, tolerance: tolerance, summerEffect: summerEffect, stormLoss: stormLoss, GUST: GUST, deviate: deviate, method: method, prep: prep, season: season, events: events, luck: luck, fan: fan, calm: calm, survivalAt: survivalAt, truth: truth, quick: quick, summary: summary, weather: weather, alive: alive, siteA: siteA, power: power, naive: naive, smallestGap: smallestGap, smallestBenefit: smallestBenefit, siteP: siteP, reps: reps, maxReps: maxReps, blockSize: blockSize, plots: plots, Rng: Rng, mix: mix, tcrit: tcrit, draw: draw, stormOf: stormOf, site: site, genets: genets };
})(typeof self !== 'undefined' ? self : globalThis);
