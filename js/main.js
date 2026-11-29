/* TileVista — site behaviour: theme, direction, navigation, catalogue filters, room tabs, area calculator, gallery lightbox, quote form */
(function () {
  'use strict';
  var root = document.documentElement;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  /* Theme and text direction */
  var themeBtn = $('[data-theme-toggle]');
  if (themeBtn) themeBtn.addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next); store.set('theme', next);
  });
  var dirBtn = $('[data-dir-toggle]');
  if (dirBtn) dirBtn.addEventListener('click', function () {
    var next = root.getAttribute('dir') === 'rtl' ? 'ltr' : 'rtl';
    root.setAttribute('dir', next); store.set('dir', next);
  });

  /* Mobile menu */
  var menuBtn = $('[data-menu-toggle]'), nav = $('[data-nav-list]');
  function setMenu(open) {
    if (!menuBtn || !nav) return;
    root.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  if (menuBtn) menuBtn.addEventListener('click', function () { setMenu(!root.classList.contains('menu-open')); });
  if (nav) $$('a', nav).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  window.addEventListener('resize', function () { if (window.innerWidth >= 1100) setMenu(false); });

  /* Home dropdown: click to open, closes on outside click or Escape */
  $$('[data-dropdown]').forEach(function (dd) {
    var btn = $('[data-dropdown-toggle]', dd);
    function set(open) { dd.classList.toggle('is-open', open); btn.setAttribute('aria-expanded', String(open)); }
    btn.addEventListener('click', function (e) { e.stopPropagation(); set(!dd.classList.contains('is-open')); });
    document.addEventListener('click', function (e) { if (!dd.contains(e.target)) set(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { set(false); setMenu(false); } });
  });

  /* Header state and back-to-top */
  var header = $('[data-header]'), toTop = $('[data-to-top]');
  function onScroll() {
    var y = window.scrollY || 0;
    if (header) header.classList.toggle('is-stuck', y > 8);
    if (toTop) toTop.classList.toggle('is-visible', y > 600);
  }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  if (toTop) toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });

  function press(group, value) {
    $$('button', group).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.value === value)); });
  }

  /* Catalogue: filter by tile type and by room together */
  var catalog = $('[data-catalog]');
  if (catalog) {
    var items = $$('.item'), state = { cat: 'all', room: 'all' };
    var count = $('[data-count]'), empty = $('[data-empty]');
    var applyCatalog = function () {
      var shown = 0;
      items.forEach(function (it) {
        var ok = (state.cat === 'all' || it.dataset.cat === state.cat) &&
                 (state.room === 'all' || it.dataset.rooms.split(' ').indexOf(state.room) > -1);
        it.hidden = !ok; if (ok) shown++;
      });
      if (count) count.textContent = shown;
      if (empty) empty.hidden = shown > 0;
    };
    $$('[data-filter]', catalog).forEach(function (group) {
      $$('button', group).forEach(function (b) {
        b.addEventListener('click', function () { state[group.dataset.filter] = b.dataset.value; press(group, b.dataset.value); applyCatalog(); });
      });
    });
    var catGroup = $('[data-filter="cat"]', catalog);
    function fromHash() {
      var hash = (location.hash || '').replace('#', '');
      if (hash && $('[data-value="' + hash + '"]', catGroup)) { state.cat = hash; press(catGroup, hash); }
      applyCatalog();
    }
    fromHash();
    window.addEventListener('hashchange', function () { fromHash(); catalog.scrollIntoView({ block: 'start' }); });
  }

  /* Room tabs on the room-projects home page */
  $$('[data-tabs]').forEach(function (wrap) {
    var tabs = $$('[data-tab]', wrap), panels = $$('[data-panel]', wrap);
    function show(name) {
      tabs.forEach(function (t) { t.setAttribute('aria-selected', String(t.dataset.tab === name)); });
      panels.forEach(function (p) { p.hidden = p.dataset.panel !== name; });
    }
    tabs.forEach(function (t) { t.addEventListener('click', function () { show(t.dataset.tab); }); });
    $$('[data-tab-jump]').forEach(function (a) { a.addEventListener('click', function () { show(a.dataset.tabJump); }); });
    show(tabs[0].dataset.tab);
  });

  /* Area calculator: length x width, plus 10% wastage, rounded up to full boxes */
  var calc = $('[data-calc]');
  if (calc) {
    var L = $('#calc-l'), W = $('#calc-w'), S = $('#calc-size');
    var fmt = function (n) { return (Math.round(n * 10) / 10).toLocaleString('en-IN'); };
    var run = function () {
      var area = Math.max(0, parseFloat(L.value) || 0) * Math.max(0, parseFloat(W.value) || 0);
      var withWaste = area * 1.1;
      var perBox = parseFloat(S.value), pcs = parseInt(S.options[S.selectedIndex].dataset.pcs, 10);
      var boxes = Math.ceil(withWaste / perBox - 1e-9);
      $('[data-calc-area]').textContent = fmt(area);
      $('[data-calc-waste]').textContent = fmt(withWaste);
      $('[data-calc-boxes]').textContent = boxes;
      $('[data-calc-tiles]').textContent = boxes * pcs;
    };
    [L, W, S].forEach(function (el) { el.addEventListener('input', run); el.addEventListener('change', run); });
    calc.addEventListener('submit', function (e) { e.preventDefault(); });
    run();
  }

  /* Room gallery: filter by room, and a simple lightbox */
  var gFilter = $('[data-gallery-filter]');
  var shots = $$('.shot');
  if (gFilter) {
    $$('button', gFilter).forEach(function (b) {
      b.addEventListener('click', function () {
        press(gFilter, b.dataset.value);
        $('.shots').classList.toggle('is-filtered', b.dataset.value !== 'all');
        shots.forEach(function (s) { s.hidden = !(b.dataset.value === 'all' || s.dataset.room === b.dataset.value); });
      });
    });
  }
  var box = $('[data-lightbox-panel]');
  if (box) {
    var img = $('[data-lightbox-img]', box), cap = $('[data-lightbox-caption]', box), tile = $('[data-lightbox-tile]', box);
    var current = 0, lastFocus = null;
    var visible = function () { return $$('[data-lightbox]').filter(function (b) { return !b.closest('.shot').hidden; }); };
    var open = function (i) {
      var list = visible(); if (!list.length) return;
      current = (i + list.length) % list.length;
      var b = list[current];
      img.src = b.dataset.full; img.alt = $('img', b).alt;
      cap.textContent = b.dataset.caption; tile.textContent = 'Tile used: ' + b.dataset.tile;
      box.hidden = false; root.classList.add('lightbox-open');
    };
    var close = function () { box.hidden = true; root.classList.remove('lightbox-open'); if (lastFocus) lastFocus.focus(); };
    $$('[data-lightbox]').forEach(function (b) {
      b.addEventListener('click', function () { lastFocus = b; open(visible().indexOf(b)); $('[data-lightbox-close]', box).focus(); });
    });
    $('[data-lightbox-close]', box).addEventListener('click', close);
    $('[data-lightbox-prev]', box).addEventListener('click', function () { open(current - 1); });
    $('[data-lightbox-next]', box).addEventListener('click', function () { open(current + 1); });
    box.addEventListener('click', function (e) { if (e.target === box) close(); });
    document.addEventListener('keydown', function (e) {
      if (box.hidden) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') open(current + 1);
      if (e.key === 'ArrowLeft') open(current - 1);
    });
  }

  /* Quote form: inline validation and a confirmation message */
  $$('form[data-form]').forEach(function (form) {
    form.setAttribute('novalidate', '');
    var isBad = function (f) {
      var v = f.value.trim();
      return !v || (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(v)) ||
        (f.type === 'tel' && v.replace(/\D/g, '').length < 10) ||
        (f.type === 'number' && !(parseFloat(v) > 0));
    };
    $$('[required]', form).forEach(function (f) {
      f.addEventListener('blur', function () { f.closest('.field').classList.toggle('has-error', isBad(f)); });
      f.addEventListener('input', function () { if (!isBad(f)) f.closest('.field').classList.remove('has-error'); });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;
      $$('[required]', form).forEach(function (f) {
        var bad = isBad(f);
        f.closest('.field').classList.toggle('has-error', bad);
        f.setAttribute('aria-invalid', String(bad));
        if (bad && ok) { f.focus(); ok = false; }
      });
      if (!ok) return;
      var done = $('[data-form-done]', form);
      form.reset();
      if (done) { done.hidden = false; done.focus(); }
    });
  });

  /* Reveal on scroll */
  var reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -6% 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  } else { reveals.forEach(function (el) { el.classList.add('is-in'); }); }

  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();

/* Home banner fills the first screen, so no strip of the next section shows under it */
(function () {
  if (!/(^|\/)(index|home2)\.html$|\/$/.test(location.pathname)) return;
  var main = document.querySelector('main'); if (!main) return;
  var hero = Array.prototype.filter.call(main.children, function (e) { return e.offsetHeight > 200; })[0];
  if (!hero) return;
  hero.classList.add('hero-fill');
  var kids = Array.prototype.filter.call(hero.children, function (e) {
    var p = getComputedStyle(e).position; return p !== 'absolute' && p !== 'fixed';
  });
  function fit() {
    hero.style.minHeight = hero.style.paddingTop = '';
    if (kids[0]) kids[0].style.minHeight = '';
    if (window.innerWidth < 900) return;
    var box = hero.getBoundingClientRect();
    var want = Math.min(window.innerHeight - (box.top + window.scrollY), 1100);
    if (want <= hero.offsetHeight) return;
    hero.style.minHeight = want + 'px';
    var cs = getComputedStyle(hero);
    if (cs.display !== 'block' || !kids.length) return;
    /* A plain block banner keeps its content at the top, so share the spare room out */
    box = hero.getBoundingClientRect();
    var last = kids[kids.length - 1].getBoundingClientRect();
    var spare = box.bottom - parseFloat(cs.paddingBottom) - parseFloat(cs.borderBottomWidth) - last.bottom;
    if (spare < 2) return;
    var bleed = Array.prototype.some.call(hero.querySelectorAll('img, video'), function (m) {
      var r = m.getBoundingClientRect(); return r.height > 200 && r.top - box.top < 2;
    });
    if (bleed) kids[0].style.minHeight = Math.floor(kids[0].getBoundingClientRect().height + spare) + 'px';   /* picture runs edge to edge: stretch it */
    else hero.style.paddingTop = (parseFloat(cs.paddingTop) + spare / 2) + 'px';  /* otherwise centre the content */
  }
  fit(); window.addEventListener('resize', fit); window.addEventListener('load', fit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
})();
