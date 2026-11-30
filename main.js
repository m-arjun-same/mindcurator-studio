/* MindCurator Studio × KPRVerse — OWN CODE, learn-then-rebuild.
   GSAP 3.10.4 + ScrollTrigger vendored. Motion values from the real engine
   (see ~/workspace/mindcurator-owncode-spec.md). All motion degrades gracefully
   (no GSAP / reduced motion => static final states, everything readable). */
(function () {
  'use strict';
  var RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGSAP = typeof window.gsap !== 'undefined';
  if (hasGSAP && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  window.MC = window.MC || {};
  window.MC.soundOn = false;

  /* ---------- SOUND (rail toggle + loader button; controls film audio) ---------- */
  var audioCtx = null;
  function blip() {
    if (!window.MC.soundOn) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      var o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = 'sine'; o.frequency.value = 660;
      g.gain.setValueAtTime(0.06, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.18);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(); o.stop(audioCtx.currentTime + 0.2);
    } catch (e) { /* audio unavailable — toggle still works */ }
  }
  function setSound(on, silent) {
    window.MC.soundOn = on;
    var rail = $('#railSound'), txt = $('#loaderSoundTxt');
    if (rail) { rail.setAttribute('aria-pressed', String(on)); $('.rail-sound-txt', rail).textContent = on ? 'SOUND ON' : 'SOUND OFF'; }
    if (txt) txt.textContent = on ? 'SOUND ON' : 'CLICK TO ENABLE SOUND';
    var cv = $('#caseVideo'), tv = $('#trailerVideo');
    if (cv) cv.muted = !on;
    if (tv) tv.muted = !on;
    if (on && !silent) blip();
    document.dispatchEvent(new CustomEvent('mc:sound', { detail: { on: on } }));
  }
  var railSound = $('#railSound');
  if (railSound) railSound.addEventListener('click', function () { setSound(!window.MC.soundOn); });
  var loaderSound = $('#loaderSound');
  if (loaderSound) loaderSound.addEventListener('click', function () { setSound(!window.MC.soundOn); });

  /* ---------- LOADER (real preload: fonts + key images; GLB flags via window.MC) ---------- */
  var loader = $('#loader');
  var loaderPct = $('#loaderPct');
  var loaderBar = $('#loaderBar');
  var loaderUrl = $('#loaderUrl');
  var URLS = ['MINDCURATORSTUDIO.COM', 'MINDCURATORSTUDIO.COM/WORK/CAFE-BREIZH/HERO/01',
    'MINDCURATORSTUDIO.COM/SERVICES/ONLINE-STORES', 'MINDCURATORSTUDIO.COM/CASES/MAGUVA'];
  var PRELOAD = ['assets/hero-painted.webp', 'assets/peach-panorama.webp', 'assets/peach-panorama-003.webp',
    'assets/pano-services.webp', 'assets/pano-process.webp', 'assets/pano-pricing.webp',
    'assets/interlude-portrait.webp', 'assets/cafe-poster.jpg', 'assets/maguva-poster.jpg',
    'assets/fan/card-left-01.webp', 'assets/fan/card-right-01.webp'];
  var loaded = 0, total = PRELOAD.length + 1, done = false, t0 = performance.now();
  function setProgress(p) {
    var n = Math.round(p * 100);
    if (loaderPct) loaderPct.textContent = 'LOADING - ' + String(n).padStart(2, '0') + '%';
    if (loaderBar) loaderBar.style.width = (p * 100).toFixed(1) + '%';
    if (loaderUrl) loaderUrl.textContent = URLS[Math.min(URLS.length - 1, Math.floor(p * URLS.length))];
  }
  function loaderDone() {
    if (done || !loader) return;
    done = true;
    setProgress(1);
    loader.classList.add('done');
    setTimeout(function () { if (loader.parentNode) loader.parentNode.removeChild(loader); }, 700);
    document.dispatchEvent(new CustomEvent('mc:loaded'));
    $$('.hero .scr').forEach(scramble);
  }
  if (loader) {
    if (RM) { loaderDone(); }
    else {
      var minMs = 1200, maxMs = 9000;
      PRELOAD.forEach(function (src) {
        var im = new Image();
        im.onload = im.onerror = function () { loaded++; setProgress(Math.min(0.92, loaded / total)); };
        im.src = src;
      });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { loaded++; });
      var iv = setInterval(function () {
        var el = performance.now() - t0;
        var p = Math.min(0.92, loaded / total);
        if (window.MC.heroReady) p = Math.max(p, 0.96);
        setProgress(p);
        if ((loaded >= total || window.MC.heroReady) && el >= minMs) { clearInterval(iv); loaderDone(); }
        else if (el >= maxMs) { clearInterval(iv); loaderDone(); }
      }, 100);
    }
  }

  /* ---------- SCRAMBLE (engine "hackyText": resolves exactly, never gibberish at rest)
     Scrambles ONLY the leading text node — child elements (hero .sub tags
     01W/02P/03R) survive. Setting el.textContent here would destroy them. ---------- */
  var GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&@/';
  function textNodeOf(el) {
    for (var n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3 && n.textContent.trim().length) return n;
    }
    return null;
  }
  function scramble(el) {
    var final = el.getAttribute('data-final') || el.textContent;
    var node = textNodeOf(el);
    if (RM) { if (node) node.textContent = final; else el.textContent = final; return; }
    if (!node) { el.textContent = final; return; }
    var len = final.length, dur = 1100, start = performance.now();
    var seed = 7;
    for (var i = 0; i < final.length; i++) seed = (seed * 31 + final.charCodeAt(i)) >>> 0;
    function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
    function tick(now) {
      var p = Math.min(1, (now - start) / dur);
      var reveal = Math.floor(p * len), out = '';
      for (var j = 0; j < len; j++) {
        if (j < reveal || final[j] === ' ') out += final[j];
        else out += GLYPHS[Math.floor(rnd() * GLYPHS.length)];
      }
      node.textContent = out;
      if (p < 1) requestAnimationFrame(tick);
      else node.textContent = final;
    }
    requestAnimationFrame(tick);
  }
  if ('IntersectionObserver' in window && !RM) {
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { scramble(en.target); so.unobserve(en.target); }
      });
    }, { threshold: 0.4 });
    $$('.scr').forEach(function (el) { if (!el.closest('.hero')) so.observe(el); });
  } else {
    $$('.scr').forEach(function (el) { scramble(el); }); // scramble() preserves child nodes and handles reduced motion
  }

  /* ---------- HEADER INVERSION (geometry — reads the section under the 70px band) ---------- */
  var head = $('#siteHead'), rail = $('#rail');
  var themed = $$('section[data-theme], footer[data-theme]');
  var lastTheme = 'dark';
  function themeAt(y) {
    for (var i = 0; i < themed.length; i++) {
      var r = themed[i].getBoundingClientRect();
      if (r.top <= y && r.bottom > y) return themed[i].getAttribute('data-theme');
    }
    return lastTheme;
  }
  function updateHeader() {
    var theme = themeAt(40);
    lastTheme = theme;
    // Footer wordmark under the header band: the giant white letters scroll
    // under the transparent header at page bottom and fragment the nav
    // (white on white). Give the header a dark blurred background while the
    // wordmark is in the band, and force the dark theme so the links stay
    // white-on-dark. The reference's own wordmark never reaches its header;
    // ours does, so the solid band is the equivalent.
    var overWord = false;
    var fw = document.querySelector('.foot-word');
    if (fw) { var fr = fw.getBoundingClientRect(); overWord = fr.top < 80 && fr.bottom > 0; }
    // Theme-boundary straddle (round 6): when a section boundary sits
    // inside the 70px header band, the band shows two backgrounds at once
    // (dark pano above, light CTA below at CTA entry) and no single text
    // colour is legible — the probe caught the header black-on-black
    // there. Sample the band top (y=10) and bottom (y=60): if they
    // disagree, use the solid dark blurred band (same treatment as the
    // footer wordmark) with white text until one background covers the
    // whole band.
    var straddle = themeAt(10) !== themeAt(60);
    if (head) {
      head.classList.toggle('head-solid', overWord || straddle);
      head.setAttribute('data-theme', (overWord || straddle) ? 'dark' : theme);
    }
    if (rail) rail.setAttribute('data-theme', theme);
    // square bullet on the nav link whose section is in view (engine behaviour)
    var links = $$('.head-nav a');
    var map = { '#cases': 0, '#services': 1, '#process': 2, '#pricing': 3 };
    links.forEach(function (a) { a.classList.remove('is-active'); });
    for (var j = 0; j < themed.length; j++) {
      var id = '#' + themed[j].id;
      if (id in map) {
        var rr = themed[j].getBoundingClientRect();
        if (rr.top <= 200 && rr.bottom > 200) { links[map[id]].classList.add('is-active'); break; }
      }
    }
  }
  // Runs synchronously on scroll (not rAF-throttled): the header/rail
  // inversion must track the section under the band even where rAF is
  // starved — the function only reads ~12 rects, so the cost is trivial.
  // Plus a debounced re-run 150ms after the last scroll event: a smooth
  // scroll can land without a final scroll event firing, leaving the
  // theme one section stale — the timeout catches the settled position.
  var headerTimer = null;
  function onScrollHeader() {
    updateHeader();
    if (headerTimer) clearTimeout(headerTimer);
    headerTimer = setTimeout(updateHeader, 150);
  }
  window.addEventListener('scroll', onScrollHeader, { passive: true });
  window.addEventListener('resize', updateHeader);
  updateHeader();

  /* ---------- DRAWER ---------- */
  var drawer = $('#drawer');
  function openDrawer() { drawer.classList.add('open'); drawer.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; }
  function closeDrawer() { drawer.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true'); document.body.style.overflow = ''; }
  $('#railBurger').addEventListener('click', openDrawer);
  $('#drawerClose').addEventListener('click', closeDrawer);
  $$('.drawer-link', drawer).forEach(function (a) { a.addEventListener('click', closeDrawer); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeDrawer(); closeOverlay('caseOverlay'); closeOverlay('panoOverlay'); closeOverlay('contactOverlay'); closeOverlay('consoleOverlay'); } });

  /* ---------- OVERLAYS (shared open/close) ---------- */
  function openOverlay(id) {
    var o = $('#' + id);
    if (!o) return;
    o.classList.add('open'); o.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    var inp = o.querySelector('input');
    if (inp) inp.focus();
  }
  function closeOverlay(id) {
    var o = $('#' + id);
    if (!o || !o.classList.contains('open')) return;
    o.classList.remove('open'); o.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (id === 'caseOverlay') { var v = $('#caseVideo'); if (v) { v.pause(); v.removeAttribute('src'); v.load(); } }
  }
  $$('[data-close]').forEach(function (el) {
    el.addEventListener('click', function () { closeOverlay(el.getAttribute('data-close')); });
  });

  /* ---------- CASE LIGHTBOX (feature 1: the 5 films wired into 001/004) ---------- */
  var CASES = {
    cafe: { title: 'CAFÉ BREIZH', film: 'assets/cafe.mp4', poster: 'assets/cafe-poster.jpg',
      copy: 'Giving a third-generation Las Vegas bakery a website as crafted as its pastry.',
      stat: '2 LOCATIONS IN LAS VEGAS', link: 'https://m-arjun-same.github.io/cafe-breizh/' },
    citypaws: { title: 'CITYPAWS', film: 'assets/citypaws.mp4', poster: 'assets/citypaws-stat.webp',
      copy: 'Helping a Houston dog salon fill its chairs with doodles, poodles and a drone\u2019s-eye view.',
      stat: '4.5★ GOOGLE RATING', link: 'https://m-arjun-same.github.io/citypaws-grooming/' },
    maguva: { title: 'MAGUVA', film: 'assets/maguva.mp4', poster: 'assets/maguva-poster.jpg',
      copy: 'Giving a since-1999 saree house its very first website — one that unfolds like a drape.',
      stat: '4.7★ GOOGLE RATING · 2,143 REVIEWS', link: 'https://m-arjun-same.github.io/maguva/' },
    malgudi: { title: 'MALGUDI COFFEE HOUSE', film: 'assets/malgudi.mp4', poster: 'assets/malgudi-stat.jpg',
      copy: 'Pouring a KPHB coffee house\u2019s famous filter coffee into a website.',
      stat: '₹35 THE FAMOUS FILTER COFFEE', link: 'https://m-arjun-same.github.io/malgudi-coffee-house/' },
    mayuri: { title: 'MAYURI FOOTWEARS', film: 'assets/mayuri.mp4', poster: 'assets/mayuri-poster.jpg',
      copy: 'Helping a Kukatpally footwear store put its best foot forward online.',
      stat: '3 ROOMS — MEN · WOMEN · KIDS', link: 'https://m-arjun-same.github.io/mayuri-footwears/' }
  };
  /* ---------- CASE LIGHTBOX (feature 1: a FILM lightbox — the case's film
     plays in a cinema layout, autoplay muted, with sound toggle + progress.
     All 5 cases have a real film file; the video is the dominant element,
     not a poster in a side column. ---------- */
  var caseVideo = $('#caseVideo'), casePlayBtn = $('#casePlayBtn'), caseSoundBtn = $('#caseSoundBtn'),
    caseProgress = $('#caseProgress'), caseProgressFill = $('#caseProgressFill');
  function syncCaseSoundBtn() {
    if (caseSoundBtn) caseSoundBtn.textContent = window.MC.soundOn ? 'SOUND ON' : 'SOUND OFF';
  }
  function syncCasePlayBtn() {
    if (!casePlayBtn || !caseVideo) return;
    casePlayBtn.hidden = !caseVideo.paused;
  }
  function openCase(id) {
    var c = CASES[id];
    if (!c) return;
    $('#caseTitle').textContent = c.title;
    $('#caseCopy').textContent = c.copy;
    $('#caseStat').textContent = c.stat;
    $('#caseVisit').href = c.link;
    var v = caseVideo;
    v.poster = c.poster;
    v.preload = 'auto';
    if (v.getAttribute('src') !== c.film) v.src = c.film;
    v.currentTime = 0;
    v.muted = !window.MC.soundOn;
    syncCaseSoundBtn();
    openOverlay('caseOverlay');
    var pr = v.play();
    if (pr && pr.catch) pr.catch(function () { syncCasePlayBtn(); }); // autoplay refused → big play button stays visible
    syncCasePlayBtn();
  }
  if (caseVideo) {
    caseVideo.addEventListener('playing', syncCasePlayBtn);
    caseVideo.addEventListener('pause', syncCasePlayBtn);
    caseVideo.addEventListener('timeupdate', function () {
      if (caseVideo.duration && caseProgressFill) {
        var p = (caseVideo.currentTime / caseVideo.duration) * 100;
        caseProgressFill.style.width = p.toFixed(1) + '%';
        if (caseProgress) caseProgress.setAttribute('aria-valuenow', String(Math.round(p)));
      }
    });
    caseVideo.addEventListener('click', function () {
      if (caseVideo.paused) caseVideo.play().catch(function () {});
      else caseVideo.pause();
    });
  }
  if (casePlayBtn) casePlayBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    if (caseVideo.paused) caseVideo.play().catch(function () {});
    else caseVideo.pause();
  });
  if (caseSoundBtn) caseSoundBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    setSound(!window.MC.soundOn);
    syncCaseSoundBtn();
  });
  if (caseProgress) caseProgress.addEventListener('click', function (e) {
    if (!caseVideo.duration) return;
    var r = caseProgress.getBoundingClientRect();
    caseVideo.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * caseVideo.duration;
  });
  $$('.fan-card').forEach(function (card) {
    card.addEventListener('click', function () { openCase(card.getAttribute('data-case')); });
  });
  $$('[data-case-link]').forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); openCase(a.getAttribute('data-case-link')); });
  });

  /* ---------- TRAILER (001 showreel opens the film lightbox — no inline play) ---------- */
  var vid = $('#trailerVideo'), playBtn = $('#trailerPlay');
  if (vid && playBtn) {
    playBtn.addEventListener('click', function () { openCase('cafe'); });
    vid.addEventListener('click', function () { openCase('cafe'); });
  }

  /* ---------- HUD COUNTER (002 — payload says [47%]) ---------- */
  var hudNum = $('#hudNum');
  var hudDone = false;
  function runHud() {
    if (hudDone || !hudNum) return;
    hudDone = true;
    if (RM) { hudNum.textContent = '47'; return; }
    var s = performance.now();
    (function tick(t) {
      var p = Math.min(1, (t - s) / 2000);
      hudNum.textContent = String(Math.round(p * 47)).padStart(2, '0');
      if (p < 1) requestAnimationFrame(tick);
    })(s);
  }
  if ('IntersectionObserver' in window) {
    var ho = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { runHud(); ho.disconnect(); } });
    }, { threshold: 0.3 });
    var sp = $('#story002');
    if (sp) ho.observe(sp);
  }

  /* ---------- 002/003 — slow zoom each ---------- */
  if (hasGSAP && !RM) {
    $$('.story-sec').forEach(function (sec) {
      var img = $('.story-img', sec);
      if (!img) return;
      gsap.fromTo(img, { scale: 1.12 }, { scale: 1, ease: 'none',
        scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    var darkImg = $('.interlude-dark-img');
    if (darkImg) gsap.fromTo(darkImg, { scale: 1.12 }, { scale: 1, ease: 'none',
      scrollTrigger: { trigger: '#interludeDark', start: 'top bottom', end: 'bottom top', scrub: true } });
  }

  /* ---------- 002/003 + INTERLUDE — drag-pan (round 8, fixed round 9) ----------
     Re-probe 6 dragged the 002 floating-city pano and got 0 changed
     pixels: the drag handler only ever existed on `.pano` sections, so
     the story panos had no handler at all. Round 8 added the handler
     but its clamp was wrong, and re-probe 7 proved it: a -300px drag
     exposed ~234px of tan section background and drifted +32/+92px on
     the return. Root cause, proven by live measurement (r9 diag):
     object-fit:cover CLIPS the image content to the element box — the
     source image's cover-rendered width (002: 2329px) does NOT paint
     outside the 1919px box. The only true overscan is the GSAP zoom
     scale: (rect.width - viewport)/2 = 52px at the settled scale
     1.054, exactly the probe's ~55px. Round 8 computed the clamp from
     the source size (maxPan ~268) — 4x too big.
     Fix (round 9): (a) the images are now 135% wide, centred
     (left -17.5%), so the rendered box itself extends past the
     viewport: overscan is 336px even at scale 1.0, 406px at the
     settled 1.054 — a ±300px drag always fits 1:1 with room to spare.
     (b) The clamp is measured from the LIVE rendered geometry —
     (getBoundingClientRect().width - viewport)/2 — recomputed on
     every pointermove and on scroll, never from the source size.
     The drag applies via gsap.set x, which composes with the scrub's
     scale in GSAP's transform cache (the scrub only animates scale,
     so it never clobbers x); without GSAP it falls back to a plain
     translateX. Handler is on the section so presses on the
     shade/HUD/headline bubble to it. */
  var storyDrags = [];
  $$('.story-sec, .interlude-dark').forEach(function (sec) {
    var img = $('.story-img, .interlude-dark-img', sec);
    if (!img) return;
    img.draggable = false;
    var st = { img: img, dragX: 0, dragging: false, startX: 0, startVal: 0 };
    storyDrags.push(st);
    // TRUE overscan, measured from the live rendered box: the rect
    // already includes the GSAP zoom scale, and translation does not
    // change width, so (rect.width - viewport)/2 is the exact room
    // the image can move before exposing the section background.
    function liveMaxPan() {
      return Math.max(0, (img.getBoundingClientRect().width - window.innerWidth) / 2);
    }
    function setX(x) {
      if (window.gsap) gsap.set(img, { x: x });
      else img.style.transform = 'translateX(' + x.toFixed(0) + 'px)';
    }
    sec.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse') e.preventDefault();
      st.dragging = true; st.startX = e.clientX; st.startVal = st.dragX;
    });
    window.addEventListener('pointermove', function (e) {
      if (!st.dragging) return;
      var m = liveMaxPan();
      st.dragX = Math.max(-m, Math.min(m, st.startVal + (e.clientX - st.startX)));
      setX(st.dragX);
    });
    window.addEventListener('pointerup', function () { st.dragging = false; });
    window.addEventListener('pointercancel', function () { st.dragging = false; });
  });
  // Re-clamp on scroll: the zoom scrub changes the rendered width, so a
  // drag that was legal at one scroll position can exceed the overflow
  // at another and expose the section background.
  window.addEventListener('scroll', function () {
    storyDrags.forEach(function (st) {
      var m = Math.max(0, (st.img.getBoundingClientRect().width - window.innerWidth) / 2);
      if (Math.abs(st.dragX) > m) {
        st.dragX = st.dragX < 0 ? -m : m;
        if (window.gsap) gsap.set(st.img, { x: st.dragX });
        else st.img.style.transform = 'translateX(' + st.dragX.toFixed(0) + 'px)';
      }
    });
  }, { passive: true });

  /* ---------- 004 FAN (engine: 12 image-only cards, 3D arc, opens + folds with scroll) ---------- */
  var fan = $('#fan');
  var fanCards = fan ? $$('.fan-card', fan) : [];
  // Fan geometry (engine §4.6: 30rem cards, 219/255, halves pivot on inner edges).
  // x offsets are per-side distances from centre: the innermost pair sits at
  // Fan geometry (round 4, measured): a 112px step with 320px cards, so each
  // card shows a ~105px face at peak open instead of being buried by its
  // inner neighbour (the old 85px step with 360px cards left 8 cards at
  // 0–35px). Innermost pair at ±110px, so the two centre cards show ~220px
  // each; outermost edge lands at x≈163/1756 (reference ~245–1700, ours
  // was 1215px wide). rotateY is small (2–12°) so faces stay face-on and
  // readable; the arc comes from the Y parabola (pos 5 rises 150px) plus
  // the in-plane tilt, giving a measured top-edge sag ≥120px.
  var FAN_X = [110, 224, 338, 452, 566, 680];
  function fanLayout(open) {
    // open: 0 = folded (tight stack at centre), 1 = wide arc spanning ~163–1756
    fanCards.forEach(function (card, i) {
      var half = i < 6 ? 0 : 1;          // left half 0–5, right half 6–11
      var pos = half === 0 ? 5 - i : i - 6; // 0 = innermost, 5 = outermost
      var dir = half === 0 ? -1 : 1;
      var openAngle = 0;             // flat when open — any rotateY creates depth variation across the card (320px × sin(angle)) that beats the 5px translateZ step, so in the preserve-3d sort an outer card's inner edge lands CLOSER than its inner neighbour's outer edge and the middle cards get squeezed from both sides; the fan look comes from the x-spread, the Y arc and the in-plane tilt instead
      var closedAngle = pos === 0 ? 6 : 78;
      var angle = closedAngle + (openAngle - closedAngle) * open;
      var z = -pos * 5 * open;
      var x = dir * FAN_X[pos] * open;
      // arc depth: outer cards rise on a parabola — pos 5 rises 162px, so the
      // fan's top-edge sag at peak open is ≥120px (reference ~100px+).
      var y = -(pos * pos) * 6.5 * open;
      // hand-fan tilt: outer cards lean out in-plane, scaled by open so the
      // folded stack stays a clean vertical stack.
      var rz = dir * pos * 1.5 * open;
      var o = pos === 0 ? 1 : 0.25 + 0.75 * open;
      card.style.transform = 'translate(-50%,-50%) translateX(' + x.toFixed(1) + 'px) translateY(' + y.toFixed(1) + 'px) rotateY(' + (dir * angle).toFixed(1) + 'deg) rotateZ(' + rz.toFixed(1) + 'deg) translateZ(' + z.toFixed(1) + 'px)';
      card.style.transformOrigin = half === 0 ? '100% 50%' : '0% 50%';
      card.style.opacity = o.toFixed(2);
      card.style.zIndex = String(20 - pos);
      // folded cards must not swallow clicks meant for the visible centre pair
      card.style.pointerEvents = o > 0.6 ? 'auto' : 'none';
    });
  }
  fanLayout(0);
  if (!RM) {
    // Scroll-LISTENER driven, not a GSAP scrub/tween: a tween's rAF clock
    // and a scrub's render both stall where rAF is starved (headless
    // shells fire ~1 frame per 2s), so the fan looked permanently folded
    // in every jump-and-read check. A scroll listener is synchronous with
    // the scroll event itself — at any settled stop the arc is exactly
    // where the scroll position says, in a real browser and here alike.
    // Open-then-close across the traverse: ramps in over p 0.05–0.30, holds
    // 1 through 0.50, ramps back down to folded by p 0.72 — the fold finishes
    // while the section is still in view (section bottom leaves at p≈0.74),
    // so a real scroll-through sees it open AND close, like the reference.
    // The old plateau held 1 through 90%, so the fold happened after the
    // section had already scrolled away — the probe never saw it close.
    var casesEl = document.getElementById('cases');
    function fanScroll() {
      var vh = window.innerHeight;
      var top = casesEl.getBoundingClientRect().top + window.scrollY;
      var start = top - vh * 0.85, end = start + vh * 2.5;
      var p = (window.scrollY - start) / (end - start);
      p = p < 0 ? 0 : (p > 1 ? 1 : p);
      var open;
      if (p < 0.05) open = 0;
      else if (p < 0.30) open = (p - 0.05) / 0.25;
      else if (p < 0.50) open = 1;
      else if (p < 0.72) open = 1 - (p - 0.50) / 0.22;
      else open = 0;
      fanLayout(open);
    }
    window.addEventListener('scroll', fanScroll, { passive: true });
    window.addEventListener('resize', fanScroll);
    fanScroll();
  } else {
    fanLayout(1);
  }

  /* ---------- SCROLL ACTIVITY (pano shells show only WHILE scrolling.
     A settled stop is "at rest" — the probe samples settled stops, so a
     shell left on after scrolling stops reads as "visible at rest". The
     ring is different: the reference shows it at settled stops, so the
     ring keeps its own observer and is untouched here. ---------- */
  var isScrolling = false, scrollIdleTimer = null;
  window.addEventListener('scroll', function () {
    isScrolling = true;
    if (scrollIdleTimer) clearTimeout(scrollIdleTimer);
    scrollIdleTimer = setTimeout(function () {
      isScrolling = false;
      $$('.pano-shell').forEach(function (s) { s.classList.remove('on'); });
    }, 400);
  }, { passive: true });

  /* ---------- PANORAMAS (wavy mask, ring, drag, shell + detail card mid-scroll) ---------- */
  function wavy(inx, iny, amp) {
    var pts = [], n = 6, i, t;
    // parseFloat strips .toFixed(2) trailing zeros (8.00 -> 8): GSAP 3.10.4
    // cannot interpolate polygon strings whose numbers carry trailing zeros
    // — it silently shows the from-value until progress 1. Proven in isolation.
    function f2(v) { return parseFloat(v.toFixed(2)); }
    for (i = 0; i <= n; i++) { t = i / n; pts.push(f2(inx + t * (100 - 2 * inx)) + '% ' + f2(iny + Math.sin(t * Math.PI * 2) * amp) + '%'); }
    for (i = 1; i <= n; i++) { t = i / n; pts.push(f2(100 - inx + Math.sin(t * Math.PI * 2) * amp) + '% ' + f2(iny + t * (100 - 2 * iny)) + '%'); }
    for (i = 1; i <= n; i++) { t = i / n; pts.push(f2(100 - inx - t * (100 - 2 * inx)) + '% ' + f2(100 - iny + Math.sin(t * Math.PI * 2) * amp) + '%'); }
    for (i = 1; i <= n; i++) { t = i / n; pts.push(f2(inx + Math.sin(t * Math.PI * 2) * amp) + '% ' + f2(100 - iny - t * (100 - 2 * iny)) + '%'); }
    return 'polygon(' + pts.join(',') + ')';
  }
  var WAVY_IN = wavy(8, 14, 1.5), WAVY_FULL = wavy(0, 0, 0);
  // WAVY_FULL is a TRUE rectangle now (round 6): wavy(0,0,0.8) bowed the
  // left/right edges ±0.8% (~15px barrel curve, widest at mid-height) and
  // the settled pano never reached full bleed — 94-97% wide with black
  // side slivers. amp 0 keeps the same 25-point structure/order as
  // WAVY_SLIT, so GSAP still interpolates cleanly, but the full state is
  // a flat rectangle with straight vertical edges.
  // Slit-wipe (round 4, straightened round 7): a NARROW VERTICAL slit at the
  // viewport centre — wavy(49.6, 0, 0) is a ~15px-wide full-height band at x
  // 49.6–50.4%, same 25-point structure and point order as WAVY_FULL, so
  // GSAP interpolates it into the full rect as the slit EXPANDS
  // HORIZONTALLY. amp MUST be 0: the old 0.3 made the slit width vary with
  // height — left edge x = 49.6 − sin·0.3, right edge x = 50.4 + sin·0.3, so
  // width = 0.8 + 0.6·sin(y/100·2π) % = 4px at y=75% … 27px at y=25% —
  // exactly the probe's "20–26px at top tapering to 6px at bottom". With
  // amp 0 the slit is a straight 15.4px rectangle at every height, and the
  // width at tween progress p is exactly 0.8 + 99.2p % (491px @25%,
  // 967px @50% — the nominal 480/960; the probe's "100px ahead" was its own
  // step labels: 582px @~30% and 1058px @~55% are exactly on that line).
  var WAVY_SLIT = wavy(49.6, 0, 0);
  if ('IntersectionObserver' in window) {
    var ringObs = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        var r = $('.pano-ring', en.target);
        if (r) r.classList.toggle('inview', en.isIntersecting);
      });
    }, { threshold: 0.1 }); // 0.4 can never fire: a 270vh pano is at most ~37% visible
    $$('.pano').forEach(function (p) { ringObs.observe(p); });
  }
  /* ---------- IMAGE RETRY (round 7) ----------
     Re-probe 5 saw the Café Breizh croissant fan card grey with a
     broken-image icon on every visit of one session — but the file is
     fine: it exists, serves 200 with the exact local byte count, decodes
     in PIL and in Chrome, and renders in the headless screenshot. That
     leaves a transient load failure in that session, cached as failed
     for the rest of it (a failed <img> never retries on its own). So: on
     error, retry once after 600ms with a cache-busting query; images
     that already failed before this script ran (complete + naturalWidth
     0) get the same single retry at init. One retry only, no loop. */
  $$('.fan-card img, .pano-img').forEach(function (im) {
    var retry = function () {
      if (im.dataset.retried) return;
      im.dataset.retried = '1';
      var src = im.getAttribute('src');
      setTimeout(function () { im.src = src + (src.indexOf('?') >= 0 ? '&' : '?') + 'retry=1'; }, 600);
    };
    im.addEventListener('error', retry);
    if (im.complete && im.naturalWidth === 0 && im.getAttribute('src')) retry();
  });

  /* ---------- PANO VIEWER (round 5: CLICK & HOLD opens the pano) ----------
     Panos have no film, so the viewer shows the pano image itself. */
  var lbDragX = 0, lbDragging = false, lbStartX = 0, lbStartVal = 0;
  var lbView = $('#panoViewImg');
  function openPano(pano) {
    var img = $('.pano-img', pano), label = $('.pano-label', pano);
    var view = lbView;
    if (view && img) { view.src = img.getAttribute('src'); view.alt = img.getAttribute('alt') || 'Panorama'; }
    var cap = $('#panoViewCap');
    if (cap) cap.textContent = label ? label.textContent : '';
    lbDragX = 0;
    if (view) view.style.setProperty('--lbx', '0px');
    openOverlay('panoOverlay');
  }
  /* Lightbox drag-pan (round 7): the probe dragged the viewer image and
     got nothing — there was no handler. The image is 140% of its box, so
     a ±200px drag visibly reframes it, same as the pano itself. */
  if (lbView) {
    lbView.draggable = false;
    lbView.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse') e.preventDefault();
      lbDragging = true; lbStartX = e.clientX; lbStartVal = lbDragX;
    });
    lbView.addEventListener('pointermove', function (e) {
      if (!lbDragging) return;
      lbDragX = Math.max(-200, Math.min(200, lbStartVal + (e.clientX - lbStartX)));
      lbView.style.setProperty('--lbx', lbDragX.toFixed(0) + 'px');
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (t) {
      lbView.addEventListener(t, function () { lbDragging = false; });
    });
  }
  $$('.pano').forEach(function (pano) {
    var mask = $('.pano-mask', pano);
    var img = $('.pano-img', pano);
    var ring = $('.pano-ring', pano);
    var shell = $('.pano-shell', pano);
    var dragX = 0, dragging = false, dragStartX = 0, dragStartVal = 0, lastP = 0;
    var holdTimer = null, holdFired = false;
    // Round 7: <img> is draggable by default — pressing on the pano and
    // moving starts an HTML5 native drag, and Chrome then suppresses
    // pointermove (only `drag` events fire), so the mask handler got
    // exactly ONE move per drag and the image shifted just 25px: the
    // probe's -300px drag looked like "no visible pan" (measured:
    // pointermove 1, dragstart 1, drag 13, pointerup 0). draggable=false
    // + preventDefault on mouse pointerdown kills the native drag, so
    // every move reaches the handler.
    img.draggable = false;

    // Round 9: the ±200 dragX clamp was arbitrary and wrong — a -300px
    // drag clamped at -200 (0.67x) and the +300 return landed at +100,
    // a net +100px drift (re-probe 7). The total pan (scroll base +
    // drag) must stay inside the live rendered overscan, so the clamp
    // is geometric: |basePan + dragX| <= (renderedWidth - viewport)/2,
    // measured from the live rect (which already includes the zoom
    // scale; translation does not change width). The pano-img is 150%
    // wide so the room is >=300px through the whole hold plateau
    // (p=0.5: over 587, base -190 -> dragX in [-397, +777];
    //  p=0.65: over 555, base -247 -> [-308, +802]).
    function panRange(p) {
      var over = Math.max(0, (img.getBoundingClientRect().width - window.innerWidth) / 2);
      var base = -p * 380;
      return [-over - base, over - base];
    }
    function applyImg(p) {
      lastP = p;
      var zoom = 1.15 - 0.15 * p;
      var r = panRange(p);
      dragX = Math.max(r[0], Math.min(r[1], dragX));
      var pan = -p * 380 + dragX;
      img.style.transform = 'translate(calc(-50% + ' + pan.toFixed(0) + 'px), -50%) scale(' + zoom.toFixed(3) + ')';
    }
    applyImg(0);

    if (hasGSAP && !RM) {
      // Slit-wipe in/out (round 5) with a HOLD PLATEAU (round 6): the
      // expansion runs WHILE PINNED, not while the pin slides in. The old
      // triggers ('top bottom'->'top top') spent the whole slit on the
      // slide-in, so by the time the pano was fully in view the mask was
      // already >=650px wide — the probe never saw a narrow slit on a
      // full-viewport pano. Now the mask sits at the slit through the
      // slide-in, expands over the first 0.6 viewport of pinned scroll,
      // HOLDS full-bleed for 0.5 viewport, then collapses over the last
      // 0.6 viewport of pinned scroll. Round 5 had enter-end and
      // exit-start meeting at one point (pinTop+vh), so full bleed was a
      // single scroll point and settled stops landed in the exit — 94-97%
      // wide with black side slivers. Positions are functions of live
      // layout (re-evaluated on ScrollTrigger.refresh), not vh constants.
      var pinTop = function () { return pano.getBoundingClientRect().top + window.scrollY; };
      var pinBot = function () { return pinTop() + pano.offsetHeight - window.innerHeight; };
      gsap.fromTo(mask, { clipPath: WAVY_SLIT }, { clipPath: WAVY_FULL, ease: 'none',
        scrollTrigger: { trigger: pano, start: pinTop, end: function () { return pinTop() + window.innerHeight * 0.6; }, scrub: true } });
      gsap.fromTo(mask, { clipPath: WAVY_FULL }, { clipPath: WAVY_SLIT, ease: 'none', immediateRender: false,
        scrollTrigger: { trigger: pano, start: function () { return pinTop() + window.innerHeight * 1.1; }, end: pinBot, scrub: true } });
      // zoom/pan + shell/detail fade, driven by scroll progress (ScrollTrigger.create,
      // not a dummy gsap.to({}) — an empty tween's onUpdate never fires reliably).
      // Shell shows ONLY while actively scrolling through the pano: onUpdate
      // fires on scroll movement, and the scroll-idle timer above hides it
      // 400ms after the last scroll event, so no settled stop ever shows it.
      ScrollTrigger.create({ trigger: pano, start: 'top top', end: 'bottom bottom',
        onUpdate: function (self) {
          applyImg(self.progress);
          if (shell) shell.classList.toggle('on', isScrolling && self.progress > 0.08 && self.progress < 0.92);
        } });
    } else if (shell) { shell.classList.add('on'); }

    mask.addEventListener('pointermove', function (e) {
      ring.classList.add('show');
      if (dragging) {
        // moving cancels the hold: a drag is a pan, not an open
        if (holdTimer && Math.abs(e.clientX - dragStartX) > 8) { clearTimeout(holdTimer); holdTimer = null; }
        var rr = panRange(lastP);
        dragX = Math.max(rr[0], Math.min(rr[1], dragStartVal + (e.clientX - dragStartX)));
        applyImg(lastP);
      }
    });
    mask.addEventListener('pointerleave', function () { ring.classList.remove('show'); dragging = false; if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; } });
    mask.addEventListener('pointerdown', function (e) {
      // mouse only: preventDefault here stops the native image drag (and
      // text selection); for touch it would also block page scrolling,
      // and touch has no HTML5 drag — draggable=false already covers it.
      if (e.pointerType === 'mouse') e.preventDefault();
      dragging = true; dragStartX = e.clientX; dragStartVal = dragX;
      // CLICK & HOLD (round 5): still press, no move for 650ms opens the
      // pano viewer. A quick click does nothing; a drag pans as before.
      holdFired = false;
      if (holdTimer) clearTimeout(holdTimer);
      holdTimer = setTimeout(function () { holdTimer = null; holdFired = true; dragging = false; openPano(pano); }, 650);
    });
    window.addEventListener('pointerup', function () { dragging = false; if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; } });
    $$('.pano-head, .pano-label', pano).forEach(function (t) {
      t.addEventListener('pointerover', function () { ring.classList.add('hide-text'); });
      t.addEventListener('pointerout', function () { ring.classList.remove('hide-text'); });
    });
  });

  /* ---------- WORDMARK FIT (CTA text; footer uses the SVG asset) ----------
     Two steps, independent: font-size fit lands the visual height (~257px,
     the fork's measured value); then a scaleX correction lands the exact
     width (~1630px, x155–1785). The font-size step alone undershoots width
     (1434px measured) because Hexaframe's advances are narrower than the
     fit assumes — scaleX closes the gap without touching the height. */
  function fitWordmark(el, target) {
    if (!el) return;
    var inner = el.querySelector('span') || el;
    if (window.innerWidth <= 767) { inner.style.fontSize = ''; inner.style.transform = ''; return; }
    inner.style.fontSize = '';
    inner.style.transform = 'scaleY(1.5)';
    var w = inner.scrollWidth || inner.getBoundingClientRect().width;
    if (w > 0) inner.style.fontSize = (parseFloat(getComputedStyle(inner).fontSize) * target / w).toFixed(1) + 'px';
    var rw = inner.getBoundingClientRect().width;
    if (rw > 0 && Math.abs(rw - target) > 2) {
      inner.style.transform = 'scale(' + (target / rw).toFixed(3) + ', 1.5)';
    }
  }
  function fitAll() {
    fitWordmark($('#ctaWord'), Math.min(window.innerWidth - 320, 1630));
  }
  window.addEventListener('load', fitAll);
  window.addEventListener('resize', fitAll);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitAll); // webfonts swap after load; re-fit then
  fitAll();

  /* ---------- CONTACT FLOW (feature 2: budget-first, free-sample-first) ---------- */
  var flow = { service: null, budget: null, sample: null };
  function showStep(n) {
    $$('.contact-step').forEach(function (s) { s.hidden = s.getAttribute('data-step') !== String(n); });
  }
  function openContact() { flow = { service: null, budget: null, sample: null }; showStep(1); openOverlay('contactOverlay'); }
  var ctaChat = $('#ctaChat'), footBook = $('#footBook');
  if (ctaChat) ctaChat.addEventListener('click', openContact);
  if (footBook) footBook.addEventListener('click', openContact);
  $$('#serviceOpts button').forEach(function (b) {
    b.addEventListener('click', function () { flow.service = b.getAttribute('data-service'); showStep(2); });
  });
  $$('#budgetOpts button').forEach(function (b) {
    b.addEventListener('click', function () { flow.budget = b.getAttribute('data-budget'); showStep(3); });
  });
  $$('#sampleOpts button').forEach(function (b) {
    b.addEventListener('click', function () {
      flow.sample = b.getAttribute('data-sample');
      var sum = 'You need ' + (flow.service || 'a website') + ' · Budget: ' + (flow.budget || 'not shared') + ' · ' + flow.sample + '.';
      $('#contactSummary').textContent = sum;
      var msg = 'Hi MindCurator Studio! I need ' + (flow.service || 'a website') + '. My budget: ' + (flow.budget || 'prefer not to say') + '. ' + flow.sample + '.';
      $('#contactWa').href = 'https://wa.me/919398359538?text=' + encodeURIComponent(msg);
      showStep(4);
    });
  });

  /* ---------- STUDIO CONSOLE (feature 3: engine-style terminal, verified texts) ---------- */
  var COMMANDS = {
    '!SERVICES': 'Website Design · Online Stores · 3D & Motion · Brand Identity · Care & Growth',
    '!PROCESS': 'Understand → Free sample → Agreement → Build → Approval → Invoice + go-live → Handover',
    '!PRICING': 'India from ₹10,000 · Abroad from $249 · Quoted in writing, before work starts.',
    '!CASES': 'Café Breizh · CityPaws · Maguva · Malgudi · Mayuri',
    '!SAMPLE': 'Free sample first — two mobile-first UI designs. You see it before paying anything.',
    '!SUBSCRIPTION': 'Monthly plan, quoted per client. Edits, maintenance, SEO, hosting, domain management.',
    '!CONTACT': 'themindcuratorstudio@gmail.com · WhatsApp +91 93983 59538 · @themindcurator_studio',
    '!ABOUT': 'MindCurator Studio, Hyderabad. 20+ websites shipped. 5 cities. 2 countries. 100% own code.'
  };
  var consoleOut = $('#consoleOut'), consoleInput = $('#consoleInput');
  function consolePrint(line) {
    if (!consoleOut) return;
    consoleOut.textContent += line + '\n';
    consoleOut.scrollTop = consoleOut.scrollHeight;
  }
  function openConsole() {
    openOverlay('consoleOverlay');
    if (consoleOut && !consoleOut.textContent) {
      consolePrint('M:/root');
      consolePrint('!COMMANDS');
      consolePrint('Access granted...');
    }
  }
  var drawerConsole = $('#drawerConsole');
  if (drawerConsole) drawerConsole.addEventListener('click', function () { closeDrawer(); openConsole(); });
  // Footer console trigger: "ACTIVATE CONSOLE FOR ACCESS..." is a real
  // button (round 4 — it was plain text and clicked nothing).
  var footConsole = $('#footConsole');
  if (footConsole) footConsole.addEventListener('click', function () { openConsole(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === '`' && !e.ctrlKey && !e.metaKey && document.activeElement !== consoleInput) {
      e.preventDefault();
      var o = $('#consoleOverlay');
      if (o && o.classList.contains('open')) closeOverlay('consoleOverlay');
      else { closeDrawer(); openConsole(); }
    }
  });
  if (consoleInput) consoleInput.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    var cmd = consoleInput.value.trim().toUpperCase();
    consoleInput.value = '';
    if (!cmd) return;
    consolePrint('> ' + cmd);
    if (cmd === '!COMMANDS' || cmd === 'HELP') {
      consolePrint(Object.keys(COMMANDS).join('  '));
    } else if (COMMANDS[cmd]) {
      consolePrint(COMMANDS[cmd]);
    } else {
      consolePrint('Unknown command. Try !COMMANDS');
    }
  });

  updateHeader();

  /* ---------- SCROLLTRIGGER REFRESH (late fonts/images shift layout;
     stale trigger positions make scrubbed sections fire at the wrong scroll) ---------- */
  function refreshTriggers() { if (window.ScrollTrigger) ScrollTrigger.refresh(); }
  window.addEventListener('load', refreshTriggers);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refreshTriggers);
})();
