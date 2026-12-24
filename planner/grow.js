/* SEASTRONG planting planner: what happens to the ones that live. Growth, reproduction and the life cycle.
   Works on top of model.js, with the same draws. Used by the page, the worker and the tests.

   Size.        Every survivor has a size that depends on the time since planting. SIZE holds the measured growth.
                Corals: diameter in cm. Living area = pi/4 * diameter^2 * share of the colony alive.
                Mangroves: height in m. Crown width = 10^(1.077 * log10(height) - 0.558), Price et al. 2024. Canopy = pi/4 * width^2.
   Breeding.    The share of survivors able to reproduce rises with size, and for elkhorn and red mangrove with age as well.
   Life cycle.  Each year a cohort loses what the survival curve, the summer and the storms take. Breeding colonies may add
                new corals, and colonies may add broken pieces that take hold. Both start at zero for new corals, because
                most sources describe natural recruitment as close to none. */
(function (root) {
  'use strict';
  var SM = root.SM, C = root.CLIMATE;
  var gom = function (a, b, c) { return function (d) { return a * Math.exp(-b * Math.exp(-c * d)); }; }, reef = gom(50.88, 1.363, .0017), hard = gom(35.4, .926, .003);
  var stag = function (t) { return (reef(t * 365) + hard(t * 365)) / 2; };
  var step = function (inc, t) { var s = 0, i = 0; for (; i + 1 <= t; i++) s += inc[Math.min(i, inc.length - 1)]; return s + (t - i) * inc[Math.min(i, inc.length - 1)]; };
  var along = function (v, t) { var i = Math.min(v.length - 1, Math.floor(t)), j = Math.min(v.length - 1, i + 1); return v[i] + (v[j] - v[i]) * Math.min(1, t - Math.floor(t)); };
  var LIVE = [1, .9, .834, .605, .503];
  /* red mangrove: 0.24 m at planting, 0.4 m in the first year (the middle of three places: 0.22 m on San Andres, about 0.4 m in Caribbean Colombia, about 0.75 m in Chiapas), then 0.35 m a year (what is left to reach 1.9 m after 4.6 years in Florida).
     Nursery seedlings: 0.40 m tall when planted out, between about 0.23 m on Grand Bahama (Lewis et al. 2025) and about 0.57 m in Chiapas (Reyes Chargoy and Tovilla Hernandez 2002) */
  var tree = function (t, g) { return .24 + (t < 1 ? .4 * t : .4 + .35 * (t - 1)) * g; };
  /* d(t, g): size of a survivor t years after planting. g: growth factor of the run (1 = typical), log spread sd. live: share of the colony alive. */
  var SIZE = {
    elkBred: { kind: 'coral', d: function (t, g) { return 6.7 + 6.72 * t * g; }, live: [.93], sd: .25 },
    /* pieces of about 10 cm: 1.7 cm wider in the first year and 6.5 cm a year after that, fitted to the survivors of 832 pieces in the British Virgin Islands: 12.2, 18.3, 22.6, 40.6, 39.6 and 45.4 cm across
       after one to six years (root of the mean living area, Forrester et al. 2014). Tips in Cuba gained 1.6 cm in their first year. In Florida new upright branches on flat-lying pieces grew 1.7 to 6.5 cm a year, and grown colonies 6.9 cm (Lirman 2000). */
    elkFrag: { kind: 'coral', d: function (t, g) { return 10 + step([1.7, 6.5], t) * g; }, live: [.93], sd: .35 },
    /* large pieces: 4.2 cm in the first year (eleven pieces at Laughing Bird Caye, one branch each, 0.9 to 10.3 cm, Carne 2011), then the pace of the smaller pieces. at0: the storm range of the method already holds their size. */
    elkLarge: { kind: 'coral', d: function (t, g) { return 30 + step([4.2, 6.5], t) * g; }, live: [.93], sd: .35, at0: 30 },
    elkSettle: { kind: 'coral', d: function (t, g) { return .1 + (t < 2.4 ? 2.6 * t : 2.6 * 2.4 + 6.72 * (t - 2.4)) * g; }, live: [.93], sd: .35 },
    /* Ware et al. 2020: the curve is entered at the size when planted, about 15 cm for nursery colonies. Bred ones were planted at 2 to 7 cm and gained about 4 cm a year
       over 16 months (Henry et al. 2021). From 15 cm on they are taken to follow the nursery colonies. */
    stagFrag: { kind: 'coral', d: function (t, g) { return 15 + (stag(t + .12) - stag(.12)) * g; }, live: LIVE, sd: .35 },
    stagBred: { kind: 'coral', d: function (t, g) { var t1 = 10.3 / (4 * g); return t < t1 ? 4.7 + 4 * t * g : 15 + (stag(t - t1 + .12) - stag(.12)) * g; }, live: LIVE, sd: .4 },
    redProp: { kind: 'tree', d: function (t, g) { return tree(t, g); }, sd: .45, old: 0 },
    redNurs: { kind: 'tree', d: function (t, g) { return tree(.4, 1) + (tree(t + .4, g) - tree(.4, g)); }, sd: .45, old: .75 }
  };
  function has(k) { return !!SIZE[k]; }
  /* living area or canopy of one survivor, in square meters */
  function sqm(k, t, g) { var z = SIZE[k], d = z.d(t, g === undefined ? 1 : g); if (z.kind === 'tree') { var w = Math.pow(10, 1.077 * Math.log(d) / Math.LN10 - .558); return Math.PI / 4 * w * w; } return Math.PI / 4 * d * d * along(z.live, t) / 1e4; }
  function factor(k, z) { return Math.exp(SIZE[k].sd * z); }
  /* Elkhorn: a hurricane takes fewer of the large colonies. In 2005 and 2006 it was 41% of those about 7 cm across, 36% at 19 cm, 26% at 46 cm and 16% at 106 cm, beyond the usual losses (Vardi et al. 2012). */
  function firm(spk, d) { return spk === 'elk' ? Math.max(.44, Math.min(1, 1 - .32 * Math.log(d / 19))) : 1; }
  /* Broken pieces come from grown colonies. Elkhorn: from those with more than 900 cm2 of living tissue, about 35 cm across (Vardi et al. 2012). Staghorn: from all, as counted by Mercado-Molina et al. 2015. */
  function sheds(spk, d) { return spk === 'elk' ? Math.max(0, Math.min(1, (d - 25) / 20)) : 1; }

  /* Share of survivors able to reproduce, t years after planting.
     Elkhorn: none under 16 cm, 53% at 37 cm (Mendoza Quiroz et al. 2023), 88% from 71 cm on (29 of 33 wild colonies in Panama, Soong and Lang 1992), in straight lines. Bred corals not before four years of age and,
     when planted at three, not before three years on the reef (in Curacao they were planted at one and spawned at four, Chamberland et al. 2016). Fragments not before 4.3 years on the reef:
     planted ones first spawned after 52 to 62 months in Florida and after about 60 in Belize (Williams et al. 2023).
     A stand planted in 2016 is shown spawning from 2020 on (Muller et al. 2026), which fits. Large fragments not before 3.4 years, when they reach the 50 cm at which
     broken pieces in Florida held eggs 21 months after a storm (Lirman 2000).
     Staghorn: none at 14 cm across and all at 40 cm, in a straight line, and none in the first year. In Panama none of 4 branches under 9 cm held eggs, 5 of 13 at 9 to 13 cm,
     10 of 17 at 13 to 17 cm and 16 of 18 above (Soong and Lang 1992), and a colony is taken to be twice as wide as its branches are long. In Florida nurseries 49 of 61 colonies held eggs
     at about 37 cm and all of 39 at about 51 cm (Koch et al. 2022, widths worked out from volumes). In Belize planted pieces first spawned after 16 months (Carne et al. 2016).
     Red mangrove: from three years of age, half at four and all at six (not before three years of age in Belize, Farnsworth et al. 1996), if tall enough: none at 0.7 m, all at 1.3 m (Gill and Tomlinson 1969 give about 1 m, Farnsworth et al. usually over 1.5 m, which this curve reaches after 3.5 years). */
  function fertile(k, t, g) {
    if (!SIZE[k]) return 0; var d = SIZE[k].d(t, g === undefined ? 1 : g), sp = SM.MAT[k].sp, lim = function (v) { return Math.max(0, Math.min(1, v)); };
    if (sp === 'elk') return t >= { elkFrag: 4.3, elkLarge: 3.4, elkBred: 3, elkSettle: 4 }[k] ? (d < 37 ? lim((d - 16) / 21 * .53) : Math.min(.88, .53 + (d - 37) / 34 * .35)) : 0;
    if (sp === 'stag') return t >= 1 ? lim((d - 14) / 26) : 0;
    if (sp === 'red') { var age = t + SIZE[k].old; return (age < 4 ? lim((age - 3) / 2) : lim(.5 + (age - 4) / 4)) * lim((d - .7) / .6); }
    return 0;
  }

  var q5 = function (v) { v.sort(function (a, b) { return a - b; }); var n = v.length; return [.1, .25, .5, .75, .9].map(function (p) { return v[Math.min(n - 1, Math.floor(p * n))]; }); };
  function mean(c, w, a, t) { var x = 0; for (var s = 0; s < c.sites; s++) x += SM.survivalAt(c, w, a, s, t); return x / c.sites; }
  function gz(w, a) { return Math.sqrt(.5) * w.g[0] + Math.sqrt(.5) * (a ? -w.g[1] : w.g[1]); }
  /* square meters of living coral or canopy per 100 planted at each survey: [[t, 10%, 25%, 50%, 75%, 90%] ...] for each method; null where growth has not been worked out */
  function area(c, n) { return c.d.arms.map(function (key, a) { if (!SIZE[key]) return null; var out = [], j, i; for (j = 0; j < c.T.length; j++) { var t = c.T[j], v = []; for (i = 0; i < n; i++) { var w = SM.luck(c, i); v.push(100 * mean(c, w, a, t) * sqm(key, t, factor(key, gz(w, a)))); } out.push([t].concat(q5(v))); } return out; }); }
  /* how many of 100 planted are able to breed at time t: [10%, 25%, 50%, 75%, 90%] */
  function breeders(c, n, t) { return c.d.arms.map(function (key, a) { if (!SIZE[key]) return null; var v = []; for (var i = 0; i < n; i++) { var w = SM.luck(c, i); v.push(100 * mean(c, w, a, t) * fertile(key, t, factor(key, gz(w, a)))); } return q5(v); }); }

  /* the last breeding season before the project ends, in years after planting: late August for corals, late October for mangroves */
  function lastSeason(c) { return (c.sp.eco === 'coral' ? 2030.64 : 2030.82) - c.t0; }
  /* Share killed in each of the last 12 summers, at a Caye drawn at random: [{ year, heat, m: [[10%, 50%, 90%], ...] }] */
  function toll(c, n) {
    var sp = c.sp, H = C.heat.length; if (!sp.heat50) return null; var rows = [];
    for (var y = H - 12; y < H; y++) rows.push({ year: C.y0 + y, heat: C.heat[y], m: c.m.map(function (m) { var v = []; for (var i = 0; i < n; i++) { var w = SM.luck(c, i), adv = m.kind === 'seed' ? SM.advantage(sp, w.adv, c.tw) * SM.fading((m.young || 0) + 1) : 0; v.push(SM.heatLoss(sp, C.heat[y], SM.tolerance(c, w, i % 6, SM.summerEffect(c, w, 0)), adv)); } v.sort(function (a, b) { return a - b; }); return [v[Math.floor(.1 * n)], v[n >> 1], v[Math.floor(.9 * n)]]; }) });
    return rows;
  }
  /* Mortality by heat: typical reef in a typical summer, and the range that holds four in five. kind: 'clone' or 'seed' */
  function dose(spKey, kind, n) {
    var sp = SM.SP[spKey], r = new SM.Rng(90), Z = [], i, x, o = { mid: [], lo: [], hi: [] }; for (i = 0; i < n; i++) Z.push([r.n(), r.n(), r.n(), r.n()]);
    for (x = 0; x <= 22; x += .5) { var v = Z.map(function (z) { return SM.heatLoss(sp, x, sp.lt[0] + z[0] * sp.lt[1] + z[1] * sp.reef + z[3] * (sp.year || 0), kind === 'seed' ? SM.advantage(sp, z[2]) : 0); }).sort(function (a, b) { return a - b; }); o.mid.push([x, v[n >> 1]]); o.lo.push([x, v[Math.floor(.1 * n)]]); o.hi.push([x, v[Math.floor(.9 * n)]]); }
    return o;
  }

  /* ---------- the years after planting, with deaths, growth and reproduction together ----------
     Every cohort loses what the survival curve, the summers and the storms take. The ones that live grow, and those able to breed may add new corals or seedlings.
     o: births (new corals or seedlings a year old, for every 100 breeding ones, each year), pieces (broken pieces that take hold, for every 100 colonies, each year),
     tough (heat tolerance as a multiple of today's), years, fine (steps of a quarter of a year), soil (growth of trees as a multiple of that on good mud), ratio (how many of the first method are planted for each one of the second; it scales the living area only).
     Everything is per 100 planted. */
  var FRAG = { elk: 'elkFrag', stag: 'stagFrag' }, NEW = { elk: 'elkSettle', stag: 'elkSettle', red: 'redProp' }, PEAK = C.peakDay / 365;
  /* New corals from spawning are counted from their first birthday on. From then on they lose far less than settlers in their first year: of those alive at 11 to 12 months 27% and 92% lived on to 28 to 31 months in Curacao
     (Chamberland et al. 2015, Latijnhouwers et al. 2024). The curve fitted to the plantings of settlers in Curacao, Florida and Belize lies between the two. The latest of these plantings, in Belize, had nobody left after a year and says nothing about older corals. */
  var LATER = { elk: { a: 1.39, k: .21 }, stag: { a: 1.39, k: .21 } };
  function lives(t0, t1, a, kk) { return SM.alive(a, kk, t1) / SM.alive(a, kk, t0); }
  /* Red mangrove from the fifth year on. The plantings behind its curve were followed for 4.6 years at most, and the curve levels off at under 1% a year. From then on, and for new seedlings,
     the yearly losses of the life cycle apply if they are larger: 5% until a tree flowers and 2% after that. Wild forest: 15% of saplings, 4% of trees (Lopez-Hoffman et al. 2007). */
  function later(base, ripe, dt) { return Math.min(base, Math.pow(.95 + .03 * ripe, dt)); }
  function dates(o) { var g = [0], k; if (o.fine) { for (k = 1; k <= 4 * o.years; k++) g.push(k / 4); } else for (k = 1; k <= o.years; k++) g.push(k); return g; }
  /* one method in run i: numbers alive and square meters of living area at each date */
  function course(c, a, i, o, g) {
    var w = SM.luck(c, i), key = c.d.arms[a], m = c.m[a], sp = c.sp, spk = m.sp, rng = new SM.Rng(SM.mix(4401 + i * 613)), Y = o.years, L = C.heat.length, tl = Math.log(o.tough || 1), slow = SIZE[key].kind === 'tree' ? o.soil || 1 : 1, f = factor(key, gz(w, a)) * slow, s, y, j, k, q, z;
    /* the summers and storms, each put into the step in which it comes: the first four as in the main run, the later ones drawn from the same records, summers in blocks of four that followed one another */
    var H0 = c.d.record === 'all' ? 0 : L - 12, nH = L - H0, at0 = 0, hit = g.map(function () { return []; }), put = function (e) { if (e.t <= 0 || e.t > Y) return; for (z = 1; z < g.length; z++) if (e.t <= g[z] + 1e-9) { hit[z].push(e); return; } };
    for (y = 0; y <= Y + 1; y++) {
      var h, st, u, ev = 0; if (y < 4) { h = C.heat[w.hy[y]]; st = SM.stormOf[w.st[y]]; u = w.sv[y]; ev = SM.summerEffect(c, w, y); } else { if (sp.heat50) ev = (sp.year || 0) * rng.n(); if (y % 4 === 0) at0 = Math.floor(rng.u() * nH); h = C.heat[H0 + (at0 + y % 4) % nH]; st = SM.stormOf[C.s0 + Math.floor(rng.u() * (C.s1 - C.s0 + 1))]; u = rng.u(); }
      if (sp.heat50) put({ t: 2027 + y - c.t0 + PEAK, heat: h, ev: ev }); if (st) put({ t: 2027 + y - c.t0 + st[3] / 365, kt: st[2], u: u });
    }
    hit.forEach(function (e) { e.sort(function (p, r) { return p.t - r.t; }); });
    var fm = FRAG[spk] ? SM.MAT[FRAG[spk]] : null, nk = NEW[spk], nm = nk ? SM.MAT[nk] : null, N = new Float64Array(g.length), A = new Float64Array(g.length);
    for (s = 0; s < c.sites; s++) {
      var a0 = SM.siteA(c, w, a, s), lt = SM.tolerance(c, w, s) + tl, adv = SM.advantage(sp.adv ? sp : { adv: [0, 0] }, w.adv, c.tw), born = 0, bits = 0, co = [{ n: 100, t: 0, k: key, a: a0, x: m.k, m: m, old: m.kind === 'seed' ? m.young || 0 : -1, g: f, first: 1, passed: 0 }];
      N[0] += 100; A[0] += 100 * sqm(key, 0, f);
      for (k = 1; k < g.length; k++) {
        var dt = g[k] - g[k - 1], sum = 0, area = 0, whole = Math.abs(g[k] - Math.round(g[k])) < 1e-9;
        if (Math.abs(g[k - 1] - Math.round(g[k - 1])) < 1e-9) { born = bits = 0; for (j = 0; j < co.length; j++) { q = co[j]; bits += q.n * (fm ? sheds(spk, SIZE[q.k].d(q.t, q.g)) : 0); born += q.n * fertile(q.k, q.t + .4, q.g); } }
        for (j = 0; j < co.length; j++) {
          q = co[j]; var base = lives(q.t, q.t + dt, q.a, q.x); if (spk === 'red' && (!q.first || g[k - 1] >= 4)) base = later(base, fertile(q.k, q.t + dt / 2, q.g), dt); q.n *= base;
          for (z = 0; z < hit[k].length; z++) { var e = hit[k][z], age = q.t + e.t - g[k - 1]; if (e.kt) q.n *= 1 - SM.stormLoss(q.m, e.u, e.kt) * firm(spk, SIZE[q.k].d(age, q.g)) / firm(spk, SIZE[q.k].at0 || 19); else { var M = SM.heatLoss(sp, e.heat, lt + e.ev, q.old < 0 ? 0 : adv * SM.fading(q.old + age)); q.n *= 1 - (.5 * M + .5 * (M > q.passed ? (M - q.passed) / (1 - q.passed) : 0)); q.passed = Math.max(q.passed, M); } }
          q.t += dt; sum += q.n; area += q.n * sqm(q.k, q.t, q.g);
        }
        if (whole) {
          if (o.births && nk) { z = born * o.births / 100; co.push({ n: z, t: 1, k: nk, a: (LATER[spk] || nm).a, x: (LATER[spk] || nm).k, m: nm, old: 0, g: slow, passed: 0 }); sum += z; area += z * sqm(nk, 1, slow); }
          if (o.pieces && fm) { z = bits * o.pieces / 100; co.push({ n: z, t: 0, k: FRAG[spk], a: fm.a, x: fm.k, m: fm, old: -1, g: 1, passed: 0 }); sum += z; area += z * sqm(FRAG[spk], 0, 1); }
          co = co.filter(function (r) { return r.n > 1e-6; });
        }
        N[k] += Math.min(sum, 1e5); A[k] += Math.min(area, 1e6);
      }
    }
    for (k = 0; k < g.length; k++) { N[k] /= c.sites; A[k] /= c.sites; } return { n: N, m2: A };
  }
  /* all runs: bands of the numbers alive and of the living area at each date, and the share of runs in which method A holds more living area */
  function project(c, o, n) {
    var g = dates(o), has2 = c.d.arms.map(has), V = [0, 1].map(function () { return g.map(function () { return [[], []]; }); }), lead = has2[0] && has2[1] ? g.map(function () { return 0; }) : null, R = o.ratio || 1, i, k, a, r;
    for (i = 0; i < n; i++) { r = [0, 1].map(function (b) { return has2[b] ? course(c, b, i, o, g) : null; }); for (k = 0; k < g.length; k++) { for (a = 0; a < 2; a++) if (r[a]) { V[a][k][0].push(r[a].n[k]); V[a][k][1].push(r[a].m2[k] * (a ? 1 : R)); } if (lead && r[0].m2[k] * R > r[1].m2[k]) lead[k]++; } }
    var band = function (j) { return [0, 1].map(function (b) { return has2[b] ? g.map(function (t, h) { return [c.t0 + t].concat(q5(V[b][h][j])); }) : null; }); };
    return { num: band(0), area: band(1), lead: lead ? lead.map(function (v, h) { return [c.t0 + g[h], v / n]; }) : null };
  }
  /* size of one survivor through time: [year, middle, half of all] in centimeters across or meters tall */
  function sizes(c, o) { var g = dates(o), z = .6745, slow = function (key) { return SIZE[key].kind === 'tree' ? o.soil || 1 : 1; }; return c.d.arms.map(function (key) { return SIZE[key] ? g.map(function (t) { return [c.t0 + t, null, SIZE[key].d(t, factor(key, -z) * slow(key)), SIZE[key].d(t, slow(key)), SIZE[key].d(t, factor(key, z) * slow(key)), null]; }) : null; }); }
  /* when the living area of one method overtakes that of the other in the median run: [[year, method], ...] */
  function crossings(f) { var A = f.area[0], B = f.area[1], out = [], i; if (!A || !B) return out; for (i = 1; i < A.length; i++) { var p = A[i - 1][3] - B[i - 1][3], q = A[i][3] - B[i][3]; if (p * q < 0 && Math.max(A[i][3], B[i][3]) > .02) out.push([A[i - 1][0] + (A[i][0] - A[i - 1][0]) * p / (p - q), q > 0 ? 0 : 1]); } return out; }
  /* the number of yearly new corals per 100 breeding colonies at which half of the runs hold their number or gain over the last ten years; null if even 2,000 are too few */
  function hold(c, o, n) { var q = { pieces: o.pieces, tough: o.tough, soil: o.soil, years: o.years }, g = dates(q); return c.d.arms.map(function (key, a) { if (!SIZE[key]) return null; var up = function (b) { var u = 0; q.births = b; for (var i = 0; i < n; i++) { var r = course(c, a, i, q, g).n; if (r[q.years] >= r[q.years - 10] && r[q.years] > .5) u++; } return u / n; }; if (up(0) >= .5) return 0; if (up(2000) < .5) return null; var lo = 0, hi = 2000; for (var j = 0; j < 11; j++) { var m = (lo + hi) / 2; if (up(m) >= .5) hi = m; else lo = m; } return hi; }); }

  /* ---------- the life cycle by size, for the diagram ----------
     Yearly shares for a typical planting: s survival in a calm year, up and stay by the usual formula for a stage of fixed length (Crouse et al. 1987).
     year: { heat: °C-weeks, storm: 1 for a year with a storm of 75 knots } changes them for one kind of year. */
  var CUT = { elk: [16, 40], stag: [17, 45] };
  /* Measured where a study followed wild colonies. Staghorn: 300 colonies at two sites in Puerto Rico, 2011 to 2013, no storm and no bleaching, both years pooled
     (Mercado-Molina et al. 2015). Classes by total length of living branches. Moves over two classes are added to the nearest one. */
  var WILD = { stag: [['Small', 'under 1 m of branch', .407, .274, null, .319, .5], ['Medium', '1 to 2.5 m of branch', .32, .233, .286, .16, 2], ['Large', 'over 2.5 m of branch', .526, null, .343, .131, 4]],
    /* Elkhorn: about 300 colonies at five reefs off Key Largo, Florida, 2004 to 2010, five calm years put together by the number of colonies (Vardi et al. 2012). Classes by living surface. No heat stress is mentioned. */
    elk: [['Small', 'under 100 cm²', .564, .178, null, .258, .5], ['Medium', '100 to 900 cm²', .615, .095, .113, .177, 2], ['Large', 'over 900 cm²', .898, null, .075, .027, 8]] };
  /* the same colonies in the year with three damaging hurricanes, 2005 to 2006 (142 colonies; the two largest classes put together) */
  var STORMY = { elk: [[.44, 0, null, .56], [.37, .02, .14, .47], [.617, null, .147, .236]] };
  /* Red mangrove in a wild forest at Lake Maracaibo, Venezuela, 1999 to 2001: every rate as printed (Lopez-Hoffman et al. 2007, Figure 6). The seedlings are those with at least 20% open sky.
     In shade 29 to 31% live through a year and none passed 70 cm. The three sizes of trees are put together by the number followed (36, 30 and 29). */
  var FOREST = { red: [['Seedling', 'under 70 cm, open spot', .756, .076, null, .168], ['Sapling', 'over 70 cm tall', .627, .22, null, .153], ['Tree', 'stem of 2 cm or more', .958, null, null, .042]] };
  function forest(spk) { return FOREST[spk] ? FOREST[spk].map(function (z) { return { name: z[0], size: z[1], stay: z[2], up: z[3], down: z[4], die: z[5] }; }) : null; }
  function when(f, v) { for (var t = 0; t < 40; t += .02) if (f(t) >= v) return t; return 40; }
  function stages(c, a, year) {
    var key = c.d.arms[a], m = c.m[a]; if (!SIZE[key]) return null; var spk = m.sp, y = year || {}, lt = c.sp.heat50 ? c.sp.lt[0] : 0, out;
    var left = function (age, i) { var ad = m.kind === 'seed' && c.sp.adv ? c.sp.adv[0] * SM.fading((m.young || 0) + age) : 0, M = c.sp.heat50 && y.heat ? SM.heatLoss(c.sp, y.heat, lt, ad) : 0; return (1 - M) * (y.storm ? 1 - SM.stormLoss(m, .5, SM.GUST) : 1); };
    if (WILD[spk] && y.storm && STORMY[spk]) return WILD[spk].map(function (z, i) { var h = STORMY[spk][i]; return { name: z[0], size: z[1], stay: h[0], up: h[1], down: h[2], die: h[3] }; });
    if (WILD[spk]) return WILD[spk].map(function (z, i) { var k = left(z[6], i); return { name: z[0], size: z[1], stay: z[2] * k, up: z[3] === null ? null : z[3] * k, down: z[4] === null ? null : z[4] * k, die: 1 - (1 - z[5]) * k }; });
    var share = function (p, d) { if (d <= 1) return [0, p]; var pd = Math.pow(p, d), up = pd * (1 - p) / (1 - pd); return [p - up, up]; };
    if (spk === 'red') out = [['Seedling', 'over one year old, under 1 m', .95, 1.35, 2], ['Sapling', '1 m to first flowers', .95, 1.65, 4], ['Tree', 'flowering', .98, 0, 8]];
    else { var f = spk === 'stag' ? function (t) { return reef(t * 365); } : function (t) { return SIZE[key].d(t, 1); }, t1 = when(f, CUT[spk][0]), t2 = when(f, CUT[spk][1]), sv = function (x, z) { return Math.pow(SM.alive(m.a, m.k, z) / SM.alive(m.a, m.k, x), 1 / (z - x)); };
      out = [['Small', 'under ' + CUT[spk][0] + ' cm across', sv(0, Math.max(1, t1)), t1, .5], ['Medium', CUT[spk][0] + ' to ' + CUT[spk][1] + ' cm across', sv(t1, t2), t2 - t1, (t1 + t2) / 2], ['Large', 'over ' + CUT[spk][1] + ' cm across', sv(t2, t2 + 3), 0, t2 + 1]]; }
    return out.map(function (z, i) { var k = left(z[4], i), sh = i === 2 ? [z[2], 0] : share(z[2], z[3]); return { name: z[0], size: z[1], stay: sh[0] * k, up: i === 2 ? null : sh[1] * k, down: null, die: 1 - (sh[0] + sh[1]) * k }; });
  }

  root.GROW = { stages: stages, forest: forest, WILD: WILD, STORMY: STORMY, lastSeason: lastSeason, SIZE: SIZE, has: has, sqm: sqm, fertile: fertile, factor: factor, area: area, breeders: breeders, toll: toll, dose: dose, project: project, hold: hold, course: course, dates: dates, sizes: sizes, crossings: crossings, stag: stag, live: LIVE };
})(typeof self !== 'undefined' ? self : globalThis);
