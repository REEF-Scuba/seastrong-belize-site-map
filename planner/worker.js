/* Does the simulated runs away from the page, so nothing freezes. */
importScripts('climate.js?v=20261224f', 'model.js?v=20261224f', 'grow.js?v=20261224f');
var stop = 0, last = 0, FLAGS = null; /* FLAGS: for each run of the present design, whether its tests reported */ /* stop: runs up to this number are out of date. last: the newest life-cycle request */
onmessage = function (e) {
  var m = e.data; if (m.k === 'stop') { stop = m.id; return; }
  if (m.k === 'run') {
    var c = SM.prep(m.d), N = m.n, B = 100, i, j, ex = [0, 0], no = [[0, 0], [0, 0]], base = 0;
    /* one parent or many: every run is worked out twice, without an effect of mixing and with one */
    var two = !!c.par, c1 = null, more = [0, 1].map(function () { return { par: [0, 0], spread: [0, 0], none: [[0, 0], [0, 0]], cls5: [0, 1].map(function () { return [0, 1].map(function () { return [0, 0, 0, 0, 0]; }); }) }; });
    var F = FLAGS = { id: m.id, right: [new Uint8Array(N), new Uint8Array(N)], par: [new Uint8Array(N), new Uint8Array(N)] };
    if (two) { c = SM.prep(Object.assign({}, m.d, { fx: 0 })); c1 = SM.prep(Object.assign({}, m.d, { fx: 1 })); }
    var tally = function (s, k) { var o = more[k]; for (var q = 0; q < 2; q++) { if (s.more.par[q] === 1) o.par[q] += 1 / N; if (s.more.spread[q] === 1) o.spread[q] += 1 / N; for (var a = 0; a < 2; a++) { if (s.none[a][q]) o.none[a][q] += 1 / N; var h = s.more.cls5[a][q], t = h[0] + h[1] + h[2] + h[3] + h[4]; for (var z = 0; z < 5; z++) o.cls5[a][q][z] += h[z] / t / N; } } };
    (function batch() {
      if (stop >= m.id) return; var y = new Float32Array(B * 4), cls = new Uint8Array(B * 2), wx = new Float32Array(B * 4), y2 = two ? new Float32Array(B * 4) : null, cls2 = two ? new Uint8Array(B * 2) : null;
      for (j = 0; j < B; j++) { i = base + j; var s = SM.season(c, i), a = SM.events(c, s.w, 0), b = SM.events(c, s.w, 1); y[j * 4] = s.y[0][0]; y[j * 4 + 1] = s.y[0][1]; y[j * 4 + 2] = s.y[1][0]; y[j * 4 + 3] = s.y[1][1]; cls[j * 2] = s.cls[0]; cls[j * 2 + 1] = s.cls[1]; wx[j * 4] = a.dhw; wx[j * 4 + 1] = b.dhw; wx[j * 4 + 2] = a.kt; wx[j * 4 + 3] = b.kt; for (var z = 0; z < 4; z++) if (s.none[z >> 1][z % 2]) no[z >> 1][z % 2]++; if (!two) { F.right[0][i] = +(s.cls[0] === 1); F.right[1][i] = +(s.cls[1] === 1); } if (s.extra) { if (s.extra[0] === 1) ex[0]++; if (s.extra[1] === 1) ex[1]++; }
        if (two) { var r = SM.season(c1, i); y2.set([r.y[0][0], r.y[0][1], r.y[1][0], r.y[1][1]], j * 4); cls2.set(r.cls, j * 2); tally(s, 0); tally(r, 1); for (var t = 0; t < 2; t++) { F.right[t][i] = +(r.cls[t] === 1); F.par[t][i] = +(r.more.par[t] === 1); } } }
      postMessage({ k: 'part', id: m.id, from: base, y: y, cls: cls, wx: wx, y2: y2, cls2: cls2 }, [y.buffer, cls.buffer, wx.buffer].concat(two ? [y2.buffer, cls2.buffer] : [])); base += B;
      if (base < N) { setTimeout(batch, 0); return; }
      postMessage({ k: 'done', id: m.id, none: no.map(function (r) { return r.map(function (v) { return v / N; }); }), extra: c.extra && !two ? [c.control ? ex[0] / N : null, c.mixed ? ex[1] / N : null] : null, more: two ? more : null });
      if (two) { postMessage({ k: 'fan', id: m.id, f: SM.fan(c, N, 47), calm: SM.calm(c, 1500), f2: SM.fan(c1, N, 47), calm2: SM.calm(c1, 1500), area: null, breed: null }); return; }
      postMessage({ k: 'fan', id: m.id, f: SM.fan(c, N, 47), calm: SM.calm(c, 1500), area: GROW.area(c, 1500), breed: GROW.breeders(c, 1500, GROW.lastSeason(c)) });
    })();
  }
  /* one design change at a time, on the same runs */
  if (m.k === 'alts') { (function next(i) { if (i >= m.list.length || stop >= m.id) { if (i >= m.list.length) { var g = SM.isPar(m.d) ? SM.smallestBenefit(m.d, 600, m.q) : SM.smallestGap(m.d, m.hi, 500); postMessage({ k: 'gap', id: m.id, g: g }); setTimeout(function () { if (stop < m.id) postMessage({ k: 'naive', id: m.id, v: SM.naive({ sites: m.d.sites, arr: m.d.arr, pieces: m.d.pieces, reps: m.d.reps, control: m.d.control, mixed: m.d.mixed, patch: SM.PATCH[m.d.patch] }, m.p, 1500) }); }, 0); } return; } postMessage({ k: 'alt', id: m.id, i: i, r: SM.quick(m.list[i], m.n, m.q, FLAGS && FLAGS.id === m.id ? FLAGS : null) }); setTimeout(function () { next(i + 1); }, 0); })(0); }
  /* one assumption at a time, at its low and its high end */
  if (m.k === 'assume') { var fl = FLAGS && FLAGS.id === m.id ? FLAGS : null; (function next(i) { if (i >= m.list.length || stop >= m.id) return; postMessage({ k: 'assume', id: m.id, i: i, lo: m.list[i][0] ? SM.summary(m.list[i][0], m.n, fl) : null, hi: m.list[i][1] ? SM.summary(m.list[i][1], m.n, fl) : null }); setTimeout(function () { next(i + 1); }, 0); })(0); }
  /* the years after planting: numbers, size and living area */
  if (m.k === 'life') { last = m.req; var cl = SM.prep(m.d), pr = GROW.project(cl, m.o, m.n); pr.cross = GROW.crossings(pr); pr.size = GROW.sizes(cl, m.o); pr.ratio = m.o.ratio || 1; postMessage({ k: 'life', id: m.id, req: m.req, f: pr }); if (!m.o.skip) setTimeout(function () { if (last === m.req && stop < m.id) postMessage({ k: 'hold', id: m.id, req: m.req, v: GROW.hold(cl, m.o, 160) }); }, 30); }
};
