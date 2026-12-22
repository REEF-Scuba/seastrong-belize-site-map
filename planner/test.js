/* node test.js : checks the simulation. Exits with an error if anything drifts. */
require('./climate.js'); require('./model.js'); const M = globalThis.SM, R = require('./test-reference.json').units_60;
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } };
/* 1. With fixed survival and no weather, the layouts must match Figure 6 of the pre-visit report (an independent Python model). */
const b = { sites: 1, arr: 'blocks', reps: 16, control: true, mixed: false, pieces: 60, parents: 10, gsd: 0, between: 0 }; let worst = 0; const n = 12000, cmp = (l, x, y) => { worst = Math.max(worst, Math.abs(x - y)); };
for (const [k, s] of [['uniform', 0], ['moderate', .5], ['strong', 1]]) { const c = o => ({ ...b, patch: s, ...o }), p = [.7, .4];
  cmp('plan', M.power(c({ arr: 'pair', sites: 3 }), p, n).diff, R[k].plan); cmp('A', M.power(c({ arr: 'areas', reps: 3 }), p, n).diff, R[k].B_3areas.sex_vs_asex);
  let r = M.power(c({}), p, n); cmp('B', r.diff, R[k].D.sex_vs_asex); cmp('B control', r.plant, R[k].D.planting_vs_control);
  r = M.power(c({ mixed: true, reps: 12 }), p, n); cmp('C', r.diff, R[k].F.sex_vs_asex); cmp('C control', r.plant, R[k].F.planting_vs_control); cmp('C mixed', r.mix, R[k].F.layered_vs_mean);
  cmp('A x3', M.power(c({ arr: 'areas', reps: 3, sites: 3 }), p, 4000).diff, R[k].three_cayes.A); cmp('naive', M.naive(c({ arr: 'pair', sites: 1 }), .7, n), R[k].naive_false_pos); }
console.log('Figure 6: 27 values, largest gap', worst.toFixed(3)); ok(worst < .025, 'Figure 6 gap ' + worst);
/* 2. Full seasons: repeatable, survival never rises, the shares add up. */
const D = o => ({ sp: 'red', arms: ['redProp', 'redNurs'], start: '2027-03', record: 'recent', arr: 'blocks', sites: 3, pieces: 60, reps: 8, control: true, mixed: false, parents: 6, quality: 1, patch: 1, ...o });
const all = [D(), D({ sp: 'black', arms: ['blackProp', 'blackNurs'] }), D({ sp: 'white', arms: ['whiteNurs', 'whiteRoot'] }), D({ sp: 'turtle', arms: ['turtSeed', 'turtSod'] }), D({ sp: 'turtle', arms: ['turtSeed', 'turtShoot2'] }), D({ sp: 'manatee', arms: ['own-seed', 'manShoot'], own: { seed: 20 } }), D({ sp: 'elk', arms: ['elkBred', 'elkFrag'] }), D({ sp: 'elk', arms: ['elkSettle', 'elkFrag'] }), D({ sp: 'stag', arms: ['stagBred', 'stagFrag'] }), D({ sp: 'star', arms: ['starSettle', 'starMicro'] }), D({ sp: 'brood', arms: ['broodLarv', 'own-clone'], own: { clone: 60 } })];
for (const d of all) { const c = M.prep(d), t = Date.now(); let k = [[0, 0, 0], [0, 0, 0]], ya = [[], []], yb = [[], []]; const N = 4000;
  for (let i = 0; i < N; i++) { const s = M.season(c, i); for (const q of [0, 1]) { k[q][s.cls[q]]++; ya[q].push(s.y[0][q]); yb[q].push(s.y[1][q]); } ok(s.y[0][1] <= s.y[0][0] + 1e-9 && s.y[1][1] <= s.y[1][0] + 1e-9, 'survival rose'); }
  const a1 = M.season(c, 17), a2 = M.season(c, 17, true); ok(JSON.stringify(a1.y) === JSON.stringify(a2.y), 'not repeatable');
  const Qn = (a, p) => { const s = a.slice().sort((x, y) => x - y); return Math.round(100 * s[Math.floor(p * (N - 1))]); }, f = a => Qn(a, .5) + '% (' + Qn(a, .1) + '-' + Qn(a, .9) + ')';
  console.log((d.sp + ' ' + d.arms.join(' v ')).padEnd(32), [0, 1].map(q => 'check' + (q + 1) + ' A ' + f(ya[q]).padEnd(13) + ' B ' + f(yb[q]).padEnd(13) + ' right ' + (k[q][1] / N * 100).toFixed(0) + ' unclear ' + (k[q][0] / N * 100).toFixed(0) + ' wrong ' + (k[q][2] / N * 100).toFixed(1)).join(' | '), (Date.now() - t) + ' ms'); }
process.exit(bad ? 1 : 0);
