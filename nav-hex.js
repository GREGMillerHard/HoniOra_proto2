/* v378 hex nav: lays the burger popup links out on the gold Hexcell around the logo.
   Link order in the HTML = rank: rank 1 sits nearest the logo, the last link furthest away. */
(function(){
  'use strict';
  var dL = document.getElementById('burgerDropLeft'), dR = document.getElementById('burgerDropRight');
  var bL = document.getElementById('burgerLeft'), bR = document.getElementById('burgerRight');
  var hdr = document.getElementById('hdr');
  if (!dL || !dR || !bL || !bR) return;
  var drops = [dL, dR], burgers = [bL, bR];
  var ASPECT = 0.918;           /* hex-front.webp height / width */
  var LOGO_UP = 0.08, LOGO_DN = 0.125; /* clear zone above / below the logo centre (the A tail drops lower) */
  var EDGE = 0.045;             /* clear band inside the top and bottom edges */
  var ROWS = 5;
  var mq = window.matchMedia('(max-width:1000px)');
  var hover = window.matchMedia('(hover:hover) and (pointer:fine)');

  /* move both popups to <body> so position:fixed is never trapped by the header */
  /* v411: the lite site (<=1000px) keeps the original vertical rectangle popups (wide left, slim right),
     so the popups only move to <body> and become hexes on desktop. */
  var homes = drops.map(function(d){ return {p: d.parentNode, n: d.nextSibling}; });
  /* v412: the lite rectangles use their own reading order; desktop hexes keep the ranked HTML order */
  var LITE = {
    burgerDropLeft: ['HoniOra Formula','M\u0101nuka Honi','Cr.01 Creatine','Livaux Gold Kiwi','Eriomin Lemon','cGP-Pro Blackcurrant','Feiolix Feijoa','Affron Saffron','Kaneka Q30 Ubiquinol','LactoSpore Probiotic','VasoDrive-AP AmealPeptide','Careflow Mango','Pomma+ Pomegranate','vitAlign S7'],
    burgerDropRight: ['The VIB bee','Four Systems','Nitric Oxide','Protocol','Ritual','Natural GLP-1','Taste','Lemonwater?','HoniMerch','HoniBlog','Ask Honi','About HoniCo','Founding List']
  };
  var DESK = drops.map(function(d){ return Array.prototype.slice.call(d.querySelectorAll('a')); });
  function key(a){ return a.textContent.replace(/\s+/g,' ').trim().toLowerCase(); }
  function reorder(d, i, lite){
    var as = Array.prototype.slice.call(d.querySelectorAll('a'));
    if (!lite){ DESK[i].forEach(function(a){ d.appendChild(a); }); return; }
    var names = (LITE[d.id] || []).map(function(n){ return n.toLowerCase(); });
    names.forEach(function(n){ as.forEach(function(a){ if (key(a) === n) d.appendChild(a); }); });
    as.forEach(function(a){ if (names.indexOf(key(a)) === -1) d.appendChild(a); });
  }
  function setMode(){
    var lite = mq.matches;
    drops.forEach(function(d, i){
      reorder(d, i, lite);
      if (lite){
        if (d.parentNode !== homes[i].p) homes[i].p.insertBefore(d, homes[i].n);
        d.classList.remove('hxnav', 'hx-in', 'hx-peek');
        ['left','top','width','height','transform-origin','--hx-fs'].forEach(function(k){ d.style.removeProperty(k); });
        d.querySelectorAll('a').forEach(function(a){ a.style.removeProperty('left'); a.style.removeProperty('top'); a.style.removeProperty('width'); a.style.removeProperty('padding-left'); a.style.removeProperty('padding-right'); a.style.removeProperty('white-space'); });
      } else {
        if (d.parentNode !== document.body) document.body.appendChild(d);
        d.classList.add('hxnav');
      }
    });
    document.body.classList.remove('hxnav-full', 'hxnav-shrink');
  }
  var veil = document.createElement('div'); veil.className = 'hxnav-veil'; document.body.appendChild(veil);

  /* half-width of the hex (fraction of W) at vertical offset y (fraction of H from centre) */
  function halfW(y){ return 0.495 - 0.495 * y - 0.05; }

  /* slots ordered nearest-first: each row holds a left and right pair; leftovers sit centred */
  function slots(n){
    var out = [], r, full = Math.floor(n / 4), rem = n - full * 4;
    function y(row, side){ var L = side > 0 ? LOGO_UP : LOGO_DN; return L + (row - 0.5) * (0.5 - EDGE - L) / ROWS; }
    for (r = 1; r <= full && r <= ROWS; r++){
      [1, -1].forEach(function(side){
        var yy = y(r, side), hw = halfW(yy);
        out.push({x: -hw / 2, y: side * -yy, w: hw});
        out.push({x:  hw / 2, y: side * -yy, w: hw});
      });
    }
    var sides = [1, -1], k = 0;
    while (out.length < n){
      var row = Math.min(r + Math.floor(k / 2), ROWS), s = sides[k % 2];
      out.push({x: 0, y: s * -y(row, s), w: halfW(y(row, s)) * 1.6});
      k++;
    }
    return out;
  }

  function place(d, W){
    var links = d.querySelectorAll('a'), sl = slots(links.length), H = W * ASPECT;
    d.style.setProperty('--hx-fs', Math.max(8, Math.min(13.5, W * 0.0215)).toFixed(1) + 'px');
    links.forEach(function(a, i){
      var s = sl[i];
      a.style.left = ((0.5 + s.x) * 100) + '%';
      a.style.top = ((0.5 + s.y) * 100) + '%';
      /* R1 v22: highlight hugs the label, text width plus 10% (5% each side), capped at the slot width */
      var maxW = Math.round(s.w * W);
      a.style.setProperty('padding-left', '0', 'important'); a.style.setProperty('padding-right', '0', 'important');
      a.style.setProperty('white-space', 'nowrap', 'important');
      a.style.width = 'max-content';
      var tw = a.offsetWidth;
      if (!tw || tw >= maxW) {
        /* too long for one line: wrap inside the slot, then shrink the box to the widest wrapped line plus 10% */
        a.style.removeProperty('white-space'); a.style.width = maxW + 'px';
        var lw = 0;
        try {
          var rg = document.createRange(); rg.selectNodeContents(a);
          Array.prototype.forEach.call(rg.getClientRects(), function(r){ if (r.width > lw) lw = r.width; });
          var sc = a.getBoundingClientRect().width / (a.offsetWidth || 1); if (sc > 0) lw = lw / sc;
        } catch(_) { lw = 0; }
        if (lw > 0 && lw < maxW) {
          var w2 = Math.min(maxW, Math.ceil(lw * 1.1)), p2 = (w2 - Math.ceil(lw)) / 2;
          a.style.width = w2 + 'px';
          a.style.setProperty('padding-left', Math.max(0, p2).toFixed(1) + 'px', 'important'); a.style.setProperty('padding-right', Math.max(0, p2).toFixed(1) + 'px', 'important');
        } else { a.style.removeProperty('padding-left'); a.style.removeProperty('padding-right'); }
      } else {
        var pad = Math.min((maxW - tw) / 2, tw * 0.05);
        a.style.setProperty('padding-left', pad.toFixed(1) + 'px', 'important'); a.style.setProperty('padding-right', pad.toFixed(1) + 'px', 'important');
      }
    });
  }

  function set(d, x, y, W){
    var st = d.style;
    st.setProperty('left', Math.round(x) + 'px', 'important'); st.setProperty('top', Math.round(y) + 'px', 'important');
    st.setProperty('width', Math.round(W) + 'px', 'important'); st.setProperty('height', Math.round(W * ASPECT) + 'px', 'important');
    place(d, W);
  }

  function layout(){
    if (mq.matches) return;
    var vw = document.documentElement.clientWidth, vh = window.innerHeight;
    var top = hdr ? Math.max(0, hdr.getBoundingClientRect().bottom) : 70, gap = 14, pad = 10;
    var availH = vh - top - pad * 2;
    if (mq.matches){
      /* full frame: pick whichever arrangement gives the bigger hexes */
      var Wstack = Math.min(vw - pad * 2, (availH - gap) / 2 / ASPECT);
      var Wside = Math.min((vw - pad * 2 - gap) / 2, availH / ASPECT);
      if (Wstack >= Wside){
        var W = Wstack, x = (vw - W) / 2, used = W * ASPECT * 2 + gap, y0 = top + pad + (availH - used) / 2;
        set(dL, x, y0, W); set(dR, x, y0 + W * ASPECT + gap, W);
      } else {
        var W2 = Wside, yy = top + pad + (availH - W2 * ASPECT) / 2;
        set(dL, vw / 2 - gap / 2 - W2, yy, W2); set(dR, vw / 2 + gap / 2, yy, W2);
      }
    } else {
      var Wd = Math.min(560, (vw - pad * 2 - gap) / 2, availH / ASPECT);
      set(dL, vw / 2 - gap / 2 - Wd, top + 8, Wd); set(dR, vw / 2 + gap / 2, top + 8, Wd);
    }
    /* shrink toward each popup's own burger */
    drops.forEach(function(d, i){
      var b = burgers[i].getBoundingClientRect(), r = d.getBoundingClientRect();
      if (r.width) d.style.transformOrigin = (b.left + b.width / 2 - r.left) + 'px ' + (b.top + b.height / 2 - r.top) + 'px';
    });
  }

  /* ---------- mobile: full frame, sequential load, shrink on any tap ---------- */
  var timers = [];
  function openFull(){
    layout();
    document.body.classList.remove('hxnav-shrink');
    document.body.classList.add('hxnav-full');
    burgers.forEach(function(b){ b.setAttribute('aria-expanded', 'true'); });
    timers.push(setTimeout(function(){ dL.classList.add('hx-in'); }, 30));
    timers.push(setTimeout(function(){ dR.classList.add('hx-in'); }, 300));
  }
  function closeFull(){
    if (!document.body.classList.contains('hxnav-full')) return;
    timers.forEach(clearTimeout); timers = [];
    document.body.classList.add('hxnav-shrink');
    burgers.forEach(function(b){ b.setAttribute('aria-expanded', 'false'); });
    setTimeout(function(){
      document.body.classList.remove('hxnav-full', 'hxnav-shrink');
      drops.forEach(function(d){ d.classList.remove('hx-in', 'open'); });
    }, 380);
  }
  window.addEventListener('click', function(e){
    return; /* v411: full-frame hex menu retired on the lite site */
    var full = document.body.classList.contains('hxnav-full');
    if (e.target.closest('.burger')){
      e.preventDefault(); e.stopPropagation();
      full ? closeFull() : openFull();
      return;
    }
    if (full){
      if (!e.target.closest('.burger-drop a')){ e.preventDefault(); e.stopPropagation(); }
      closeFull();
    }
  }, true);
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape') closeFull(); });
  mq.addEventListener ? mq.addEventListener('change', function(){ closeFull(); setMode(); layout(); }) : 0;

  /* ---------- desktop: hover preview, since the popups no longer sit beside their burgers ---------- */
  burgers.forEach(function(b, i){
    var d = drops[i], t;
    function on(){ if (!hover.matches || mq.matches) return; clearTimeout(t); d.classList.add('hx-peek'); }
    function off(){ clearTimeout(t); t = setTimeout(function(){ d.classList.remove('hx-peek'); }, 220); }
    b.addEventListener('mouseenter', on); b.addEventListener('mouseleave', off);
    d.addEventListener('mouseenter', on); d.addEventListener('mouseleave', off);
    d.querySelectorAll('a').forEach(function(a){ a.addEventListener('click', function(){ d.classList.remove('hx-peek'); }); });
  });

  setMode();
  layout();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ layout(); });
  var raf;
  window.addEventListener('resize', function(){ cancelAnimationFrame(raf); raf = requestAnimationFrame(layout); });
  window.addEventListener('scroll', function(){ cancelAnimationFrame(raf); raf = requestAnimationFrame(layout); }, {passive: true});
  window.addEventListener('load', layout);
})();

/* v399 Ask Honi hex fit: sizes the header, suggested questions, input row and footnote to the
   width the gold hex actually has at their height, so nothing pokes past the slanted edges. */
(function(){
  'use strict';
  var panel = document.querySelector('.askhoni-panel'), modal = document.getElementById('askHoniModal');
  if (!panel || !modal) return;
  var sels = ['.askhoni-head', '.askhoni-chips', '.askhoni-form', '.askhoni-foot'];
  var mq = window.matchMedia('(min-width:700px)');
  function els(){ return sels.map(function(s){ return panel.querySelector(s); }).filter(Boolean); }
  function fit(){
    var list = els();
    if (!mq.matches){ list.forEach(function(e){ e.style.removeProperty('width'); }); return; }
    for (var pass = 0; pass < 2; pass++){
      var P = panel.getBoundingClientRect(); if (!P.width) return;
      var W = P.width, cy = P.top + P.height / 2, half = P.height / 2;
      list.forEach(function(e){
        var r = e.getBoundingClientRect();
        var dy = Math.max(Math.abs(r.top - cy), Math.abs(r.bottom - cy));
        var hw = 0.495 * W - Math.min(1, dy / half) * 0.2475 * W;   /* hex half-width at that height */
        var w = Math.max(160, 2 * (hw - 0.085 * W));                 /* keep clear of the bevel */
        e.style.setProperty('width', Math.round(w) + 'px', 'important');
      });
    }
  }
  var t; function later(){ clearTimeout(t); t = setTimeout(fit, 60); }
  new MutationObserver(later).observe(modal, {attributes: true, attributeFilter: ['class'], subtree: true, childList: true});
  window.addEventListener('resize', later);
  fit();
})();
