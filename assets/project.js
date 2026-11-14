/* Shared behaviour for the project pages (Sunnyvale, Solace, Mirador).
   Loaded with defer from each page; page-specific scripts stay inline on their own page.
   When this file changes, bump the ?v= number on its <script> tag in all three pages. */

/* ---------- cursor read-out (only where the page has one) ---------- */
(function () {
  var c = document.getElementById('coords'); if (!c) return; var raf = null, lx = 0, ly = 0;
  window.addEventListener('mousemove', function (e) { lx = e.clientX; ly = e.clientY; if (raf) return;
    raf = requestAnimationFrame(function () { raf = null; c.textContent = 'X:' + String(lx).padStart(3, '0') + ' Y:' + String(ly).padStart(3, '0'); }); });
})();

/* ---------- sections fade up the first time they are seen ---------- */
(function () {
  var els = [].slice.call(document.querySelectorAll('.reveal'));
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('in'); }); return; }
  var io = new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }); }, { threshold: 0.14, rootMargin: '0px 0px -8% 0px' });
  els.forEach(function (e) { io.observe(e); });
})();

/* ---------- in-page links scroll to their target, clear of the sticky header ---------- */
document.querySelectorAll('a[href^="#"]').forEach(function (a) {
  a.addEventListener('click', function (e) { var id = a.getAttribute('href'); if (id.length < 2) return; var t = document.querySelector(id);
    if (t) { e.preventDefault(); window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY - 70, behavior: 'smooth' }); } });
});

/* ---------- Thumbnail index ----------
   The strip under the hero chooses the large render. Nothing changes on a timer. Renders
   after the first are only fetched when their thumbnail is pointed at, focused or chosen,
   and the hero waits for the new render to decode before it swaps, so it never flashes empty. */
(function () {
  var slides = [].slice.call(document.querySelectorAll('.shero-slide'));
  var thumbs = [].slice.call(document.querySelectorAll('#gallery a'));
  var num = document.getElementById('tixNum');
  var N = thumbs.length; if (!N || slides.length !== N) return;
  var cur = 0, want = 0;
  function fetchSlide(i) {
    var s = slides[i]; if (s.__ready) return s.__ready;
    [].forEach.call(s.querySelectorAll('[data-srcset]'), function (el) { el.setAttribute('srcset', el.getAttribute('data-srcset')); el.removeAttribute('data-srcset'); });
    var img = s.querySelector('img');
    if (img.hasAttribute('data-src')) { img.src = img.getAttribute('data-src'); img.removeAttribute('data-src'); }
    s.__ready = (img.decode ? img.decode() : Promise.resolve()).catch(function () {});
    return s.__ready;
  }
  function show(i) {
    slides.forEach(function (s, k) { s.classList.toggle('on', k === i); s.setAttribute('aria-hidden', k === i ? 'false' : 'true'); });
  }
  function select(i, focus) {
    cur = (i + N) % N; var mine = ++want, to = cur;
    thumbs.forEach(function (t, k) { t.classList.toggle('on', k === cur); if (k === cur) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current'); });
    if (num) num.textContent = String(cur + 1).padStart(2, '0');
    if (focus) thumbs[cur].focus();
    // swap once the render is decoded, or after 1.5 s on a slow connection
    Promise.race([fetchSlide(to), new Promise(function (r) { setTimeout(r, 1500); })]).then(function () { if (mine === want) show(to); });
  }
  thumbs.forEach(function (t, k) {
    var warm = function () { fetchSlide(k); };
    t.addEventListener('pointerenter', warm);
    t.addEventListener('focus', warm);
    t.addEventListener('touchstart', warm, { passive: true });
    // a thumbnail chooses the render; without script it still links to the full image
    t.addEventListener('click', function (e) { e.preventDefault(); select(k); });
    t.addEventListener('keydown', function (e) {
      var to = { ArrowRight: k + 1, ArrowLeft: k - 1, Home: 0, End: N - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault(); select(to, true);
    });
  });
  window.__tix = { select: select, get cur() { return cur; } };
  show(0);
})();

/* ---------- phone menu ---------- */
(function () {
  var btn = document.getElementById('navToggle');
  var panel = document.getElementById('mobileNav');
  if (!btn || !panel) return;
  function close() { btn.setAttribute('aria-expanded', 'false'); panel.classList.remove('open'); }
  function open() { btn.setAttribute('aria-expanded', 'true'); panel.classList.add('open'); }
  btn.addEventListener('click', function (e) { e.stopPropagation(); panel.classList.contains('open') ? close() : open(); });
  panel.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', close); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  document.addEventListener('click', function (e) { if (panel.classList.contains('open') && !panel.contains(e.target) && e.target !== btn) close(); });
  window.addEventListener('resize', function () { if (window.innerWidth > 720) close(); });
})();

/* ---------- Metric figures count up once, the first time each group is seen ---------- */
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  document.querySelectorAll('.mgrid').forEach(function (grid) {
    var items = [].slice.call(grid.querySelectorAll('.mcell .n')).map(function (el) {
      var m = el.textContent.match(/^([^\d]*)([\d,]*\.?\d+)(.*)$/); if (!m) return null;
      var num = m[2], dec = (num.split('.')[1] || '').length;
      return { el: el, pre: m[1], suf: m[3], to: parseFloat(num.replace(/,/g, '')), dec: dec, comma: num.indexOf(',') > -1, text: el.textContent };
    }).filter(Boolean);
    function fmt(it, v) {
      var s = it.comma ? Math.round(v).toLocaleString('en-US') : v.toFixed(it.dec);
      return it.pre + s + it.suf;
    }
    var io = new IntersectionObserver(function (en) {
      if (!en[0].isIntersecting) return; io.disconnect();
      var t0 = performance.now(), D = 900;
      (function step(now) {
        var t = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - t, 3);
        items.forEach(function (it) { it.el.textContent = t < 1 ? fmt(it, it.to * e) : it.text; });
        if (t < 1) requestAnimationFrame(step);
      })(t0);
    }, { threshold: 0.4 });
    io.observe(grid);
  });
})();
