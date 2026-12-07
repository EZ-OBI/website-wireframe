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

  /* ---------- Footer: always show the current year ---------- */
  var years = document.querySelectorAll('.year');
  for (var i = 0; i < years.length; i++) years[i].textContent = new Date().getFullYear();
})();
