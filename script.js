/* Okohia Progressive Union – small site helpers */
(function () {
  var body = document.body;
  body.classList.add('js');

  /* ---------- Home page: logo eases into the taskbar ---------- */
  var heroImg = document.querySelector('.home .hero img');
  var barImg = document.querySelector('.home .brand img');
  var flyer = null, anim = null, docked = false;
  var TRIGGER = 60;          /* px scrolled before the logo moves */
  var DURATION = 700;        /* ms */
  var reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Box for the logo at each end. In the taskbar the box is 3/4 of the logo's height:
     its top quarter is above the screen and the box cuts off the bottom quarter, so only
     the middle half is seen – exactly like the taskbar logo. */
  function heroBox() {
    var r = heroImg.getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height };
  }
  function barBox() {
    var r = barImg.getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height * 0.75 };
  }
  function px(b) {
    return { left: b.left + 'px', top: b.top + 'px', width: b.width + 'px', height: b.height + 'px' };
  }

  function fly(toBar) {
    var from;
    if (flyer) {                      /* already moving: start from where it is now */
      var r = flyer.getBoundingClientRect();
      from = { left: r.left, top: r.top, width: r.width, height: r.height };
      if (anim) anim.cancel();
      flyer.remove();
    } else {
      from = toBar ? heroBox() : barBox();
    }
    var to = toBar ? barBox() : heroBox();

    body.classList.add('logo-away');
    body.classList.remove('logo-docked');

    flyer = document.createElement('div');
    flyer.className = 'flying-logo';
    flyer.innerHTML = '<img src="' + heroImg.getAttribute('src') + '" alt="">';
    var start = px(from);
    for (var k in start) flyer.style[k] = start[k];
    body.appendChild(flyer);

    var done = function () {
      if (toBar) body.classList.add('logo-docked');
      else body.classList.remove('logo-away');
      if (flyer) flyer.remove();
      flyer = null; anim = null;
    };

    if (reduceMotion || !flyer.animate) { done(); return; }
    anim = flyer.animate([px(from), px(to)],
      { duration: DURATION, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' });
    anim.onfinish = done;
  }

  function onScroll() {
    var scrolled = window.scrollY > TRIGGER;
    body.classList.toggle('scrolled', scrolled);
    if (heroImg && barImg && scrolled !== docked) {
      docked = scrolled;
      fly(docked);
    }
  }

  if (heroImg && barImg) {
    /* Page opened already scrolled down (e.g. a link to #who-we-are): dock straight away */
    if (window.scrollY > TRIGGER) {
      docked = true;
      body.classList.add('logo-away', 'logo-docked');
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Footer: always show the current year ---------- */
  var years = document.querySelectorAll('.year');
  for (var i = 0; i < years.length; i++) years[i].textContent = new Date().getFullYear();
})();
