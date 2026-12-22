importScripts('model.js');
onmessage = function (e) {
  var id = e.data.id, c = e.data.c, p = [SM.pAt(c, 0), SM.pAt(c, 1)];
  var main = SM.power(c, p, 3000);
  postMessage({ id: id, k: 'main', p: p, r: main });
  postMessage({ id: id, k: 'naive', v: SM.naive(c, Math.max(.3, Math.min(.8, (p[0] + p[1]) / 2)), 1500) });
  postMessage({ id: id, k: 'gap', v: SM.smallestGap(c, p, 700) });
  postMessage({ id: id, k: 'tweaks', v: (e.data.tweaks || []).map(function (t) { var q = [SM.pAt(t.c, 0), SM.pAt(t.c, 1)]; return { label: t.label, set: t.set, v: SM.power(t.c, q, 1500).diff, e: SM.effort(t.c) }; }) });
};
