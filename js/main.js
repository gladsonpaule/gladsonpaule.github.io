(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';

  /* ---------- Theme toggle ---------- */
  var themeBtn = document.getElementById('theme');
  var metaTheme = document.querySelector('meta[name="theme-color"]');
  function paintTheme(t) {
    root.setAttribute('data-theme', t);
    themeBtn.setAttribute('aria-label', t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    if (metaTheme) metaTheme.setAttribute('content', t === 'dark' ? '#1f1049' : '#4a1fcb');
  }
  paintTheme(root.getAttribute('data-theme') || 'light');
  themeBtn.addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    paintTheme(next);
    try { localStorage.setItem('theme', next); } catch (e) {}
  });

  /* ---------- Mobile menu ---------- */
  var nav = document.getElementById('nav');
  var menuBtn = document.getElementById('menu');
  function setMenu(open) {
    nav.classList.toggle('nav--open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.textContent = open ? 'Close' : 'Menu';
    document.body.style.overflow = open ? 'hidden' : '';
  }
  menuBtn.addEventListener('click', function () { setMenu(!nav.classList.contains('nav--open')); });
  document.getElementById('navlinks').addEventListener('click', function (e) {
    if (e.target.tagName === 'A') setMenu(false);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  /* ---------- Nav colour: light text over the hero, solid after it ---------- */
  var hero = document.querySelector('.hero');
  function navState() {
    nav.classList.toggle('nav--solid', window.scrollY > 80);
  }
  window.addEventListener('scroll', navState, { passive: true });
  navState();


  /* ---------- Hero ripples: irregular contour lines that bend away from the pointer ---------- */
  function makeRipples(canvas, hero, cxWide, cyWide) {
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    var W = 0, H = 0, dpr = 1;
    var STEP = 40, SEG = 150;
    var mouse = { x: -9999, y: -9999, tx: -9999, ty: -9999, s: 0, ts: 0 };
    var onScreen = true, running = false, t0 = performance.now();

    function size() {
      var r = hero.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function draw(now) {
      var t = (now - t0);
      ctx.clearRect(0, 0, W, H);
      var narrow = W < 900;
      var cx = W * (narrow ? 0.82 : cxWide), cy = H * (narrow ? 0.45 : cyWide);
      var maxR = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) + 80;
      var sig2 = 2 * 170 * 170, push = 72 * mouse.s;
      ctx.lineWidth = 1.2; ctx.lineJoin = 'round';
      var n = 0;
      for (var r = 56; r < maxR; r += STEP, n++) {
        ctx.beginPath();
        var amp = 5 + n * 1.25;
        for (var k = 0; k <= SEG; k++) {
          var a = (k / SEG) * Math.PI * 2;
          var wob = Math.sin(3 * a + n * 0.13 + t * 0.00022) * amp
                  + Math.sin(5 * a - n * 0.09 + t * 0.00017 + 1.3) * amp * 0.55
                  + Math.sin(2 * a + n * 0.21 - t * 0.00012 + 4.1) * amp * 0.8;
          var rr = r + wob;
          var x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
          if (push > 0.01) {
            var dx = x - mouse.x, dy = y - mouse.y, d2 = dx * dx + dy * dy;
            var f = push * Math.exp(-d2 / sig2);
            if (f > 0.05) { var d = Math.sqrt(d2) || 1; x += dx / d * f; y += dy / d * f; }
          }
          if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.strokeStyle = 'rgba(255,255,255,' + (n % 5 === 0 ? 0.2 : 0.1) + ')';
        ctx.stroke();
      }
    }

    function frame(now) {
      mouse.x += (mouse.tx - mouse.x) * 0.035;
      mouse.y += (mouse.ty - mouse.y) * 0.035;
      mouse.s += (mouse.ts - mouse.s) * 0.025;
      draw(now);
      if (running && onScreen && !document.hidden) requestAnimationFrame(frame); else running = false;
    }
    function start() { if (!running && !reduce) { running = true; requestAnimationFrame(frame); } }

    size();
    if (canvas.id === 'ripples') root.classList.add('has-canvas');
    draw(performance.now());
    if (reduce) return;

    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      mouse.tx = e.clientX - r.left; mouse.ty = e.clientY - r.top; mouse.ts = 1;
      if (mouse.x < -999) { mouse.x = mouse.tx; mouse.y = mouse.ty; }
    }, { passive: true });
    hero.addEventListener('pointerleave', function () { mouse.ts = 0; });
    window.addEventListener('resize', function () { size(); if (!running) draw(performance.now()); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { onScreen = en[0].isIntersecting; if (onScreen) start(); }).observe(hero);
    }
    document.addEventListener('visibilitychange', function () { if (!document.hidden) start(); });
    start();
  }
  makeRipples(document.getElementById('ripples'), hero, 0.76, 0.6);
  makeRipples(document.getElementById('ripples2'), document.getElementById('contact'), 0.22, 0.5);

  /* ---------- Smooth in-page anchors ---------- */
  var lenis = null;

  /* ---------- Animation ---------- */
  if (!hasGsap || reduce) return;

  root.classList.add('anim');
  // Safety net: if anything stalls, show the content.
  var safety = setTimeout(function () { root.classList.remove('anim'); }, 15000);

  gsap.registerPlugin(ScrollTrigger);

  if (typeof Lenis !== 'undefined') {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    window.__lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    document.querySelectorAll('a[href^="#"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var id = a.getAttribute('href');
        var el = id.length > 1 && document.querySelector(id);
        if (el) { e.preventDefault(); lenis.scrollTo(el, { offset: -56 }); }
      });
    });
  }

  // Split the name into characters
  document.querySelectorAll('[data-split]').forEach(function (el) {
    var text = el.textContent;
    el.textContent = '';
    el.setAttribute('aria-hidden', 'true');
    Array.from(text).forEach(function (ch) {
      var s = document.createElement('span');
      s.className = 'char';
      s.textContent = ch === ' ' ? ' ' : ch;
      el.appendChild(s);
    });
  });

  // One orchestrated entrance, started once the hero is actually on screen.
  gsap.set('.hero__tag', { y: 14 });
  var tl = gsap.timeline({
    paused: true,
    defaults: { ease: 'expo.out' },
    onComplete: function () {
      clearTimeout(safety);
      root.classList.remove('anim');
      gsap.set('.hero__name .char', { clearProps: 'all' });
      root.classList.add('intro-done');
    }
  });
  tl.to('.hero__name .char', { yPercent: -112, duration: 1.3, stagger: 0.045 }, 0.1)
    .to('.hero__frame', { clipPath: 'inset(0% 0 0 0 round 28px)', duration: 1.4, ease: 'expo.inOut' }, 0.35)
    .fromTo('.hero__frame img', { scale: 1.25 }, { scale: 1, duration: 1.8 }, 0.35)
    .to('.hero__tag', { opacity: 1, y: 0, duration: 0.9 }, 0.9)
    .to('.hero__sub', { opacity: 1, duration: 0.9 }, 1.05);

  var played = false;
  function play() { if (played || document.hidden) return; played = true; clearTimeout(safety); var wait = root.classList.contains('has-intro') ? 1500 : 0; safety = setTimeout(function () { root.classList.remove('anim'); }, 8000 + wait); setTimeout(function () { tl.play(0); }, wait); }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en, ob) { if (en[0].isIntersecting) { play(); ob.disconnect(); } }, { threshold: 0.25 }).observe(hero);
    document.addEventListener('visibilitychange', function () { if (!document.hidden && hero.getBoundingClientRect().bottom > 0) play(); });
  } else { play(); }

  // Photo drifts slower than the page while the hero scrolls away
  gsap.to('.hero__frame img', {
    yPercent: -8, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
  });


  // Projects: pinned sideways scroll on large screens
  var mm = gsap.matchMedia();
  mm.add('(min-width: 901px)', function () {
    var pin = document.getElementById('workpin');
    var track = document.getElementById('worktrack');
    var bar = document.getElementById('workbar');
    root.classList.add('hscroll');
    function dist() {
      var last = track.lastElementChild;
      var pad = parseFloat(getComputedStyle(track).paddingLeft) || 0;
      return Math.max(0, last.offsetLeft + last.offsetWidth - track.clientWidth + pad);
    }
    var tween = gsap.to(track, {
      x: function () { return -dist(); }, ease: 'none',
      scrollTrigger: {
        trigger: pin, start: 'top top', end: function () { return '+=' + dist(); },
        pin: true, scrub: 0.9, invalidateOnRefresh: true, anticipatePin: 1,
        onUpdate: function (self) { bar.style.transform = 'scaleX(' + self.progress + ')'; }
      }
    });
    return function () { root.classList.remove('hscroll'); gsap.set(track, { clearProps: 'transform' }); };
  });


  // Journey: line fills, the entry in the middle lights up, an odometer shows the year
  function initTimeline(tlId, yrId, y0, m0) {
    var tl = document.getElementById(tlId);
    if (!tl) return;
    root.classList.add('tl-anim');
    tl.style.setProperty('--p', 0);

    var strips = document.querySelectorAll('#' + yrId + ' .yr__s');
    var shown = '';
    var monthStrip = document.querySelector('#' + yrId + ' .mo__s');
    function setYear(y, m, instant) {
      var key = y + '-' + m;
      if (key === shown) return;
      var first = shown === ''; shown = key;
      gsap.to(monthStrip, { yPercent: -(m - 1) * (100 / 12), duration: (first || instant) ? 0 : 0.9, ease: 'expo.out', overwrite: true });
      strips.forEach(function (s, i) {
        var d = parseInt(y.charAt(i), 10);
        gsap.to(s, { yPercent: -d * 10, duration: (first || instant) ? 0 : 1.1, ease: 'expo.out', delay: i * 0.05, overwrite: true });
      });
    }
    setYear(y0, m0, true);

    // Reads the scroll position directly, so it keeps working however the page is embedded.
    var items = Array.prototype.slice.call(tl.querySelectorAll('.tl__item')), ticking = false, active = null;
    function update() {
      ticking = false;
      var vh = window.innerHeight, r = tl.getBoundingClientRect();
      tl.style.setProperty('--p', Math.max(0, Math.min(1, (vh * 0.6 - r.top) / r.height)));
      var best = null, bestD = Infinity;
      items.forEach(function (it) {
        var b = it.getBoundingClientRect();
        it.classList.toggle('is-passed', b.top < vh * 0.62);
        var d = Math.abs(b.top + b.height / 2 - vh * 0.5);
        if (d < bestD) { bestD = d; best = it; }
      });
      if (r.top > vh * 0.6 || r.bottom < vh * 0.4) best = null;
      if (best !== active) {
        if (active) active.classList.remove('is-on');
        active = best;
        if (active) {
          active.classList.add('is-on');
          setYear(active.getAttribute('data-year'), parseInt(active.getAttribute('data-month'), 10));
        }
      }
    }
    function queue() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
    document.addEventListener('scroll', queue, true);
    window.addEventListener('resize', queue);
    window.addEventListener('load', queue);
    setInterval(queue, 500);
    update();
  }
  initTimeline('tl', 'yr', '2026', 6);
  

  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  // Keep the scroll effects in step if the page height changes after load (late images)
  if (window.ResizeObserver) {
    var rt, lastH = document.documentElement.scrollHeight;
    new ResizeObserver(function () {
      var h = document.documentElement.scrollHeight;
      if (Math.abs(h - lastH) < 4) return;
      lastH = h; clearTimeout(rt); rt = setTimeout(function () { ScrollTrigger.refresh(); }, 250);
    }).observe(document.body);
  }
})();

// Awards: photo viewer
(function () {
  var lb = document.getElementById('lb');
  if (!lb || !lb.showModal) return;
  var CITY = { coimbatore: 'coimbatore', mumbai: 'mumbai', tokyo: 'tokyo', munich: 'munich', bhilai: 'bhilai', hosur: 'hosur', delhi: 'delhi', visakhapatnam: 'vizag', puducherry: 'puducherry' }, pinFor = '', mapBtn = document.getElementById('lb-map');
  var img = lb.querySelector('.lb__img'), tt = lb.querySelector('.lb__title'), sub = lb.querySelector('.lb__sub'), note = lb.querySelector('.lb__note');
  document.querySelectorAll('.shot__btn').forEach(function (b) {
    b.addEventListener('click', function () {
      img.src = b.getAttribute('data-full'); img.alt = b.getAttribute('data-cap');
      var fc = b.parentNode.querySelector('figcaption'), t = fc.querySelector('b'), sp = fc.querySelector('span'), em = fc.querySelector('em');
      tt.textContent = t ? t.textContent : ''; sub.textContent = sp ? sp.textContent : ''; note.textContent = em ? em.textContent : '';
      pinFor = CITY[(sub.textContent.split(',')[0] || '').trim().toLowerCase()] || ''; mapBtn.hidden = !pinFor;
      lb.showModal(); document.documentElement.style.overflow = 'hidden';
    });
  });
  lb.addEventListener('close', function () { document.documentElement.style.overflow = ''; });
  if (mapBtn) mapBtn.addEventListener('click', function () {
    lb.close();
    var sec = document.getElementById('places');
    if (window.PLACES && sec) { if (window.__lenis) window.__lenis.scrollTo(sec, { offset: -56 }); else sec.scrollIntoView({ behavior: 'smooth', block: 'start' }); setTimeout(function () { window.PLACES.focus(pinFor); }, 500); }
  });
  lb.addEventListener('click', function (e) { if (!e.target.closest('.lb__card')) lb.close(); });
})();

(function () {
  var d = document.getElementById('rs'), o = document.getElementById('rs-open'), x = document.getElementById('rs-x');
  if (!d || !o) return;
  o.addEventListener('click', function () { d.showModal(); });
  x.addEventListener('click', function () { d.close(); });
  d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
})();

// Nav: mark the section in view
(function () {
  var links = {}; document.querySelectorAll('.nav__links a[href^="#"]').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
  if (!('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      Object.keys(links).forEach(function (k) { links[k].removeAttribute('aria-current'); });
      if (links[e.target.id]) links[e.target.id].setAttribute('aria-current', 'true');
    });
  }, { rootMargin: '-40% 0px -55% 0px' });
  Object.keys(links).concat(['top']).forEach(function (k) { var s = document.getElementById(k); if (s) io.observe(s); });
})();

// Footer: copy email
(function () {
  var b = document.getElementById('copy'), live = document.getElementById('copy-live'), mail = 'gladsonpaule@gmail.com';
  if (!b) return;
  function done() { b.textContent = 'Copied'; if (live) live.textContent = 'Email address copied'; setTimeout(function () { b.textContent = 'Copy'; if (live) live.textContent = ''; }, 1800); }
  function fallback() { var t = document.createElement('textarea'); t.value = mail; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done(); } catch (e) {} document.body.removeChild(t); }
  b.addEventListener('click', function () {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(mail).then(done, fallback); else fallback();
  });
})();
