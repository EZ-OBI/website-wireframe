/* Okohia Progressive Union – small site helpers */
(function () {
  var body = document.body;
  body.classList.add('js');

  /* ---------- Home page: logo eases into the taskbar ---------- */
  var heroImg = document.querySelector('.home .hero img');
  var barImg = document.querySelector('.home .brand img');
  var brand = barImg ? barImg.closest('.brand') : null;
  var TRIGGER = 60;          /* px scrolled before the logo moves */
  var DURATION = 700;        /* ms */
  var reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var flyer = null;                    /* the travelling copy of the logo */
  var cur = null;                      /* where it is drawn right now */
  var raf = 0, timer = 0, run = 0;     /* run: id of the current flight */
  var docked = false;

  function box(el) {
    var r = el.getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height };
  }
  /* Each end of the trip. The logo always flies whole – no box cuts it while it moves.
     In the taskbar its top third and left fifth sit off the screen edges, which hide
     them by themselves; only the bottom third (below the taskbar) has to go, and it
     fades away as the logo arrives ("fade": 0 = all shown, 1 = bottom third gone).
     Measured live every frame, so the logo always lands exactly in place. */
  function ends(toBar) {
    return toBar ? { img: box(barImg), fade: 1 } : { img: box(heroImg), fade: 0 };
  }
  function mix(a, b, t) {
    var o = {};
    for (var k in a) o[k] = a[k] + (b[k] - a[k]) * t;
    return o;
  }
  function draw(st) {
    var i = st.img;
    flyer.style.left = i.left + 'px';   flyer.style.top = i.top + 'px';
    flyer.style.width = i.width + 'px'; flyer.style.height = i.height + 'px';
    var mask = 'none';
    if (st.fade > 0.001) {
      /* Fully shown above the taskbar's bottom edge, fading out below it */
      var cut = brand.getBoundingClientRect().bottom - i.top;
      var a = (1 - st.fade).toFixed(3);
      mask = 'linear-gradient(to bottom, #000 ' + (cut - 6) + 'px, rgba(0,0,0,' + a + ') ' + cut + 'px)';
    }
    flyer.style.webkitMaskImage = mask;
    flyer.style.maskImage = mask;
  }
  function ease(t) {                   /* ease-in-out */
    return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  /* End of a trip: show the real logo at its new place and remove the travelling copy */
  function land(toBar) {
    cancelAnimationFrame(raf); clearTimeout(timer);
    raf = 0; timer = 0; run++;
    if (flyer) flyer.remove();
    flyer = null; cur = null;
    if (toBar) body.classList.add('logo-away', 'logo-docked');
    else body.classList.remove('logo-away', 'logo-docked');
  }

  function fly(toBar) {
    /* Already moving: turn around from exactly where it is now */
    var from = (flyer && cur) ? cur : ends(!toBar);
    cancelAnimationFrame(raf); clearTimeout(timer);
    var id = ++run;

    if (reduceMotion) { land(toBar); return; }

    body.classList.add('logo-away');
    body.classList.remove('logo-docked');
    if (!flyer) {
      flyer = document.createElement('img');
      flyer.className = 'flying-logo';
      flyer.src = heroImg.currentSrc || heroImg.src;
      flyer.alt = '';
      body.appendChild(flyer);
    }
    cur = from; draw(cur);

    var t0 = null;
    function step(now) {
      if (id !== run) return;
      if (t0 === null) t0 = now;
      var t = Math.min(1, (now - t0) / DURATION);
      var to = ends(toBar);
      var e = ease(t);
      /* The fade happens mostly near the end, once the logo is nearly in the taskbar */
      var f = toBar ? e * e : 1 - (1 - e) * (1 - e);
      cur = { img: mix(from.img, to.img, e), fade: from.fade + (to.fade - from.fade) * f };
      draw(cur);
      if (t < 1) raf = requestAnimationFrame(step);
      else land(toBar);
    }
    raf = requestAnimationFrame(step);
    /* Backstop: even if frames stop (e.g. tab hidden), the copy never stays on screen */
    timer = setTimeout(function () { if (id === run) land(toBar); }, DURATION + 400);
  }

  function onScroll() {
    var scrolled = window.scrollY > TRIGGER;
    body.classList.toggle('scrolled', scrolled);
    if (heroImg && brand && scrolled !== docked) {
      docked = scrolled;
      fly(docked);
    }
  }

  if (heroImg && brand) {
    /* Page opened already scrolled down (e.g. a link to #who-we-are): dock straight away */
    if (window.scrollY > TRIGGER) {
      docked = true;
      land(true);
    }
    /* Coming back with the Back button: snap to the right state, no half-finished trip */
    window.addEventListener('pageshow', function (e) {
      if (!e.persisted) return;
      docked = window.scrollY > TRIGGER;
      body.classList.toggle('scrolled', docked);
      land(docked);
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- "About" dropdown: click/tap or keyboard opens it (hover is handled by CSS) ---------- */
  var groups = document.querySelectorAll('.has-sub');
  function setGroup(g, open) {
    g.classList.toggle('open', open);
    g.querySelector('.sub-toggle').setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  for (var g = 0; g < groups.length; g++) (function (group) {
    var btn = group.querySelector('.sub-toggle');
    btn.addEventListener('click', function () { setGroup(group, !group.classList.contains('open')); });
    group.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && group.classList.contains('open')) { setGroup(group, false); btn.focus(); }
    });
    /* Close when keyboard focus moves out of the group */
    group.addEventListener('focusout', function (e) {
      if (!group.contains(e.relatedTarget)) setGroup(group, false);
    });
  })(groups[g]);
  /* Close when clicking anywhere else */
  document.addEventListener('click', function (e) {
    for (var i = 0; i < groups.length; i++) if (!groups[i].contains(e.target)) setGroup(groups[i], false);
  });

  /* ---------- Phone menu: the ☰ button opens the links as a full-screen menu ---------- */
  var toggle = document.querySelector('.menu-toggle');
  var menu = document.getElementById('site-menu');
  if (toggle && menu) {
    var phone = window.matchMedia('(max-width: 720px)');
    var setMenu = function (open, returnFocus) {
      body.classList.toggle('menu-open', open);
      document.documentElement.classList.toggle('menu-open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
      if (open) { var first = menu.querySelector('button, a'); if (first) first.focus(); }
      else if (returnFocus) toggle.focus();
    };
    toggle.addEventListener('click', function () { setMenu(!body.classList.contains('menu-open'), false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && body.classList.contains('menu-open')) setMenu(false, true);
    });
    /* Tapping a link closes the menu (matters for links to a spot on the same page) */
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a') && body.classList.contains('menu-open')) setMenu(false, false);
    });
    /* Keyboard focus leaving the menu closes it */
    document.addEventListener('focusin', function (e) {
      if (body.classList.contains('menu-open') && !menu.contains(e.target) && e.target !== toggle) setMenu(false, false);
    });
    /* Screen widened past phone size: make sure the menu is not left open */
    var onWidth = function () { if (!phone.matches && body.classList.contains('menu-open')) setMenu(false, false); };
    if (phone.addEventListener) phone.addEventListener('change', onWidth); else if (phone.addListener) phone.addListener(onWidth);
    /* Back button from another page: start closed */
    window.addEventListener('pageshow', function () { if (body.classList.contains('menu-open')) setMenu(false, false); });
  }

  /* ---------- Bounce at the top: scrolling up when already at the top stretches the
     page down a little (more resistance the further you pull), then it springs back.
     The listeners are "passive": the browser never waits for this code before scrolling,
     so normal scrolling stays instant. A small spring animation draws the stretch. ---------- */
  /* Kept in its own scope so its names can never clash with the logo animation above */
  (function () {
  var pullEls = [document.querySelector('main'), document.querySelector('.site-footer')].filter(Boolean);
  if (pullEls.length && !reduceMotion) {
    var MAX = 90;                     /* px: the page can never be pulled further than this */
    var raw = 0;                      /* how far the visitor has pulled (before resistance) */
    var target = 0, pos = 0, vel = 0; /* spring: where it is heading, where it is, its speed */
    var following = false;           /* a finger is dragging: stick to it exactly */
    var holding = false;              /* wheel still moving: glide, no bounce */
    var loop = 0, last = 0, idle = 0, touchY = null, shown = null;

    var atTop = function () { return window.scrollY <= 0 && !body.classList.contains('menu-open'); };
    var stretch = function (amount) {       /* rubber band: easy at first, then stiffer */
      raw = Math.max(0, amount);
      target = MAX * (1 - Math.exp(-raw / 260));
      run();
    };
    var letGo = function () {
      clearTimeout(idle);
      raw = 0; target = 0; holding = false; following = false;
      run();
    };
    var draw = function (px) {
      var r = Math.round(px);               /* whole pixels: no hairline seams */
      if (r === shown) return;
      shown = r;
      for (var i = 0; i < pullEls.length; i++) pullEls[i].style.transform = r ? 'translateY(' + r + 'px)' : '';
    };
    var frame = function (now) {
      var dt = Math.min(0.032, (now - last) / 1000 || 0.016);
      last = now;
      if (following) { pos = target; vel = 0; }
      else {
        /* While the wheel is moving: glide to the target with no overshoot.
           On release: a slightly bouncy spring back to rest. */
        var k = holding ? 900 : 380, c = 2 * Math.sqrt(k) * (holding ? 1 : 0.55);
        vel += (k * (target - pos) - c * vel) * dt;
        pos += vel * dt;
      }
      draw(pos);
      if (!following && !holding && target === 0 && Math.abs(pos) < 0.5 && Math.abs(vel) < 8) {
        pos = vel = 0; draw(0); loop = 0;
        for (var i = 0; i < pullEls.length; i++) pullEls[i].style.willChange = '';
        return;
      }
      loop = requestAnimationFrame(frame);
    };
    var run = function () {
      if (loop) return;
      for (var i = 0; i < pullEls.length; i++) pullEls[i].style.willChange = 'transform';
      last = performance.now();
      loop = requestAnimationFrame(frame);
    };

    /* Mouse wheel / trackpad */
    window.addEventListener('wheel', function (e) {
      if (e.ctrlKey) return;                /* pinch-zoom */
      var dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
      if (dy < 0 && atTop()) {
        holding = true;
        stretch(raw - dy);
        clearTimeout(idle);
        idle = setTimeout(letGo, 90);       /* wheel stopped: spring back */
      } else if (dy > 0 && raw > 0) {
        letGo();                            /* scrolling down again: spring back while the page scrolls */
      }
    }, { passive: true });

    /* Touch screens: drag down at the top */
    window.addEventListener('touchstart', function (e) {
      touchY = (e.touches.length === 1 && atTop()) ? e.touches[0].clientY : null;
    }, { passive: true });
    window.addEventListener('touchmove', function (e) {
      if (touchY === null) return;
      var dy = e.touches[0].clientY - touchY;
      if (dy > 0 && atTop()) { following = true; stretch(dy * 1.4); }
      else if (raw > 0) { following = true; stretch(0); }
    }, { passive: true });
    var touchEnd = function () { if (touchY !== null) { touchY = null; letGo(); } };
    window.addEventListener('touchend', touchEnd, { passive: true });
    window.addEventListener('touchcancel', touchEnd, { passive: true });
  }
  })();

  /* ---------- Sliders (projects, stories, news, events) ----------
     Arrow buttons move one card at a time; with a mouse the cards can also be dragged,
     and on touch screens they swipe. Cards always come to rest lined up.
     Every 3 seconds a slider moves on by itself (see "Automatic sliding" below). */
  (function () {
    var sliders = document.querySelectorAll('.slider');
    for (var n = 0; n < sliders.length; n++) (function (slider) {
      var track = slider.querySelector('.slider-track');
      var prev = slider.querySelector('.slider-btn.prev');
      var next = slider.querySelector('.slider-btn.next');
      if (!track) return;
      var smooth = reduceMotion ? 'auto' : 'smooth';

      var step = function () {           /* one card plus the gap */
        var card = track.querySelector('.card');
        var gap = parseFloat(getComputedStyle(track).columnGap) || 0;
        return card ? card.getBoundingClientRect().width + gap : track.clientWidth * .8;
      };
      var update = function () {
        var max = track.scrollWidth - track.clientWidth;
        var nav = slider.querySelector('.slider-nav');
        if (nav) nav.hidden = max <= 2;  /* everything fits: no arrows needed */
        if (prev) prev.disabled = track.scrollLeft <= 2;
        if (next) next.disabled = track.scrollLeft >= max - 2;
      };
      var pending = 0;
      track.addEventListener('scroll', function () {
        if (!pending) pending = requestAnimationFrame(function () { pending = 0; update(); });
      }, { passive: true });
      window.addEventListener('resize', update);
      if (prev) prev.addEventListener('click', function () { track.scrollBy({ left: -step(), behavior: smooth }); });
      if (next) next.addEventListener('click', function () { track.scrollBy({ left: step(), behavior: smooth }); });
      update();

      /* Mouse dragging (touch screens already swipe natively) */
      var startX = 0, startLeft = 0, down = false, moved = false;
      track.addEventListener('pointerdown', function (e) {
        if (e.pointerType !== 'mouse' || e.button !== 0) return;
        down = true; moved = false; startX = e.clientX; startLeft = track.scrollLeft;
      });
      window.addEventListener('pointermove', function (e) {
        if (!down) return;
        var dx = e.clientX - startX;
        if (!moved && Math.abs(dx) < 6) return;   /* small wobble = still a click */
        if (!moved) { moved = true; track.classList.add('dragging'); }
        track.scrollLeft = startLeft - dx;
      });
      window.addEventListener('pointerup', function () {
        if (!down) return;
        down = false;
        if (!moved) return;
        track.classList.remove('dragging');
        /* settle on the nearest card */
        var s = step();
        track.scrollTo({ left: Math.round(track.scrollLeft / s) * s, behavior: smooth });
        /* a drag must not also open the card it ended on */
        var block = function (ev) { ev.preventDefault(); ev.stopPropagation(); };
        track.addEventListener('click', block, true);
        setTimeout(function () { track.removeEventListener('click', block, true); }, 0);
      });
      track.addEventListener('dragstart', function (e) { e.preventDefault(); });  /* no "ghost" link image */

      /* Automatic sliding: one card every 3 seconds, back to the start after the last.
         It waits while the mouse is over the slider, while it is used with the keyboard,
         while it is off screen or the tab is hidden, and restarts its 3 seconds after any
         arrow, drag or swipe. A pause/play button stops it for good. Off for "reduce motion". */
      if (reduceMotion) return;
      var DELAY = 3000, timer = 0;
      var hovering = false, keyboard = false, visible = true, stopped = false;
      var nav = slider.querySelector('.slider-nav');
      var pause = document.createElement('button');
      pause.type = 'button';
      pause.className = 'slider-btn pause';
      pause.innerHTML = '<svg class="i-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6v12M15 6v12"/></svg>' +
                        '<svg class="i-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>';
      var setStopped = function (v) {
        stopped = v;
        pause.setAttribute('aria-pressed', v ? 'true' : 'false');
        pause.setAttribute('aria-label', v ? 'Start automatic sliding' : 'Pause automatic sliding');
        schedule();
      };
      pause.addEventListener('click', function () { setStopped(!stopped); });
      if (nav) nav.insertBefore(pause, nav.firstChild);

      var tick = function () {
        var max = track.scrollWidth - track.clientWidth;
        if (max > 2 && !down) {
          if (track.scrollLeft >= max - 2) track.scrollTo({ left: 0, behavior: 'smooth' });
          else track.scrollBy({ left: step(), behavior: 'smooth' });
        }
        schedule();
      };
      var schedule = function () {               /* (re)start the 3 seconds */
        clearTimeout(timer);
        if (stopped || hovering || keyboard || !visible || document.hidden) return;
        timer = setTimeout(tick, DELAY);
      };
      slider.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { hovering = true; schedule(); } });
      slider.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { hovering = false; schedule(); } });
      slider.addEventListener('focusin', function (e) {
        var kb = false; try { kb = e.target.matches(':focus-visible'); } catch (err) { kb = true; }
        if (kb && e.target !== pause) { keyboard = true; schedule(); }
      });
      slider.addEventListener('focusout', function (e) {
        if (!slider.contains(e.relatedTarget)) { keyboard = false; schedule(); }
      });
      /* Someone used it: give them a fresh 3 seconds */
      track.addEventListener('pointerdown', schedule);
      track.addEventListener('touchstart', schedule, { passive: true });
      if (prev) prev.addEventListener('click', schedule);
      if (next) next.addEventListener('click', schedule);
      document.addEventListener('visibilitychange', schedule);
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
          visible = entries[0].isIntersecting; schedule();
        }, { threshold: 0.4 }).observe(track);
      }
      setStopped(false);
    })(sliders[n]);
  })();

  /* ---------- Footer: always show the current year ---------- */
  var years = document.querySelectorAll('.year');
  for (var i = 0; i < years.length; i++) years[i].textContent = new Date().getFullYear();
})();
