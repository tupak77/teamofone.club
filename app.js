/* Team of One: landing interactions. No dependencies. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var track = function (name, data) { try { if (window.va) window.va('event', { name: name, data: data }); } catch (e) {} };

  /* ---------- reveal on scroll ---------- */
  var rv = $$('.rv');
  rv.forEach(function (el) {
    var sibs = Array.prototype.filter.call(el.parentNode.children, function (c) { return c.classList.contains('rv'); });
    el.style.setProperty('--d', Math.min(sibs.indexOf(el), 4) * 0.07 + 's');
  });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in-view'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    rv.forEach(function (el) { io.observe(el); });
  } else rv.forEach(function (el) { el.classList.add('in-view'); });

  /* ---------- header line + mobile buy bar (hidden while a buy button is already on screen) ---------- */
  var hdr = $('.hdr'), mbar = $('.mbar'), pbox = $('.pbox'), fin = $('.finp'), ticking = false;
  var onScreen = function (el) { var r = el.getBoundingClientRect(); return r.top < window.innerHeight * 0.85 && r.bottom > 60; };
  var onScroll = function () {
    ticking = false;
    hdr.classList.toggle('scrolled', window.scrollY > 8);
    mbar.classList.toggle('show', window.scrollY > window.innerHeight * 0.8 && !onScreen(pbox) && !onScreen(fin));
  };
  var queue = function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } };
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  onScroll();

  /* ---------- hero: one request, three employees finish it, on a loop ---------- */
  var jobs = $$('.jobs li'), yes = $('.yes');
  var runJobs = function () {
    jobs.forEach(function (li, i) {
      li.classList.remove('done');
      setTimeout(function () { li.classList.add('done'); }, 1100 + i * 900);
    });
    yes.classList.add('off');
    setTimeout(function () { yes.classList.remove('off'); }, 3200);
    setTimeout(runJobs, 8500);
  };
  setTimeout(runJobs, 1200);

  /* ---------- team picker (tabs) ---------- */
  var tabs = $$('.tab');
  var pick = function (t, focus) {
    tabs.forEach(function (x) {
      var on = x === t;
      x.setAttribute('aria-selected', String(on));
      x.tabIndex = on ? 0 : -1;
      $('#' + x.getAttribute('aria-controls')).hidden = !on;
    });
    var bar = t.parentNode;
    if (bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: t.offsetLeft - bar.offsetLeft - (bar.clientWidth - t.offsetWidth) / 2, behavior: 'smooth' });
    if (focus) t.focus({ preventScroll: true });
    track('team_pick', { role: t.id.slice(2) });
  };
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { pick(t); });
    t.addEventListener('keydown', function (e) {
      var n = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (n === undefined) return;
      e.preventDefault();
      pick(tabs[(n + tabs.length) % tabs.length], true);
    });
  });

  /* ---------- in-page checkout (Whop Elements), with a hosted-checkout fallback ---------- */
  var WHOP_PLAN = 'plan_dOhdkjz7z3sBC';
  var WHOP_SCRIPT = 'https://cdn.whop.com/elements/amber/elements.js';
  var co = $('[data-co]'), coBox = co && $('.co-box', co), coLoad = co && $('[data-co-load]', co), coFb = co && $('[data-co-fb]', co);
  var coState = 'idle', coTimer = null, coLastFocus = null;
  var coFallback = function (why) {
    if (!co || coState === 'ready') return;
    coState = 'failed';
    if (coLoad) coLoad.hidden = true;
    if (coFb) coFb.hidden = false;
    track('checkout_embed_fallback', { why: why || 'timeout' });
  };
  var coAttribution = function () {
    var q = new URLSearchParams(location.search), a = { source: 'teamofone.club' };
    [['utm_source', 'utmSource'], ['utm_medium', 'utmMedium'], ['utm_campaign', 'utmCampaign'], ['utm_term', 'utmTerm'], ['utm_content', 'utmContent']].forEach(function (k) {
      if (q.get(k[0])) a[k[1]] = q.get(k[0]);
    });
    return a;
  };
  var coMount = function () {
    try {
      var whop = window.WhopElements({ locale: 'en', appearance: { theme: { appearance: 'light', accentColor: 'orange' }, variables: { '--radius': '12px' } } });
      var checkout = whop.checkout.create({
        plan: WHOP_PLAN,
        returnUrl: location.origin + location.pathname + '?checkout=return',
        attribution: coAttribution(),
        onLoadingChange: function (loading) {
          if (!loading && coState !== 'failed') { coState = 'ready'; clearTimeout(coTimer); if (coLoad) coLoad.hidden = true; }
        },
        onComplete: function (p) { track('purchase', { result: p && p.result }); }
      });
      checkout.create('checkout').mount('#whop-checkout');
    } catch (err) { coFallback('error'); }
  };
  var coLoadScript = function () {
    coState = 'loading';
    coTimer = setTimeout(function () { coFallback('timeout'); }, 12000);
    var s = document.createElement('script');
    s.src = WHOP_SCRIPT; s.async = true; s.setAttribute('data-whop-elements', '');
    s.onload = function () { if (typeof window.WhopElements === 'function') coMount(); else coFallback('no-sdk'); };
    s.onerror = function () { coFallback('script'); };
    document.head.appendChild(s);
  };
  var coOpen = function () {
    if (!co) return false;
    coLastFocus = document.activeElement;
    co.hidden = false;
    document.documentElement.classList.add('co-lock');
    requestAnimationFrame(function () { co.classList.add('open'); });
    if (coState === 'idle') coLoadScript();
    var x = $('[data-co-close]', co); if (x) x.focus();
    return true;
  };
  var coClose = function () {
    if (!co) return;
    co.classList.remove('open');
    document.documentElement.classList.remove('co-lock');
    setTimeout(function () { co.hidden = true; }, 300);
    if (coLastFocus && coLastFocus.focus) coLastFocus.focus();
  };
  if (co) {
    co.addEventListener('click', function (e) { if (e.target === co || e.target.closest('[data-co-close]')) coClose(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !co.hidden) coClose(); });
  }
  $$('[data-checkout]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      track('checkout_click', { where: a.getAttribute('data-track') || '' });
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return; // new tab: let the link work
      if (coOpen()) e.preventDefault(); // otherwise the href goes to the hosted checkout
    });
  });
  /* back from an off-site payment step (3DS / bank): show the outcome */
  (function () {
    var q = new URLSearchParams(location.search);
    if (q.get('checkout') !== 'return') return;
    var ok = q.get('status') === 'succeeded', box = $('[data-co-done]');
    history.replaceState(null, '', location.pathname + location.hash);
    if (ok && box) { box.hidden = false; requestAnimationFrame(function () { box.classList.add('open'); }); track('purchase_return', { status: 'succeeded' }); }
    else if (!ok) { track('purchase_return', { status: q.get('status') || 'unknown' }); coOpen(); }
  })();
  var done = $('[data-co-done]');
  if (done) done.addEventListener('click', function (e) { if (e.target === done || e.target.closest('[data-co-close]')) { done.classList.remove('open'); setTimeout(function () { done.hidden = true; }, 300); } });

  /* ---------- analytics on CTAs ---------- */
  $$('[data-track]').forEach(function (a) {
    a.addEventListener('click', function () { track('cta_click', { where: a.getAttribute('data-track') }); });
  });
})();
