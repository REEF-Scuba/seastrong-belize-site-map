/* node test.js : checks the simulation. Exits with an error if anything drifts. */
require('./climate.js'); require('./model.js'); require('./grow.js'); const M = globalThis.SM, G = globalThis.GROW, R = require('./test-reference.json').units_60;
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } };
/* 1. With fixed survival and no weather, the layouts must match a second program, written independently in Python. */
const b = { sites: 1, arr: 'blocks', reps: 16, control: true, mixed: false, pieces: 60, parents: 10, gsd: 0, between: 0 }; let worst = 0; const n = 12000, cmp = (l, x, y) => { worst = Math.max(worst, Math.abs(x - y)); };
for (const [k, s] of [['uniform', 0], ['moderate', .5], ['strong', 1]]) { const c = o => ({ ...b, patch: s, ...o }), p = [.7, .4];
  cmp('plan', M.power(c({ arr: 'pair', sites: 3 }), p, n).diff, R[k].plan); cmp('A', M.power(c({ arr: 'areas', reps: 3 }), p, n).diff, R[k].B_3areas.sex_vs_asex);
  let r = M.power(c({}), p, n); cmp('B', r.diff, R[k].D.sex_vs_asex); cmp('B control', r.plant, R[k].D.planting_vs_control);
  r = M.power(c({ mixed: true, reps: 12 }), p, n); cmp('C', r.diff, R[k].F.sex_vs_asex); cmp('C control', r.plant, R[k].F.planting_vs_control); cmp('C mixed', r.mix, R[k].F.layered_vs_mean);
  cmp('A x3', M.power(c({ arr: 'areas', reps: 3, sites: 3 }), p, 4000).diff, R[k].three_cayes.A); cmp('naive', M.naive(c({ arr: 'pair', sites: 1 }), .7, n), R[k].naive_false_pos); }
console.log('Second program: 27 values, largest gap', worst.toFixed(3)); ok(worst < .025, 'gap to the second program ' + worst);
/* 2. Full seasons: repeatable, survival never rises, the shares add up. */
const D = o => ({ sp: 'red', arms: ['redProp', 'redNurs'], start: '2027-03', record: 'recent', arr: 'blocks', sites: 3, pieces: 60, reps: 8, control: true, mixed: false, parents: 6, quality: 1, patch: 1, ...o });
const all = [D(), D({ sp: 'black', arms: ['blackProp', 'blackNurs'] }), D({ sp: 'white', arms: ['whiteNurs', 'whiteRoot'] }), D({ sp: 'turtle', arms: ['turtSeed', 'turtSod'] }), D({ sp: 'turtle', arms: ['turtSeed', 'turtShoot2'] }), D({ sp: 'manatee', arms: ['own-seed', 'manShoot'], own: { seed: 20 } }), D({ sp: 'elk', arms: ['elkBred', 'elkFrag'] }), D({ sp: 'elk', arms: ['elkSettle', 'elkFrag'] }), D({ sp: 'stag', arms: ['stagBred', 'stagFrag'] }), D({ sp: 'star', arms: ['starSettle', 'starMicro'] }), D({ sp: 'brood', arms: ['broodLarv', 'own-clone'], own: { clone: 60 } })];
for (const d of all) { const c = M.prep(d), t = Date.now(); let k = [[0, 0, 0], [0, 0, 0]], ya = [[], []], yb = [[], []]; const N = 4000;
  for (let i = 0; i < N; i++) { const s = M.season(c, i); for (const q of [0, 1]) { k[q][s.cls[q]]++; ya[q].push(s.y[0][q]); yb[q].push(s.y[1][q]); } ok(s.y[0][1] <= s.y[0][0] + 1e-9 && s.y[1][1] <= s.y[1][0] + 1e-9, 'survival rose'); }
  const a1 = M.season(c, 17), a2 = M.season(c, 17, true); ok(JSON.stringify(a1.y) === JSON.stringify(a2.y), 'not repeatable');
  const Qn = (a, p) => { const s = a.slice().sort((x, y) => x - y); return Math.round(100 * s[Math.floor(p * (N - 1))]); }, f = a => Qn(a, .5) + '% (' + Qn(a, .1) + '-' + Qn(a, .9) + ')';
  console.log((d.sp + ' ' + d.arms.join(' v ')).padEnd(32), [0, 1].map(q => 'check' + (q + 1) + ' A ' + f(ya[q]).padEnd(13) + ' B ' + f(yb[q]).padEnd(13) + ' right ' + (k[q][1] / N * 100).toFixed(0) + ' unclear ' + (k[q][0] / N * 100).toFixed(0) + ' wrong ' + (k[q][2] / N * 100).toFixed(1)).join(' | '), (Date.now() - t) + ' ms'); }
/* 3. Growth. A size at a known age must come out as it was measured. */
const near = (v, want, tol, m) => ok(Math.abs(v - want) <= tol, m + ': ' + v.toFixed(2) + ', measured ' + want), size = (k, t) => G.SIZE[k].d(t, 1);
near(size('redProp', 4.58), 1.9, .1, 'red mangrove height at 4.6 years, Florida, in meters (Craig et al. 2020)'); near(size('redProp', 1), .64, .03, 'red mangrove height at one year, the middle of San Andres, Caribbean Colombia and Chiapas (Robles Sanchez et al. 2021, Elster 2000, Reyes Chargoy and Tovilla Hernandez 2002)');
near(size('stagFrag', 1), 26.1, 2, 'staghorn diameter one year after planting, Florida (Ware et al. 2020)'); near(size('stagFrag', 2), 34.7, 2.5, 'staghorn diameter after two years (Ware et al. 2020)'); near(size('stagBred', 1.31), 9.3, 1.5, 'bred staghorn after 16 months, Florida (Henry et al. 2021)');
near((size('elkBred', 3) - size('elkBred', 0)) / 36 * 10, 5.6, .05, 'bred elkhorn growth in mm a month, Mexico (Mendoza Quiroz et al. 2023)');
for (const k in G.SIZE) for (let t = 0; t < 6; t += .1) ok(size(k, t + .1) >= size(k, t) - 1e-9, k + ' shrinks at ' + t.toFixed(1)), ok(G.fertile(k, t, 1) >= 0 && G.fertile(k, t, 1) <= 1, k + ' breeding share out of range');
/* 4. The survival bands, the projection and the life cycle must agree with the counted runs. */
for (const d of [all[0], all[6], all[8]]) { const c = M.prep(d), N = 4000, y = [[[], []], [[], []]]; for (let i = 0; i < N; i++) { const s = M.season(c, i); for (const a of [0, 1]) for (const q of [0, 1]) y[a][q].push(s.y[a][q]); }
  const med = v => v.slice().sort((x, z) => x - z)[N >> 1], F = M.fan(c, N, 47), J = G.project(c, { births: 0, pieces: 0, tough: 1, years: 6, fine: 1 }, 1500), P = J.num;
  for (const a of [0, 1]) { for (const q of [0, 1]) { const r = F[a].find(z => Math.abs(z[0] - c.T[q]) < 1e-9); ok(r, 'no value at check ' + (q + 1)); near(r[3], med(y[a][q]), .025, d.sp + ' ' + d.arms[a] + ' band at check ' + (q + 1)); }
    const at2 = P[a].find(z => Math.abs(z[0] - c.t0 - 2) < 1e-6)[3] / 100, k0 = d.arms[a]; near(J.area[a][0][3], 100 * G.sqm(k0, 0, 1), .02 * J.area[a][0][3] + 1e-9, k0 + ' living area at planting'); ok(J.area[a].every(z => z[1] <= z[3] && z[3] <= z[5] && z[1] >= 0), k0 + ' living area bands'); ok(J.lead.every(z => z[1] >= 0 && z[1] <= 1), 'share of runs with more living area'); near(at2, F[a][F[a].length - 1][3], .04, d.sp + ' ' + d.arms[a] + ' projection at two years against the runs');
    for (const yr of [{}, { heat: 12.1 }, { heat: 17.8 }, { storm: 1 }]) G.stages(c, a, yr).forEach(q => near((q.stay || 0) + (q.up || 0) + (q.down || 0) + q.die, 1, .002, d.sp + ' life cycle ' + q.name)); }
  const more = G.project(c, { births: 50, pieces: 0, tough: 1, years: 12 }, 300), none = G.project(c, { births: 0, pieces: 0, tough: 1, years: 12 }, 300); for (const a of [0, 1]) { ok(more.num[a][12][3] >= none.num[a][12][3], d.sp + ' new recruits lower the number'); ok(more.area[a][12][3] >= none.area[a][12][3], d.sp + ' new recruits lower the living area'); }
  const X = G.crossings(J); ok(X.every(z => z[0] > c.t0 && z[0] < c.t0 + 6), 'crossing out of range'); if (d.sp === 'elk') ok(X.length === 1 && X[0][1] === 0, 'bred elkhorn should overtake fragments once'); }
/* 5. Direction of the main effects: more heat kills more, bred corals never do worse than clones in the same heat, tougher corals lose less. */
for (const s of ['elk', 'stag', 'star', 'brood']) { const p = M.SP[s]; for (let h = 0; h < 25; h += .5) { ok(M.heatLoss(p, h + .5, 0, 0) >= M.heatLoss(p, h, 0, 0), s + ' heat'); ok(M.heatLoss(p, h, 0, p.adv[0]) <= M.heatLoss(p, h, 0, 0), s + ' bred'); ok(M.heatLoss(p, h, .4, 0) <= M.heatLoss(p, h, 0, 0), s + ' tolerance'); } near(M.heatLoss(p, p.heat50, 0, 0), .5, 1e-9, s + ' half dead at heat50'); }
console.log(bad ? bad + ' checks failed' : 'All checks passed.');
process.exit(bad ? 1 : 0);
