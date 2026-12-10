(function () {
  var G = window.GEO, host = document.getElementById('pmap'), card = document.getElementById('pcard');
  if (!G || !host || !card) return;
  var NS = 'http://www.w3.org/2000/svg';
  var on = { edu: true, comp: true, field: true }, view = 'world', sel = null, introTimer, pendingSel = null;
  var indian = G.pins.filter(function (p) { return p.lng > 68 && p.lng < 98 && p.lat > 6 && p.lat < 36; });
  var hub = [Math.round(indian.reduce(function (a, p) { return a + p.wpos[0]; }, 0) / indian.length), Math.round(indian.reduce(function (a, p) { return a + p.wpos[1]; }, 0) / indian.length)];
  var abroad = G.pins.filter(function (p) { return indian.indexOf(p) < 0; });

  function el(n, a, kids) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); (kids || []).forEach(function (c) { e.appendChild(c); }); return e; }
  var svg = el('svg', { viewBox: '0 0 ' + G.world.w + ' ' + G.world.h, class: 'pm', preserveAspectRatio: 'xMidYMid meet' });
  var land = el('g', { class: 'pm__land' }), arcs = el('g', { class: 'pm__arcs' }), pins = el('g', { class: 'pm__pins' });
  svg.appendChild(land); svg.appendChild(arcs); svg.appendChild(pins); host.appendChild(svg);

  function drawLand() {
    var v = view === 'world' ? G.world : G.india;
    land.innerHTML = '';
    land.appendChild(el('path', { d: v.land, class: 'pm__ground' }));
    land.appendChild(el('path', { d: v.ind, class: 'pm__ind' }));
    if (view === 'india' && window.GEO_D) {
      land.appendChild(el('path', { d: window.GEO_D.districts, class: 'pm__dist' }));
      land.appendChild(el('path', { d: window.GEO_D.states, class: 'pm__state' }));
    }
    land.appendChild(el('path', { d: v.borders, class: 'pm__line' }));
  }
  function L() { return window.I18N || { place: function (i, f) { return f; }, item: function (t) { return t; }, ui: function (k, f) { return f; }, years: function (s) { return s; } }; }
  function pname(p) { return L().place(p.id, p.name); }
  function visItems(p) { return p.items.filter(function (i) { return on[i.c]; }); }
  function cats(items) { var s = []; items.forEach(function (i) { if (s.indexOf(i.c) < 0) s.push(i.c); }); return s; }
  function pie(cx, cy, r, cs) {
    var g = el('g', {});
    if (cs.length === 1) { g.appendChild(el('circle', { cx: cx, cy: cy, r: r, class: 'c-' + cs[0] })); return g; }
    cs.forEach(function (c, k) {
      var a0 = -Math.PI / 2 + k * 2 * Math.PI / cs.length, a1 = -Math.PI / 2 + (k + 1) * 2 * Math.PI / cs.length;
      g.appendChild(el('path', { d: 'M' + cx + ' ' + cy + 'L' + (cx + r * Math.cos(a0)) + ' ' + (cy + r * Math.sin(a0)) + 'A' + r + ' ' + r + ' 0 0 1 ' + (cx + r * Math.cos(a1)) + ' ' + (cy + r * Math.sin(a1)) + 'Z', class: 'c-' + c }));
    });
    return g;
  }
  // a pinpoint: a round head on a thin needle, the tip sits exactly on the place
  function pin(pos, i, label, aria, headFill, r, h) {
    var outer = el('g', { class: 'pm__pin', tabindex: 0, role: 'button', 'aria-label': aria, transform: 'translate(' + pos[0] + ' ' + pos[1] + ')' });
    var body = el('g', { class: 'pm__body' });
    body.style.setProperty('--i', i);
    body.appendChild(el('circle', { r: r + 8, cy: -h, class: 'pm__halo' }));
    body.appendChild(el('line', { x1: 0, y1: 0, x2: 0, y2: -h, class: 'pm__needle' }));
    body.appendChild(el('circle', { r: 2.6, class: 'pm__tip' }));
    body.appendChild(headFill);
    body.appendChild(el('circle', { r: r, cy: -h, class: 'pm__rim' }));
    var t = el('text', { x: 0, y: -(h + r + 8), class: 'pm__lbl' }); t.textContent = label; body.appendChild(t);
    outer.appendChild(body);
    return outer;
  }
  function drawPins() {
    pins.innerHTML = '';
    var w = view === 'world', r = w ? 8 : 13, h = w ? 20 : 30, list = w ? abroad : indian, n = 0;
    list.forEach(function (p) {
      var it = visItems(p); if (!it.length) return;
      var g = pin(w ? p.wpos : p.ipos, n++, pname(p).split(',')[0], pname(p) + ', ' + it.length + (it.length === 1 ? ' item' : ' items'), pie(0, -h, r, cats(it)), r, h);
      if (sel === p.id) g.classList.add('is-sel');
      function pick() { sel = p.id; refresh(); }
      g.addEventListener('click', pick);
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
      pins.appendChild(g);
    });
    if (w) {
      var cnt = indian.filter(function (p) { return visItems(p).length; }).length;
      if (cnt) {
        var head = el('g', {}); head.appendChild(el('circle', { r: 13, cy: -24, class: 'pm__hub' }));
        var tx = el('text', { x: 0, y: -19.5, class: 'pm__cnt' }); tx.textContent = cnt; head.appendChild(tx);
        var g = pin(hub, n++, L().place('india', 'India'), 'India, ' + cnt + ' places. Open the India map', head, 13, 24);
        g.classList.add('pm__pin--hub');
        var go = function () { setView('india'); };
        g.addEventListener('click', go);
        g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
        pins.appendChild(g);
      }
    }
  }
  // dotted arcs from the home base to other places; kept between redraws so they only fade in when new
  var base = G.pins.filter(function (p) { return p.id === 'coimbatore'; })[0], arcEls = {};
  function arcPath(a, b) {
    var dx = b[0] - a[0], dy = b[1] - a[1], len = Math.sqrt(dx * dx + dy * dy) || 1, nx = dy / len, ny = -dx / len;
    if (ny > 0) { nx = -nx; ny = -ny; }
    return 'M' + a[0] + ' ' + a[1] + 'Q' + ((a[0] + b[0]) / 2 + nx * len * 0.28) + ' ' + ((a[1] + b[1]) / 2 + ny * len * 0.28) + ' ' + b[0] + ' ' + b[1];
  }
  function drawArcs() {
    var w = view === 'world', want = {};
    var targets = w ? abroad : indian.filter(function (p) { return p.id === sel && p !== base; });
    if (base) targets.forEach(function (p) {
      if (!visItems(p).length || !visItems(base).length && !w) return;
      want[view + p.id] = [w ? base.wpos : base.ipos, w ? p.wpos : p.ipos];
    });
    Object.keys(arcEls).forEach(function (k) { if (!want[k]) { arcs.removeChild(arcEls[k]); delete arcEls[k]; } });
    Object.keys(want).forEach(function (k) {
      var d = arcPath(want[k][0], want[k][1]);
      if (arcEls[k]) { arcEls[k].setAttribute('d', d); return; }
      arcEls[k] = el('path', { d: d, class: 'pm__arc' }); arcs.appendChild(arcEls[k]);
    });
  }
  function renderCard() {
    var p = G.pins.filter(function (x) { return x.id === sel; })[0], it = p ? visItems(p) : [];
    if (!p || !it.length) {
      card.innerHTML = '<p class="pc__hint">' + (view === 'world' ? L().ui('hintWorld', 'Pick a pin. The India marker opens a closer map with every city there.') : L().ui('hintIndia', 'Pick a pin to see what happened there.')) + '</p>';
      return;
    }
    it = it.slice().sort(function (a, b) { return parseInt(b.y.slice(-4), 10) - parseInt(a.y.slice(-4), 10); });
    var parts = pname(p).split(',');
    card.innerHTML = '<h3>' + parts[0] + '</h3><p class="pc__where">' + parts.slice(1).join(',').trim() + '</p><ul>' + it.map(function (i) {
      return '<li><i class="c-' + i.c + '" aria-hidden="true"></i><span><b>' + L().item(i.t) + '</b><em>' + L().years(i.y) + '</em></span></li>';
    }).join('') + '</ul>';
  }
  function sizeFor() {
    var v = view === 'world' ? G.world : G.india, vb = '0 0 ' + v.w + ' ' + v.h, small = window.innerWidth <= 640;
    if (view === 'india' && small) vb = '570 0 600 900';
    svg.setAttribute('viewBox', vb);
    svg.setAttribute('preserveAspectRatio', view === 'india' && !small ? 'xMidYMid slice' : 'xMidYMid meet');
    host.classList.toggle('is-india', view === 'india');
  }
  window.addEventListener('resize', sizeFor);
  // selecting or filtering only updates the pins in place: the entrance plays on the first reveal and on a view change, nothing else
  function refresh() { drawPins(); renderCard(); }
  function intro() { svg.classList.remove('is-wait'); svg.classList.add('is-intro'); clearTimeout(introTimer); introTimer = setTimeout(function () { svg.classList.remove('is-intro'); }, 1800); }
  function loadDistricts(cb) {
    if (window.GEO_D) return cb();
    var s = document.createElement('script'); s.src = 'js/geo-districts.js'; s.onload = cb; s.onerror = cb; document.head.appendChild(s);
  }
  function setView(v) {
    if (v === view) return;
    view = v; sel = null; svg.classList.add('is-swap');
    document.querySelectorAll('.view').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-view') === view)); });
    var go = function () { setTimeout(function () { arcs.innerHTML = ''; arcEls = {}; drawLand(); sizeFor(); refresh(); if (pendingSel) { sel = pendingSel; pendingSel = null; refresh(); } svg.classList.remove('is-swap'); intro(); }, 220); };
    if (view === 'india') loadDistricts(go); else go();
  }
  document.querySelectorAll('.leg').forEach(function (b) {
    b.addEventListener('click', function () {
      var c = b.getAttribute('data-cat'); on[c] = !on[c]; b.setAttribute('aria-pressed', String(on[c]));
      var p = G.pins.filter(function (x) { return x.id === sel; })[0]; if (p && !visItems(p).length) sel = null;
      refresh();
    });
  });
    window.PLACES = { focus: function (id) {
    var p = G.pins.filter(function (x) { return x.id === id; })[0]; if (!p) return false;
    ['edu', 'comp', 'field'].forEach(function (c) { on[c] = true; });
    document.querySelectorAll('.leg').forEach(function (b) { b.setAttribute('aria-pressed', 'true'); });
    var want = indian.indexOf(p) >= 0 ? 'india' : 'world';
    if (view !== want) { pendingSel = id; setView(want); } else { sel = id; refresh(); if (svg.classList.contains('is-wait')) intro(); }
    return true;
  } };
  document.querySelectorAll('.view').forEach(function (b) { b.addEventListener('click', function () { setView(b.getAttribute('data-view')); }); });

  document.addEventListener('langchange', function () { refresh(); });
  drawLand(); sizeFor(); refresh();
  svg.classList.add('is-wait');
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { intro(); o.disconnect(); setTimeout(function () { loadDistricts(function () {}); }, 1500); } }, { threshold: 0.25 }).observe(host);
  } else svg.classList.remove('is-wait');
})();
