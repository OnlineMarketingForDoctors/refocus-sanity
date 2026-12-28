// @ts-nocheck
/*
 * The static site's page scripts (main.js, pages.js, about-us/about.js), ported unchanged so the
 * same markup behaves the same way: hero and qEEG videos, EEG trace, generic carousels, review
 * "read more", parallax, the focus lens, the approach steps, prices tabs/sub-nav/countdown, blog
 * filter, at-home product views, contact lightbox, mailto forms, About read-more, team filter and
 * profile dialog. React already handles the header, FAQ accordions, review carousel and steps
 * (marked data-managed), so those parts are left out.
 */
export function initLegacy() {
  'use strict';
  var cleanups = [];
  // Every listener the ported scripts attach while initialising gets this signal, so cleanup removes
  // them all (React runs effects twice in development, and again on each client-side navigation).
  var controller = new AbortController();
  var nativeAdd = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function (type, fn, opts) {
    var o = typeof opts === 'object' && opts ? Object.assign({}, opts) : { capture: !!opts };
    if (!o.signal) o.signal = controller.signal;
    return nativeAdd.call(this, type, fn, o);
  };
  cleanups.push(function () { controller.abort(); });
  function on(target, type, fn, opts) { target.addEventListener(type, fn, opts); cleanups.push(function () { target.removeEventListener(type, fn, opts); }); }
  function observe(io, el) { io.observe(el); cleanups.push(function () { io.disconnect(); }); return io; }
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  try {
  /* ---------- Hero video: plays muted unless the visitor prefers reduced motion ---------- */
  var heroVideo = document.querySelector('.hero-video');
  if (heroVideo && !reduceMotion) {
    var attempt = heroVideo.play();
    if (attempt && attempt.catch) attempt.catch(function () {});
  }
  } catch (err) { console.error('[legacy]', err); }

  try {
  /* ---------- qEEG-style videos: play muted while in view (every .qeeg-video, buttons in its own frame) ---------- */
  document.querySelectorAll<HTMLVideoElement>('.qeeg-video').forEach(function (qVideo) {
    var frame = qVideo.parentElement as HTMLElement;
    var qPlay = frame.querySelector('[data-vid-play]') as HTMLElement | null;
    var qSound = frame.querySelector('[data-vid-sound]') as HTMLElement | null;
    var userPaused = false;
    if (qPlay) {
      var btn = qPlay;
      qVideo.addEventListener('play', function () { btn.classList.add('is-playing'); btn.setAttribute('aria-label', 'Pause video'); });
      qVideo.addEventListener('pause', function () { btn.classList.remove('is-playing'); btn.setAttribute('aria-label', 'Play video'); });
      btn.addEventListener('click', function () {
        userPaused = !qVideo.paused;
        if (qVideo.paused) qVideo.play(); else qVideo.pause();
      });
    }
    if (qSound) {
      var snd = qSound;
      snd.addEventListener('click', function () {
        qVideo.muted = !qVideo.muted;
        snd.classList.toggle('is-on', !qVideo.muted);
        snd.setAttribute('aria-pressed', String(!qVideo.muted));
        snd.setAttribute('aria-label', qVideo.muted ? 'Turn sound on' : 'Turn sound off');
        if (!qVideo.muted && qVideo.paused) { userPaused = false; qVideo.play(); }
      });
    }
    if (!reduceMotion && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting && !userPaused) {
            var attempt = qVideo.play();
            if (attempt && attempt.catch) attempt.catch(function () {});
          } else if (!e.isIntersecting) {
            qVideo.pause();
          }
        });
      }, { threshold: 0.4 }).observe(qVideo);
    }
  });
  } catch (err) { console.error('[legacy]', err); }

  try {
  /* ---------- EEG traces ---------- */
  function eegPath(width, height, points, seed, spikes) {
    var rnd = function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    var mid = height / 2, d = 'M0,' + mid.toFixed(1);
    for (var i = 1; i <= points; i++) {
      var x = (i / points) * width;
      var amp = (Math.sin(i * 0.35) * 0.5 + 0.6) * (height * 0.22);
      if (spikes && rnd() > 0.93) amp = height * 0.46;
      var y = mid + (i % 2 ? -1 : 1) * amp * (0.4 + rnd() * 0.6);
      d += ' L' + x.toFixed(1) + ',' + y.toFixed(1);
    }
    return d;
  }
  var miniEeg = document.getElementById('eeg-mini');
  if (miniEeg) miniEeg.setAttribute('d', eegPath(400, 46, 90, 3, true));
  } catch (err) { console.error('[legacy]', err); }

  try {
  /* ---------- Carousels ---------- */
  document.querySelectorAll('[data-carousel]:not([data-managed])').forEach(function (root) {
    var track = root.querySelector('.carousel-track');
    var items = Array.prototype.slice.call(track.children);
    var dotsWrap = root.querySelector('[data-dots]');
    var delay = parseInt(root.getAttribute('data-autoplay'), 10) || 0;
    var timer = null, paused = false;

    function step() { return items.length > 1 ? items[1].offsetLeft - items[0].offsetLeft : track.clientWidth; }
    function index() { return Math.round(track.scrollLeft / step()); }
    function maxIndex() { return Math.max(0, Math.round((track.scrollWidth - track.clientWidth) / step())); }
    function go(i) {
      var max = maxIndex();
      if (i > max) i = 0;
      if (i < 0) i = max;
      track.scrollTo({ left: i * step(), behavior: reduceMotion ? 'auto' : 'smooth' });
    }

    var dots = [];
    function buildDots() {
      if (!dotsWrap) return;
      dotsWrap.innerHTML = '';
      dots = [];
      for (var i = 0; i <= maxIndex(); i++) {
        var b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', 'Go to slide ' + (i + 1));
        b.addEventListener('click', go.bind(null, i));
        dotsWrap.appendChild(b);
        dots.push(b);
      }
      syncDots();
    }
    function syncDots() {
      var cur = index();
      dots.forEach(function (d, i) { d.setAttribute('aria-current', i === cur ? 'true' : 'false'); });
    }

    root.querySelector('[data-prev]').addEventListener('click', function () { go(index() - 1); });
    root.querySelector('[data-next]').addEventListener('click', function () { go(index() + 1); });
    var raf;
    track.addEventListener('scroll', function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(syncDots); }, { passive: true });
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(index() + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(index() - 1); }
    });

    function start() { if (delay && !reduceMotion && !timer) timer = setInterval(function () { if (!paused) go(index() + 1); }, delay); }
    ['mouseenter', 'focusin', 'touchstart'].forEach(function (ev) { root.addEventListener(ev, function () { paused = true; }, { passive: true }); });
    ['mouseleave', 'focusout'].forEach(function (ev) { root.addEventListener(ev, function () { paused = false; }); });

    buildDots();
    on(window, 'resize', buildDots);
    if (delay && 'IntersectionObserver' in window) {
      observe(new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (e.isIntersecting) start(); else { clearInterval(timer); timer = null; } });
      }), root);
    }
    cleanups.push(function () { clearInterval(timer); });
  });
  } catch (err) { console.error('[legacy]', err); }

  try {
  /* ---------- Review "read more" ---------- */
  function checkClamps() {
    document.querySelectorAll('.review-card:not([data-managed] .review-card)').forEach(function (card) {
      var text = card.querySelector('.review-text');
      var btn = card.querySelector('.read-more');
      if (card.classList.contains('is-expanded')) return;
      btn.hidden = text.scrollHeight <= text.clientHeight + 2;
    });
  }
  document.querySelectorAll('.review-card .read-more:not([data-managed] .read-more)').forEach(function (btn) {
    btn.setAttribute('aria-expanded', 'false');
    btn.addEventListener('click', function () {
      var card = btn.closest('.review-card');
      var open = card.classList.toggle('is-expanded');
      btn.textContent = open ? 'Read less' : 'Read more';
      btn.setAttribute('aria-expanded', String(open));
    });
  });
  checkClamps();
  on(window, 'resize', checkClamps);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(checkClamps);


  var pars = Array.prototype.slice.call(document.querySelectorAll('[data-parallax]'));
  if (pars.length && !reduceMotion) {
    var parTick = function () {
      pars.forEach(function (el) {
        var r = el.parentElement.getBoundingClientRect();
        if (r.bottom > 0 && r.top < window.innerHeight) {
          var p = (r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight;
          el.style.transform = 'translate3d(0,' + (p * -6).toFixed(2) + '%,0)';
        }
      });
    };
    on(window, 'scroll', function () { requestAnimationFrame(parTick); }, { passive: true });
    parTick();
  }
  } catch (err) { console.error('[legacy]', err); }

  try {
  /* ---------- 8 billion: focus lens follows the pointer, drifts on its own otherwise ---------- */
  var lens = document.querySelector('[data-lens]');
  if (lens) {
    var cur = { x: 62, y: 46 }, target = { x: 62, y: 46 };
    var pointerActive = false, lensVisible = false, t0 = performance.now(), lensRaf = null;
    var setLens = function () {
      lens.style.setProperty('--x', cur.x.toFixed(2) + '%');
      lens.style.setProperty('--y', cur.y.toFixed(2) + '%');
    };
    var lensLoop = function (now) {
      if (!pointerActive) {
        var t = (now - t0) / 1000;
        target.x = 58 + Math.sin(t * 0.23) * 26;
        target.y = 42 + Math.sin(t * 0.37 + 1.2) * 16;
      }
      cur.x += (target.x - cur.x) * 0.08;
      cur.y += (target.y - cur.y) * 0.08;
      setLens();
      lensRaf = lensVisible ? requestAnimationFrame(lensLoop) : null;
    };
    lens.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      var r = lens.getBoundingClientRect();
      pointerActive = true;
      target.x = ((e.clientX - r.left) / r.width) * 100;
      target.y = ((e.clientY - r.top) / r.height) * 100;
      if (reduceMotion) { cur.x = target.x; cur.y = target.y; setLens(); }
    });
    lens.addEventListener('pointerleave', function () { pointerActive = false; t0 = performance.now() - 4000; });
    if (!reduceMotion && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        lensVisible = entries[0].isIntersecting;
        if (lensVisible && !lensRaf) lensRaf = requestAnimationFrame(lensLoop);
      }).observe(lens);
    }
  }
  } catch (err) { console.error('[legacy]', err); }

  try {
  /* ---------- Approach: the step in the middle of the screen drives the image ---------- */
  var ap = document.querySelector('[data-approach]');
  if (ap && 'IntersectionObserver' in window) {
    var apSteps = Array.prototype.slice.call(ap.querySelectorAll('[data-ap-step]'));
    var apImgs = ap.querySelectorAll('[data-ap-img]');
    var apBar = ap.querySelector('[data-ap-bar]');
    var apSet = function (i) {
      apSteps.forEach(function (s, j) { s.classList.toggle('is-active', i === j); });
      apImgs.forEach(function (img) { img.classList.toggle('is-active', img.getAttribute('data-ap-img') === String(i)); });
      if (apBar) apBar.style.width = ((i + 1) / apSteps.length * 100) + '%';
    };
    var apIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) apSet(apSteps.indexOf(e.target)); });
    }, { rootMargin: '-45% 0px -45% 0px' });
    apSteps.forEach(function (s) { apIo.observe(s); });
  }
  } catch (err) { console.error('[legacy]', err); }

  try {
  /* ---------- Prices: audience tabs ---------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.pr-tab'));
  function selectTab(i, focus) {
    tabs.forEach(function (t, j) {
      var on = i === j;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tabs[i].focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { selectTab(i); });
    t.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') selectTab((i + 1) % tabs.length, true);
      if (e.key === 'ArrowLeft') selectTab((i - 1 + tabs.length) % tabs.length, true);
    });
  });
  } catch (err) { console.error('[legacy]', err); }

  try {
  /* ---------- Prices: category sub-nav follows the section in view ---------- */
  var subLinks = Array.prototype.slice.call(document.querySelectorAll('.pr-subnav a'));
  if (subLinks.length && 'IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        subLinks.forEach(function (a) { a.classList.toggle('is-active', a.getAttribute('href') === '#' + e.target.id); });
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    subLinks.forEach(function (a) { var s = document.querySelector(a.getAttribute('href')); if (s) spy.observe(s); });
  }
  } catch (err) { console.error('[legacy]', err); }

  try {
  /* ---------- Prices: offer countdown ---------- */
  var cd = document.querySelector('[data-countdown]');
  if (cd) {
    var end = new Date(cd.getAttribute('data-countdown')).getTime();
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var tick = function () {
      var m = Math.floor(Math.max(0, end - Date.now()) / 60000);
      cd.querySelector('[data-d]').textContent = pad(Math.floor(m / 1440));
      cd.querySelector('[data-h]').textContent = pad(Math.floor((m % 1440) / 60));
      cd.querySelector('[data-m]').textContent = pad(m % 60);
    };
    tick();
    var cdTimer = setInterval(tick, 30000);
    cleanups.push(function () { clearInterval(cdTimer); });
  }
  } catch (err) { console.error('[legacy]', err); }

  try {
  /* ---------- Filter chips (neuro blog) ---------- */
  var grid = document.querySelector('[data-blog-grid]');
  if (grid) {
    var chips = Array.prototype.slice.call(document.querySelectorAll('.bl-filter button'));
    var cards = Array.prototype.slice.call(grid.children);
    var empty = document.querySelector('.bl-empty');
    var apply = function (cat) {
      var shown = 0;
      chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c.getAttribute('data-filter') === cat)); });
      cards.forEach(function (c) { var on = cat === 'All' || c.getAttribute('data-cat') === cat; c.hidden = !on; if (on) shown++; });
      if (empty) empty.hidden = shown > 0;
    };
    document.querySelectorAll('[data-filter]').forEach(function (b) {
      b.addEventListener('click', function () { apply(b.getAttribute('data-filter')); });
    });
    var topic = new URLSearchParams(location.search).get('topic');
    if (topic && chips.some(function (c) { return c.getAttribute('data-filter') === topic; })) {
      apply(topic);
      var list = document.querySelector('.bl-list');
      if (list) setTimeout(function () { list.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' }); }, 300);
    }
  }
  } catch (err) { console.error('[legacy]', err); }

  try {
  /* ---------- At-home: front / inside product views ---------- */
  document.querySelectorAll('.ah-prod').forEach(function (prod) {
    var imgs = prod.querySelectorAll('[data-views] img');
    var btns = prod.querySelectorAll('[data-view]');
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        var i = +b.getAttribute('data-view');
        btns.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
        imgs.forEach(function (img, j) { img.classList.toggle('is-active', i === j); });
      });
    });
  });
  } catch (err) { console.error('[legacy]', err); }

  try {
  /* ---------- Contact: clinic photo lightbox ---------- */
  var lb = document.querySelector('.ct-lightbox');
  if (lb && typeof lb.showModal === 'function') {
    var lbImg = lb.querySelector('img');
    var lbCap = lb.querySelector('p');
    var opener = null;
    document.querySelectorAll('.ct-shot').forEach(function (shot) {
      shot.addEventListener('click', function () {
        opener = shot;
        var img = shot.querySelector('img');
        // The photo comes from Sanity: open the largest file in the thumbnail's srcset (the static
        // site's data-full paths do not exist here).
        var largest = (img.getAttribute('srcset') || '').split(',').map(function (c) {
          var parts = c.trim().split(/\s+/);
          return { url: parts[0], w: parseInt(parts[1], 10) || 0 };
        }).sort(function (x, y) { return y.w - x.w; })[0];
        lbImg.src = (largest && largest.url) || img.currentSrc || img.src;
        lbImg.alt = img.alt;
        lbCap.textContent = img.alt;
        lb.showModal();
      });
    });
    lb.querySelector('.ct-lb-close').addEventListener('click', function () { lb.close(); });
    lb.addEventListener('click', function (e) { if (e.target === lb) lb.close(); });
    lb.addEventListener('close', function () { if (opener) opener.focus(); });
  }
  } catch (err) { console.error('[legacy]', err); }

  try {
  /* ---------- Forms: validate, then open the visitor's email app with the message filled in ---------- */
  var messages = { name: 'Enter your name.', first: 'Enter your first name.', last: 'Enter your last name.', email: 'Enter an email address like name@example.com.', phone: 'Enter a phone number we can reach you on.', source: 'Choose how you heard about us.', message: 'Tell us a little about your question.' };
  document.querySelectorAll('form[data-mailto]').forEach(function (form) {
    var status = form.querySelector('.pg-form-status');
    function validate(el) {
      var ok = el.checkValidity();
      var field = el.closest('.field');
      if (field) {
        field.classList.toggle('has-error', !ok);
        var err = field.querySelector('.err');
        if (err) err.textContent = ok ? '' : messages[el.name] || 'Check this field.';
      }
      el.setAttribute('aria-invalid', String(!ok));
      return ok;
    }
    form.querySelectorAll('[required]').forEach(function (el) {
      el.addEventListener('blur', function () { if (el.value) validate(el); });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = null;
      form.querySelectorAll('[required]').forEach(function (el) { if (!validate(el) && !bad) bad = el; });
      if (bad) {
        if (!bad.closest('.field') && status) {
          status.className = 'pg-form-status is-error';
          status.textContent = messages[bad.name] || 'Check this field.';
          status.hidden = false;
        }
        bad.focus();
        return;
      }
      var lines = [];
      Array.prototype.forEach.call(form.elements, function (el) {
        if (!el.name || !el.value) return;
        var label = form.querySelector('label[for="' + el.id + '"]');
        lines.push((label ? label.textContent.replace(/\(optional\)/, '').trim() : el.name) + ': ' + el.value);
      });
      var href = 'mailto:' + form.getAttribute('data-mailto') +
        '?subject=' + encodeURIComponent(form.getAttribute('data-subject') || 'Website enquiry') +
        '&body=' + encodeURIComponent(lines.join('\n\n'));
      window.location.href = href;
      if (status) {
        status.className = 'pg-form-status';
        status.innerHTML = 'Your email app should open with your message ready to send. If it doesn’t, email <a href="mailto:hello@refocushub.co.uk">hello@refocushub.co.uk</a> or call <a href="tel:+441614707093">0161 470 7093</a>.';
        status.hidden = false;
      }
    });
  });
  } catch (err) { console.error('[legacy]', err); }

  try {
  /* ---------- Read more toggles (founder profile and message) ---------- */
  document.querySelectorAll('.ab-more-btn').forEach(function (btn) {
    var panel = document.getElementById(btn.getAttribute('aria-controls'));
    var label = btn.querySelector('span');
    var closedText = label.textContent;
    btn.addEventListener('click', function () {
      var open = !panel.classList.contains('is-open');
      panel.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
      label.textContent = open ? 'Show less' : closedText;
    });
  });
  } catch (err) { console.error('[legacy]', err); }

  try {
  /* ---------- Team filter ---------- */
  var filters = document.querySelectorAll('.ab-filter button');
  var people = document.querySelectorAll('.ab-person');
  filters.forEach(function (f) {
    f.addEventListener('click', function () {
      var group = f.getAttribute('data-filter');
      filters.forEach(function (o) { o.setAttribute('aria-pressed', String(o === f)); });
      people.forEach(function (p) { p.hidden = group !== 'all' && p.getAttribute('data-group') !== group; });
    });
  });
  } catch (err) { console.error('[legacy]', err); }

  try {
  /* ---------- Profile dialog ---------- */
  var dlg = document.querySelector('.ab-dialog');
  if (dlg && typeof dlg.showModal === 'function') {
  var dImg = dlg.querySelector('.ab-dialog-head img');
  var dName = dlg.querySelector('#dlg-name');
  var dRole = dlg.querySelector('.ab-dialog-head .role');
  var dCreds = dlg.querySelector('.ab-dialog-head .creds');
  var dBody = dlg.querySelector('.ab-dialog-body');
  var opener = null;

  document.querySelectorAll('.ab-person-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var card = btn.closest('.ab-person');
      opener = btn;
      dImg.src = card.querySelector('.photo img').getAttribute('src');
      dImg.alt = card.querySelector('.photo img').getAttribute('alt') || card.querySelector('h3').textContent;
      dName.textContent = card.querySelector('h3').textContent;
      dRole.textContent = card.querySelector('.role').textContent;
      dCreds.textContent = card.querySelector('.creds').textContent;
      dBody.innerHTML = card.querySelector('.ab-bio').innerHTML;
      dlg.showModal();
      dlg.querySelector('.ab-dialog-inner').scrollTop = 0;
      dlg.scrollTop = 0;
    });
  });
  dlg.querySelector('.ab-dialog-close').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', function () { if (opener) opener.focus(); });
  }
  } catch (err) { console.error('[legacy]', err); }
  try {
  /* ---------- Blog article: reading progress, contents tracking, copy link ---------- */

  var body = document.querySelector('.ar-body');
  if (body) {
  var bar = document.querySelector('.ar-progress span');
  var ticking = false;
  function update() {
    var r = body.getBoundingClientRect();
    var total = r.height - window.innerHeight * 0.6;
    var p = Math.min(1, Math.max(0, -r.top / (total > 0 ? total : 1)));
    if (bar) bar.style.transform = 'scaleX(' + p + ')';
    ticking = false;
  }
  on(window, 'scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  update();

  var links = Array.prototype.slice.call(document.querySelectorAll('.ar-toc a'));
  if (links.length && 'IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { a.classList.toggle('is-active', a.getAttribute('href') === '#' + e.target.id); });
      });
    }, { rootMargin: '-20% 0px -70% 0px' });
    links.forEach(function (a) { var h = document.getElementById(a.getAttribute('href').slice(1)); if (h) spy.observe(h); });
  }
  var toc = document.querySelector('.ar-toc details');
  if (toc && window.matchMedia('(max-width: 1000px)').matches) toc.open = false;

  document.querySelectorAll('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var tip = btn.querySelector('.ar-copied');
      var done = function () { if (tip) { tip.textContent = 'Link copied'; tip.classList.add('is-on'); setTimeout(function () { tip.classList.remove('is-on'); }, 1800); } };
      if (navigator.clipboard) navigator.clipboard.writeText(btn.getAttribute('data-copy')).then(done, done); else done();
    });
  });
  }
  } catch (err) { console.error('[legacy]', err); }

  EventTarget.prototype.addEventListener = nativeAdd;
  return function () { cleanups.forEach(function (f) { f(); }); };
}
