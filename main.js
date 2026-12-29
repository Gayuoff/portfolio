(function () {
  'use strict';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- Scroll: header border + progress ---------- */
  var nav = $('.nav');
  var bar = $('#progress');
  var ticking = false;
  function onScroll() {
    var y = window.scrollY;
    nav.classList.toggle('scrolled', y > 8);
    var hero = document.querySelector('.hero');
    nav.classList.toggle('over-hero', !!hero && y < hero.offsetTop + hero.offsetHeight - nav.offsetHeight - 40);
    var max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  /* ---------- Mobile menu ---------- */
  var menuBtn = $('#menuBtn');
  var links = $('#navLinks');
  function setMenu(open) {
    links.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  menuBtn.addEventListener('click', function (e) { e.stopPropagation(); setMenu(!links.classList.contains('open')); });
  links.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('click', function (e) {
    if (links.classList.contains('open') && !links.contains(e.target)) setMenu(false);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  /* ---------- Active section + sliding underline ---------- */
  var line = $('#navLine');
  var navAnchors = $$('#navLinks a');
  function moveLine(a) {
    if (!a || window.innerWidth <= 760) { line.classList.remove('show'); return; }
    var navBox = line.parentElement.getBoundingClientRect();
    var box = a.getBoundingClientRect();
    line.style.width = (box.width - 28) + 'px';
    line.style.transform = 'translateX(' + (box.left - navBox.left + 14) + 'px)';
    line.classList.add('show');
  }
  var current = null;
  function setActive(id) {
    if (id === current) return;
    current = id;
    var hit = null;
    navAnchors.forEach(function (a) {
      var on = a.getAttribute('href') === '#' + id;
      a.classList.toggle('active', on);
      if (on) { a.setAttribute('aria-current', 'true'); hit = a; } else a.removeAttribute('aria-current');
    });
    moveLine(hit);
  }
  var sections = navAnchors.map(function (a) { return $(a.getAttribute('href')); }).filter(Boolean);
  function pickSection() {
    var mark = window.innerHeight * 0.35;
    var id = null;
    sections.forEach(function (s) {
      var r = s.getBoundingClientRect();
      if (r.top <= mark && r.bottom > mark) id = s.id;
    });
    if (window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) id = 'contact';
    setActive(id);
  }
  window.addEventListener('scroll', function () { requestAnimationFrame(pickSection); }, { passive: true });
  window.addEventListener('resize', function () { var a = $('#navLinks a.active'); moveLine(a); });
  pickSection();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { moveLine($('#navLinks a.active')); });

  /* ---------- Count-up ---------- */
  function runCount(el) {
    var end = +el.getAttribute('data-count');
    var pre = el.getAttribute('data-prefix') || '';
    var suf = el.getAttribute('data-suffix') || '';
    if (reduced) { el.textContent = pre + end + suf; return; }
    var t0 = null, dur = 1100;
    function step(t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = pre + Math.round(end * eased) + suf;
      if (p < 1) requestAnimationFrame(step);
    }
    el.textContent = pre + '0' + suf;
    requestAnimationFrame(step);
  }

  /* ---------- Reveal ---------- */
  // stagger siblings that reveal together (cards, systems)
  $$('.cards, .systems, .about').forEach(function (g) {
    $$(':scope > .reveal', g).forEach(function (el, i) { el.style.setProperty('--rd', (i % 2) * 110 + 'ms'); });
  });
  if ('IntersectionObserver' in window && !reduced) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('in');
        $$('[data-count]', en.target).forEach(runCount);
        io.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    $$('.reveal').forEach(function (el) { io.observe(el); });
  } else {
    $$('.reveal').forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- System pipelines ---------- */
  $$('[data-system]').forEach(function (sys) {
    var buttons = $$('.pipe button', sys);
    var detail = $('.detail', sys);
    function show(btn, animate) {
      buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
      var text = btn.getAttribute('data-detail');
      if (!animate || reduced) { detail.textContent = text; return; }
      detail.classList.add('swap');
      setTimeout(function () { detail.textContent = text; detail.classList.remove('swap'); }, 160);
    }
    buttons.forEach(function (b) { b.addEventListener('click', function () { show(b, true); }); });
    var first = buttons.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; })[0] || buttons[0];
    show(first, false);
  });

  /* ---------- Video dialog ---------- */
  var video = $('#video');
  var frame = $('#videoFrame');
  var vTitle = $('#videoTitle');
  function openVideo(id, title) {
    // YouTube refuses to play embeds on pages opened from disk (error 153), so open those in a tab
    if (!video.showModal || location.protocol === 'file:') { window.open('https://youtu.be/' + id, '_blank', 'noopener'); return; }
    vTitle.textContent = title || 'Demo';
    frame.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + id +
      '?autoplay=1&rel=0&modestbranding=1" title="' + (title || 'Demo video') +
      '" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>';
    video.showModal();
  }
  function closeVideo() { video.close(); }
  video.addEventListener('close', function () { frame.innerHTML = ''; });
  $('#videoClose').addEventListener('click', closeVideo);
  video.addEventListener('click', function (e) { if (e.target === video) closeVideo(); });
  $$('[data-video]').forEach(function (b) {
    b.addEventListener('click', function () { openVideo(b.getAttribute('data-video'), b.getAttribute('data-title')); });
  });

  /* ---------- Recruiter summary ---------- */
  var quick = $('#quick');
  function openQuick() { if (quick.showModal && !quick.open) quick.showModal(); }
  $$('[data-quick]').forEach(function (b) { b.addEventListener('click', openQuick); });
  $('#quickClose').addEventListener('click', function () { quick.close(); });
  quick.addEventListener('click', function (e) { if (e.target === quick) quick.close(); });
  quick.addEventListener('close', function () {
    if (location.hash === '#quick') history.replaceState(null, '', location.pathname + location.search);
  });
  if (location.hash === '#quick') openQuick();

  /* ---------- Copy email ---------- */
  var toast = $('#toast');
  var toastTimer;
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 2200);
  }
  var copyBtn = $('#copyBtn');
  if (copyBtn) copyBtn.addEventListener('click', function () {
    var email = copyBtn.getAttribute('data-email');
    if (navigator.clipboard) {
      navigator.clipboard.writeText(email).then(function () { showToast('Email copied'); }, function () { showToast(email); });
    } else showToast(email);
  });
})();
