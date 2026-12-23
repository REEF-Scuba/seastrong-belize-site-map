/* The line that runs from decision to decision. It forks to every option, fades where you did not go,
   and splits in two once the experiment has two methods. Drawn behind the cards, measured from the page. */
(function () {
  'use strict';
  var svg, box, seen = {}, INK = '#0b2a3c', COL = { a: '#c9731a', b: '#00737f' };
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* a path through corner points, with rounded corners */
  function route(p, r) {
    var d = 'M' + p[0][0] + ' ' + p[0][1];
    for (var i = 1; i < p.length; i++) {
      var a = p[i - 1], b = p[i], c = p[i + 1]; if (!c) { d += 'L' + b[0] + ' ' + b[1]; break; }
      var l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]), q = Math.min(r, l1 / 2, l2 / 2); if (q < 1) { d += 'L' + b[0] + ' ' + b[1]; continue; }
      d += 'L' + (b[0] - (b[0] - a[0]) / l1 * q) + ' ' + (b[1] - (b[1] - a[1]) / l1 * q) + 'Q' + b[0] + ' ' + b[1] + ' ' + (b[0] + (c[0] - b[0]) / l2 * q) + ' ' + (b[1] + (c[1] - b[1]) / l2 * q);
    }
    return d;
  }
  function draw() {
    svg = svg || document.getElementById('line'); box = box || document.getElementById('trail'); if (!svg) return;
    var O = box.getBoundingClientRect(), small = O.width < 761, out = [], end = [];
    /* a step slides into place when it opens. Its cards are measured where they will come to rest */
    var lift = function (el) { var y = 0; for (var p = el; p && p !== box; p = p.parentElement) if (p.classList && p.classList.contains('reveal')) { var t = getComputedStyle(p).transform; if (t && t !== 'none') y += new DOMMatrix(t).m42; } return y; };
    var rc = function (el) { var r = el.getBoundingClientRect(), y = lift(el); return { l: r.left - O.left, r: r.right - O.left, t: r.top - O.top - y, b: r.bottom - O.top - y, x: (r.left + r.right) / 2 - O.left, y: (r.top + r.bottom) / 2 - O.top - y }; };
    var add = function (id, pts, col, cls) { out.push({ id: id, d: route(pts, small ? 14 : 24), c: col, k: cls || 'go' }); };
    var mark = function (k) { var m = document.querySelector('#s' + k + ':not([hidden]) .mark'); return m ? rc(m) : null; };
    svg.setAttribute('viewBox', '0 0 ' + O.width + ' ' + O.height);
    var m1 = mark(1), m2 = mark(2), m3 = mark(3), m4 = mark(4), m5 = mark(5), gx = m2 ? m2.x : 0;
    if (!m2) { svg.innerHTML = ''; return; }
    if (m1) add('e2', [[gx, m1.y], [gx, m2.y]], INK);
    /* a fork from one marker to its option cards, and back to the gutter below them */
    function fork(from, cards, next, id, off, colOf) {
      var R = cards.map(function (c) { return { el: c, r: rc(c), on: colOf(c) }; }); if (!R.length) return;
      var top = Math.min.apply(null, R.map(function (c) { return c.r.t; })), bus = top - (small ? 0 : 26), bottom = Math.max.apply(null, R.map(function (c) { return c.r.b; }));
      R.forEach(function (c, i) { if (c.on) return; if (small) add(id + 'n' + i, [[gx, c.r.t + 46], [c.r.l + 2, c.r.t + 46]], INK, 'no'); else add(id + 'n' + i, [[gx, bus], [c.r.x, bus], [c.r.x, c.r.t + 2]], INK, 'no'); });
      R.forEach(function (c) {
        if (!c.on) return; var o = off[c.on] || 0, col = COL[c.on] || INK, key = id + c.on;
        if (small) { add(key + 'in', [[gx + o, from.y], [gx + o, c.r.t + 46], [c.r.l + 4, c.r.t + 46]], col); if (next) add(key + 'out', [[gx + o, c.r.t + 40], [gx + o, next.y]], col); }
        else { add(key + 'in', [[gx + o, from.y], [gx + o, bus + o], [c.r.x, bus + o], [c.r.x, c.r.t + 6]], col); if (next) { var yb = bottom + 22 + o; add(key + 'out', [[c.r.x, c.r.b - 8], [c.r.x, yb], [gx + o, yb], [gx + o, next.y]], col); } }
      });
    }
    var sp = [].slice.call(document.querySelectorAll('#s2 .opt'));
    fork(m2, sp, m3, 'sp', {}, function (c) { return c.dataset.on === '1' ? 'x' : ''; });
    if (m3) {
      var T = small ? 4 : 5, meth = [].slice.call(document.querySelectorAll('#s3 [data-arm]')).filter(function (x) { return x.offsetParent; });
      var cols = document.querySelector('#s3 .cols2'), C2 = cols ? rc(cols) : null, cc = cols ? [].slice.call(cols.children).map(rc) : [], gap = cc.length === 2 && !small ? (cc[0].r + cc[1].l) / 2 : 0;
      meth.forEach(function (c, i) {
        var r = rc(c), k = c.dataset.arm, o = k === 'a' ? -T : k === 'b' ? T : 0, y = r.t + (small ? 30 : 33), right = gap && r.l > gap, on = k !== 'none', id = 'me' + (on ? k : 'n' + i);
        var p = right ? [[gx + o, C2.t - 18 + o], [gap + o, C2.t - 18 + o], [gap + o, y], [r.l + 5, y]] : [[gx + o, y], [r.l + 5, y]];
        if (on) add(id + 'in', p, COL[k]); else add(id, right ? [[gap, y], [r.l + 2, y]] : [[gx, y], [r.l + 2, y]], INK, 'no');
      });
      var lastM = Math.max.apply(null, meth.map(function (c) { return rc(c).t + 34; }).concat(m3.b));
      ['a', 'b'].forEach(function (k) { var o = k === 'a' ? -T : T; add('tr' + k, [[gx + o, m3.y], [gx + o, m4 ? m4.y : lastM]], COL[k]); });
      var both = function (id, p, q) { ['a', 'b'].forEach(function (k) { var o = k === 'a' ? -T : T; add(id + k, [[p[0] + o, p[1]], [q[0] + o, q[1]]], COL[k]); }); };
      if (m4 && m5) both('45', [gx, m4.y], [gx, m5.y]);
      var drop = document.getElementById('drop'); if (m5 && drop && !drop.hidden) { var D = rc(drop), cx = O.width / 2; ['a', 'b'].forEach(function (k) { var o = k === 'a' ? -T : T; add('dr' + k, [[gx + o, m5.y], [gx + o, D.t + (D.b - D.t) * .38 + o], [cx + o * 5, D.t + (D.b - D.t) * .38 + o], [cx + o * 5, D.b + 4]], COL[k]); }); }
    }
    var order = out.filter(function (p) { return p.k === 'no'; }).concat(out.filter(function (p) { return p.k !== 'no'; }));
    svg.innerHTML = order.map(function (p) { return '<path class="' + p.k + '" data-id="' + p.id + '" d="' + p.d + '"' + (p.k === 'go' ? ' style="stroke:' + p.c + '"' : '') + '/>'; }).join('');
    if (calm) return;
    svg.querySelectorAll('.go').forEach(function (p) { var id = p.dataset.id, L = p.getTotalLength(), was = seen[id]; seen[id] = 1; if (was) return; p.style.strokeDasharray = L; p.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: Math.min(1600, 350 + L * .9), easing: 'cubic-bezier(.45,0,.2,1)', fill: 'both' }).onfinish = function () { p.style.strokeDasharray = 'none'; }; });
  }
  var q; function later() { cancelAnimationFrame(q); q = requestAnimationFrame(draw); }
  window.TRAIL = { draw: later, forget: function (ids) { Object.keys(seen).forEach(function (k) { if (!ids || ids.some(function (i) { return k.indexOf(i) === 0; })) delete seen[k]; }); } };
  addEventListener('resize', later);
  if ('ResizeObserver' in window) document.addEventListener('DOMContentLoaded', function () { new ResizeObserver(later).observe(document.getElementById('trail')); });
})();
