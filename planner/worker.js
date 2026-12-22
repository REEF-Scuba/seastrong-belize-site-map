/* Runs the seasons away from the page, so nothing freezes. */
importScripts('climate.js', 'model.js');
var stop = 0;
onmessage = function (e) {
  var m = e.data; if (m.k === 'stop') { stop = m.id; return; }
  if (m.k === 'run') {
    var c = SM.prep(m.d), N = m.n, B = 100, i, j, ex = [0, 0], base = 0;
    (function batch() {
      if (stop >= m.id) return; var y = new Float32Array(B * 4), cls = new Uint8Array(B * 2), wx = new Float32Array(B * 4);
      for (j = 0; j < B; j++) { i = base + j; var s = SM.season(c, i), a = SM.events(c, s.w, 0), b = SM.events(c, s.w, 1); y[j * 4] = s.y[0][0]; y[j * 4 + 1] = s.y[0][1]; y[j * 4 + 2] = s.y[1][0]; y[j * 4 + 3] = s.y[1][1]; cls[j * 2] = s.cls[0]; cls[j * 2 + 1] = s.cls[1]; wx[j * 4] = a.dhw; wx[j * 4 + 1] = b.dhw; wx[j * 4 + 2] = a.kt; wx[j * 4 + 3] = b.kt; if (s.extra) { if (s.extra[0] === 1) ex[0]++; if (s.extra[1] === 1) ex[1]++; } }
      postMessage({ k: 'part', id: m.id, from: base, y: y, cls: cls, wx: wx }, [y.buffer, cls.buffer, wx.buffer]); base += B;
      if (base < N) setTimeout(batch, 0); else { postMessage({ k: 'done', id: m.id, extra: c.extra ? [c.control ? ex[0] / N : null, c.mixed ? ex[1] / N : null] : null }); postMessage({ k: 'fan', id: m.id, f: SM.fan(c, 2000, 47), calm: SM.calm(c, 1500) }); }
    })();
  }
  if (m.k === 'alts') { (function next(i) { if (i >= m.list.length || stop >= m.id) { if (i >= m.list.length) { var g = SM.smallestGap(m.d, m.hi, 500); postMessage({ k: 'gap', id: m.id, g: g }); setTimeout(function () { if (stop < m.id) postMessage({ k: 'naive', id: m.id, v: SM.naive({ sites: m.d.sites, arr: m.d.arr, pieces: m.d.pieces, reps: m.d.reps, control: m.d.control, mixed: m.d.mixed, patch: SM.PATCH[m.d.patch] }, m.p, 1500) }); }, 0); } return; } postMessage({ k: 'alt', id: m.id, i: i, r: SM.quick(m.list[i], m.n, m.q) }); setTimeout(function () { next(i + 1); }, 0); })(0); }
};
