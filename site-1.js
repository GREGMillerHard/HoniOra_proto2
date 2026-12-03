
(function(){
  'use strict';

  /* Two lines in the hero copy are forced to stay on a single visual line (or, for
     precedeLead, a fixed set of lines) rather than wrapping wherever the browser
     finds space: "UPGRADE / YOUR / RITUAL" (one word per line, via the <br> tags in
     the markup) and "HUGE pills and/or chalky, messy powders....Every morning?"
     (one unbroken line, desktop only -- it's hidden below the 1400px lite
     breakpoint). Both sit in a column whose width changes a lot across desktop
     widths, so a single hand-tuned font-size can't be trusted to always fit. This
     is the safety net, not the primary layout: for each, measure its real rendered
     width against its actual available column width at runtime, and only scale the
     font down, never up, just enough that nothing overflows. A hidden element (the
     HUGE-pills line on lite) measures 0 and is left alone. Re-runs on
     resize/orientation change and once the webfont swaps in, since either can
     change how wide the text renders. */
  // container.clientWidth includes that element's own left+right padding (box-sizing:
  // border-box means clientWidth already accounts for border-box, but padding is still
  // INSIDE clientWidth, not subtracted from it) -- so a padded container (like
  // .hero-copy-shift, which carries clamp(36px,5vw,72px) of padding) overstates the
  // space actually available to its children by that padding amount. This subtracts it
  // out so shrink-to-fit measurements below match the real visible width inside the box.
  var innerWidthOf = function(container){
    var cs = getComputedStyle(container);
    var pad = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
    return Math.max(0, container.clientWidth - pad);
  };
  var fitOneLine = function(id, minSize){
    var el = document.getElementById(id);
    if(!el) return;
    // walk up to the nearest block-level ancestor: a plain inline wrapper (like
    // .precede-huge, which only exists to hold this span plus its trailing <br>)
    // always reports clientWidth 0, so it can't be measured against directly.
    var container = el.parentElement;
    while(container && container.clientWidth === 0 && container !== document.body){
      container = container.parentElement;
    }
    if(!container) return;
    el.style.fontSize = ''; // back to the CSS-declared (max) size before measuring
    var available = innerWidthOf(container);
    var natural = el.scrollWidth;
    if(available > 0 && natural > available){
      var cssSize = parseFloat(getComputedStyle(el).fontSize);
      el.style.fontSize = Math.max(minSize || 14, Math.floor(cssSize * (available / natural) * 0.98)) + 'px';
    }
  };
  var fitHeroLines = function(){
    fitOneLine('precedeLead', 14);
    /* mobile-only duplicate of the line above (see .hero-precede-mobile in the
       markup/CSS): same shrink-only, measure-real-width safety net, since this
       copy sits in a differently-shifted column (.hero-img-col) with its own
       margin/padding quirks that a static clamp() alone can't be trusted to
       always clear. No-ops harmlessly above 1000px, where this element is
       display:none and both scrollWidth and clientWidth read 0. */
    fitOneLine('precedeLeadMobile', 14);
    /* this one's a much longer phrase sharing the same narrow column, so it needs
       room to shrink further than precedeLead ever should before it'd stop fitting
       on its one line -- 8px is still legible fine print, and only the tightest
       part of the desktop range (just above the 1400px breakpoint) ever needs it;
       by ~1900px+ it's back up near its normal 22px size. */
    fitOneLine('precedeHuge', 8);
    /* the HONIORA wordmark's clamp(60px,10.6vw,152px) is sized off the *viewport*,
       not the actual copy column it sits in -- at viewport widths just above the
       1400px lite breakpoint, the fixed 430px hero-lower right-padding plus the
       62.7%-wide image column can squeeze that copy column down to ~300px while
       the wordmark's vw formula is still nowhere near its 60px floor, so at those
       widths the wordmark overflows its column and, unlike precedeLead/precedeHuge
       above, had nothing stopping it from rendering past its box -- since it isn't
       wrapped in a table like .precede-table, the overflow doesn't stay centered
       in place, it grows the box rightward from the shared left edge, breaking
       the shared center line every other hero line sits on. Same shrink-only,
       measure-real-width safety net as the two lines above; 32px keeps it reading
       as a wordmark rather than body text even at its smallest. Runs before
       matchHeroTagWidth() below, which measures this element's *current* rendered
       size, so a shrink here is what the tag then matches. */
    fitOneLine('heroWordmark', 32);
    /* "Born in New Zealand > Made in USA" is forced to a single line via
       #bornMadeLine{white-space:nowrap} in the CSS above; without a shrink-to-fit
       safety net that nowrap would just overflow the column on narrow screens
       instead of wrapping. 8px matches precedeHuge's floor -- still legible as
       fine print at the letter-spacing this eyebrow style uses. */
    fitOneLine('bornMadeLine', 8);
  };

  /* On desktop, "MĀNUKA CREATINE PROTOCOL" matches the exact rendered pixel
     width of "HONI<i>ORA</i>" above it. Both already scale with the viewport, but off
     independent hand-tuned vw formulas in two different typefaces (a serif display
     face for the logo, a plain sans for the tag), so their widths only ever lined
     up by coincidence, not by design. Measuring instead of guessing a formula:
     build two off-screen probes carrying each element's *real* computed font
     (family, size, weight, style, letter-spacing all included, which a canvas
     measureText call would miss), read their true rendered width, then scale the
     tag's font-size by the ratio between the two. Desktop only (above the 1400px
     lite breakpoint) -- below that, the tag already has its own separate,
     unrelated size rules per breakpoint, left exactly as they were. */
  var measureRenderedWidth = function(text, sourceEl){
    var probe = document.createElement('span');
    var cs = getComputedStyle(sourceEl);
    probe.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;white-space:nowrap;'
      + 'font-family:' + cs.fontFamily + ';font-size:' + cs.fontSize + ';font-weight:' + cs.fontWeight
      + ';font-style:' + cs.fontStyle + ';letter-spacing:' + cs.letterSpacing;
    probe.textContent = text;
    document.body.appendChild(probe);
    var w = probe.getBoundingClientRect().width;
    document.body.removeChild(probe);
    return w;
  };
  var matchHeroTagWidth = function(){
    var tag = document.querySelector('.hero-tag');
    var logo = document.querySelector('.hero-logo');
    if(!tag || !logo) return;
    tag.style.fontSize = ''; // back to the CSS-declared size before measuring/re-measuring
    if(window.innerWidth > 1400 && logo){ // lite/hybrid bands have their own separate rules, untouched by this wordmark-matching step
      var logoSpan = logo.querySelector('span');
      var logoWidth = measureRenderedWidth('HONI', logo)
        + (logoSpan ? measureRenderedWidth(logoSpan.textContent, logoSpan) : 0);
      var tagNaturalWidth = measureRenderedWidth(tag.textContent, tag);
      if(logoWidth > 0 && tagNaturalWidth > 0){
        var tagSize = parseFloat(getComputedStyle(tag).fontSize);
        tag.style.fontSize = (tagSize * (logoWidth / tagNaturalWidth)) + 'px';
      }
    }
    /* (v48d) Safety net this function never had, now unconditional (not gated
       behind the >1400px check above, unlike the wordmark-matching it follows):
       matching the tag's size to the HONI<i>ORA</i> wordmark's width assumes the tag
       sits in a column roughly as wide as that wordmark -- true in the old
       side-by-side desktop layout, but not in the golden-hour hero's much
       narrower overlay card (.hero-copy-shift), where the wordmark itself
       renders far wider than the card. Below 1400px the tag was never
       JS-matched to anything at all, just left at its plain CSS-declared
       min(2.6vw,36px) -- fine in the old wide column that CSS rule was written
       for, but that plain size still overflows this narrower card's real
       width. Confirmed via Playwright both cases overflowed by a wide margin
       (scrollWidth vs the card's real inner width) at every width from
       1001px up. Re-checks against the tag's own container using scrollWidth
       (which correctly reflects a nowrap block's true rendered width even
       when it overflows -- unlike getBoundingClientRect().width, which for a
       block element just reports its assigned box width regardless of
       overflowing content) and shrinks further if needed, same pattern as
       fitOneLine() above. */
    var container = tag.parentElement;
    while(container && container.clientWidth === 0 && container !== document.body){
      container = container.parentElement;
    }
    if(container){
      var containerInner = innerWidthOf(container);
      if(containerInner > 0 && tag.scrollWidth > containerInner + 1){
        var currentSize = parseFloat(getComputedStyle(tag).fontSize);
        tag.style.fontSize = Math.floor(currentSize * (containerInner / tag.scrollWidth) * 0.98) + 'px';
      }
    }
  };

  /* "2 fizzy tablets & 1 glass of water & 60 sec." (#precedeFit) and "Born in
     New Zealand > Made in USA" (#bornMadeLine) both used to be small fine
     print sized off their own unrelated rules (a flat 10px for the former at
     this breakpoint, .hero .eyebrow's min(1.3vw,16px) for the latter) --
     nowhere near as wide as "MĀNUKA CREATINE PROTOCOL" above/below them in
     the same centred column. This grows each one to match .hero-tag's own
     rendered width (which matchHeroTagWidth above has already matched to the
     HONI<i>ORA</i> wordmark, so all three lines -- wordmark, tag, and these two --
     end up the same width). Same measure-then-scale approach as
     matchHeroTagWidth, just against a live element's current box instead of
     an off-screen probe of a second element, since .hero-tag is already
     on-page and already at its final size by the time this runs. Desktop
     only (matching matchHeroTagWidth's own scope) -- below the 1400px lite
     breakpoint .hero-tag isn't JS-matched to anything either, so there's no
     reliable width here to grow toward, and both lines keep their existing
     separate breakpoint rules untouched. Still clamped against the shared
     column's real available width as a safety net, in case rounding or a
     future copy change ever pushes the scaled result past it. */
  var matchLinesToTagWidth = function(){
    var fit = document.getElementById('precedeFit');
    var born = document.getElementById('bornMadeLine');
    var tag = document.querySelector('.hero-tag');
    [fit, born].forEach(function(el){ if(el) el.style.fontSize = ''; });
    // tag-width matching only makes sense once .hero-tag itself is JS-matched
    // to the wordmark (desktop, >1400px -- see matchHeroTagWidth's own scope
    // comment above). Below that, each line keeps its plain CSS-declared size
    // as the starting point instead.
    var wide = !!(tag && window.innerWidth > 1400);
    var targetWidth = wide ? tag.getBoundingClientRect().width : 0;
    [fit, born].forEach(function(el){
      if(!el) return;
      var cssSize = parseFloat(getComputedStyle(el).fontSize);
      var scaled = cssSize;
      if(wide && targetWidth > 0){
        var naturalWidth = measureRenderedWidth(el.textContent, el);
        if(naturalWidth > 0){ scaled = cssSize * (targetWidth / naturalWidth); }
      }
      el.style.fontSize = scaled + 'px';
      // Safety net, now unconditional (not just at the >1400px tag-matched
      // width): whatever size was just picked -- tag-matched, or just the
      // plain CSS default below 1400px -- must never render wider than the
      // real box actually has. This is what catches the 1001-1400px "hybrid"
      // band specifically: .hero-copy-shift's own padding (see innerWidthOf
      // above) eats hard into an already-narrow reserved column there, so the
      // flat/CSS-declared sizes for these lines can overflow it even though
      // nothing above tried to grow them.
      // (v48d) Fixed: this used to measure only el.getBoundingClientRect().width,
      // which for #bornMadeLine specifically (a block-level <p>) always reports
      // the box's ASSIGNED width, not the true rendered width of its nowrap
      // text -- a block box doesn't shrink-wrap to content, so it can't detect
      // its own overflow that way. The check silently never fired for
      // bornMadeLine, confirmed via Playwright: it was overflowing the
      // golden-hour hero's overlay card by 150px+ at some widths with this
      // safety net doing nothing. Switching to just el.scrollWidth fixes that,
      // but breaks the OTHER element this same code handles, #precedeFit (a
      // plain inline <span>, not inline-block) -- genuinely-inline elements
      // report scrollWidth as 0 in this browser regardless of overflow, so
      // el.scrollWidth alone would silently stop catching precedeFit's own
      // overflow instead. getBoundingClientRect().width is exactly backwards:
      // correct for the inline span (an inline box's rect IS its true content
      // extent), wrong for the block p. Taking the larger of the two covers
      // both element types with one check, since whichever metric is "wrong"
      // for a given element under-reports (0 or the assigned box width), never
      // over-reports.
      var container = el.parentElement;
      while(container && container.clientWidth === 0 && container !== document.body){
        container = container.parentElement;
      }
      if(!container) return;
      var containerInner = innerWidthOf(container);
      if(containerInner > 0){
        var renderedWidth = Math.max(el.scrollWidth, el.getBoundingClientRect().width);
        // +1px tolerance: same sub-pixel rounding slack as before.
        if(renderedWidth > containerInner + 1){
          el.style.fontSize = Math.floor(scaled * (containerInner / renderedWidth) * 0.99) + 'px';
        }
      }
    });
  };
  /* "HoniOra's Solution:" (.precede-solution) has no id and isn't matched to
     anything -- it just grows with the viewport via a flat min(3.8vw,48px) CSS
     rule. That's fine at full desktop widths where the reserved copy column is
     wide, but in the 1001-1400px hybrid band the column (and the padded box
     inside it) shrinks faster than 3.8vw does, so this line can overflow the
     box's real edge with no JS ever touching it. Same shrink-to-fit safety net
     as matchLinesToTagWidth's, just against the CSS size directly since there's
     no wider target to match here. */
  var capPrecedeSolution = function(){
    var el = document.querySelector('.precede-solution');
    if(!el) return;
    el.style.fontSize = '';
    var container = el.parentElement;
    while(container && container.clientWidth === 0 && container !== document.body){
      container = container.parentElement;
    }
    if(!container) return;
    var containerInner = innerWidthOf(container);
    if(!(containerInner > 0)) return;
    var renderedWidth = el.getBoundingClientRect().width;
    if(renderedWidth > containerInner + 1){
      var cssSize = parseFloat(getComputedStyle(el).fontSize);
      el.style.fontSize = Math.floor(cssSize * (containerInner / renderedWidth) * 0.99) + 'px';
    }
  };

  /* scales "FROM AOTEAROA : THE LAND OF THE LONG WHITE CLOUD" to span the full
     width of its own box (left:0/right:0 in the CSS, so clientWidth here already
     IS the available width minus the box's own padding) -- same measure-then-
     scale approach as matchHeroTagWidth above, just filling a box instead of
     matching another element. On a narrow screen, filling the width at one line
     would force the text below a legible size (a 14px floor) -- when that
     happens this instead holds the 14px floor and lets the line wrap, rather
     than shrinking further or silently overflowing past the image edge. */
  var fitManukaCaption = function(){
    var cap = document.getElementById('manukapanCaption');
    if(!cap) return;
    cap.style.fontSize = ''; // back to the CSS-declared size before measuring/re-measuring
    cap.style.whiteSpace = 'nowrap';
    var cs = getComputedStyle(cap);
    var padding = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
    var available = cap.clientWidth - padding;
    var natural = measureRenderedWidth(cap.textContent, cap);
    var FLOOR = 10, CEIL = 160;
    /* always stays on one line, lite site included -- if filling the width would
       drop it below a sane legibility floor, hold the floor size and let the
       text run right out to the box edge rather than wrapping to a second line. */
    if(available > 0 && natural > 0){
      var baseSize = parseFloat(cs.fontSize);
      var newSize = baseSize * (available / natural);
      cap.style.fontSize = Math.max(FLOOR, Math.min(newSize, CEIL)) + 'px';
    }
  };

  /* (v50) centerTubeCap() removed -- it was ported from the vNNN line's own
     golden-hour-era v408 change to keep the tube shot (in its own separate
     column from the video, under the v46-48 hero-banner split) centred on the
     frame. Now that video and tube live back together in one .hero-img-col
     column (matching vNNN's v409 revert), the tube centres itself the same
     declarative way v409 does -- .hero-lower's align-items:stretch plus
     margin:auto 0 on .hero-tube-shot -- with no JS needed. */
  /* v105 (user request): on desktop, MANUKA CREATINE PROTOCOL is scaled to the exact rendered
     width of the HONIORA wordmark above it. Runs last, after the older fitting steps, so the
     lines those steps size off the tag keep their current sizes. */
  var matchTagToWordmark = function(){
    var T = document.querySelector('.hero .hero-tag'), L = document.getElementById('heroWordmark');
    if(!T || !L) return;
    T.style.marginLeft = ''; T.style.marginRight = '';
    if(window.innerWidth <= 1000) return;
    var textW = function(el){ var r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().width; };
    T.style.whiteSpace = 'nowrap';
    var lw = textW(L), tw = textW(T);
    if(!(lw > 0 && tw > 0)) return;
    var fs = parseFloat(getComputedStyle(T).fontSize);
    T.style.fontSize = (fs * lw / tw) + 'px';
    tw = textW(T); fs = parseFloat(getComputedStyle(T).fontSize);
    if(Math.abs(tw - lw) > 1) T.style.fontSize = (fs * lw / tw) + 'px';
    var cw = T.clientWidth, zb = T.closest('.hero-copy-shift'), z = (zb && parseFloat(zb.style.zoom)) || 1;
    lw = lw / z; /* v131: Range widths are zoomed, clientWidth and margins are not */
    if(lw > cw){ var m = ((cw - lw) / 2) + 'px'; T.style.marginLeft = m; T.style.marginRight = m; }
  };
  var fitHeroAll = function(){ fitHeroLines(); matchHeroTagWidth(); matchLinesToTagWidth(); capPrecedeSolution(); fitManukaCaption(); matchTagToWordmark(); };
  fitHeroAll();
  window.addEventListener('resize', fitHeroAll, {passive:true});
  window.addEventListener('orientationchange', fitHeroAll);
  if(document.fonts && document.fonts.ready){ document.fonts.ready.then(fitHeroAll); }

  /* (user request) scroll-scrubbed typewriter for the beekeepers banner caption.
     Types in as the banner rises into view, and un-types if the visitor scrolls
     back up. Letters are spans with aria-hidden, the full line sits on the <p>
     as aria-label. Skipped entirely under prefers-reduced-motion. */
  (function(){
    var cap = document.getElementById('manukapanCaption');
    if(!cap) return;
    if(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var txt = cap.textContent;
    cap.setAttribute('aria-label', txt);
    cap.textContent = '';
    var chars = [];
    for(var i = 0; i < txt.length; i++){
      var sp = document.createElement('span');
      sp.className = 'tw-c';
      sp.setAttribute('aria-hidden', 'true');
      sp.textContent = txt.charAt(i);
      cap.appendChild(sp);
      chars.push(sp);
    }
    var shown = -1, ticking = false;
    var update = function(){
      ticking = false;
      var vh = window.innerHeight || document.documentElement.clientHeight;
      var top = cap.getBoundingClientRect().top;
      var startY = vh * 0.95, endY = vh * 0.4;
      var p = (startY - top) / (startY - endY);
      p = Math.max(0, Math.min(1, p));
      var n = Math.round(p * chars.length);
      if(n === shown) return;
      shown = n;
      for(var j = 0; j < chars.length; j++){ chars[j].classList.toggle('on', j < n); }
    };
    var req = function(){ if(!ticking){ ticking = true; window.requestAnimationFrame(update); } };
    window.addEventListener('scroll', req, {passive:true});
    window.addEventListener('resize', req, {passive:true});
    update();
  })();

  var hdr = document.getElementById('hdr');
  var onScroll = function(){ hdr.classList.toggle('stuck', window.scrollY > 40); };
  onScroll(); window.addEventListener('scroll', onScroll, {passive:true});

  /* the two burgers each pin open their own .burger-drop popup -- the old
     full-height sliding two-column panels (.mobilemenu/.mm-col) they used to
     control are gone, and this popup is now the only nav menu, at every
     screen width. Behaviour: hovering a burger previews its popup on
     hover-capable devices, and moving the mouse straight down off the burger
     into the popup itself keeps it visible (handled purely in CSS, see the
     .burger-drop / .burger:hover + .burger-drop rules above), so a mouse
     user can pick a link on rollover alone, with no click needed at all.
     Clicking (or tapping) a burger PINS its popup open regardless of mouse
     position, independently of the other burger -- both can be pinned open
     at once, so the visitor can compare both lists before choosing. Clicking
     a link in EITHER popup always closes BOTH (a choice has been made and
     that nav is actioned), same as clicking one of the two mini reserve
     hexes or clicking anywhere else on the page. No body-scroll lock here --
     the popup is a small dropdown, not a full-screen panel. */
  (function(){
    var burgerLeft = document.getElementById('burgerLeft'), burgerRight = document.getElementById('burgerRight');
    var dropLeft = document.getElementById('burgerDropLeft'), dropRight = document.getElementById('burgerDropRight');
    function closeAll(){
      dropLeft.classList.remove('open');
      dropRight.classList.remove('open');
      burgerLeft.setAttribute('aria-expanded','false');
      burgerRight.setAttribute('aria-expanded','false');
    }
    function wire(burger, drop){
      burger.addEventListener('click', function(e){
        var wasOpen = drop.classList.contains('open');
        if (wasOpen){
          drop.classList.remove('open');
          burger.setAttribute('aria-expanded','false');
        } else {
          drop.classList.add('open');
          burger.setAttribute('aria-expanded','true');
        }
        e.stopPropagation();
      });
      drop.querySelectorAll('a').forEach(function(a){
        a.addEventListener('click', closeAll);
      });
    }
    wire(burgerLeft, dropLeft);
    wire(burgerRight, dropRight);
    /* the two top mini reserve hexes (RESERVE PROTOCOL / RESERVE TEST TUBE)
       sit outside both popups -- clicking one while a popup is pinned open
       should close it, same as clicking a link inside the popup itself. */
    document.querySelectorAll('.hexbtn-m-link').forEach(function(a){
      a.addEventListener('click', closeAll);
    });
    /* clicking anywhere outside an open popup (or its own burger) dismisses
       it -- the click-outside-to-dismiss half of "remain on click ... till
       choice is made". */
    document.addEventListener('click', function(e){
      if (e.target.closest('.burger-drop') || e.target.closest('.burger')) return;
      closeAll();
    });
  })();

  /* ---------- burger inset from the hex's live width, and burger-drop popups
     tracking the burger's live position (v100) ----------
     Below 1001px the burger now sits between its hex and the logo, and the hex
     sits flush at the true edge -- both position:absolute (see the CSS above).
     The hex's own rendered width varies continuously with viewport width via
     clamp(), so there's no single fixed inset that keeps the burger clear of it
     at every size the way the >=1001px block's one calc(50% + 159px) value can
     (that only has to hold across a range where the logo's size is fixed).
     Instead this measures each hex's real width live and sets its burger's
     left/right inset to hexWidth + a fixed gap, on load and on resize --
     the same live-measurement approach already used elsewhere on this page
     (the hero gold-keyline fan, centerActivesUnderBorn()). At 1001px+ every
     inline style this sets is cleared so the desktop block's own calc()-based
     CSS rules take back over untouched -- this function only ever acts below
     that breakpoint.
     The two burger-drop popups are deliberately left OUT of this live
     repositioning (v100 had them tracking the burger's own, now more central,
     position -- which pulled both popups inward and let them overlap in the
     middle on a narrow phone with both pinned open at once, reported against
     an iPhone 15 screenshot). Left as plain left:0/right:0 in the CSS above,
     each popup now hugs the true screen edge, same side as its own hex --
     the maximum separation available, which keeps a real gap between them at
     every width in this breakpoint (each is capped at 45vw, so two side by
     side can use at most 90vw, always leaving room) instead of tracking the
     burger inward. */
  (function(){
    var burgerLeft = document.getElementById('burgerLeft'), burgerRight = document.getElementById('burgerRight');
    var dropLeft = document.getElementById('burgerDropLeft'), dropRight = document.getElementById('burgerDropRight');
    var hexLeft = document.querySelector('.hexbtn-m.nav-hex-mobile-left');
    var hexRight = document.querySelector('.hexbtn-m.nav-hex-mobile-right');
    var navbar = document.querySelector('.navbar');
    if (!burgerLeft || !burgerRight || !dropLeft || !dropRight || !hexLeft || !hexRight || !navbar) return;

    /* Grid snap at every width. The header texture is a 51 x 29.44px tile centred on the
       header: flat-top hex cells 34 wide x 29.44 tall. Column A cells have their centres at
       50% +/- (25.5 + 51k) and y = 29.44n. Column B cells sit at 50% +/- 51k and
       y = 14.72 + 29.44m. Each plus hex is exactly one cell, so the row is picked from the
       navbar height (nearest cell row to the middle) and the column from that row.
       Above 1000px the target is the 229.5px cell used on desktop. Below it, the cell
       nearest the logo that still clears the logo and its Reserve hex is used. */
    function snap(){
      var W = navbar.clientWidth, H = navbar.clientHeight, mid = W / 2;
      var ys = [14.72, 29.44, 44.16], cy = ys[0];
      for (var i = 1; i < ys.length; i++){ if (Math.abs(ys[i] - H / 2) < Math.abs(cy - H / 2)) cy = ys[i]; }
      var colA = (cy === 29.44);
      var offs = [];
      for (var k = (colA ? 0 : 1); k < 12; k++) offs.push(colA ? 25.5 + 51 * k : 51 * k);
      var c = null;
      if (W > 1000){
        c = offs[0];
        for (var q = 1; q < offs.length; q++){ if (Math.abs(offs[q] - 229.5) <= Math.abs(c - 229.5)) c = offs[q]; }
      } else {
        /* Mobile: ignore the texture grid and sit each plus hex in the gap between
           the Reserve hex's inner edge and the logo. Clearing the Reserve hex is the
           hard constraint (never clash with the big outside hexes), so hold a fixed
           margin off it and let the hex slide toward the logo on tighter widths. */
        var logo = document.querySelector('.brand-mobile img');
        var logoHalf = logo ? logo.offsetWidth / 2 : 110;
        var hnL = mid - (hexLeft.offsetLeft + hexLeft.offsetWidth);
        var hnR = hexRight.offsetLeft - mid;
        var hn = Math.min(hnL, hnR);
        var HALF = 17, HEXGAP = 9;
        c = hn - HALF - HEXGAP;                 // outer edge sits HEXGAP clear of the hex
        var lmin = logoHalf * 0.94 + HALF + 2;  // don't bury it in the logo glyphs if there is room
        if (c < lmin) c = lmin;
        if (c > hn - HALF - 2) c = hn - HALF - 2; // but hex clearance wins when the width is tight
        if (c < HALF + 2) c = HALF + 2;
      }
      var edge = (c - 17) + 'px';
      burgerLeft.style.left = 'auto';
      burgerLeft.style.right = 'calc(50% + ' + edge + ')';
      burgerRight.style.right = 'auto';
      burgerRight.style.left = 'calc(50% + ' + edge + ')';
      burgerLeft.style.top = burgerRight.style.top = (cy - 14.72) + 'px';
      /* v378: popup position now set by nav-hex.js (hex nav) */
    }

    function positionAll(){ snap(); }

    positionAll();
    window.addEventListener('resize', function(){
      clearTimeout(positionAll._t);
      positionAll._t = setTimeout(positionAll, 150);
    });
    window.addEventListener('load', positionAll);
  })();

  /* ---------- accurate in-page anchor scrolling ----------
     every image on the page carries explicit width/height, so the browser
     reserves its space immediately from markup and layout does not shift
     as lazy images arrive. the one remaining source of late movement is
     the Inter webfont: it swaps in after the fallback system font first
     paints, and can reflow copy just enough to nudge sections below it.
     so: scroll immediately (feels instant, one click), then once the font
     has actually finished loading, silently re-check the target and
     nudge into place only if it truly drifted. a ScrollTrigger refresh
     runs at both points so the pinned "unit" section's height is
     accounted for too. */
  (function(){
    function headerOffset(){
      return hdr.getBoundingClientRect().height + 18;
    }
    function scrollToHash(hash){
      var el = document.querySelector(hash);
      if (!el) return;
      /* #problem (05 / Creatine) and #pomma (10 / Pomma+ & Urolithin A) land tight
         under the nav instead of the large gap every other section link leaves --
         every .sec carries clamp(80px,11vw,152px) (64px flat on phones) of top
         padding before any visible content. Stay targeted on the section itself
         (its reveal-on-scroll children can carry a transient transform mid-animation
         that would throw off a measurement taken on a child), but net that padding
         out of the offset, read live via getComputedStyle so it tracks the current
         viewport's clamp()/breakpoint value automatically. #pomma's own .pomma-box
         then adds its own internal padding on top of that, same as #livaux's own
         box, which is what keeps its eyebrow from landing jammed right under the
         header the way #problem's own (box-less) eyebrow does. */
      function targetOffset(){
        var base = headerOffset();
        if (hash !== '#problem' && hash !== '#pomma' && hash !== '#lemon' && hash !== '#science' && hash !== '#pack' && hash !== '#triad' && hash !== '#glp1' && hash !== '#taste') return base;
        var pad = parseFloat(getComputedStyle(el).paddingTop) || 0;
        return base - pad - ((hash === '#pack' || hash === '#taste') ? 7 : 0);
      }
      function place(){
        if (window.ScrollTrigger && typeof window.ScrollTrigger.refresh === 'function'){
          window.ScrollTrigger.refresh();
        }
        /* #protocol: land with the tablet pair right under the nav bar (the section's own
           top edge sits above it), measured on the tablet-roll box, which carries no transform. */
        /* #rita: the full-bleed photo starts flush under the nav bar. */
        /* v127 #ritual: land with the 02 / THE RITUAL eyebrow ~18px under the nav bar */
        if (hash === '#ritual'){
          var reb = el.querySelector('.eyebrow') || el;
          var rty = 0;
          try { var rp = reb.closest('.rv'); var rtf = rp ? getComputedStyle(rp).transform : 'none'; rty = (rtf && rtf !== 'none') ? new DOMMatrix(rtf).m42 : 0; } catch(_){ rty = 0; }
          return Math.max(0, reb.getBoundingClientRect().top - rty + window.scrollY - (hdr.getBoundingClientRect().bottom + 18));
        }
        if (hash === '#rita') return Math.max(0, el.getBoundingClientRect().top + window.scrollY - hdr.getBoundingClientRect().bottom);
        /* #honiblogtop: eyebrow sits ~27px under the nav bar. */
        if (hash === '#honiblogtop'){
          /* measure on the section (the eyebrow sits in a .rv block that carries a transient reveal transform) */
          var bs = document.getElementById('honiblog');
          var bpad = parseFloat(getComputedStyle(bs).paddingTop) || 0;
          return Math.max(0, bs.getBoundingClientRect().top + window.scrollY + bpad - (hdr.getBoundingClientRect().bottom + 27));
        }
        /* #mitoq: the dark box sits flush under the nav bar. Measured from the section
           (the box itself is a .rv block with a transient reveal transform). */
        /* #nitric-oxide: eyebrow sits ~12px under the nav bar. */
        if (hash === '#nitric-oxide'){
          var npad = parseFloat(getComputedStyle(el).paddingTop) || 0;
          return Math.max(0, el.getBoundingClientRect().top + window.scrollY + npad - (hdr.getBoundingClientRect().bottom + 12));
        }
        /* v47 #store (RESERVE PROTOCOL hex and other store links): land with the PRE-LAUNCH eyebrow ~120px under the nav bar on desktop, 24px on phones (per the user's screengrab) */
        if (hash === '#store'){
          var seb = el.querySelector('.eyebrow');
          var spad = parseFloat(getComputedStyle(el).paddingTop) || 0;
          var sgap = window.innerWidth > 1000 ? 120 : 24;
          var sEbOff = seb ? (seb.getBoundingClientRect().top - el.getBoundingClientRect().top) : spad;
          return Math.max(0, el.getBoundingClientRect().top + window.scrollY + sEbOff - (hdr.getBoundingClientRect().bottom + sgap));
        }
        /* v112 #hytolive: land with the top of the Hytolive text box ~18px under the nav bar */
        if (hash === '#hytolive' || hash === '#affron' || hash === '#synapsa'){
          var hbx = el.querySelector('.livaux-box') || el;
          var hbt = 0;
          try { var hbf = getComputedStyle(hbx).transform; hbt = (hbf && hbf !== 'none') ? new DOMMatrix(hbf).m42 : 0; } catch(_){ hbt = 0; }
          return Math.max(0, hbx.getBoundingClientRect().top - hbt + window.scrollY - (hdr.getBoundingClientRect().bottom + 18));
        }
        /* v103 #nmn: land with the top of the NMN molecule ~24px under the nav bar */
        if (hash === '#nmn'){
          var nm = el.querySelector('.nmn-mol') || el;
          var nty = 0;
          try { var ntf = getComputedStyle(nm).transform; nty = (ntf && ntf !== 'none') ? new DOMMatrix(ntf).m42 : 0; } catch(_){ nty = 0; }
          return Math.max(0, nm.getBoundingClientRect().top - nty + window.scrollY - (hdr.getBoundingClientRect().bottom + 24));
        }
        /* v83 #pack (Format): land with the 13 / FORMAT eyebrow ~13px under the nav bar, pack mid-screen (per the user's screengrab) */
        if (hash === '#pack'){
          var feb = el.querySelector('.eyebrow') || el;
          var fty = 0;
          try { var fp = feb.closest('.rv'); var ftf = fp ? getComputedStyle(fp).transform : 'none'; fty = (ftf && ftf !== 'none') ? new DOMMatrix(ftf).m42 : 0; } catch(_){ fty = 0; }
          return Math.max(0, feb.getBoundingClientRect().top - fty + window.scrollY - (hdr.getBoundingClientRect().bottom + 13));
        }
        /* v80 #vib: land with the THE HONEY BEE eyebrow ~24px under the nav bar (per the user's screengrab) */
        if (hash === '#vib'){
          var veb = el.querySelector('.eyebrow') || el;
          var vty = 0;
          try { var vp = veb.closest('.rv'); var vtf = vp ? getComputedStyle(vp).transform : 'none'; vty = (vtf && vtf !== 'none') ? new DOMMatrix(vtf).m42 : 0; } catch(_){ vty = 0; }
          return Math.max(0, veb.getBoundingClientRect().top - vty + window.scrollY - (hdr.getBoundingClientRect().bottom + 24));
        }
        /* #oxystorm: land with the top of the OxyStorm text box ~18px under the nav bar */
        if (hash === '#oxystorm'){
          var abox = el.querySelector('.livaux-box') || el;
          var aty = 0;
          try { var atf = getComputedStyle(abox).transform; aty = (atf && atf !== 'none') ? new DOMMatrix(atf).m42 : 0; } catch(_){ aty = 0; }
          return Math.max(0, abox.getBoundingClientRect().top - aty + window.scrollY - (hdr.getBoundingClientRect().bottom + 18));
        }
        /* v77 #oxxynea: land with the top of the Oxxynea text box ~25px under the nav bar (per the user's screengrab) */
        if (hash === '#oxxynea'){
          var obox = el.querySelector('.livaux-box') || el;
          var oty = 0;
          try { var otf = getComputedStyle(obox).transform; oty = (otf && otf !== 'none') ? new DOMMatrix(otf).m42 : 0; } catch(_){ oty = 0; }
          return Math.max(0, obox.getBoundingClientRect().top - oty + window.scrollY - (hdr.getBoundingClientRect().bottom + 25));
        }
        /* v42 #lactospore: land with the white LactoSpore box centred in the space under the nav bar (per the user's screengrab) */
        if (hash === '#lactospore'){
          var lpad = parseFloat(getComputedStyle(el).paddingTop) || 0;
          var lbox = el.querySelector('.livaux-box');
          var lh = lbox ? lbox.offsetHeight : 0;
          var navB = hdr.getBoundingClientRect().bottom;
          var lgap = Math.max(16, (window.innerHeight - navB - lh) / 2);
          return Math.max(0, el.getBoundingClientRect().top + window.scrollY + lpad - (navB + lgap));
        }
        if (hash === '#mitoq' || hash === '#livaux' || hash === '#cgp' || hash === '#feiolix' || hash === '#vasodrive' || hash === '#careflow' || hash === '#pomma'){
          var mpad = parseFloat(getComputedStyle(el).paddingTop) || 0;
          return Math.max(0, el.getBoundingClientRect().top + window.scrollY + mpad - (hdr.getBoundingClientRect().bottom + 1));
        }
        /* #eriomin: land with the lemon photo (the .lemon-roll above the Eriomin copy) ~43px under the nav bar. */
        if (hash === '#eriomin'){
          var lr = el.previousElementSibling && el.previousElementSibling.classList.contains('lemon-roll') ? el.previousElementSibling : el;
          var lty = 0;
          try { var ltf = getComputedStyle(lr).transform; lty = (ltf && ltf !== 'none') ? new DOMMatrix(ltf).m42 : 0; } catch(_){ lty = 0; }
          return Math.max(0, lr.getBoundingClientRect().top - lty + window.scrollY - (hdr.getBoundingClientRect().bottom + 43));
        }
        /* #honeytop: the honeycomb hero photo starts flush under the nav bar. */
        if (hash === '#honeytop'){
          var hh = document.getElementById('honeyHero');
          if (hh) return Math.max(0, hh.getBoundingClientRect().top + window.scrollY - hdr.getBoundingClientRect().bottom);
        }
        /* #matrix: the In The Mix banner sits ~30px under the nav bar. */
        if (hash === '#matrix'){
          var xpad = parseFloat(getComputedStyle(el).paddingTop) || 0;
          return Math.max(0, el.getBoundingClientRect().top + window.scrollY + xpad - (hdr.getBoundingClientRect().bottom + 30));
        }
        if (hash === '#protocol'){
          var roll = el.querySelector('.tablet-roll');
          /* v127: the cutout PNG has transparent space above the pack (120 of 490 px); land with the visible pack top 17px under the nav */
          if (roll){ var rr = roll.getBoundingClientRect(); return Math.max(0, rr.top + rr.height * (7/918) + window.scrollY - (hdr.getBoundingClientRect().bottom + 17)); } /* v215: hex art has ~7/918 clear space above the sachet */
        }
        return Math.max(0, el.getBoundingClientRect().top + window.scrollY - targetOffset());
      }
      window.scrollTo({ top: place(), behavior: 'smooth' });
      /* the correction below must never fire a refresh+scrollTo while the
         first smooth scroll is still animating: on long pages (the pack
         section's pinned ingredient stage adds a lot of scroll distance)
         ScrollTrigger.refresh() mid-flight can fight the browser's own
         smooth-scroll animation and strand the page partway there. so wait
         for the scroll to actually go quiet (three unchanged animation
         frames) before measuring/correcting, not just a flat timer. */
      function whenScrollSettled(cb){
        var last = window.scrollY, stable = 0;
        function tick(){
          var cur = window.scrollY;
          if (cur === last){
            stable++;
            if (stable >= 8){ cb(); return; }
          } else {
            stable = 0;
            last = cur;
          }
          requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      }
      var fontsReady = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
      fontsReady.then(function(){
        /* v83: long jumps (e.g. Format, past the pinned stages) could strand partway when lazy
           content resized the page mid-scroll. Re-measure and correct up to 4 times; the last
           pass is instant so the link always lands. */
        var tries = 0;
        (function correct(){
          whenScrollSettled(function(){
            var top = place();
            if (Math.abs(window.scrollY - top) > 3 && tries < 4){
              tries++;
              window.scrollTo({ top: top, behavior: tries >= 3 ? 'instant' : 'smooth' });
              correct();
            }
          });
        })();
      });
    }
    document.addEventListener('click', function(e){
      var a = e.target.closest('a[href^="#"]');
      if (!a) return;
      var hash = a.getAttribute('href');
      if (!hash || hash === '#' || hash === '#top'){
        if (hash === '#top'){
          e.preventDefault();
          if (window.ScrollTrigger && typeof window.ScrollTrigger.refresh === 'function') window.ScrollTrigger.refresh();
          window.scrollTo({ top: 0, behavior: 'smooth' });
          history.pushState(null, '', hash);
        }
        return;
      }
      var el = document.querySelector(hash);
      if (!el) return;
      e.preventDefault();
      scrollToHash(hash);
      history.pushState(null, '', hash);
    });
  })();

  /* hex nav dropdown previews (.hexdrop) show on :hover/:focus-within. A click
     clears the :focus-within half (blur, below) but NOT the :hover half -- the
     header is position:fixed, so the button the visitor just clicked stays put
     under their actual mouse cursor even after the page smooth-scrolls away,
     and a real cursor doesn't move on its own just because the page did. Left
     alone, that pins the popup open over whatever the click navigated to (or
     the Ask Honi modal that just opened) until the visitor's mouse physically
     leaves the button. js-hexdrop-suppress force-hides the dropdown the
     instant its trigger is clicked, mouse hover included, and lifts again the
     moment the mouse actually leaves that trigger, so the very next normal
     hover still opens it -- this is a one-shot override on the click that just
     happened, not a lasting change to how the dropdown behaves. */
  document.addEventListener('click', function(e){
    var item = e.target.closest('.hexnav-item');
    if (!item) return;
    item.blur();
    item.classList.add('js-hexdrop-suppress');
    item.addEventListener('mouseleave', function clearSuppress(){
      item.classList.remove('js-hexdrop-suppress');
      item.removeEventListener('mouseleave', clearSuppress);
    });
  });

  var bw = document.getElementById('bubbles');
  for (var i=0;i<24;i++){
    var b = document.createElement('div');
    b.className = 'bub';
    var s = 3 + Math.random()*13;
    b.style.width = s+'px'; b.style.height = s+'px';
    b.style.left = Math.random()*100+'%';
    b.style.animationDuration = (11 + Math.random()*16)+'s';
    b.style.animationDelay = (-Math.random()*22)+'s';
    bw.appendChild(b);
  }

  /* ---------- map lightbox ---------- */
  (function(){
    var trig = document.getElementById('mapTrigger'),
        box  = document.getElementById('mapLightbox'),
        close = document.getElementById('lightboxClose');
    if (!trig || !box) return;
    function openBox(){ box.classList.add('open'); document.body.style.overflow = 'hidden'; }
    function closeBox(){ box.classList.remove('open'); document.body.style.overflow = ''; }
    trig.addEventListener('click', openBox);
    close.addEventListener('click', closeBox);
    box.addEventListener('click', function(e){ if (e.target === box) closeBox(); });
    document.addEventListener('keydown', function(e){ if (e.key === 'Escape') closeBox(); });
  })();

  /* ---------- founders gift pack lightbox ---------- */
  (function(){
    var trigs = document.querySelectorAll('.js-gift-trigger'),
        box  = document.getElementById('giftLightbox'),
        close = document.getElementById('giftLightboxClose');
    if (!trigs.length || !box) return;
    function openBox(){ box.classList.add('open'); document.body.style.overflow = 'hidden'; }
    function closeBox(){ box.classList.remove('open'); document.body.style.overflow = ''; }
    trigs.forEach(function(trig){ trig.addEventListener('click', openBox); trig.addEventListener('keydown', function(e){ if ((e.key === 'Enter' || e.key === ' ') && trig.tagName !== 'BUTTON'){ e.preventDefault(); openBox(); } }); });
    box.addEventListener('click', closeBox);
    document.addEventListener('keydown', function(e){ if (e.key === 'Escape') closeBox(); });
  })();

  /* ---------- Ask Honi assistant ---------- */
  (function(){
    var abtn = document.getElementById('askHoniBtn'),
        amod = document.getElementById('askHoniModal'),
        aclose = document.getElementById('askHoniClose'),
        athread = document.getElementById('askHoniThread'),
        aform = document.getElementById('askHoniForm'),
        ainput = document.getElementById('askHoniInput'),
        achips = document.getElementById('askHoniChips');
    if (!abtn || !amod) return;

    var AH_KB = [
      {k:["actazin", "green kiwifruit", "green kiwi", "actinidin"],
       a:"Actazin Green Kiwifruit: Livaux&#x27;s green partner, whole from the fruit.<br>HONIORA carries 600 mg of Actazin® green kiwifruit per serving. In a randomised, double-blind, placebo-controlled trial of 43 healthy adults, 600 mg a day over 28 days improved Bristol stool form against placebo, with good tolerability.<br><span class=\"ah-src\">Source: Ingredient science actazin.com</span><br>Actazin® is a freeze-dried whole-fruit powder, not an extract. Low-temperature drying keeps the green kiwifruit&#x27;s own fibre, polyphenols and the natural actinidin enzyme, rather than one isolated compound.<br>01The green half of a kiwi pair. Livaux® gold feeds the microbiome. Actazin® green keeps things moving. Both come from the same New Zealand fruit science and the same maker, dosed together as one gut system rather than two separate additions.<br>02Grown in New Zealand. Actazin® is made from non-GMO New Zealand green kiwifruit by Anagenix, the same house as Livaux®.<br><span class=\"ah-src\">Source: Ingredient sourcing actazin.com</span><br>03Whole fruit, fibre and enzyme together. Kiwifruit fibre, the hemicellulose, cellulose and pectin, helps bulk stool and ease transit, carried alongside the fruit&#x27;s polyphenols and its natural actinidin enzyme.<br>04A gentle route to regularity. Green kiwifruit and its freeze-dried powder carry a notified FSANZ food-health relationship for supporting normal bowel function. Actazin® is positioned as a gentle option, not a stimulant laxative.<br>Ingredient-level evidence, see the evidence note<br>. Trial figures above are as reported by the ingredient&#x27;s maker, Anagenix: a 600 mg daily dose of Actazin® improved Bristol stool form versus placebo over 28 days in 43 healthy adults. Effect sizes are not published on the supplier page, so the full study should be confirmed before any specific number is repeated. Bloating, gas and microbiome effects are not established for Actazin® and are not claimed here.<br><span class=\"ah-src\">Source: Supporting research actazin.com/science</span>"},
      {k:["zynamite", "zynamite s", "mango leaf", "mental energy"],
       a:"Zynamite® S: Mango leaf for fast, caffeine-free mental energy.<br>HONIORA carries 100 mg of Zynamite® S per serving, the dose used in its clinical study. It is a water-soluble extract of mango leaf (Mangifera indica) from Nektium, standardised to 60% mangiferin, built to dissolve clear in a drink.<br>Mental energy means thinking faster, holding focus and lifting mood, without caffeine.<br>01Works in 30 minutes. In a trial of 88 adults, a single 100 mg dose improved mood and cut fatigue from the first measurement at 30 minutes, against placebo.<br>02Faster processing. Processing speed rose 25% and complex task handling 21% on the Trail Making Test after one dose.<br>03Steadier mood, less fatigue. Mood improved 24% and fatigue fell 26% over five hours, with better selective attention on the Stroop test.<br>04Water-soluble and neutral. Nektium built Zynamite S to dissolve clear and taste neutral in a drink, so it fits the glass without haze.<br><span class=\"ah-src\">Source: Trial results are reported by the manufacturer, Nektium, and its US distributor PLT Health Solutions, from a single study of 88 adults; studies on file. These statements have not been evaluated by the FDA. This product is not intended to diagnose, treat, cure or prevent any disease. Zynamite is a trade mark of Nektium. Supporting research Pharmaceuticals 2026</span><br><span class=\"ah-src\">Source: Supplier data PLT Health</span>"},
      {k:["lemon water", "lemonwater", "lemon"],
       a:"Everything lemon water<br>But at measured dose.<br>Lemon water is a great habit to start your day, built on four real, age-old mechanisms.<br>The issue is your dosage: A randomly squeezed half lemon delivers wildly variable amounts of everything you desire, while also bathing your teeth enamel in an unbuffered acid on the way.<br>HONIORA delivers beyond the same four pathways with consistent, controlled beneficial amounts while also helping reduce your exposure to the risk of tooth enamel damage.<br>01<br>Digestive priming<br>The sour hit and organic acid profile trigger the cephalic phase of digestion: saliva, gastrin release, stomach acid readiness and hepatic bile flow.<br>02<br>Metabolic alkalinisation<br>Acidic in the glass, alkaline in the body. Organic citrates run through the Krebs cycle in the liver and leave bicarbonate residues behind them.<br>03<br>Rehydration and osmotic flow<br>Water with trace minerals and organic acids moves across the intestinal membrane faster than water alone, after a night of respiratory water loss.<br>04<br>The Yuzu powered Citrus terpene wake-up<br>Volatile terpenes, limonene and citral among them, are an immediate sensory signal. The nose registers morning before the stomach does.<br>The pathwayIn a glass of lemon waterIn a HONIORA serving<br>Organic acid drive and gastric priming<br>Natural citric and malic acid, in whatever quantity that lemon happened to hold.<br>Citric acid anhydrous 1,917 mg and malic acid anhydrous 227 mg. Stimulates the cephalic-gastric reflex and gastrin secretion.<br>Alkaline buffering<br>Free citric acid, with no buffer.<br>Sodium bicarbonate 932 mg and potassium bicarbonate 1,113 mg neutralise the acids in the glass, leaving sodium and potassium citrate and malate.<br>Gut and morning motility<br>Trace citrus pectin.<br>Livaux® 682.5 mg, Feiolix® 1,150 mg and 1,500 mg MGO 850+ Mānuka with Fiberest® HF. Prebiotic fibre and polyphenols for morning peristalsis.<br>Vascular protection and circulation<br>About 18 mg of vitamin C.<br>VasoDrive-AP® 508 mg, cGP-Pro® Blackcurrant 100 mg, Careflow® 100 mg and vitAlign® 60 mg. Micro-vascular support, rather than basic ascorbic acid.<br>PLUS the power of ...<br>Eriomin® Lemon Flavonoid Extract<br>Fytexia / Glycemic SupportMetabolic · GLP-1 &amp; glycemic support200 mg<br>A standardised extract of eriocitrin, the dominant flavonoid in lemon, working a separate pathway onto GLP-1 from Feiolix® rather than duplicating it. A crossover-randomised clinical trial at this same 200 mg/day dose raised GLP-1 and lowered hyperglycemia and systemic inflammation markers; an earlier double-blind trial reported reversal of prediabetes; a third double-blind trial linked the same dose to improved gut microbiota composition in people with prediabetes.<br><span class=\"ah-src\">Source: Ribeiro 2019 Phytotherapy Research · RCT</span><br><span class=\"ah-src\">Source: Cesar 2022 PMID 35796695 · GLP-1 &amp; inflammation</span><br><span class=\"ah-src\">Source: Ramos 2023 PMID 37242433 · Gut microbiota</span><br><span class=\"ah-src\">Source: Eriomin.com Ingredient maker site</span>"},
      {k:["natural glp-1", "glp-1 pathways", "four pathways", "glp-1", "glp1", "appetite"],
       a:"Enhance your own GLP-1: Four mechanisms. One goal.<br>Not a synthetic peptide analogue, not one ingredient hoping to do everything.<br>Three, independently and fully dosed natural actives working four support mechanisms<br>for your own GLP-1, the hormone that manages your appetite and blood sugar.<br>iFiberest® HF<br>The fiber in the honey crystals drives it.<br>In the MGO 850+ Mānuka / Fiberest® HF pairing, the honey&#x27;s methylglyoxal clears space for good gut bacteria to grow. It is the Fiberest® HF fiber alongside it that those bacteria ferment into short-chain fatty acids, the same signal that triggers your gut&#x27;s own GLP-1 release through the FFAR2 receptor on intestinal L-cells. A 2026 review of 52 human trials found this exact fiber class, Resistant Dextrin, the strongest performer of any fiber type tested for raising GLP-1.<br><span class=\"ah-src\">Source: Tolhurst 2012 Diabetes · FFAR2 mechanism</span><br><span class=\"ah-src\">Source: Frontiers 2026 52 human RCTs · Dextrin fibre</span><br>iiFeiolix® Feijoa<br>Two routes to your own GLP-1<br>Feijoa&#x27;s abscisic acid acts directly on intestinal L-cells, shown in lab and animal models to raise GLP-1 through a cAMP-driven mechanism. A separate fibre in the same fruit is fermented by gut bacteria into propionate, a short-chain fatty acid that prompts the same release through a different door. Two mechanisms, both aimed at your own GLP-1, not a synthetic analogue. Feijoa (pineapple guava) carries genuine cult status across New Zealand, where it&#x27;s grown.<br><span class=\"ah-src\">Source: Guri 2015 PLOS ONE · L-cell mechanism</span><br><span class=\"ah-src\">Source: Ingredient science Anagenix</span><br>iiiEriomin® Lemon Flavonoid<br>A fourth, separate pathway<br>A standardised extract of eriocitrin, the dominant flavonoid in lemon, working its own pathway onto GLP-1, distinct from Feiolix® above rather than duplicating it. Clinical trials at this same 200 mg/day dose raised GLP-1 and lowered hyperglycemia and inflammation, and a separate trial linked the same dose to improved gut microbiota in people with prediabetes.<br><span class=\"ah-src\">Source: Ribeiro 2019 Phytotherapy Research · RCT</span><br><span class=\"ah-src\">Source: Cesar 2022 PMID 35796695 · GLP-1 &amp; inflammation</span><br><span class=\"ah-src\">Source: Ramos 2023 PMID 37242433 · Gut microbiota</span><br>Also in the mix: Hytolive® olive hydroxytyrosol. In a 16-week placebo-controlled study of 49 adults aged 40 to 70 with prediabetes, 15 mg of hydroxytyrosol a day moved GLP-1 significantly against placebo, alongside lower oxidised LDL and a shift in IL-6. HONIORA carries 6 mg a serving. More on Hytolive<br>Ingredient-level evidence only. See the evidence note<br>."},
      {k:["what is nitric oxide", "nitric oxide", "vessel signal"],
       a:"Wider vessels. Better delivery.<br>Nitric oxide (NO) is a signalling molecule. The endothelium, the single cell layer lining every blood vessel, makes NO on demand. NO tells the muscle around the vessel to relax. The vessel widens and blood moves more freely.<br>01<br>Blood flow<br>Wider vessels carry more blood to muscle, brain and gut. NO sets that width, moment to moment.<br>02<br>Arterial flexibility<br>Healthy arteries stretch and recoil with each heartbeat. A well-working endothelium keeps them that way.<br>03<br>Delivery<br>Nutrients and oxygen travel by circulation. Good absorption means little without good delivery.<br><span class=\"ah-src\">Source: NO as a signalling molecule in the cardiovascular system earned the 1998 Nobel Prize in Physiology or Medicine, shared by Robert Furchgott, Louis Ignarro and Ferid Murad. Nobel Prize 1998 summary</span><br>In HONIORA<br>Four ingredients. Three routes to your own NO.<br>Enzyme route<br>VasoDrive-AP®<br>508 mg<br>Casein tripeptides VPP and IPP. They support arterial flexibility by raising endothelial nitric oxide synthase (eNOS), the enzyme that makes NO, and by inhibiting angiotensin-converting enzyme. Contains milk.<br><span class=\"ah-src\">Source: Supporting research PMID 23566677</span><br>Enzyme route<br>Careflow® Mango Fruit<br>100 mg<br>Organic mango fruit powder that switched on eNOS and SIRT1 in lab tests. At 100 mg a day for four weeks, microvascular blood flow rose against baseline.<br><span class=\"ah-src\">Source: Buchwald-Werner 2017 Planta Med · RCT</span><br>Signal route<br>vitAlign® Plant Blend<br>60 mg<br>Seven plant extracts: green coffee bean, green tea, turmeric, tart cherry, blueberry, broccoli and kale, standardised to 60% polyphenols, 30% catechins and 3% curcuminoids. vitAlign® acts on the cell’s own redox signalling to raise the NO you already make. Supplier studies at 50 mg report lower mitochondrial free radicals.<br><span class=\"ah-src\">Source: Supporting research PMID 38612462</span><br>Nitrate route<br>OxyStorm® WD Red Spinach<br>500 mg<br>Water-dispersible red spinach (Amaranthus) extract standardised to 9% nitrate, about 45 mg dietary nitrate a serving. Your body reduces dietary nitrate to nitric oxide directly, the route the enzyme and signal ingredients do not cover. Values are the manufacturer’s; the 9% nitrate is to confirm against the WD grade.<br><span class=\"ah-src\">Source: See the OxyStorm section</span><br>1,168 mg of NO-pathway ingredients in every serving.<br>Movement counts too. Regular walking creates shear stress against arterial walls, which prompts endothelial cells to produce NO. HONIORA works alongside your daily steps.<br>Ingredient-level evidence only. No trial of the finished product exists, and individual response varies. See the evidence note<br>. These statements have not been evaluated by the Food and Drug Administration. This product is not intended to diagnose, treat, cure or prevent any disease."},
      {k:["four systems", "strength gut heart brain", "quadraxial", "four system", "systems"],
       a:"Four systems. One loop.<br>Quadraxial formula matrix: creatine-driven cellular energy, maximised gut absorption,<br>efficient vascular system delivery, and targeted micro-vascular brain support.<br>Absorption without circulation is a wasted nutrient that never arrives.<br>01Strength<br>Power<br>The engine<br>Cr.01™ Creatine Monohydrate5,000 mg<br>Kaneka Ubiquinol®200 mg<br>Cr.01™ Creatine is stored in muscle as phosphocreatine, which rapidly donates a phosphate group to rebuild ATP, your cells’ basic energy currency, during short, intense effort. This is the mechanism behind creatine’s strength and power research base, and grounds its place in healthy aging.<br>Kaneka Ubiquinol® is the reduced form of coenzyme Q10. Coenzyme Q10 sits in the inner mitochondrial membrane and carries electrons along the respiratory chain. As ubiquinol, it also acts as a fat-soluble antioxidant inside cell membranes. HONIORA carries 100 mg of Kaneka Ubiquinol® per serving.<br>Together: creatine rebuilds ATP quickly, and Kaneka Ubiquinol carries electrons through the chain.<br>02Gut<br>Absorb<br>The gateway<br>Livaux® Gold Kiwifruit682.5 mg<br>Actazin® Green Kiwifruit600 mg<br>MGO 850+ Mānuka Honey / Fiberest® HF1,500 mg<br>Feiolix® Feijoa1,150 mg<br>Eriomin® Lemon Flavonoid200 mg<br>LactoSpore® Bacillus coagulans6 billion CFU<br>Vitamin A Retinyl Palmitate900 mcg RAE<br>Livaux® Gold Kiwi powder feeds F. prausnitzii in your gut, which produces butyrate that nourishes the colonic lining and repairs tight junctions.<br>Mānuka’s high methylglyoxal clears pathogens out of the way so the beneficial population has room to grow.<br>The Fiberest® HF fibre matrix adds about 1,710 mg of fermentable prebiotic fibre a serving, drawn from the Mānuka blend plus a dedicated fibre line, and keeps the honey crystals stable.<br>LactoSpore® Bacillus coagulans fills the room. Its spore coat carries the bacteria through stomach acid, they germinate in the intestine and produce lactic acid, and arrive in a gut already supplied with fermentable fibre by Livaux® and Fiberest®.<br>Vitamin A as retinyl palmitate supports the mucous membranes lining the gut, so the butyrate-fed lining and the new bacteria meet maintained tissue.<br>Feiolix® and Eriomin® add to your own GLP-1 (four routes<br>). A barrier which holds absorbs, and everything downstream depends on this.<br>03Heart<br>Deliver<br>The transport network<br>Pomma+® Pomegranate300 mg<br>Oxxynea® Polyphenol Blend450 mg<br>VasoDrive-AP®508 mg<br>Careflow® mango fruit100 mg<br>vitAlign® Plant Blend60 mg<br>OxyStorm® WD Red Spinach500 mg<br>Hytolive® Bev Olive Extract300 mg<br>Taurine1,020 mg<br>Magnesium Malate1,050 mg<br>Zinc Bisglycinate®105 mg<br>Pomma+® leads the column. Pomma+® supplies standardized pomegranate ellagitannins that act as the direct biochemical precursor for natural endo-metabolite synthesis, breaking down in the gastrointestinal tract into ellagic acid which the microbiome converts into Urolithin A, a metabolite research links to mitochondrial health. How much converts varies from person to person, and the mitophagy effect has not been shown for this ingredient or this formula.<br>VasoDrive-AP® (AmealPeptide®) is one of the most researched tripeptide ingredients for cardiovascular health. It helps improve arterial flexibility by increasing the production of endothelial nitric oxide synthase (eNOS). VasoDrive-AP® occurs in very small amounts in dairy casein as tripeptides that support arterial elasticity by inhibiting an enzyme which leads to the constriction of blood vessels.<br>Careflow® supports microcirculation through SIRT1 and eNOS activation, while vitAlign® acts on cell redox signalling to raise endogenous nitric oxide.<br>OxyStorm® WD adds the dietary-nitrate route. A water-dispersible red spinach (Amaranthus) extract standardised to 9% nitrate, it supplies about 45 mg of dietary nitrate a serving, which the body reduces straight to nitric oxide, the route the enzyme and signal ingredients do not cover. The 9% nitrate figure is the manufacturer’s, to confirm against the WD grade.<br>Taurine holds cellular fluid balance as an osmolyte, and magnesium and zinc run underneath as enzymatic cofactors.<br>04Brain<br>Use<br>The destination<br>cGP-Pro® Blackcurrant100 mg<br>L-Theanine450 mg<br>Affron® Saffron28 mg<br>Synapsa® Bacopa300 mg<br>Braincurrant®300 mg<br>Cognizin® Citicoline255 mg<br>Zynamite® S Mango Leaf100 mg<br>cGP-Pro® Blackcurrant. cGP-Pro® helps replenish and maintain optimal cGP levels in the body and brain, supporting vitality, cognitive health and graceful ageing. cGP-Pro® is the world’s only standardised cGP ingredient. Derived from New Zealand blackcurrant cultivars and combined with collagen, it is produced in NZ using a proprietary process which delivers cGP in stable, standardised form. Backed by science and validated through rigorous independent testing.<br>L-Theanine works alongside it, upregulating alpha-wave neural activity so the result reads as calm focus rather than agitation, while Braincurrant® contributes New Zealand blackcurrant anthocyanins for enhanced focus, memory and mood balance. Citicoline supplies building blocks for brain cell membranes and signalling, for attention.<br>Affron® Saffron supports a positive mood, helps relieve occasional stress, promotes relaxation, and enhances sleep quality. It is a saffron extract made in Spain by Pharmactive Biotech, standardised to at least 3.5% Lepticrosalides®. HONIORA carries 28 mg, the dose used in Pharmactive’s placebo-controlled mood trials, where healthy adults kept a more positive mood and coped better with everyday stress.<br>BrainGutHeartStrength<br>cGP-Pro® Blackcurrant closes the loop.<br>It frees IGF-1 from its binding protein, and free IGF-1 drives angiogenesis in the cerebral capillary bed, at 100 mg per serving.<br>Magnesium and Zinc run underneath as enzymatic cofactors, holding cellular processes steady.<br>This describes the mechanistic rationale behind how the formula was built. The evidence sits with the individual branded ingredients, listed in full below. Ingredient-level evidence only, see the evidence note<br>."},
      {k:["what is honiora","whats in honiora","ingredients","actives","formula","in honiora"],
       a:"HONI<i>ORA</i> packs 23 named wellness actives and a balanced electrolyte matrix into one effervescent Hexcell, 20 g total. They run across four systems: <b>Strength</b> (creatine for power, Kaneka Ubiquinol), <b>Gut</b> (Livaux, Fiberest / Mānuka, Feiolix, Eriomin, LactoSpore Bacillus coagulans, vitamin A retinyl palmitate), <b>Heart</b> (OxyStorm, VasoDrive-AP, Careflow, vitAlign, Hytolive, Pomma+, Oxxynea, taurine, magnesium, zinc) and <b>Brain</b> (cGP-Pro, L-Theanine, Affron Saffron, Braincurrant, Synapsa Bacopa, Citicoline). Ask me about any one by name, or about who makes it and where."},
      {k:["how do i take it","dosing","how to use","serving size","ritual","how many tablets","how many hexcells","hexcell","stack pack","how often","directions"],
       a:"Pour 1 Hexcell into 500 ml of water. Ready in 60 seconds, no stirring needed. Take it once a day: most of the benefit is cumulative, alongside diet and exercise."},
      {k:["creatine","cr-01","cr 01","power","strength","atp"],
       a:"Cr.01&trade; Creatine rapidly regenerates ATP through the phosphocreatine system, your cells' basic energy currency, supporting muscle strength, healthy aging and cognitive function, not just athletic performance. It's dosed at 5,000 mg creatine monohydrate, a full daily serving.<br><br><b>In the stack:</b> Cr.01™ Creatine Monohydrate Jenerise Cr.01™, 200 mesh. <b>Per serving:</b> 5,000 mg. <b>Function:</b> Strength · power ATP · phosphocreatine.<br>Creatine is stored in muscle as phosphocreatine, which rapidly donates a phosphate group to regenerate ATP during short, high-intensity effort. One of the most trusted and heavily researched nutrients for cellular energy and healthy aging, not just sports performance. Sourced as Jenerise Cr.01™ from Steve Jennings, who launched Ergomax C150 in 1992, an early creatine monohydrate product, and returned to creatine formulation with this ingredient. Each lot is verified by SGS, per the supplier: a creatine content assay of 99.9% or better on a dried basis, measured against the USP creatine monohydrate monograph, a 30 to 40 second dissolve time (1 g in 100 ml water, 200 mesh), and testing for dicyandiamide, dihydrotriazine and creatinine. Gutiérrez-Hellín 2025 Nutrients · Beyond athletics ↗ 2026 J Nutr Physiol · Brain health ↗<br><br>Introducing Jenerise Cr.01™<br>Super Creatine Monohydrate<br>By the Creatine OG Steve Jennings.<br>Creatine is one of the most trusted and heavily researched ingredients in wellness today, used well beyond athletics and the gym.<br>Our creatine is Jenerise Cr.01™ Creatine Monohydrate by creatine&#x27;s own UK pioneers, Steve and Rachael Jennings.<br>Steve first developed and introduced creatine to the British Olympic Team at the 1992 Olympics.<br>2026 Jenerise Cr.01™ Creatine is pure and evolutionary, built to stricter standards: an SGS verified content assay of 99.9%.<br>5,000 MG<br>Cr.01™ Creatine Monohydrate<br><span class=\"ah-src\">Source: Ingredient science Jenerise</span><br>What it does<br>01HONIORA delivers 5,000 mg per serving: A well-studied, well-tolerated daily dose backed by extensive research.<br>02Optimal vitality at every age<br>The clinical record for creatine monohydrate spans more than 40 years and 680 peer-reviewed studies. Jenerise Cr.01™ positions that record where consumer demand is heading next: not just athletic output, but long-term and full-body.<br>03ATP, regenerated faster. Creatine is stored in muscle as phosphocreatine, which rapidly donates a phosphate group to rebuild ATP during short, intense effort. That is the mechanism behind its strength and power research base.<br>04Paired with the vascular and gut stack. Creatine works alongside VasoDrive-AP®, cGP-Pro® Blackcurrant, Careflow® and vitAlign® for blood flow, and Kaneka Ubiquinol® for cellular energy, so the muscle getting the energy substrate also gets the blood flow to use it.<br>05Electrolytes are crucial for creatine uptake. The creatine transporter depends on sodium and chloride, while potassium, magnesium and sodium together regulate the intracellular fluid balance and membrane potential that support nutrient uptake and muscle contraction during training. HONIORA’s Balanced Hydration Matrix supplies sodium, potassium and magnesium alongside the Cr.01™ Creatine 5,000 mg dose.<br>06Plus Citicoline for brain communication. Creatine supports brain energy by helping maintain ATP availability when demand rises. Energy is only part of the story. Your brain also relies on healthy communication between cells. Citicoline supplies building blocks for brain cell membranes and neuronal signalling, to support focus, attention and cognitive performance. HONIORA carries 255 mg per serving. In a 28-day placebo-controlled trial, 250 mg a day gave healthy women aged 40 to 60 fewer attention errors than placebo.<br><span class=\"ah-src\">Source: Trial report Nutraceuticals World</span>",
       src:"Raw material: Jenerise Cr.01&trade; (jenerise.com), a creatine innovation company founded by Steve Jennings, who also launched Ergomax C150 in 1992, the first creatine monohydrate product; he now runs Jenerise alongside his daughter Rachael. Each lot is verified by SGS, with a creatine content assay of 99.9% or better on a dried basis. Creatine is one of the most studied and trusted nutrients for cellular energy and healthy aging."},
            {k:["vasodrive","vasodrive-ap","vasodrive ap"],
       a:"VasoDrive-AP is a milk-derived tripeptide (casein lactotripeptides VPP and IPP) that blocks ACE, the enzyme behind vessel-tightening angiotensin II, supporting arterial elasticity. More than 30 published studies back it, including over a dozen double-blind, placebo-controlled human trials. It's dosed at 508 mg.<br><br><b>In the stack:</b> VasoDrive-AP ® Tripeptides Tatua Dairy Co (NZ) · Contains milk. <b>Per serving:</b> 508 mg. <b>Function:</b> Vascular Endothelial support.<br>Casein lactotripeptides VPP and IPP inhibit angiotensin-converting enzyme, preventing the vasoconstriction that stiffens arteries. More than 30 peer-reviewed double-blind studies sit behind this ingredient. Supporting research PMID 23566677 ↗ Ingredient science Maypro ↗<br><br>VasoDrive-AP®: Two milk tripeptides for arterial elasticity.<br>HONIORA carries 508 mg of VasoDrive-AP® (AmealPeptide®) per serving. It is derived from milk protein through a proprietary enzymatic process. It supplies the lactotripeptides VPP (valyl-prolyl-proline) and IPP (isoleucyl-prolyl-proline), which occur in very small amounts in casein. Made in Waikato, NZ by Tatua Dairy Co-op.<br><span class=\"ah-src\">Source: Ingredient science Maypro</span><br><span class=\"ah-src\">Source: Supporting research PMID 23566677</span><br>01Works on the enzyme route. VasoDrive-AP supports arterial elasticity by inhibiting an enzyme (ACE) that leads to the constriction of blood vessels.*<br>02Absorbed intact. The precise configuration of these peptides helps them resist breakdown in the human digestive system, so they reach the bloodstream intact.*<br>0330 or more published studies. That includes over a dozen double-blind, placebo-controlled human trials. Multiple human studies saw an effect within 3 to 4 weeks.*<br>LactoseWhile it is made from milk protein, the lactose levels in VasoDrive-AP (AmealPeptide) are undetectable (under .05%), so it is considered safe for those with lactose intolerance.*Lactose intolerance and milk allergy are different conditions. Lactose is a milk sugar. An allergy is a reaction to milk protein, and VasoDrive-AP is made from casein, a milk protein. It is not suitable for anyone with a milk or dairy allergy.<br>*These statements have not been evaluated by the Food and Drug Administration. This product is not intended to diagnose, treat, cure, or prevent any disease. Figures are supplier statements from Maypro, see the evidence note<br>. No cited trial is of the finished HONIORA formula. VasoDrive-AP and AmealPeptide are trade marks of their owner.",
       src:"Manufacturer: Tatua Co-operative Dairy Company, a family-farmer-owned dairy co-op in Tatuanui, Morrinsville, Waikato, New Zealand, whose roughly 100 supplying farms all sit within 12 km of the factory. Marketed internationally by Maypro Industries (Purchase, New York, USA, est. 1977). Contains milk.",
       map:"https://www.google.com/maps/search/?api=1&query=Tatua+Co-operative+Dairy+Company%2C+Morrinsville%2C+New+Zealand",
       papers:[{t:"PMID 23566677",u:"https://pubmed.ncbi.nlm.nih.gov/23566677/"}]},
      {k:["careflow","mango","mangiferin"],
       a:"Careflow is a patented, organic powder of whole Totapuri mango grown in India, made by Fytexia, part of the Biotexia group in France. HONI<i>ORA</i> carries 100 mg per serving, the daily dose Biotexia sets for the Careflow grade. In lab tests it switched on eNOS, the enzyme that makes nitric oxide, and SIRT1. A single 100 mg dose raised skin blood flow 54% within hours, and in a 4-week trial of 75 adults, 100 mg a day raised microvascular blood flow against baseline. Mango itself (Mangifera indica) is native to South Asia and has been grown there for thousands of years. It is a member of the cashew family, and mangiferin is one of its natural polyphenols.<br><br>Careflow®: Organic mango fruit for your smallest vessels.<br>HONIORA carries 100 mg of Careflow® per serving, the daily dose Biotexia sets for its Organic Careflow grade, and the dose behind its clearest blood-flow results. Careflow is a patented, organic powder of whole Totapuri mango, grown in India and processed in Germany. It is made by Fytexia, part of the Biotexia group in France.<br><span class=\"ah-src\">Source: Ingredient science Biotexia</span><br>Microcirculation is the network of your smallest blood vessels. It carries oxygen and nutrients into your tissues and clears waste out.<br><span class=\"ah-src\">Source: 01It switches on the enzymes that relax vessels. In lab tests on human blood-vessel cells, digested Careflow raised active eNOS, the enzyme that makes nitric oxide, by 23%, 42% and 60% as the dose went up. Separate lab work showed it activates SIRT1 and AMPK. Biotexia also reports it blocks COX-1 and COX-2, enzymes that make vessels tighten. These are lab results, not human trials. Supporting research Gerstgrasser et al. 2015</span><br><span class=\"ah-src\">Source: 02Blood flow within hours. In a single-dose study of 10 healthy women, 100 mg raised skin blood flow by 54% over the following hours (p=0.0157). A 300 mg dose raised it by 35%, which was not significant. Supporting research Gerstgrasser et al. 2015</span><br><span class=\"ah-src\">Source: 03And after four weeks. In a placebo-controlled trial of 75 healthy adults, 100 mg a day for four weeks raised blood flow after a short cuff test, a standard microcirculation measure, against baseline (p=0.025), with a trend against placebo (p=0.0709). The 300 mg arm did not raise it significantly. Supporting research Buchwald-Werner et al. 2017</span><br>04Part of the vascular stack. Careflow works with VasoDrive-AP® on the enzyme route and vitAlign® on cell redox signalling.<br>Ingredient-level evidence, see the evidence note<br>. Both trials were small and involved researchers from Vital Solutions, which sold the powder at the time under the name Careless™. Biotexia now cites both as Careflow trials. The 4-week result is significant against baseline, not against placebo. The same trial also reported lower HbA1c and post-meal glucose at 300 mg. HONIORA carries 100 mg, so those results are not claimed here. The lab work on SIRT1 and AMPK is Röchter et al., Agro Food Industry Hi-Tech 2015. None of these is a trial of the finished HONIORA formula. Careflow is a trade mark of Fytexia.",
       src:"Manufacturer: Fytexia, trading as Biotexia, Vendres, France. Totapuri mango from India, processed in Germany. Studies: Gerstgrasser et al., Planta Med 2015; Buchwald-Werner et al., Planta Med 2017.",
       map:"https://www.google.com/maps/search/?api=1&query=B%C3%A9ziers%2C+France",
       papers:[{t:"Buchwald-Werner 2017, Planta Med",u:"https://pubmed.ncbi.nlm.nih.gov/28187466/"},{t:"Gerstgrasser 2015, Planta Med",u:"https://pubmed.ncbi.nlm.nih.gov/26584454/"}]},
      {k:["vitalign","s7","nitric oxide","no matrix","seven plant","seven plants"],
       a:"vitAlign is a blend of seven plant extracts: green coffee bean, green tea, turmeric, tart cherry, blueberry, broccoli and kale. Rather than supplying nitrate directly, it acts on the cell's own redox signalling to raise the nitric oxide you already make. The supplier's 90-day double-blind study reported a 230% rise in circulating nitric oxide over baseline. It is standardised to 60% polyphenols, 30% catechins and 3% curcuminoids. In the supplier's studies, run at 50 mg, it lowered mitochondrial free radicals over 90 days, improved mitochondrial oxygen consumption and balanced the immune response after a moderate viral infection. It's a global blend rather than a single-origin crop: seven different plants sourced across multiple countries, so there's no one growing region to point to. It's dosed at 60 mg.",
       src:"Manufacturer: FutureCeuticals, headquartered in Momence, Illinois, USA, part of the Van Drunen Family of companies, which specialises in whole fruit, vegetable and plant-based ingredients.",
       map:"https://www.google.com/maps/search/?api=1&query=Momence%2C+Illinois%2C+USA",
       papers:[{t:"PMID 38612462",u:"https://pubmed.ncbi.nlm.nih.gov/38612462/"}]},
      {k:["synapsa","bacopa","bacosides","memory","recall","learning"],
       a:"Synapsa is a Bacopa monnieri extract from PLT Health Solutions, standardised to at least 55% bacosides A and B. HONI<i>ORA</i> carries 300 mg per serving, the dose used in its memory trials. In placebo-controlled studies of 300 to 320 mg a day over 12 weeks and 90 days, healthy adults showed better delayed recall, working memory and attention. Benefits build over weeks of daily use.<br><br><b>In the stack:</b> Synapsa ® Bacopa PLT Health Solutions / ≥55% bacosides A and B. <b>Per serving:</b> 300 mg 315 mg as made, 5% overage. <b>Function:</b> Memory Learning and recall.<br>A standardised extract of Bacopa monnieri , the Ayurvedic herb used for memory. Synapsa ® is standardised to at least 55% combined bacosides A and B. In placebo-controlled trials of 300 to 320 mg a day over 12 weeks and 90 days, healthy adults showed better delayed recall, working memory and attention. Its benefits build over weeks of daily use. It sits with citicoline, L-theanine, Affron ® and Braincurrant ® in the Brain system. Supporting research Stough 2008 ↗<br><br>Synapsa® Bacopa<br>Synapsa® Bacopa supports memory, learning and mental performance in healthy adults.<br>HONIORA carries 300 mg of Synapsa® per serving, the dose used in its memory trials. It is a standardised extract of Bacopa monnieri from PLT Health Solutions, standardised to at least 55% combined bacosides A and B. Bacopa has been used for memory in Ayurvedic tradition for centuries.<br>01Memory and recall. In a 12-week, randomised, placebo-controlled trial, adults aged 40 to 65 taking Synapsa® retained new information better on a delayed word-recall test (Roodenrys 2002).<br>02Working memory and attention. In a 90-day placebo-controlled trial of 107 healthy adults, Synapsa® improved working memory and accuracy on demanding tasks (Stough 2008).<br>03Builds over weeks. Bacopa’s memory benefits show with steady daily use over 8 to 12 weeks, which is why it sits in your long-arc morning stack.<br>04Joins the Brain system. Synapsa® sits beside citicoline, AlphaWave® L-Theanine, Affron® Saffron, Braincurrant® and cGP-Pro® Blackcurrant.<br><span class=\"ah-src\">Source: Supporting research Roodenrys 2002, Neuropsychopharmacology</span><br><span class=\"ah-src\">Source: Supporting research Stough 2008, Phytotherapy Research</span><br>Ingredient-level evidence, see the evidence note<br>. These are trials of Synapsa®, not of the finished HONIORA formula. Synapsa® is a trade mark of PLT Health Solutions.",
       papers:[{t:"Stough 2008, Phytotherapy Research",u:"https://pubmed.ncbi.nlm.nih.gov/?term=Stough+2008+Bacopa+monnieri+Phytotherapy+Research"},{t:"Roodenrys 2002, Neuropsychopharmacology",u:"https://pubmed.ncbi.nlm.nih.gov/?term=Roodenrys+2002+Bacopa+monnieri+memory"}]},
      {k:["affron","saffron","crocus","mood","stress","sleep"],
       a:"affron is a saffron extract made in Spain by Pharmactive Biotech, standardised to at least 3.5% Lepticrosalides. HONI<i>ORA</i> carries 28 mg per serving, the dose used in Pharmactive&#39;s mood trials: in a placebo-controlled study (Kell 2017), 28 mg a day helped healthy adults keep a positive mood and ease occasional stress and tension. At 14 mg before bed it improved sleep quality (Lopresti 2020, 2021). These are trials of the ingredient, not the finished formula.<br><br><b>In the stack:</b> Affron ® Saffron Pharmactive Biotech / ≥3.5% Lepticrosalides. <b>Per serving:</b> 28 mg 29.4 mg as made, 5% overage. <b>Function:</b> Mood Stress and calm.<br>A saffron ( Crocus sativus ) stigma extract standardised by HPLC to at least 3.5% Lepticrosalides ® . At 28 mg a day, placebo-controlled trials found adults kept a more positive mood and coped better with occasional stress and tension. Its crocins are water soluble and tint the drink gold. It sits with citicoline, L-theanine and Braincurrant ® in the Brain system. Supporting research Kell 2017 ↗<br><br>Affron® Saffron<br>Affron® Saffron supports a positive mood, helps relieve occasional stress, promotes relaxation, and enhances sleep quality.<br>HONIORA carries 28 mg of affron® per serving. It is a saffron extract made in Spain by Pharmactive Biotech from the red stigmas of the saffron crocus, Crocus sativus. Each batch is standardised by HPLC to at least 3.5% Lepticrosalides®, Pharmactive’s patented marker of saffron’s active compounds, and DNA-certified as real saffron.<br>01Mood and everyday stress. In a placebo-controlled trial, 28 mg a day of affron® helped healthy adults keep a positive mood and ease occasional stress, frustration and tension (Kell 2017). A 2025 trial of the same extract in more than 200 adults with low mood was published in the Journal of Nutrition.<br>02Joins the Brain system. affron® sits beside citicoline, AlphaWave® L-Theanine, Braincurrant® and cGP-Pro® Blackcurrant.<br>03Gold from the stigma. Saffron’s colour comes from crocins, water-soluble pigments that tint your glass gold. One saffron flower gives just three stigmas, picked by hand.<br>04Sleep quality. Improved sleep quality in adults with poor sleep, with changes seen within 7 days if taken in the evening (Lopresti 2020 and 2021).<br><span class=\"ah-src\">Source: Supporting research Kell 2017, Complement Ther Med</span><br><span class=\"ah-src\">Source: Supporting research Lopresti 2021, Sleep Medicine</span><br>Ingredient-level evidence, see the evidence note<br>. These are trials of Affron®, not of the finished HONIORA formula. Affron® and Lepticrosalides® are trade marks of Pharmactive Biotech Products S.L.",
       src:"Manufacturer: Pharmactive Biotech Products S.L., Spain. US distributor: Gencor.",
       papers:[{t:"Kell 2017, Complement Ther Med",u:"https://pubmed.ncbi.nlm.nih.gov/?term=Kell+2017+affron+saffron+mood+Complement+Ther+Med"},{t:"Lopresti 2021, Sleep Medicine",u:"https://pubmed.ncbi.nlm.nih.gov/?term=Lopresti+2021+saffron+affron+sleep+Sleep+Medicine"}]},
      {k:["l-theanine","theanine","alphawave","calm","focus"],
       a:"L-Theanine (AlphaWave brand) upregulates alpha-wave neural activity and GABA, keeping the formula read as calm focus rather than jittery stimulation. A 28-day randomised, double-blind trial found lower perceived stress and improved sleep and attention. A separate crossover trial at 200 mg (below the 450 mg in HONI<i>ORA</i>) found lower subjective stress and lower cortisol after a stressor, though it found no improvement on the cognitive task itself, and the alpha-wave rise it recorded showed up mainly in people with higher trait anxiety. It's dosed at 450 mg.<br><br><b>In the stack:</b> AlphaWave ® L-Theanine Ethical Naturals / USP Grade. <b>Per serving:</b> 450 mg. <b>Function:</b> Alpha-wave anchor Calm focus.<br>Upregulates alpha-wave neural activity and stimulates GABA, which is what keeps the creatine and vascular actives reading as clarity rather than agitation. A 28-day randomised, double-blind, placebo-controlled trial of AlphaWave ® L-Theanine found lower perceived stress and improved sleep quality and cognitive attention; an earlier single-dose crossover trial recorded higher frontal alpha brainwave power after 200 mg, a dose below the 450 mg in HONI ORA . A third randomised, double-blind, placebo-controlled crossover trial, also at 200 mg, found lower subjective stress and lower cortisol after a multitasking stressor; it found no cognitive-performance gain on that task itself, and its posterior alpha-wave increase showed up mainly in participants with higher trait anxiety. Moulin 2024 PMID 38758503 ↗ Evans 2021 Neurol Ther · Crossover ↗ White 2016 Nutrients · 200 mg dose ↗ Ingredient science Ethical Naturals ↗",
       src:"Manufacturer: Ethical Naturals, Inc., headquartered in Novato, California, USA, an NSF GMP-certified ingredient manufacturer specialising in L-theanine and botanical extracts.",
       map:"https://www.google.com/maps/search/?api=1&query=Novato%2C+California%2C+USA",
       papers:[{t:"Moulin 2024",u:"https://pubmed.ncbi.nlm.nih.gov/38758503/"},{t:"Evans 2021, Neurol Ther",u:"https://doi.org/10.1007/s40120-021-00284-x"},{t:"White 2016, Nutrients · 200 mg dose",u:"https://pubmed.ncbi.nlm.nih.gov/26797633/"}]},
      {k:["cgp-pro","cgp pro","cgp","cyclic glycine proline","igf-1","igf1"],
       a:"cGP-Pro is a stable dipeptide that crosses the blood-brain barrier and competitively displaces IGF-1 from its binding protein IGFBP-3, freeing active IGF-1 to reach receptors throughout the brain and body. In the brain, that freed IGF-1 supports the growth and repair of the smallest blood vessels feeding brain cells, while cGP itself raises BDNF (brain-derived neurotrophic factor) and activates AMPA and TrkB receptors, both central to learning, memory and mood. Published studies link higher cGP levels to better memory in older adults, faster recovery after stroke, and, in an Alzheimer's mouse model, reduced amyloid plaque load alongside improved memory. Outside the brain, the same freed IGF-1 supports flexible, healthy blood vessels and nitric oxide availability, the vascular mechanism behind circulation and everyday energy. Made from New Zealand blackcurrants (grown in Canterbury, on the South Island) combined with bovine collagen. It's dosed at 100 mg.<br><br><b>In the stack:</b> cGP-Pro ® Blackcurrant Cyclic Glycine-Proline · The cGP Lab Ltd (NZ). <b>Per serving:</b> 100 mg. <b>Function:</b> Micro-vascular Cyclic glycine-proline.<br>A stable lipophilic dipeptide that crosses the blood-brain barrier and competitively displaces IGF-1 from its binding protein IGFBP-3, freeing active IGF-1 to reach receptors and support microcapillary architecture. Supporting research PMID 29865234 ↗ Ingredient science The cGP Lab ↗<br><br>cGP-Pro® Blackcurrant: Freeing your own IGF-1.<br>HONIORA carries 100 mg of cGP-Pro® per serving. cGP is cyclic glycine-proline, a small peptide your body makes naturally. cGP-Pro is made from NZ blackcurrants combined with bovine collagen. It is the world’s first natural ingredient that delivers a daily dose of cGP for human health applications.<br>IGF-1 is a hormone involved in brain growth, repair and blood vessel upkeep, and it declines with age. Your body keeps much of it bound to a carrier protein. cGP frees it.<br>01It frees IGF-1 from its binding protein. Lab work shows cGP alters how the carrier protein IGFBP-3 grips IGF-1, so more active IGF-1 can reach its receptors.<br>02It targets the smallest blood vessels. IGF-1 signalling supports the tiny vessels that feed brain cells and the wider vascular system. Those vessels change with age.<br>03Higher cGP levels track with better outcomes. In people with Parkinson disease, a higher blood cGP to IGF-1 ratio was linked to better cognitive status. In stroke patients, the ratio predicted recovery. These are observational findings, not a trial of supplementing cGP.<br>04Cell and mouse studies point at BDNF. In cells and mice, cGP raised BDNF, a protein that helps neurons grow and connect, and activated AMPA and TrkB receptors involved in learning and mood. No human trial of this effect is cited here.<br>05Blackcurrant raised cGP in people. In a 2018 study, blackcurrant anthocyanin supplements increased cGP in the cerebrospinal fluid of people with Parkinson disease.<br>Ingredient-level information, see the evidence note<br>. Most of the evidence above comes from cell, animal or observational work, and none of it is a trial of the finished HONIORA formula. The 2018 study used blackcurrant anthocyanins, not cGP-Pro. The standardised-cGP claim is the manufacturer&#x27;s. cGP-Pro is a trade mark of The cGP Lab Ltd.<br><span class=\"ah-src\">Source: Guan 2014 IGFBP-3 mechanism</span><br><span class=\"ah-src\">Source: Fan 2020 cGP/IGF-1 ratio and cognition</span><br><span class=\"ah-src\">Source: Fan 2019 stroke recovery</span><br><span class=\"ah-src\">Source: Fan 2018 blackcurrant anthocyanins and CSF cGP</span><br><span class=\"ah-src\">Source: Abdullina 2022 BDNF in mice</span><br><span class=\"ah-src\">Source: Ingredient science The cGP Lab</span>",
       src:"Manufacturer: The cGP Lab Ltd, Auckland, New Zealand. Founded in 2020 by Jim Grierson and David Eder after a chance meeting with Dr Jian Guan, who had already spent three decades researching cGP; the company says it's the only one making a standardised-dose cGP product.",
       map:"https://www.google.com/maps/search/?api=1&query=Canterbury%2C+New+Zealand",
       papers:[{t:"Guan 2018, PMID 29865234",u:"https://pubmed.ncbi.nlm.nih.gov/29865234/"},
               {t:"Guan 2014, PMID 24633053 · IGFBP-3 mechanism",u:"https://pubmed.ncbi.nlm.nih.gov/24633053/"},
               {t:"Fan 2019, PMID 31019991 · stroke recovery",u:"https://pubmed.ncbi.nlm.nih.gov/31019991/"},
               {t:"Fan 2020, PMID 32671179 · Parkinson's cognitive status",u:"https://pubmed.ncbi.nlm.nih.gov/32671179/"},
               {t:"Arora & Sharma 2023, PMID 36909366 · Alzheimer's model, memory and plaque",u:"https://pubmed.ncbi.nlm.nih.gov/36909366/"},
               {t:"Gudasheva 2016, PMID 28058675 · AMPA receptor modulation",u:"https://www.ncbi.nlm.nih.gov/pubmed/28058675"},
               {t:"Gudasheva 2016 · raises BDNF in neuronal cells",u:"https://link.springer.com/article/10.1134/S1607672916040104"},
               {t:"Abdullina 2022 · antidepressant-like effect and BDNF",u:"https://journals.sagepub.com/doi/abs/10.1177/02698811211069101"},
               {t:"Singh-Mallah 2016, PMID 27355491 · novelty recognition",u:"https://pubmed.ncbi.nlm.nih.gov/27355491/"},
               {t:"Morel et al. 2017 · hippocampal neurogenesis",u:"https://www.tandfonline.com/doi/full/10.1080/23262133.2016.1259709"},
               {t:"Graff et al. 2021 · ageing cerebral microvasculature",u:"https://pmc.ncbi.nlm.nih.gov/articles/PMC8374868/"},
               {t:"Fan & Guan 2018, Nutrients · blackcurrant anthocyanins raise CSF cGP",u:"https://doi.org/10.3390/nu10060714"},
               {t:"Conti et al. 2004 · IGF-1 as a vascular protective factor",u:"https://doi.org/10.1161/01.CIR.0000144309.87183.FB"},
               {t:"Adasheva & Serebryanaya 2024 · IGF signalling in the heart",u:"https://doi.org/10.1134/S0006297924080042"}]},
      {k:["braincurrant","blackcurrant","mood"],
       a:"Braincurrant is a freeze-dried whole New Zealand blackcurrant powder, naturally rich in anthocyanins. It's grown in Canterbury, on the South Island, in the belt running from Ashburton down to Omihi, where cool nights off the Southern Alps and long sunshine hours are what the growers credit for the fruit's colour and anthocyanin load. NZ blackcurrant carries real independent research: improved endothelial function, better exercise recovery, improved insulin sensitivity, and eased visual fatigue, each in separate human studies (though the Braincurrant brand itself hasn't been independently trialled, and the supplier's own focus/memory/mood claim isn't independently confirmed). Blackcurrant itself (Ribes nigrum) is native to temperate northern Eurasia, a small, near-black berry naturally high in vitamin C, and it's the anthocyanin pigments giving it that colour that draw most of the research interest. It's dosed at 300 mg.<br><br><b>In the stack:</b> Braincurrant ® Whole-fruit blackcurrant powder, Anagenix (NZ). <b>Per serving:</b> 300 mg. <b>Function:</b> Cognitive Mood &amp; focus.<br>A freeze-dried whole New Zealand blackcurrant fruit powder. Braincurrant ® NZ blackcurrant extract support for focus, memory and mood balance. Improved recovery from exercise-induced muscle damage and preserve circulating neutrophil function after intense exercise; a short-term intake trial improved insulin sensitivity and free-living post-meal glucose in adults with overweight or obesity; and an acute dose improved dark adaptation and eased visual fatigue from prolonged screen work. Supporting research PMID 24742818 · Endothelial function ↗ Supporting research PMID 34445035 · Exercise recovery ↗ Supporting research Frontiers Nutr 2019 · Neutrophil function ↗ Supporting research PMID 32648022 · Insulin sensitivity ↗ Supporting research PMID 11134978 · Dark adaptation ↗ Ingredient science citation to be added · verify before launch Ingredient science LC Ingredients ↗",
       src:"Manufacturer: Anagenix, headquartered in Auckland, New Zealand, built on their Target Bio-Lock whole-fruit science.",
       map:"https://www.google.com/maps/search/?api=1&query=Canterbury%2C+New+Zealand",
       papers:[{t:"PMID 24742818 · Endothelial function",u:"https://pubmed.ncbi.nlm.nih.gov/24742818/"},{t:"PMID 34445035 · Exercise recovery",u:"https://pubmed.ncbi.nlm.nih.gov/34445035/"},{t:"Frontiers Nutr 2019 · Neutrophil function",u:"https://doi.org/10.3389/fnut.2019.00073"},{t:"PMID 32648022 · Insulin sensitivity",u:"https://pubmed.ncbi.nlm.nih.gov/32648022/"},{t:"PMID 11134978 · Dark adaptation",u:"https://pubmed.ncbi.nlm.nih.gov/11134978/"}]},
      {k:["hytolive","olive","hydroxytyrosol","olive extract","olive polyphenol"],
       a:"Hytolive Bev is a water-soluble olive fruit extract standardised to 2% natural hydroxytyrosol, made from an olive-oil production by-product. It's dosed at 300 mg per serving, delivering 6 mg of hydroxytyrosol, the olive polyphenol behind EFSA's blood lipid claim for olive oil. That claim was assessed for olive oil, not for this extract.<br><br>Hytolive®: the olive’s own antioxidant.<br>HONIORA carries 300 mg of Hytolive® Bev per serving, an olive fruit extract standardised to 2% hydroxytyrosol, so each serving delivers 6 mg of hydroxytyrosol. It is made in Spain by Alvinesa Natural Ingredients from olive fruit left over from olive oil production, using a solvent-free natural chromatographic process. Bev is the grade built for drinks, with no effect on taste.<br><span class=\"ah-src\">Source: Ingredient science alvinesa.com</span><br>Hydroxytyrosol is the standout polyphenol in olives and extra virgin olive oil, and one of the most studied food antioxidants.<br>01Above the EFSA polyphenol level. The European Food Safety Authority accepts that olive oil polyphenols contribute to the protection of blood lipids from oxidative stress, at 5 mg of hydroxytyrosol and its derivatives a day. HONIORA delivers 6 mg. That claim was assessed for olive oil, so it is shown here as context, not as a claim for this drink.<br>02Tested in people with prediabetes. In a 16-week placebo-controlled study of 49 adults aged 40 to 70 with prediabetes, run at ICTAN-CSIC in Madrid, 15 mg of hydroxytyrosol a day (150 mg of Hytolive® 10% in capsules) lowered oxidised LDL against placebo (−5.11 versus +29.69 pg/mL, p=0.045). Seven markers differed significantly from placebo, covering oxidative stress (oxidised LDL, protein carbonyls, 8-OHdG), antioxidant status (total antioxidant status, GPx activity), inflammation (IL-6) and GLP-1.<br>03One of three polyphenol sources. Olive hydroxytyrosol sits beside Oxxynea® and Pomma+® pomegranate, so each serving carries polyphenols from several plant families.<br>Ingredient-level information, see the evidence note<br>. The EFSA claim covers olive oil polyphenols, not this extract specifically. Trial figures are from Alvinesa’s Hytolive® sell sheet, which gives no journal reference. That trial used 15 mg of hydroxytyrosol a day in the 10% grade; HONIORA delivers 6 mg from the Bev grade, so its results are not claimed for this dose. None of this is a trial of the finished HONIORA formula. Hytolive is a registered trade mark of Alvinesa Natural Ingredients.",
       src:"Manufacturer: Alvinesa Natural Ingredients, based in Daimiel, in the Ciudad Real province of Spain, which makes Hytolive from a by-product of its own olive oil production.",
       map:"https://www.google.com/maps/search/?api=1&query=Daimiel%2C+Ciudad+Real%2C+Spain",
       papers:[{t:"Moratilla-Rivera 2025, Clinical Nutrition · PMID 40690822",u:"https://pubmed.ncbi.nlm.nih.gov/40690822/"}]},
      {k:["citicoline","cdp-choline","cognizin"],
       a:"HONI<i>ORA</i> uses Cognizin, Kyowa Hakko's branded citicoline (self-affirmed GRAS, made for beverages). Citicoline delivers choline plus cytidine. In humans, cytidine converts largely to uridine, which works with choline in the Kennedy pathway to build phosphatidylcholine, the main fat in brain cell membranes. That makes citicoline a brain-targeted way to deliver choline, where plain choline is only the basic building block. In lab research the choline and uridine pair supports synaptic density and plasticity, and raises neurotransmitter release beyond acetylcholine, including dopamine. HONI<i>ORA</i> carries 255 mg per serving. In a 28-day double-blind, placebo-controlled trial of 250 mg a day, 60 healthy women aged 40 to 60 made fewer attention errors than placebo. The trial was small and reported in trade press, so treat it as ingredient-level evidence.<br><br><b>In the stack:</b> Cognizin ® Citicoline Kyowa Hakko / patented fermentation, allergen-free, GRAS. <b>Per serving:</b> 255 mg. <b>Function:</b> Cognitive Brain cell signalling.<br>Citicoline is a brain-targeted way to deliver choline. It also supplies cytidine, which converts largely to uridine in humans. Choline and uridine work together in the Kennedy pathway to build phosphatidylcholine for neuronal membranes. In lab research the pair supports synaptic density and plasticity and raises neurotransmitter release beyond acetylcholine, including dopamine. Plain choline supplies the building block only. Trial report Nutraceuticals World ↗"},
      {k:["urolithin","urolithin a","mitophagy"],
       a:"HONI<i>ORA</i> does not carry Urolithin A itself. It carries Pomma+ pomegranate extract, whose ellagitannins your gut bacteria convert into urolithins, Urolithin A among them. How much converts varies from person to person. No trial has tested that conversion with Pomma+ or with the finished HONI<i>ORA</i> formula."},
      {k:["pomma","pomegranate","punicalagin","ellagitannin","pomma+"],
       a:"Pomma+ is an upcycled, certified whole-fruit pomegranate extract, made from the fruit left over after commercial pomegranate juicing rather than fresh-pressed fruit grown just for the extract. It carries punicalagins and ellagitannins, the polyphenols pomegranate is best known for, and contributes to the antioxidant load every serving carries. It's dosed at 300 mg per serving. Stauber doesn't publish a standardisation percentage or a study specific to this extract, so I'm not attaching a dose-response claim to it, only its polyphenol category and upcycled sourcing.<br><br><b>In the stack:</b> Pomma+ ® Pomegranate Extract Stauber USA (Whole Fruit Extract). <b>Per serving:</b> 300 mg. <b>Function:</b> Antioxidant Polyphenol support.<br>Pomma+ ® supplies standardized pomegranate ellagitannins that act as the direct biochemical precursor for natural endo-metabolite synthesis, breaking down in the gastrointestinal tract into ellagic acid which the microbiome converts into Urolithin A, a metabolite research links to mitochondrial health. How much converts varies from person to person, and the mitophagy effect has not been shown for this ingredient or this formula. Ingredient science Stauber USA ↗<br><br>Pomma+® Pomegranate: Urolithin A precursor<br>HONIORA contains 300 mg of Pomma+® Pomegranate powder per serving, a premium whole-fruit pomegranate extract carrying potent punicalagins and ellagitannins, they&#x27;re the raw materials your gut bacteria convert into a family of compounds called urolithins, Urolithin A among them.<br><span class=\"ah-src\">Source: Supporting research Selma et al. 2014</span><br>Punicalagins are the polyphenol pomegranate is best known for, concentrated in the fruit&#x27;s peel and arils and ranking among the largest polyphenol molecules identified in nature. Their antioxidant activity helps protect cells from free-radical damage, and researchers are still mapping their fuller role in heart, cognitive, and gut-microbiome health.<br><span class=\"ah-src\">Source: Supporting research Tyagi et al., Academic Journal of Plant Sciences</span><br>HONIORA carries the pomegranate extract, not Urolithin A itself. Conversion of pomegranate&#x27;s ellagitannins into urolithins in the body is genuine but individually variable, documented across urolithin-metabotype research (Tomás-Barberán et al., Molecular Nutrition &amp; Food Research, 2017; González-Sarrías et al., Molecular Nutrition &amp; Food Research, 2017). No trial of Pomma+® or of the finished HONIORA formula has measured that conversion or any outcome from it. Ingredient-level evidence, see the evidence note<br>.<br><span class=\"ah-src\">Source: Supporting research PMID 27879044</span>",
       src:"Manufacturer: Stauber USA, a natural-ingredients supplier and distributor. Stauber doesn't publish the extract's own growing region, so I won't guess at one."},
      {k:["oxxynea","polyphenol","polyphenols","five a day","5 a day","fruit and veg","fruit and vegetables"],
       a:"Oxxynea is a blend of seven plant extracts, olive, grape, pomegranate, green tea, grapefruit, bilberry and citrus, carrying five families of polyphenols. HONI<i>ORA</i> carries 450 mg per serving, the daily dose its maker recommends. Biotexia states 450 mg supplies about the same polyphenols as five servings of fruit and vegetables. In a 2022 crossover trial of 10 healthy adults, one 450 mg dose released polyphenol metabolites in three waves over 24 hours. It brings less than 0.5 mg of caffeine. It complements a varied diet, it does not replace one.<br><br><b>In the stack:</b> Oxxynea ® Polyphenol Blend Biotexia (France). <b>Per serving:</b> 450 mg. <b>Function:</b> Antioxidant Polyphenol diversity.<br>A blend of green olive leaf, grape, pomegranate, green tea, grapefruit, bilberry and orange extracts, standardised to at least 51% total polyphenols (gallic acid equivalents). At 450 mg a day it supplies about the same polyphenols as five servings of fruit and vegetables, and a 2022 trial showed its metabolites released in three waves across 24 hours. Supporting research Romain et al. 2022 ↗<br><br>Oxxynea®: Five a day of polyphenols, in every stack.<br>HONIORA carries 450 mg of Oxxynea® per serving, the daily dose its maker, Fytexia (Biotexia), recommends and sets to match the polyphenols in five servings of fruit and vegetables. It blends green olive leaf, grape seed and skin, pomegranate, green tea, grapefruit, bilberry and orange extracts, standardised to at least 51% total polyphenols and carrying over 100 identified compounds from five families: flavan-3-ols, flavanones, ellagitannins, secoiridoids and anthocyanins.<br><span class=\"ah-src\">Source: Supporting research Romain et al. 2022, Nutrients</span><br><span class=\"ah-src\">Source: Ingredient science Biotexia</span><br>01Five a day, measured. A 450 mg dose measures 230 mg of polyphenols (gallic acid equivalents), against 228 mg in five average servings of fruit and vegetables.*<br>02Released across the whole day. In a randomised, double-blind, placebo-controlled crossover trial of 10 healthy adults, one 450 mg dose gave three peaks of polyphenol metabolites in the blood, at about 2, 4.5 and 9.5 hours, with metabolites still excreted 14 to 24 hours later. Estimated bioavailability was 27%.<br>03Steadier than a single polyphenol. Because the blend spans five polyphenol families, total metabolite levels varied less between people than any single family did, so exposure is more consistent from person to person.<br>04Gentle on caffeine. The green tea extract brings about 30 mg of EGCG and less than 0.5 mg of caffeine per daily dose.*<br>Ingredient-level evidence, see the evidence note<br>. The trial (Romain et al., Nutrients 2022; 14:4913, NCT03432104) was small, single-dose, in healthy adults, and funded by Fytexia, which employs three of its authors. The five-servings comparison and the caffeine and EGCG figures are supplier data. Fytexia also reports lower post-meal malondialdehyde and lower 24-hour mean arterial pressure against placebo in this study; those results are not in the published paper, so they are not claimed here. Oxxynea® complements a varied diet, it does not replace one. No cited study is of the finished HONIORA formula. Oxxynea is a trade mark of Fytexia.",
       src:"Manufacturer: Fytexia (Biotexia), Vendres, France. Study: Romain et al., Nutrients 2022."},
      {k:["landkind","salidroside","rhodiola","adaptogen"],
       a:"Landkind Pure Salidroside is salidroside, the compound Rhodiola rosea is known for, made by precision fermentation instead of extracted from the root. The supplier, Gnosis by Lesaffre, specifies 98% or higher purity. It is not a Rhodiola root extract. It's dosed at 60 mg per serving. The supplier calls it clinically proven but its page names no study, so no trial is cited here.<br><br><b>In the stack:</b> Landkind ® Pure Salidroside Precision-fermented, Gnosis by Lesaffre. <b>Per serving:</b> 60 mg. <b>Function:</b> Adaptogen Stress response.<br>Salidroside, the compound Rhodiola rosea is known for, made by precision fermentation instead of extracted from the root. The supplier, Gnosis by Lesaffre, specifies 98% or higher purity. This is not a Rhodiola root extract, so trials of root extracts do not apply directly to 60 mg of pure salidroside. Adaptogen category, for everyday physical and mental stress. Ingredient science citation to be added · verify before launch Ingredient science Gnosis by Lesaffre ↗",
       src:"Manufacturer: Gnosis by Lesaffre, part of the Lesaffre Group, headquartered in France with over 170 years in fermentation and biotechnology.",
       map:"https://www.google.com/maps/search/?api=1&query=France"},
      {k:["oxystorm","red spinach","amaranthus","nitrate","nitric oxide","blood flow","nitrate","vascular"],
       a:"OxyStorm<i></i> WD is a water-dispersible red spinach (Amaranthus) extract from Arjuna Natural, standardised to 9% nitrate. HONI<i>ORA</i> carries 500 mg per serving, about 45 mg dietary nitrate. Your body turns nitrate into nitric oxide, which widens blood vessels. It adds the dietary-nitrate route that vitAlign, Careflow and VasoDrive do not cover, so HONIORA reaches nitric oxide four ways. It is dosed as one contributor to that system, not a standalone performance nitrate. Values are the manufacturer's; US regulatory status is to confirm.<br><br><b>In the stack:</b> OxyStorm ® WD Red Spinach Arjuna Natural (India). <b>Per serving:</b> 500 mg. <b>Function:</b> Nitric oxide Dietary nitrate.<br>Water-dispersible red spinach ( Amaranthus ) extract standardised to 9% nitrate, about 45 mg nitrate per serving, feeding the dietary-nitrate route to nitric oxide. Manufacturer data, Arjuna Natural; regulatory status to confirm.<br><br>OxyStorm®: The nitrate route to nitric oxide.<br>HONIORA carries 500 mg of OxyStorm® WD per serving, a water-dispersible red spinach (Amaranthus) extract from Arjuna Natural, standardised to 9% nitrate. It delivers about 45 mg of dietary nitrate and dissolves clean in the glass.<br>Your body turns dietary nitrate into nitric oxide, which relaxes and widens blood vessels.<br>01A fourth route to nitric oxide. vitAlign® works by redox signalling, Careflow® and Pomma+® by eNOS, VasoDrive-AP® by vasodilation. OxyStorm adds the dietary-nitrate route none of them cover, so HONIORA reaches nitric oxide four independent ways.<br>02More nitrate than beetroot, less earth. Red spinach carries nitrate at higher density than beetroot, without the sugar, oxalate or earthy taste. The water-dispersible grade mixes clean in a drink.<br>03Part of the vascular stack. Nitric oxide supports blood flow and oxygen delivery, the base layer every other active is carried on.<br>OxyStorm is dosed here as one contributor to a multi-pathway nitric oxide system, not a standalone performance nitrate. Values are the manufacturer&#x27;s (Arjuna Natural); the 9% nitrate and potassium content are to confirm against the WD grade. These statements have not been evaluated by the FDA. OxyStorm is a trade mark of Arjuna Natural."},
      {k:["livaux","gold kiwifruit","kiwifruit","kiwi"],
       a:"Livaux Gold Kiwifruit is a pectin matrix carrying 41 phenolics, fermented slowly, and in a 2025 trial roughly doubled F. prausnitzii, a butyrate-producing gut bacterium, in 70% of participants within 28 days at 600 mg a day. New Zealand's kiwifruit industry is centred on the Bay of Plenty, the kiwifruit capital of the world. Gold kiwifruit itself is Actinidia chinensis. The Zespri SunGold variety is sweeter and smoother-skinned than the green kiwifruit. It's dosed at 682.5 mg.<br><br><b>In the stack:</b> Livaux ® Gold Kiwifruit Anagenix (NZ) / AIDP. <b>Per serving:</b> 682.5 mg. <b>Function:</b> Gut health Prebiotic matrix.<br>A pectin fibre matrix carrying 41 distinct phenolics that ferments slowly along the full length of the colon rather than spiking gas at the top of it. Feeds Faecalibacterium prausnitzii , which cannot be supplemented directly because it is an obligate anaerobe. Supporting research PMID 33485721 ↗ Ingredient science Anagenix ↗<br><br>Livaux Gold Kiwifruit: A precision prebiotic, whole from the fruit.<br>HONIORA carries 682.5 mg of Livaux® gold kiwifruit per serving. A 2025 randomised controlled trial in healthy adults used 600 mg a day. Over 28 days at that dose, Livaux® significantly increased Faecalibacterium prausnitzii, a keystone anti-inflammatory gut bacterium, roughly doubling it in 70% of participants (p=0.047).<br><span class=\"ah-src\">Source: Supporting research McKeen et al. 2025</span><br>Unlike an isolated fibre prebiotic, Livaux® is a whole-fruit powder. It carries the gold kiwifruit&#x27;s own pectin, polyphenol and micronutrient matrix into the gut, rather than one extracted compound on its own.<br>01The same trial also improved regularity and comfort. Participants saw significantly more complete spontaneous bowel movements (p&lt;0.001), softer stools (p=0.020), and better constipation-related quality of life (p&lt;0.001), alongside fewer hydrogen-producing bacteria and less bloating.<br><span class=\"ah-src\">Source: Supporting research McKeen et al. 2025</span><br>02Grown in the Bay of Plenty. Livaux® is made from 100% New Zealand gold kiwifruit, the Zespri Gold3 variety, is grown mainly in the same North Island region as HoniCo&#x27;s base.<br><span class=\"ah-src\">Source: Ingredient sourcing livaux.com</span><br>03A whole-fruit matrix, not one isolated fibre. The ingredient&#x27;s manufacturer reports 41 distinct bioactive phenolic compounds across 27 classes in the whole-fruit powder, against 9 compounds across 7 classes in plain inulin fibre, a common single-fibre prebiotic. Its maker calls Livaux® a 3rd-generation prebiotic, combining fibre, polyphenols and vitamins in one whole-fruit matrix.<br><span class=\"ah-src\">Source: Ingredient science livaux.com</span><br>04Built to work alongside a live culture. The manufacturer&#x27;s own testing puts as little as 25 to 50 mg of Livaux® per billion CFU as enough to support probiotic growth and activity, well under the 682.5 mg full serving HONIORA delivers.<br>05Paired with a named probiotic, not left to chance. HONIORA also carries LactoSpore® Bacillus coagulans (6 billion CFU) and Fiberest® HF fibre alongside Livaux®. The prebiotic fibres feed the gut population that produces butyrate, which nourishes the colonic lining and helps repair tight junctions, while Mānuka&#x27;s own methylglyoxal clears space in the gut for that population to grow into. The lines are dosed as one connected system, not separate additions.<br>06An award-winning ingredient. Livaux® won Ingredient of the Year for microbiome modulation at the 2026 NutraIngredients-Asia Awards.<br><span class=\"ah-src\">Source: NutraIngredients nutraingredients.com</span><br>Ingredient-level evidence, see the evidence note<br>. The results above come from a 2025 randomised controlled trial in healthy adults using 600 mg of Livaux® a day, below the 682.5 mg HONIORA delivers per serving (McKeen et al., Bioactive Carbohydrates and Dietary Fibre, 2025). An earlier 2017 trial in functionally constipated adults, using a higher 2,400 mg daily dose for four weeks, found a comparable effect on Faecalibacterium prausnitzii, raising it from 3.4% to 7.0% of the gut microbiome, with 89% of participants showing a net increase.<br><span class=\"ah-src\">Source: Supporting research PMID 29152256</span>",
       src:"Manufacturer: Anagenix, headquartered in Auckland, New Zealand (co-distributed in the US by AIDP).",
       map:"https://www.google.com/maps/search/?api=1&query=Bay+of+Plenty%2C+New+Zealand",
       papers:[{t:"PMID 33485721",u:"https://pubmed.ncbi.nlm.nih.gov/33485721/"}]},
      {k:["feiolix","feijoa","glp-1","glp1"],
       a:"Feiolix Feijoa works your own GLP-1 two ways: abscisic acid acting on gut L-cells, and a shift in gut bacteria that prompts the same release. Feijoa is grown across New Zealand's Bay of Plenty, the country's main feijoa and kiwifruit region, and it's a fruit with genuine cult status there. Feijoa itself (Acca sellowiana) is native to southern Brazil, Paraguay, Uruguay and northern Argentina, a myrtle-family relative of guava. It reached New Zealand in the early 1900s and took root there more than almost anywhere outside South America: an oblong green fruit with a distinctive pineapple-like flavour, prized by home gardeners and orchardists across the country every autumn. It's dosed at 1,150 mg.<br><br><b>In the stack:</b> Feiolix ® Feijoa Anagenix (NZ). <b>Per serving:</b> 1,150 mg. <b>Function:</b> Metabolic GLP-1 support.<br>A dual mechanism on your own GLP-1. Abscisic acid acts on intestinal L-cells through LANCL2 receptors, and the whole-fruit matrix shifts the gut bacteria that prompt the same secretion. Slower gastric emptying and steadier glucose handling, from endogenous GLP-1 rather than a synthetic analogue. Supporting research PMID 22075645 ↗ Ingredient science Anagenix ↗<br><br>Feiolix® Feijoa: A whole fruit, aimed at your own GLP-1.<br>HONIORA carries 1,150 mg of Feiolix® feijoa powder per serving. Feiolix is a freeze-dried whole-fruit powder made from New Zealand feijoa (Acca sellowiana), skin included. Its maker, Anagenix, names three active groups: abscisic acid, ellagitannins that gut bacteria convert to urolithins, and a xyloglucan fibre matrix.<br>In lab and animal models, abscisic acid prompts GLP-1 release from intestinal L-cells. The fibre ferments to short-chain fatty acids, which prompt the same release by a second route. Two mechanisms, both aimed at your own GLP-1.<br>01Tested for six months. The FERDINAND trial was randomised, double-blind and placebo-controlled. It gave 1,150 mg of Feiolix daily to 97 adults with prediabetes and overweight or obesity. Systolic blood pressure was lower than placebo at 4 and 6 months, at an estimated 126 versus 133 mmHg at month 6. Weight and fasting glucose fell in both groups during the diet phase, with no significant difference from placebo.<br>02A 12-week trial in type 2 diabetes. 34 adults on diabetes medication took 150 mg of feijoa extract daily. HbA1c fell by 0.86 points on feijoa and rose by 0.49 on placebo. That trial used the original extract, not today&#x27;s whole-fruit powder.<br>03Dosed at the clinical high. A 12-week trial in 39 adults with prediabetes tested 300 mg and 1,150 mg daily. Both doses lowered HbA1c, fasting insulin and LDL cholesterol compared with placebo, with no treatment-related adverse events reported. The 6-month FERDINAND trial also ran 1,150 mg. HONIORA carries that 1,150 mg dose.<br>04Whole fruit from New Zealand. Feiolix is made from non-GMO New Zealand feijoa and processed with Anagenix&#x27;s Target Bio-Lock technology to preserve the fruit&#x27;s natural bioactives.<br>Ingredient-level information, see the evidence note<br>. Trial results are reported by the manufacturer, Anagenix, and the FERDINAND blood pressure figures are its estimates. The manufacturer cites FERDINAND as Mohamed et al., Diabetes, Obesity and Metabolism, 2026, and the 12-week type 2 diabetes trial as Taghavi et al., Iranian Journal of Endocrinology and Metabolism, 2012. The manufacturer&#x27;s material shows no human GLP-1 measurement after Feiolix. None of these is a trial of the finished HONIORA formula. Feiolix is a trade mark of Anagenix Limited. Manufacturer&#x27;s science page<br>.",
       src:"Manufacturer: Anagenix, headquartered in Auckland, New Zealand.",
       map:"https://www.google.com/maps/search/?api=1&query=Bay+of+Plenty%2C+New+Zealand",
       papers:[{t:"PMID 22075645",u:"https://pubmed.ncbi.nlm.nih.gov/22075645/"}]},
      {k:["eriomin","eriocitrin","lemon flavonoid","glycemic","blood sugar","prediabetes"],
       a:"Eriomin is a standardised extract of eriocitrin, the dominant flavonoid in lemon, dosed at 200 mg and working a second, separate pathway onto your own GLP-1 alongside Feiolix rather than duplicating it. A crossover-randomised clinical trial at this same 200 mg/day dose raised GLP-1 levels and lowered hyperglycemia and systemic inflammation markers. An earlier double-blind trial reported reversal of prediabetes at the same dose, and a third double-blind trial linked it to improved gut microbiota composition in people with prediabetes. As with every branded ingredient here, these are trials of Eriomin itself at this exact dose, not of the finished HONI<i>ORA</i> product.<br><br><b>In the stack:</b> Eriomin ® Lemon Flavonoid Extract Fytexia / Glycemic Support. <b>Per serving:</b> 200 mg. <b>Function:</b> Metabolic GLP-1 &amp; glycemic support.<br>A standardised extract of eriocitrin, the dominant flavonoid in lemon, working a separate pathway onto GLP-1 from Feiolix ® above rather than duplicating it. A crossover-randomised clinical trial at this same 200 mg/day dose raised GLP-1 and lowered hyperglycemia and systemic inflammation markers; an earlier double-blind trial reported reversal of prediabetes; a third double-blind trial linked the same dose to improved gut microbiota composition in people with prediabetes. Ribeiro 2019 Phytotherapy Research · RCT ↗ Cesar 2022 PMID 35796695 · GLP-1 &amp; inflammation ↗ Ramos 2023 PMID 37242433 · Gut microbiota ↗",
       src:"Manufacturer: Fytexia, Béziers, France, the same supplier behind Careflow. Eriomin is marketed in the US by Ingredients by Nature LLC.",
       map:"https://www.google.com/maps/search/?api=1&query=B%C3%A9ziers%2C+France",
       papers:[{t:"Ribeiro 2019, Phytotherapy Research · hyperglycemia and prediabetes reversal",u:"https://doi.org/10.1002/ptr.6386"},
               {t:"Cesar 2022, PMID 35796695 · GLP-1 and inflammation",u:"https://pubmed.ncbi.nlm.nih.gov/35796695/"},
               {t:"Ramos 2023, PMID 37242433 · gut microbiota",u:"https://pubmed.ncbi.nlm.nih.gov/37242433/"}]},
      {k:["probiotic","lactospore","bacillus","coagulans","spore","cfu","microbiome","mtcc"],
       a:"LactoSpore is Bacillus coagulans, strain MTCC 5856, a spore-forming probiotic. Spores are tougher than most probiotic cells, so they are built to come through the drink's own acid-base effervescent reaction. HONI<i>ORA</i> doses it at 60 mg of raw material per serving, which is about 6 billion CFU at 100 billion spores per gram. In a 2023 trial of 70 adults with gas and bloating, 2 billion spores a day for four weeks cut indigestion scores against placebo, and a 2016 pilot in 36 adults with IBS-D found less bloating, diarrhoea and pain over 90 days. Those trials used a third of HONI<i>ORA</i>&#39;s dose and were run by the maker. It sits alongside the prebiotic fibres in the formula, Livaux and Fiberest HF.<br><br><b>In the stack:</b> LactoSpore ® Bacillus coagulans MTCC 5856 · 100B spores/g. <b>Per serving:</b> 6 billion CFU 60 mg raw material. <b>Function:</b> Spore probiotic Gut microbiome.<br>A spore-forming probiotic that comes through the drink&#x27;s own acid-base effervescent reaction, so viable spores reach the gut. Dosed with the formula&#x27;s Livaux ® and MGO Mānuka/Fiberest ® prebiotic fibres. Ingredient science citation to be added · verify before launch<br><br>LactoSpore®: A probiotic that travels as a spore.<br>HONIORA carries 6 billion CFU of LactoSpore® per serving, 60 mg of the 100 billion spores per gram grade. LactoSpore is Bacillus coagulans strain MTCC 5856 (now also named Heyndrickxia coagulans), made by Sabinsa. In the gut it produces L(+) lactic acid.<br><span class=\"ah-src\">Source: Ingredient science lactospore.com</span><br>Most probiotics are fragile live cells. LactoSpore® stays dormant inside a protective spore coat. The spore coat helps it survive stomach acid and bile, and stay stable through processing, packaging and storage. That is what lets a probiotic sit in a dry effervescent Hexcell. In a simulated-digestion study of the strain, about 92% of the spores came through the mouth, stomach and intestine, against about 88% for a standard Lactobacillus.<br>01Gas and bloating, in four weeks. In a randomised, double-blind, placebo-controlled trial, 70 adults with functional gas and bloating took 2 billion spores a day for four weeks. The indigestion score fell from 8.91 to 3.06 on LactoSpore (P&lt;.001), against 9.42 to 8.43 on placebo (P=.11). Bloating, burping and flatus improved more than on placebo.<br><span class=\"ah-src\">Source: Supporting research Majeed et al. 2023, Medicine</span><br>02IBS with diarrhoea, over 90 days. In a double-blind pilot trial of 36 adults with diarrhoea-predominant IBS, 2 billion spores a day on top of standard care cut bloating, vomiting, diarrhoea, abdominal pain and stool frequency significantly more than placebo (p&lt;0.01). Quality-of-life scores improved too.<br><span class=\"ah-src\">Source: Supporting research Majeed et al. 2016, Nutrition Journal</span><br>03Dosed with its food. HONIORA pairs the spores with Livaux® kiwifruit powder and Fiberest® HF fibre, so the probiotic arrives alongside fermentable fibre. The strain is shown to ferment plant fibre into short-chain fatty acids, including the butyrate that feeds the gut lining, the same fuel the kiwifruit and Mānuka actives build toward.<br>Ingredient-level evidence, see the evidence note<br>. Both trials used 2 billion spores a day. HONIORA carries 6 billion CFU, three times that dose, and no trial at 6 billion is cited here. Both trials were small, run in India, and written by researchers at Sabinsa and its sister company Sami Labs, which also supplied the product. A third Sabinsa pilot trial (Food &amp; Nutrition Research, 2018) studied adults with IBS and major depression. No mood claim is made here. The acid, bile and processing stability statements are the manufacturer&#x27;s. None of these is a trial of the finished HONIORA formula. LactoSpore is a trade mark of Sabinsa Corporation.",
       src:"Manufacturer: Sabinsa Corporation. Grade: 100 billion spores per gram, per the batch record. Studies: Majeed et al., Medicine 2023; Majeed et al., Nutrition Journal 2016.",
       papers:[]},
      {k:["ubiquinol","coq10","coenzyme q10","kaneka","mitochondria","mitochondrial"],
       a:"Kaneka Ubiquinol is the active antioxidant form of coenzyme Q10, the same molecule your body makes. It carries electrons in the mitochondrial membrane during ATP production and protects cell membranes and LDL from oxidation. It is about 3x better absorbed than standard CoQ10. HONI<i>ORA</i> carries 200 mg per serving as Kaneka Q30, an air-stable 30% ubiquinol powder. That matches the 4-week study dose: 200 mg a day raised blood ubiquinol about 8x, and a separate 300 mg six-week study raised peak power in trained athletes. HONI<i>ORA</i> does not carry MitoQ.<br><br><b>In the stack:</b> Kaneka Ubiquinol ® Reduced coenzyme Q10. <b>Per serving:</b> 200 mg 667 mg Kaneka Q30 raw material. <b>Function:</b> Mitochondrial Antioxidant protection.<br>Kaneka Ubiquinol is the active antioxidant form of coenzyme Q10. It carries electrons in the mitochondrial membrane during ATP production and protects membranes and LDL from oxidation. About 3x better absorbed than standard CoQ10. At 200 mg a day for four weeks it raised blood ubiquinol about 8x in healthy adults. HONI ORA carries 200 mg, matching that study dose, next to the creatine and magnesium malate.<br><br>Kaneka Ubiquinol®: CoQ10, ready to work.<br>HONIORA carries 100 mg of Kaneka Ubiquinol® per serving, as Kaneka Q30™, an air-stable powder made for Hexcells. Kaneka Ubiquinol is the active antioxidant form of coenzyme Q10. In a healthy adult, over 95% of the CoQ10 in blood is ubiquinol.<br>01Antioxidant cover. Kaneka Ubiquinol® is a fat-soluble antioxidant. It protects cell membranes and LDL cholesterol from oxidation and helps recycle vitamin E.<br>02No conversion step. Standard CoQ10 supplements supply ubiquinone, the oxidised form. Kaneka Ubiquinol is already in the active form, the same molecule your body makes. CoQ10 levels in tissue fall with age.<br>03Super absorbent. Kaneka Ubiquinol® is about 3x better absorbed than standard CoQ10. In healthy adults, 200 mg a day for four weeks raised blood ubiquinol about 8x over baseline.<br>04It sits in the energy chain. Coenzyme Q10 carries electrons in the mitochondrial membrane, a step in how almost every cell makes ATP.<br>05A different job than creatine. Cr.01™ Creatine regenerates ATP fast, for short, intense effort. Kaneka Ubiquinol® works inside the mitochondria themselves. The two sit side by side on the Power axis.<br><span class=\"ah-src\">Source: Supporting research Hosoe 2007, Regul Toxicol Pharmacol</span><br>Ingredient-level evidence, see the evidence note<br>. HONIORA’s 100 mg is half the 200 mg used in the absorption study. That study is not a trial of the finished HONIORA formula. Kaneka Ubiquinol® and Kaneka Q30™ are trade marks of Kaneka.",
       src:"Supplied by Kaneka as Kaneka Q30 (667 mg powder gives 200 mg ubiquinol). Studies are of the ingredient, not the finished formula.",
       papers:[{t:"Hosoe 2007, Regul Toxicol Pharmacol",u:"https://pubmed.ncbi.nlm.nih.gov/?term=Hosoe+2007+ubiquinol+Kaneka+QH+bioavailability"},{t:"Alf 2013, JISSN",u:"https://pubmed.ncbi.nlm.nih.gov/?term=Alf+2013+ubiquinol+peak+power+trained+athletes"}]},
      {k:["nmn","nicotinamide mononucleotide","nad","nad+","nad plus"],
       a:"HONI<i>ORA</i> does not contain NMN. Its cellular energy support comes from 5 g Cr.01 creatine, 200 mg Kaneka Ubiquinol and magnesium malate.",
       src:"Current formula (MBR SP20-1.9).",
       papers:[]},
      {k:["vitamin a","retinyl","retinol","palmitate","rae"],
       a:"Vitamin A comes as cold-water-soluble retinyl palmitate, 12 mg of powder per serving, which delivers 3,000 IU or 900 mcg RAE. Vitamin A supports epithelial barrier integrity and mucosal immunity, which fits the gut-lining focus of the prebiotic and probiotic lines.<br><br><b>In the stack:</b> Vitamin A Retinyl Palmitate CWS 250,000 IU/g · Cold-water-soluble. <b>Per serving:</b> 900 mcg RAE 12 mg raw material. <b>Function:</b> Barrier &amp; immune Mucosal support.<br>Cold-water-soluble vitamin A ester (12 mg of powder per serving, 3,000 IU). Supports epithelial barrier integrity and mucosal immunity, reinforcing the gut-lining focus of the prebiotic and probiotic lines. Ingredient science citation to be added · verify before launch",
       src:"Supplied as a 250,000 IU per gram cold-water-soluble powder per the batch record. No supplier name is on file in this library. Ingredient science citation to be added.",
       papers:[]},
      {k:["manuka","fiberest","honey","mgo"],
       a:"MGO stands for methylglyoxal, the compound identified as manuka honey's dominant antibacterial constituent, and 850+ marks a high-potency grade. In HONI<i>ORA</i> it's paired with the Fiberest HF fibre matrix, which feeds beneficial gut barrier microbes and keeps the honey crystals stable in the dry powder, on top of methylglyoxal's own pathogen-clearing effect. HONI<i>ORA</i>'s Mānuka honey is drawn from New Zealand's Mānuka belt across the East Cape, Bay of Plenty and Waikato: HoniCo itself is based in the Bay of Plenty, its most potent honey is harvested in the Mānuka forests of Te Urewera near the East Cape, and the team has ties to Waikato too. All three are genuine, recognised Mānuka-producing regions in New Zealand. MGO 850+ Mānuka honey crystals and Fiberest HF fibre are dosed together at 1,500 mg.<br><br><b>In the stack:</b> MGO 850+ Mānuka Honey / Fiberest ® HF Monofloral crystals, HoniCo Direct (NZ). <b>Per serving:</b> 1,500 mg. <b>Function:</b> Bioactive honey Prebiotic fibre.<br>Concentrated methylglyoxal carried in a prebiotic fibre matrix. Selectively inhibits gut pathogens while feeding beneficial barrier microbes, and supports the tight junctions of the intestinal lining. The Fiberest ® HF fraction keeps the hygroscopic honey crystals stable in the dry powder and adds fermentable substrate of its own. Supporting research PMID 40293032 ↗<br><br>Mānuka Honey:<br>A biological powerhouse<br>1,000 mg of MGO 850+ NZ Mānuka Honey crystals built on a 500mg Fiberest® HF High fibre gluten free corn biobase. The crystallisation process removes 95% of the water naturally found in Mānuka honey, and concentrates the high MGO and complex polyphenols into a stable, dry crystalline format. With powerful bioactives and significantly reduced honey sugars all the goodness remains.<br>Fiberest® HF also helps suppress post-meal elevations in blood sugar, improves triglycerides, and supports regular bowel movements. It is a resistant dextrin that ferments in the gut, releasing short-chain fatty acids that drive one of the four routes to your own GLP-1 (see below<br>), feeding and boosting gut microbiomes alongside Livaux® and Feiolix®.<br><span class=\"ah-src\">Source: Supporting research PMID 27028002</span><br><span class=\"ah-src\">Source: Gut ecology Cheon et al. 2023</span><br>01 / Fiberest® HF<br>Fiberest® HF:<br>The fibre base<br>Fiberest® HF also helps suppress post-meal elevations in blood sugar, improves triglycerides, and supports regular bowel movements. It is a resistant dextrin that ferments in the gut, releasing short-chain fatty acids that drive one of the four routes to your own GLP-1 (see below<br>), feeding and boosting gut microbiomes alongside Livaux® and Feiolix®.<br><span class=\"ah-src\">Source: Supporting research PMID 27028002</span><br><span class=\"ah-src\">Source: Gut ecology Cheon et al. 2023</span><br>Mānuka bush · Aotearoa · New Zealand",
       src:"Supplier: HoniCo Direct, New Zealand, HONI<i>ORA</i>'s own Mānuka honey supply chain.",
       map:"https://www.google.com/maps/search/?api=1&query=Te+Urewera%2C+New+Zealand",
       papers:[{t:"PMID 40293032 · Gut/fibre research",u:"https://pubmed.ncbi.nlm.nih.gov/40293032/"},{t:"Mavric 2008, PMID 18210383 · Methylglyoxal identified",u:"https://pubmed.ncbi.nlm.nih.gov/18210383/"},{t:"PMID 28901255 · Tissue regeneration review",u:"https://pubmed.ncbi.nlm.nih.gov/28901255/"}]},
      {k:["bee facts","honey bee","honeybee","bees","honeybees"],
       a:"A few real ones. European honeybees didn't even exist here until missionary Mary Bumby brought two hives ashore at the Mangungu Mission Station, Hokianga, in March 1839, and every Mānuka harvest since traces back to bees descended from that one delivery. Mānuka itself only blooms for two to six weeks each summer, peaking in mid-December, so beekeepers have to get hives into position before the window opens or it's a full year's wait for the next one. The science is newer than the honey: University of Waikato biochemist Peter Molan began investigating Mānuka honey's antiseptic properties in 1981, identifying the non-peroxide antibacterial activity that MGO and UMF grading still measure today. And centuries before any of that, Māori were already boiling Mānuka leaves and bark as a fever treatment and applying it to burns and scalds, well over 800 years of use before the honey itself became the focus.<br><br>A few more amazing ones, beyond Mānuka. Foragers dance to tell the rest of the hive where to fly: the direction of the waggle run encodes the food source's angle relative to the sun, and how long each run lasts encodes the distance, a spatial communication system with no real match elsewhere in the insect world. A colony holds its brood nest at a near-constant 93&deg;F no matter what it's doing outside, workers fan their wings to cool it or cluster together and shiver to warm it. A single hive can run 20,000 to 60,000 bees strong at its summer peak, with the queen laying up to 1,500 eggs a day during spring build-up. And honey barely ages at all: pots found in ancient Egyptian tombs, roughly 3,000 years old, have been opened still perfectly edible, since honey's low water content and trace natural hydrogen peroxide make it inhospitable to the bacteria that spoil almost everything else.",
       src:"Waggle dance: NC State Extension, \"The Honey Bee Dance Language.\" Colony size, queen egg-laying rate and brood temperature: Purdue Agriculture Extension, \"The Complex Life of the Honey Bee\" (PPP-116-POL-91). Ancient honey preservation: corroborated across multiple historical sources, though none name the specific tomb, so I haven't invented one."},
      {k:["taurine"],
       a:"Taurine is a conditionally essential amino acid: your body makes some, but not always enough. It is concentrated in heart, muscle, brain and eyes. As an organic osmolyte it holds cellular fluid balance alongside the magnesium and electrolyte load, and it helps muscle handle calcium and supports mitochondrial function. Blood taurine falls with age. In a 2023 Science study (Singh et al.), supplementation extended healthy lifespan in mice and improved health markers in middle-aged monkeys, but human evidence is still emerging. It's dosed at 1,020 mg per serving.<br><br><b>In the stack:</b> Taurine USP Crystalline / Granular DC. <b>Per serving:</b> 1,020 mg. <b>Function:</b> Cellular energy Osmoregulation.<br>A conditionally essential amino acid, concentrated in heart, muscle, brain and eyes. As an organic osmolyte it holds cellular fluid balance, working alongside the magnesium and potassium load rather than competing with it. It also supports calcium handling in muscle and mitochondrial function. Blood levels fall with age, and supplementation extended healthy lifespan in mice and improved health markers in middle-aged monkeys. Human evidence is still emerging. Singh et al. 2023 Science ↗"},
      {k:["magnesium"],
       a:"Magnesium Malate runs underneath the other actives as an enzymatic cofactor for cellular processes. It's dosed at 500 mg.",
       src:"Manufacturer: Albion Minerals (a Balchem brand), headquartered in Clearfield, Utah, USA, the company that pioneered mineral amino acid chelate technology back in 1956.",
       map:"https://www.google.com/maps/search/?api=1&query=Clearfield%2C+Utah%2C+USA"},
      {k:["zinc"],
       a:"Zinc Bisglycinate (TRAACS chelated form) runs as an enzymatic cofactor alongside magnesium. It's dosed at 105 mg.",
       src:"Manufacturer: Albion Minerals (a Balchem brand), Clearfield, Utah, USA.",
       map:"https://www.google.com/maps/search/?api=1&query=Clearfield%2C+Utah%2C+USA"},
      {k:["yuzu","passionfruit","thaumatin","flavor","flavour","taste","sweetener"],
       a:"The taste system layers Japanese yuzu (top note), South American passionfruit (mid-palate), gold kiwifruit and Mānuka crystals (texture), and Thaumatin Pure Talin, a protein sweetener from the African katemfe fruit 2,000 to 3,000 times sweeter than sugar. Yuzu (Citrus junos) is a cold-hardy citrus native to central China and Tibet, carried into Japan over a thousand years ago and prized there for its zest rather than eaten whole. Passionfruit (Passiflora edulis) is native to southern Brazil, Paraguay and northern Argentina, a climbing vine whose tough rind turns deep purple or gold around the fragrant pulp as it ripens. Thaumatin is dosed at just 33 mg, so there's no added sugar.<br><br>HONIORA Organoleptic Profile.<br>A structured flavour evaluation: Aromatics, palate evolution, and a scored attribute breakdown.<br>Aromatics &amp; Visual Presentation<br>AromaImmediate release of crisp cold-pressed yuzu citrus oil and vibrant tropical passionfruit top notes, backed by subtle honey aromatics and fresh feijoa esters.<br>In-glass appearanceA clean, glowing golden-amber effervescent tonic with a rapid, uniform micro-bubble rise. The standardised 80-mesh botanicals disperse smoothly without clumping or heavy sediment rings on the glassware.<br>Palate Evolution<br>Front palate · 0–5 secondsCrisp, effervescent citrus sparkle. The dual-acid drive (citric, malic) delivers a rounded, smooth tartness that eliminates harsh acid bite.<br>Mid palate · 5–15 secondsFull-bodied tropical fruit texture powered by the soluble pectins of Livaux gold kiwifruit, feijoa, and MGO 850+ Mānuka honey crystals. Natural fruit polysaccharides shield bitter taste receptors (TAS2R), neutralising the astringent notes of the blackcurrant- and mango-derived extracts.<br>Finish · 15s+Clean, refreshing citrus-honey finish with zero artificial sweetener linger, no chemical aftertaste, and no heavy electrolyte-saline tail.<br>Taste Architecture &amp; Attribute Scoring<br>Sensory metricScoreProfile characteristics<br>Juice texture &amp; mouthfeel<br>9.0/10<br>Authentic fruit tonic body from 682.5 mg Livaux gold kiwi without gritty residue.<br>Acid integration<br>9.2/10<br>Malic acid smooths the citric drive, creating a balanced, authentic fruit tartness.<br>Botanical bitterness masking<br>8.8/10<br>Polysaccharide matrix and thaumatin buffer suppress extract tannins.<br>Sweetness balance<br>9.1/10<br>Natural honey sugars and Thaumatin Pure Talin deliver clean sweetness without stevia notes.<br>Cleanliness of finish<br>8.9/10<br>Balanced mineral carbonates prevent salty electrolyte linger.<br>In-glass colour &amp; surface<br>9.4/10<br>Real fruit solids and natural colour hang in the glass, so it looks like a fruit drink. Some settle, so give it a stir. No tableting lubricants, so no oily film or white floating ring.",
       src:"Thaumatin Pure Talin is supplied by Naturex, a natural-ingredients specialist."},
      {k:["manufactur","made","factory","fda","cgmp","gmp"],
       a:"HONI<i>ORA</i> is manufactured in the USA in an NSF / USP certified GMP facility."},
      {k:["where is honiora from","provenance","new zealand","honico","who are you","born in"],
       a:"HONI<i>ORA</i> is born in New Zealand and made in the USA. HoniCo, the company behind it, is a Mānuka honey business based in the Bay of Plenty, New Zealand's main kiwifruit and feijoa growing region. Its Mānuka honey is harvested further north in the forests of Te Urewera, near the East Cape. Ingredient suppliers span the globe: Tatua (VasoDrive-AP) in Morrinsville, Waikato NZ, Anagenix (Livaux, Feiolix, Braincurrant) and The cGP Lab (cGP-Pro) both in Auckland NZ, Fytexia (Careflow, Eriomin) in Béziers, France, FutureCeuticals (vitAlign) in Momence, Illinois, Ethical Naturals (L-Theanine) in Novato, California, and Albion Minerals (magnesium, zinc) in Clearfield, Utah. New Zealand itself is a Pacific island nation of two main islands, North and South, home to around 5.3 million people, with Wellington as the capital and Auckland as the largest city. Māori culture and te reo Māori, one of the country's official languages, run through New Zealand's identity, HONI<i>ORA</i>'s own name included.",
       map:"https://www.google.com/maps/search/?api=1&query=New+Zealand"},
      {k:["team","founder","who founded","ceo","staff"],
       a:"HONI<i>ORA</i> comes from a small team: Gregory Miller-Hard (Founder & CEO), Nicole Miller-Hard (Founder & Marketing), Laura Clinton (R&D + QA), Scott Smith (Medical Herbalist & Naturopath), and Odette Miller-Hard (Brand Design)."},
      {k:["price","cost","how much","subscription","subscribe"],
       a:"Every Hexcell is $9.51. A Monthly Protocol is $266.28 a month for 4 weekly packs (28 Hexcells), plus a bonus fifth weekly pack (7 more Hexcells) free every month, 35 in all, with founding-member perks and a gift every third month. A Monthly Pack (28 Hexcells, no subscription) is $266.28. A 7 Day Pack (seven Hexcells, one week) is $66.57, credited if you subscribe afterward. Joining the founding waitlist is free."},
      {k:["blood pressure medication","blood pressure meds","medication blood pressure","bp medication","blood pressure interaction","interact blood pressure"],
       a:"If you take prescription medication, especially for blood pressure, talk to your doctor before use. These statements haven't been evaluated by the FDA and the product isn't intended to diagnose, treat, cure or prevent any disease."},
      {k:["safe","allerg","pregnan","blood pressure","medication","side effect","milk","dairy","gluten"],
       a:"It contains a milk derivative (VasoDrive-AP casein lactotripeptides), so it isn't suitable for a dairy allergy. Other allergen details are still being confirmed against final supplier specifications, so check back before launch. It's certified gluten-free below 5.0 ppm. It's not intended for anyone under 18, or anyone pregnant or breastfeeding. If you take prescription medication, especially for blood pressure, talk to your doctor before use. These statements haven't been evaluated by the FDA and the product isn't intended to diagnose, treat, cure or prevent any disease."},
      {k:["meaning","name","what does honiora mean","te reo","maori"],
       a:"HONI<i>ORA</i> comes from te reo Māori. 'Honi' means honey, and 'Ora' means life, health and vitality, read together as living vitality grounded in New Zealand nature."},
      {k:["bay of plenty"],
       a:"The Bay of Plenty sits on the North Island's eastern coast, running from the Coromandel Peninsula to Cape Runaway around the bay it's named for. Tauranga is its largest city, with Rotorua, Whakatāne and Te Puke among its other towns. It's one of New Zealand's warmest regions, with over 2,200 sunshine hours a year, and its kiwifruit and avocado orchards make it the country's horticultural heartland. That's exactly why HoniCo calls it home, and why Livaux Gold Kiwifruit and Feiolix Feijoa both draw on the region.",
       map:"https://www.google.com/maps/search/?api=1&query=Bay+of+Plenty%2C+New+Zealand",
       earth:"https://earth.google.com/web/@-37.6878,176.1651,0a,120000d,35y,0h,45t,0r"},
      {k:["waikato"],
       a:"Waikato covers the upper North Island, from the Coromandel Peninsula down to the slopes of Mount Ruapehu, named for the Waikato River, Māori for 'flowing water'. Hamilton is its largest city. Dairy farming has driven the regional economy since the late 1800s.",
       map:"https://www.google.com/maps/search/?api=1&query=Waikato%2C+New+Zealand",
       earth:"https://earth.google.com/web/@-37.7870,175.2793,0a,150000d,35y,0h,45t,0r"},
      {k:["east cape"],
       a:"East Cape is the easternmost point of New Zealand's North Island, a remote stretch of the Gisborne District dominated by the Raukūmara Range and its native forest, with the local population overwhelmingly Māori and te reo Māori widely spoken. That remoteness and unbroken native bush make it prime Mānuka country, and it's where HONI<i>ORA</i>'s most potent Mānuka honey is harvested, in the forests of Te Urewera.",
       map:"https://www.google.com/maps/search/?api=1&query=East+Cape%2C+New+Zealand",
       earth:"https://earth.google.com/web/@-37.688975,178.548134,0a,3000d,35y,0h,60t,0r"},
      {k:["canterbury"],
       a:"Canterbury is New Zealand's largest region by area, on the central-eastern South Island, with Christchurch as its hub. Sitting in the rain shadow of the Southern Alps gives it warm, dry summers and cold winters, and it's the country's biggest horticultural region by land area, growing around half of New Zealand's berries, nuts and mushrooms. That's the growing belt, running from Ashburton down to Omihi, behind HONI<i>ORA</i>'s New Zealand blackcurrant in Braincurrant and cGP-Pro.",
       map:"https://www.google.com/maps/search/?api=1&query=Canterbury%2C+New+Zealand",
       earth:"https://earth.google.com/web/@-43.5321,172.6362,0a,200000d,35y,0h,45t,0r"},
      {k:["nelson"],
       a:"Nelson sits at the top of the South Island on Tasman Bay, the oldest city in the South Island. Nicknamed 'Sunny Nelson', it logs over 2,400 sunshine hours a year, among the highest of any major New Zealand centre, and its economy runs on what locals call the big five: seafood, horticulture, forestry, farming and tourism.",
       map:"https://www.google.com/maps/search/?api=1&query=Nelson%2C+New+Zealand",
       earth:"https://earth.google.com/web/@-41.2706,173.2840,0a,15000d,35y,0h,45t,0r"},
      {k:["auckland"],
       a:"Auckland is New Zealand's largest city, sitting on a narrow isthmus between two harbours on the upper North Island, home to close to a third of the country's population. It's also the country's main economic hub, and the base for one of HONI<i>ORA</i>'s key ingredient makers, Anagenix (Livaux, Feiolix, Braincurrant) and The cGP Lab (cGP-Pro).",
       map:"https://www.google.com/maps/search/?api=1&query=Auckland%2C+New+Zealand",
       earth:"https://earth.google.com/web/@-36.8485,174.7633,0a,25000d,35y,0h,45t,0r"},
      {k:["morrinsville"],
       a:"Morrinsville is a dairy service town in the Waikato, at the centre of one of the richest dairy farming districts in the world, with one of the highest concentrations of dairy cattle in New Zealand. It's fittingly the hometown of Tatua Co-operative Dairy Company, maker of VasoDrive-AP.",
       map:"https://www.google.com/maps/search/?api=1&query=Morrinsville%2C+New+Zealand",
       earth:"https://earth.google.com/web/@-37.6494,175.5322,0a,8000d,35y,0h,45t,0r"},
      {k:["hobbiton","lord of the rings","the shire","movie set"],
       a:"Yes! Hobbiton is the real, still-standing film set for The Lord of the Rings and The Hobbit trilogies, built into a working sheep farm near Matamata, in the Waikato. It's one of New Zealand's most visited attractions, with 44 hobbit holes, the Green Dragon Inn and Bag End all open for guided tours on the farm where they were built and the films were shot.",
       map:"https://www.google.com/maps/search/?api=1&query=Hobbiton+Movie+Set%2C+Matamata%2C+New+Zealand",
       earth:"https://earth.google.com/web/@-37.857567,175.680557,0a,900d,35y,0h,60t,0r"},
      {k:["whakamarama"],
       a:"Whakamārama is a small rural community in the Western Bay of Plenty, tucked between Ōmokoroa and Te Puna on the way out of Tauranga. It's avocado country before anything else, orchard after orchard across its low hills, part of the same Bay of Plenty horticultural belt that HoniCo and HONI<i>ORA</i>'s kiwifruit and feijoa growers call home.",
       map:"https://www.google.com/maps/search/?api=1&query=Whakamarama%2C+New+Zealand",
       earth:"https://earth.google.com/web/@-37.7333,176.0000,0a,8000d,35y,0h,45t,0r"},
      {k:["pahoia"],
       a:"Pahoia is a small waterfront settlement on Tauranga Harbour, in the Western Bay of Plenty, strung along State Highway 2. It's a quiet, rural pocket of the same Bay of Plenty coastline where HoniCo and its Bay of Plenty ingredient growers are based.",
       map:"https://www.google.com/maps/search/?api=1&query=Pahoia%2C+New+Zealand",
       earth:"https://earth.google.com/web/@-37.6500,176.0170,0a,8000d,35y,0h,45t,0r"},
      // Pahoia Point's earth: camera string below is real, live-captured
      // from the user's own Google Earth navigation (LookAt block they
      // supplied), unlike the self-chosen framing on the other entries.
      {k:["pahoia point"],
       a:"Pahoia Point is a headland jutting into Tauranga Harbour right by the Pahoia settlement, in the Western Bay of Plenty, known for its water and mountain views out to the Kaimai Range and for the swimming and boating access at nearby Pahoia Domain. It's the same stretch of Tauranga Harbour coastline as Pahoia itself, part of the Bay of Plenty HoniCo calls home.",
       map:"https://www.google.com/maps/search/?api=1&query=Pahoia+Point%2C+New+Zealand",
       earth:"https://earth.google.com/web/@-37.637741,176.011490,9.24a,10035.81d,35y,0h,22.69t,0r"},
      {k:["matakana island"],
       a:"Matakana Island is a long, narrow barrier island in the Western Bay of Plenty, about 20 km end to end, that shelters the entrance to Tauranga Harbour. Its inner-harbour side is farmland and orchards, kiwifruit and avocado among them, while its ocean side is forest, another stretch of the same Bay of Plenty horticultural country behind HONI<i>ORA</i>'s Livaux and Feiolix.",
       map:"https://www.google.com/maps/search/?api=1&query=Matakana+Island%2C+New+Zealand",
       earth:"https://earth.google.com/web/@-37.5698,176.0804,0a,25000d,35y,0h,45t,0r"},
      {k:["te urewera"],
       a:"Te Urewera is a vast, densely forested region inland between the Bay of Plenty and Hawke's Bay, historic home of the Tūhoe people. It was a national park until a 2014 settlement with Tūhoe gave it legal personhood in its own right, the first natural area in the world granted that status. Its remoteness and unbroken native bush are exactly what make it prime Mānuka country, and it's where HONI<i>ORA</i>'s most potent Mānuka honey is harvested.",
       map:"https://www.google.com/maps/search/?api=1&query=Te+Urewera%2C+New+Zealand",
       earth:"https://earth.google.com/web/@-38.75,177.133,0a,150000d,35y,0h,45t,0r"},
      {k:["katikati"],
       a:"Katikati is a Western Bay of Plenty town on State Highway 2, about 40 km northwest of Tauranga, known for two things: its murals, painted across the town since the 1990s and good enough to win New Zealand's Most Beautiful Small Town award in 2005, and its orchards, official Avocado Capital of New Zealand since 2018 alongside plenty of kiwifruit, the same Bay of Plenty horticultural belt HoniCo and its growers sit in.",
       map:"https://www.google.com/maps/search/?api=1&query=Katikati%2C+New+Zealand",
       earth:"https://earth.google.com/web/@-37.55,175.9167,0a,8000d,35y,0h,45t,0r"},
      {k:["mount maunganui","mt maunganui","the mount","mauao"],
       a:"Mount Maunganui is Tauranga's beach suburb, a peninsula named for Mauao, the extinct volcanic cone at its tip, once a fortified Māori settlement and now a popular walk with harbour and ocean views. It has a harbour beach and a surf beach just blocks apart, plus the Port of Tauranga at its base, one of New Zealand's busiest ports, right in the same Bay of Plenty that HoniCo calls home.",
       map:"https://www.google.com/maps/search/?api=1&query=Mount+Maunganui%2C+New+Zealand",
       earth:"https://earth.google.com/web/@-37.6300,176.1710,0a,5000d,35y,0h,55t,0r"}
    ];

    var AH_STARTERS = [
      "Tell me about Manuka Honey?",
      "Why is Livaux Gold Kiwi powder so good for me?",
      "Tell me more about Hytolive?",
      "Tell me more about Pomma+ pomegranate?",
      "Tell me some honey bee facts?",
      "Tell me more about Feiolix and how it can support my metabolism and GLP-1?",
      "What's in HONIORA?",
      "Where is it manufactured?",
      "Where does VasoDrive-AP come from?",
      "Tell me more about Citicoline?",
      "What does Affron Saffron do?",
      "How much creatine per serving?",
      "Is it safe with blood pressure medication?"
    ];

    function ahEscape(s){
      return String(s).replace(/[&<>"']/g, function(ch){
        return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[ch];
      });
    }
    var AH_STOP = {"how":1,"much":1,"is":1,"it":1,"the":1,"a":1,"an":1,"do":1,"does":1,"did":1,
      "in":1,"on":1,"of":1,"for":1,"to":1,"from":1,"and":1,"or":1,"this":1,"that":1,"if":1,
      "can":1,"will":1,"would":1,"should":1,"i":1,"im":1,"you":1,"your":1,"are":1,"am":1,"be":1,"was":1,"were":1};
    function ahTokens(s, keepStop){
      var toks = s.toLowerCase().replace(/[^a-z0-9 ]/g,' ').trim().split(/\s+/).filter(Boolean);
      return keepStop ? toks : toks.filter(function(t){ return !AH_STOP[t]; });
    }
    var AH_DF = null;
    function ahDf(){
      if (AH_DF) return AH_DF;
      AH_DF = {};
      AH_KB.forEach(function(entry){
        var seen = {};
        entry.k.forEach(function(phrase){
          ahTokens(phrase).forEach(function(t){ seen[t] = true; });
        });
        Object.keys(seen).forEach(function(t){ AH_DF[t] = (AH_DF[t] || 0) + 1; });
      });
      return AH_DF;
    }
    function ahMatch(query){
      var df = ahDf();
      var q = ahTokens(query), best = null, bestScore = 0;
      AH_KB.forEach(function(entry){
        var score = 0;
        entry.k.forEach(function(phrase){
          var pt = ahTokens(phrase);
          if (!pt.length) return;
          var hit = pt.every(function(t){
            return q.some(function(qt){
              if (qt === t) return true;
              if (t.length >= 4 && qt.indexOf(t) !== -1) return true;
              if (qt.length >= 4 && t.indexOf(qt) !== -1) return true;
              return false;
            });
          });
          if (hit){
            var weight = pt.reduce(function(sum, t){ return sum + 1 / (df[t] || 1); }, 0);
            score = Math.max(score, weight);
          }
        });
        if (score > bestScore){ bestScore = score; best = entry; }
      });
      return bestScore > 0 ? best : null;
    }
    function ahAddMsg(html, who, src, papers, map, earth){
      var d = document.createElement('div');
      d.className = 'ah-msg ' + who;
      var extra = src ? '<span class="ah-src">' + src + '</span>' : '';
      if (map || earth){
        var mlinks = [];
        if (map) mlinks.push('<a href="' + map + '" target="_blank" rel="noopener noreferrer">View on map &nearr;</a>');
        if (earth) mlinks.push('<a href="' + earth + '" target="_blank" rel="noopener noreferrer">3D view, Chrome/Android &nearr;</a>');
        extra += '<span class="ah-map">' + mlinks.join(' &middot; ') + '</span>';
      }
      if (papers && papers.length){
        extra += '<span class="ah-papers">' + papers.map(function(p){
          return '<a href="' + p.u + '" target="_blank" rel="noopener noreferrer">' + ahEscape(p.t) + ' &nearr;</a>';
        }).join('') + '</span>';
      }
      d.innerHTML = html + extra;
      athread.appendChild(d);
      /* A long bot answer is taller than the visible thread, so jumping straight to
         scrollHeight (the very bottom) scrolls past the start of the reply -- the
         reader lands on its last lines with no way to tell the top was skipped.
         For a bot message, scroll just far enough that the message's own top edge
         sits at the top of the visible thread instead, so every reply is always
         read from its beginning. getBoundingClientRect (not offsetTop) is used so
         this doesn't depend on which ancestor ends up as the positioned offsetParent.
         The user's own question is short and always fits, so it keeps the normal
         scroll-to-bottom behaviour, which is what keeps it visible while the bot's
         reply is still pending. */
      if (who === 'bot'){
        var threadTop = athread.getBoundingClientRect().top;
        var msgTop = d.getBoundingClientRect().top;
        athread.scrollTop += (msgTop - threadTop);
      } else {
        athread.scrollTop = athread.scrollHeight;
      }
    }
    function ahRespond(query){
      var m = ahMatch(query);
      if (m){
        ahAddMsg(m.a, 'bot', m.src, m.papers, m.map, m.earth);
      } else {
        ahAddMsg("I don't have that one in the HONI<i>ORA</i> library yet. Try asking about a specific active (VasoDrive-AP, cGP-Pro, Careflow, vitAlign...), the dosing, manufacturing, or where an ingredient is sourced.", 'bot');
      }
    }
    function ahAsk(text){
      if (!text || !text.trim()) return;
      /* Each new question replaces the thread rather than piling onto it: clear
         every previous question/answer (and the opening greeting) before showing
         the one just asked, so only the latest exchange is ever on screen. */
      athread.innerHTML = '';
      ahAddMsg(ahEscape(text), 'user');
      ainput.value = '';
      setTimeout(function(){ ahRespond(text); }, 360);
    }

    AH_STARTERS.forEach(function(q){
      var c = document.createElement('button');
      c.type = 'button'; c.className = 'ah-chip'; c.textContent = q;
      c.addEventListener('click', function(){ ahAsk(q); });
      achips.appendChild(c);
    });

    function ahOpen(){
      amod.classList.add('open'); document.body.style.overflow = 'hidden';
      if (!athread.childNodes.length){
        ahAddMsg("Hi, I'm Honi. Ask me about HONI<i>ORA</i> Hexcells, our actives, their provenance, the science behind them, doses, efficacy, function or where HONI<i>ORA</i> is made and sourced.", 'bot');
      }
      setTimeout(function(){ ainput.focus(); }, 260);
    }
    function ahClose(){ amod.classList.remove('open'); document.body.style.overflow = ''; }

    /* abtn: desktop hexnav Ask Honi. abtn3: the compact burger-drop popup's Ask
       Honi link -- now the only mobile/lite-nav entry point, since the old
       full-height sliding panel (and its own askHoniBtnMobile link) is gone. */
    abtn.addEventListener('click', ahOpen);
    var abtn3 = document.getElementById('askHoniBtnBurgerDrop');
    if (abtn3) abtn3.addEventListener('click', ahOpen);
    aclose.addEventListener('click', ahClose);
    amod.addEventListener('click', function(e){ if (e.target === amod) ahClose(); });
    document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && amod.classList.contains('open')) ahClose(); });
    aform.addEventListener('submit', function(e){ e.preventDefault(); ahAsk(ainput.value); });
  })();

  var rvs = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window){
    /* px-based trigger rather than a flat 12% area ratio: a handful of .rv blocks
       (the full ingredient stack table, for one) run many thousands of px tall,
       and no scroll position can ever bring 12% of that area into a phone-sized
       viewport, so those blocks never reveal. Requiring "the smaller of 100px or
       12% of the element's own height" keeps identical timing for every normal,
       viewport-sized block while guaranteeing tall ones still cross the line. */
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(e){
        var neededPx = Math.min(100, e.target.offsetHeight * 0.12);
        if (e.intersectionRect.height >= neededPx){
          var d = Array.prototype.indexOf.call(e.target.parentNode.children, e.target);
          e.target.style.transitionDelay = Math.min(d,5)*70 + 'ms';
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    }, {threshold:[0,.02,.04,.06,.08,.12,.2,.4,.6,.8,1], rootMargin:'0px 0px -60px 0px'});
    rvs.forEach(function(el){ io.observe(el); });
  } else {
    rvs.forEach(function(el){ el.classList.add('in'); });
  }

  var edgeEls = document.querySelectorAll('.pillar[data-edge]');
  if ('IntersectionObserver' in window){
    var ioEdge = new IntersectionObserver(function(entries){
      entries.forEach(function(e){
        if (e.isIntersecting){
          var d = Array.prototype.indexOf.call(e.target.parentNode.children, e.target);
          var textDelay = 160 + Math.min(d,5)*110;
          var body = e.target.querySelector('.pillar-body');
          var icon = e.target.querySelector('.pillar-icon');
          if (body) body.style.transitionDelay = textDelay + 'ms';
          e.target.classList.add('in');
          if (icon){
            // icon slides in after the copy has landed, not alongside it --
            // pushed back an additional 2s per an earlier request (v90), then
            // pulled 1s earlier per a follow-up request (v95: 2000 -> 1000),
            // then pulled another 0.5s earlier per a later request (1000 -> 500),
            // so the icon still lands after the text has settled but sooner
            // than it did before
            icon.style.transitionDelay = (textDelay + 550 + 500) + 'ms';
            icon.classList.add('in');
          }
          ioEdge.unobserve(e.target);
        }
      });
    }, {threshold:.45, rootMargin:'0px 0px -22% 0px'});
    edgeEls.forEach(function(el){ ioEdge.observe(el); });
  } else {
    edgeEls.forEach(function(el){
      el.classList.add('in');
      var icon = el.querySelector('.pillar-icon');
      if (icon) icon.classList.add('in');
    });
  }

  var counted = false, band = document.querySelector('.stats');
  function runCount(){
    if (counted) return; counted = true;
    document.querySelectorAll('[data-count]').forEach(function(el){
      var target = parseFloat(el.getAttribute('data-count'));
      var pre = el.getAttribute('data-prefix') || '';
      var suf = el.getAttribute('data-suffix') || '';
      var dec = (target % 1 !== 0) ? 1 : 0;
      var start = null, dur = 1400;
      function step(ts){
        if (!start) start = ts;
        var p = Math.min((ts-start)/dur, 1);
        var eased = 1 - Math.pow(1-p, 3);
        el.innerHTML = pre + (target*eased).toFixed(dec) + suf;
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    });
  }
  if (band && 'IntersectionObserver' in window){
    var io2 = new IntersectionObserver(function(es){
      es.forEach(function(e){ if (e.isIntersecting){ runCount(); io2.disconnect(); } });
    }, {threshold:.35});
    io2.observe(band);
  }

  /* (user request) lite/mobile only: move the ritual countdown circle up into
     the section head, between the "01 / The Ritual" eyebrow and the "Sixty
     seconds..." heading, instead of its default spot stacked below the three
     numbered steps. Relocating the SAME #cd node (never cloning it) keeps the
     IntersectionObserver countdown logic right below working unchanged -- it
     watches whichever element #cd actually is, wherever it sits in the DOM.
     One-time check at load, matching this file's other lite-only layout
     branches (e.g. the hero-keylines mqLite check above), which also don't
     re-run on a later resize across the breakpoint. */

  var cd = document.getElementById('cd');
  if (cd && 'IntersectionObserver' in window){
    var ran = false;
    var io3 = new IntersectionObserver(function(es){
      es.forEach(function(e){
        if (e.isIntersecting && !ran){
          ran = true;
          var n = 60;
          cd.textContent = n;
          var t = setInterval(function(){
            n--; cd.textContent = n;
            if (n <= 0){ clearInterval(t); cd.textContent = '0'; }
          }, 1000);
          io3.disconnect();
        }
      });
    }, {threshold:.5});
    io3.observe(cd);
  }

  /* store CTAs stamp the chosen tier onto the founding-list form */
  Array.prototype.forEach.call(document.querySelectorAll('[data-plan]'), function(el){
    el.addEventListener('click', function(){
      var f = document.getElementById('plan');
      if (f) f.value = el.getAttribute('data-plan').replace(/&middot;/g,'\u00b7');
    });
  });

  var form = document.getElementById('wl'), ok = document.getElementById('ok');
  form.addEventListener('submit', function(ev){
    ev.preventDefault();
    var valid = true;
    ['fn','em','ct'].forEach(function(id){
      var f = document.getElementById(id);
      var bad = !f.value.trim() || (id === 'em' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.value));
      f.classList.toggle('err', bad);
      if (bad) valid = false;
    });
    if (!valid){ form.querySelector('.err').focus(); return; }

    var data = {};
    new FormData(form).forEach(function(v,k){
      if (data[k]) { data[k] = [].concat(data[k], v); } else { data[k] = v; }
    });
    /* Replace with your real endpoint, e.g.
       fetch('/api/waitlist', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data)}) */
    console.log('HONIORA waitlist submission', data);

    form.style.display = 'none';
    ok.classList.add('show');
    ok.scrollIntoView({behavior:'smooth', block:'center'});
  });

  form.querySelectorAll('input,select').forEach(function(f){
    f.addEventListener('input', function(){ f.classList.remove('err'); });
  });
})();

/* ---------- Top marquee : clone the set for a seamless loop, drive it
   entirely from JS so a mouse (or touch) drag can speed it up, slow it,
   or send it backwards at any time ---------- */
(function(){
  'use strict';
  var track = document.getElementById('railTrack');
  var vp    = track && track.parentElement;
  var set   = track && track.querySelector('.hrail-set');
  if (!set || !vp) return;

  /* the track holds two identical sets side by side; once traveled equals
     one set's width the loop wraps invisibly. the second set is decorative. */
  var clone = set.cloneNode(true);
  clone.setAttribute('aria-hidden', 'true');
  clone.querySelectorAll('[id]').forEach(function(n){ n.removeAttribute('id'); });
  track.appendChild(clone);

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var BASE_SPEED = 0.135; /* v56: 135px/s (v39 was 85, original 65) */ var _bs_note = 0;      /* px/ms forward drift = a slightly slower 65px/s reading speed */
  var MAX_FLING  = 3.2;        /* px/ms cap on drag-release momentum, so a hard flick can't run away */
  var FRICTION   = 0.0025;     /* momentum decay factor applied per second */

  var setWidth = 0;
  var measure = function(){
    var w = set.getBoundingClientRect().width;
    if (w > 0) setWidth = w;
  };
  measure();
  window.addEventListener('resize', measure, {passive:true});
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);

  var wrap = function(v, m){ return m > 0 ? ((v % m) + m) % m : 0; };
  var render = function(){
    track.style.transform = 'translateX(' + (-wrap(traveled, setWidth)) + 'px)';
  };

  var traveled = 0, momentum = 0, hovered = false, dragging = false, introDone = reduceMotion;

  /* open on the first message, centred on screen, held for 8s, then glide
     into the normal right-to-left loop so the reader always catches the
     pain-point line before anything starts moving. any drag/interaction
     during the hold skips straight to the loop, no jump. */
  var introTimerA = null, introTimerB = null;
  var clearIntroTimers = function(){
    if (introTimerA) clearTimeout(introTimerA);
    if (introTimerB) clearTimeout(introTimerB);
    track.removeEventListener('transitionend', introHandoff);
  };
  var finishIntro = function(){
    clearIntroTimers();
    track.style.transition = 'none';
    introDone = true; /* v33: keep the held position, drift continues from it */
  };
  var introHandoff = function(e){
    if (e.propertyName && e.propertyName !== 'transform') return;
    track.removeEventListener('transitionend', introHandoff);
    track.style.transition = '';
    track.style.transform = '';
    introDone = true;
    traveled = 0;
  };

  if (!reduceMotion){
    var first = set.querySelector('.hmsg');
    if (first){
      var centerFirst = function(){
        if (introDone) return;
        var fr = first.getBoundingClientRect();
        var fw = fr.width;
        /* (user request, "big gap at the front") the message's own distance from
           the track's left edge -- previously always 0 since the message was the
           track's first child, so the old formula (viewport-width minus message-
           width, halved) alone was enough. Now .hrail-gap sits before it, so that
           same formula would leave the message sitting the gap's width right of
           true centre. Measuring the gap between the two elements' own
           getBoundingClientRect().left values (rather than first.offsetLeft,
           which resolves against .hrail's positioned box further up the tree,
           not the track itself, and measured wrong) cancels that out regardless
           of how wide the gap ends up being at any viewport size, and stays
           correct even if this runs again after any transform is already
           applied, since a translateX shifts both rects by the same amount. */
        var leadIn = fr.left - track.getBoundingClientRect().left;
        /* v25: a message wider than the screen starts 24px in from the left instead of centring, so its opening words are on screen */
        /* v33: the opening words start just left of the centred nav logo, so "A GOOD MORNING" sits under HONIORA (per the user's screengrab) */
        /* v38: centre "A GOOD MORNING ... ACTIVATED NECTAR" on screen; the spacer after it keeps "creatine-driven" off screen until the scroll starts */
        var head = first.querySelector('.hmsg-head');
        var hw = head ? head.getBoundingClientRect().width : fw;
        var startX = Math.max(16, (window.innerWidth - hw) / 2);
        /* v33: hold inside the loop itself, so the end of the previous message shows to the left, as in the screengrab; drift then carries on from here with no glide */
        measure();
        traveled = leadIn - startX;
        track.style.transition = 'none';
        render();
      };
      centerFirst();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(centerFirst);

      introTimerA = setTimeout(function(){ if (!introDone) finishIntro(); }, 8000);
    } else {
      introDone = true;
    }
  }

  /* main loop: auto-drift forward unless hovered, dragging or coasting off
     drag momentum; a drag always wins and can move the strip either way */
  var lastTs = null;
  var tick = function(ts){
    if (introDone){
      if (lastTs === null) lastTs = ts;
      var dt = ts - lastTs;
      lastTs = ts;
      if (dragging){
        /* position is driven live by the pointermove handler */
      } else if (momentum !== 0){
        traveled += momentum * dt;
        momentum *= Math.pow(FRICTION, dt / 1000);
        if (Math.abs(momentum) < 0.01) momentum = 0;
      } else if (!hovered){
        traveled += BASE_SPEED * dt;
      }
      render();
    } else {
      lastTs = ts;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  /* drag to scroll: speeds it up, slows it, or reverses it, released with
     a bit of momentum like any native carousel */
  var pointerId = null, dragStartX = 0, dragStartTraveled = 0, moved = false, samples = [];
  var DRAG_THRESHOLD = 3;

  vp.addEventListener('pointerdown', function(e){
    if (e.button != null && e.button !== 0) return;
    pointerId = e.pointerId;
    dragStartX = e.clientX;
    dragStartTraveled = traveled;
    moved = false;
    momentum = 0;
    samples = [{ t: performance.now(), x: e.clientX }];
  });

  vp.addEventListener('pointermove', function(e){
    if (pointerId === null || e.pointerId !== pointerId) return;
    var dx = e.clientX - dragStartX;
    if (!moved && Math.abs(dx) > DRAG_THRESHOLD){
      moved = true;
      dragging = true;
      vp.classList.add('dragging');
      if (vp.setPointerCapture) { try { vp.setPointerCapture(pointerId); } catch(err){} }
      if (!introDone) finishIntro();
    }
    if (!moved) return;
    e.preventDefault();
    traveled = dragStartTraveled - dx;
    render();
    samples.push({ t: performance.now(), x: e.clientX });
    if (samples.length > 6) samples.shift();
  });

  var endDrag = function(e){
    if (pointerId === null || (e && e.pointerId !== pointerId)) return;
    if (moved && samples.length >= 2){
      var a = samples[0], b = samples[samples.length - 1];
      var dt = b.t - a.t;
      if (dt > 0){
        var vx = (b.x - a.x) / dt;
        momentum = Math.max(-MAX_FLING, Math.min(MAX_FLING, -vx));
      }
    }
    dragging = false;
    moved = false;
    pointerId = null;
    vp.classList.remove('dragging');
  };
  vp.addEventListener('pointerup', endDrag);
  vp.addEventListener('pointercancel', endDrag);
  vp.addEventListener('mouseenter', function(){ hovered = true; });
  vp.addEventListener('mouseleave', function(){ hovered = false; });
})();

/* ---------- Hero media : start the video, re-measure the pinned Unit section ---------- */
(function(){
  'use strict';
  var refresh = function(){
    if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
  };

  function boot(){
    var glass = document.querySelector('.hero-img-col img');
    if (glass && !glass.complete) glass.addEventListener('load', refresh);

    /* the hero video sets the column height, so re-measure once it knows its size.
       this used to query '.glassbox', a class that no longer exists anywhere in the
       markup (renamed to .hero-img-col), so vid was always null and the explicit
       play() fallback below never actually ran -- on browsers that don't honour the
       autoplay attribute reliably (notably iOS Safari in some states) the video just
       sat on its poster frame instead of looping. Fixed to the real selector. */
    var vid = document.querySelector('.hero-img-col video');
    if (vid){
      vid.addEventListener('loadedmetadata', refresh);
      var play = vid.play();
      if (play && play.catch) play.catch(function(){ /* autoplay blocked, poster stays */ });
    }
  }

  if (document.readyState === 'complete' || document.readyState === 'interactive'){
    setTimeout(boot, 0);
  } else {
    window.addEventListener('DOMContentLoaded', boot);
  }
})();

/* ---------- 'The unit' pinned horizontal scroll (GSAP ScrollTrigger) ---------- */
(function(){
  'use strict';
  var unit  = document.querySelector('.unit');
  var track = document.querySelector('.unit-track');
  var vp    = document.querySelector('.unit-vp');
  var barIn = document.querySelector('.unit-bar i');
  var iTrack = document.getElementById('ibandTrack');
  var iVp    = document.querySelector('.iband-vp');
  var ibandHost = document.querySelector('.ibandhost');
  if (!unit || !track) return;
  function setStatic(on){ unit.classList.toggle('static', on); if (ibandHost) ibandHost.classList.toggle('static', on); }

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function fallback(){ setStatic(true); markFocus(); }

  /* whichever image is nearest the centre of the frame takes focus */
  var queued = false;
  function markFocus(){
    if (!iTrack) return;
    var kids = iTrack.children, mid = window.innerWidth / 2, best = null, bestD = Infinity;
    for (var i = 0; i < kids.length; i++){
      var rect = kids[i].getBoundingClientRect();
      var d = Math.abs((rect.left + rect.width / 2) - mid);
      if (d < bestD){ bestD = d; best = kids[i]; }
    }
    for (var k = 0; k < kids.length; k++) kids[k].classList.toggle('focus', kids[k] === best);
  }
  function queueFocus(){
    if (queued) return;
    queued = true;
    requestAnimationFrame(function(){ queued = false; markFocus(); });
  }

  function boot(){
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined' || reduced){
      fallback();
      return;
    }
    gsap.registerPlugin(ScrollTrigger);

    var mm = gsap.matchMedia();

    /* desktop / large tablet: pin the section and drive the track right-to-left */
    mm.add('(min-width: 1001px)', function(){
      setStatic(false);

      var distance = function(){
        return Math.max(0, track.scrollWidth - vp.clientWidth);
      };

      var iDistance = function(){
        return iTrack && iVp ? Math.max(0, iTrack.scrollWidth - iVp.clientWidth) : 0;
      };

      /* the ingredient photo strip is its own held screen (screen 3): the page pins it just
         under the header, waits a beat, then slides the strip sideways one ingredient at a
         time until the last one has passed, and only then lets the page move on. */
      var IB_LEAD = function(){ return window.innerHeight * 0.45; };   /* dwell before the strip starts */
      var IB_TAIL = function(){ return window.innerHeight * 0.30; };   /* dwell after the last ingredient */
      var IB_SPAN = function(){ return Math.max(iDistance(), distance()) * 0.65; };          /* scroll distance spent sliding the strip */
      var ist = (iTrack && ibandHost) ? ScrollTrigger.create({
        trigger: ibandHost,
        start: 'top top+=70',
        end: function(){ return '+=' + (IB_SPAN() + IB_LEAD() + IB_TAIL()); },
        pin: true,
        pinSpacing: true,
        anticipatePin: 1,
        scrub: 0.8,
        refreshPriority: 1,
        invalidateOnRefresh: true,
        onUpdate: function(self){
          var total = IB_SPAN() + IB_LEAD() + IB_TAIL();
          var px = self.progress * total;
          var f = IB_SPAN() ? Math.min(1, Math.max(0, (px - IB_LEAD()) / IB_SPAN())) : 0;
          gsap.set(iTrack, { x: -iDistance() * f });
          gsap.set(track, { x: -distance() * f });
          queueFocus();
        }
      }) : null;

      markFocus();

      /* screen 5: the Mānuka line sweeps right-to-left tied to page scroll as the beekeeper banner
         scrolls past normally -- no pin, no sticky hold, no freeze-frame */
      var bee = document.querySelector('.manukapan'), hbot = document.getElementById('hbot'), hbTrack = document.getElementById('hbotTrack');
      var hbDistance = function(){
        if (!hbot || !hbTrack) return 0;
        var t = hbTrack.querySelector('.hbot-txt');
        return t ? Math.max(0, t.offsetWidth - hbot.clientWidth) : 0;
      };
      /* the Mānuka line is a static, centered, uppercase caption now -- no scroll animation */
      var hst = null;

      return function(){          /* cleanup when the query stops matching */
        if (hst) hst.kill();
        if (hbot) hbot.classList.remove('scrub');
        if (hbTrack) gsap.set(hbTrack, { clearProps: 'transform' });
        if (ist) ist.kill();
        gsap.set(track, { clearProps: 'transform' });
        if (iTrack) gsap.set(iTrack, { clearProps: 'transform' });
        if (barIn) gsap.set(barIn, { clearProps: 'transform' });
      };
    });

    /* phones / small tablets: no pinning, panels stack vertically */
    mm.add('(max-width: 1000px)', function(){
      setStatic(true);
      return function(){ setStatic(false); };
    });

    /* re-measure once fonts and lazy images have settled */
    window.addEventListener('load', function(){ ScrollTrigger.refresh(); });
    if (document.fonts && document.fonts.ready){
      document.fonts.ready.then(function(){ ScrollTrigger.refresh(); });
    }
    /* (v98) was a single .unit-tab image here; now the two rolling-tablet images --
       same reasoning, their load timing can still shift page height below them. */
    document.querySelectorAll('.tablet-roll-l,.tablet-roll-m,.tablet-roll-r').forEach(function(img){
      if (!img.complete){
        img.addEventListener('load', function(){ ScrollTrigger.refresh(); });
      }
    });
    /* the manuka banner image itself is no longer lazy (see its <img> tag) for
       exactly the reason described in the ishot comment right below: refreshing
       ScrollTrigger when a lazy image finishes loading, right as the visitor
       scrolls past it into the very next section, snaps the pinned track to a
       corrected position mid-scrub -- visible as a jump right where the banner
       ends and the unit section begins. Loading it eagerly, well before the
       visitor ever scrolls near it, means it's already complete by the time
       any of this runs, so there's nothing left to refresh on here. */
    if (iTrack){
      /* each ishot has explicit width/height + aspect-ratio, so its box is fully
         sized before the bytes arrive -- loading in these images never changes
         iTrack's scrollWidth. Refreshing ScrollTrigger here served no layout
         purpose and, because these are lazy images that finish loading while the
         user is actively scrubbing through the pin, it snapped/jumped the
         animation mid-scroll. Just keep the focus highlight in sync. */
      Array.prototype.forEach.call(iTrack.querySelectorAll('img'), function(im){
        if (!im.complete){
          im.addEventListener('load', queueFocus);
        }
      });
    }
    window.addEventListener('resize', queueFocus, {passive:true});
  }

  if (document.readyState === 'complete' || document.readyState === 'interactive'){
    setTimeout(boot, 0);
  } else {
    window.addEventListener('DOMContentLoaded', boot);
  }
  /* if the CDN never answers, degrade rather than showing a broken rail */
  setTimeout(function(){
    if (typeof gsap === 'undefined') fallback();
  }, 4000);
})();

/* ---------- tablet roll-in, reversible on scroll (GSAP ScrollTrigger) ----------
   (v99) follow-up to the v98 roll-in: it needs to run backwards too -- scroll down
   into 02 / The Protocol and the two tablets roll in from off past each screen edge
   and meet at the centre; scroll back up past that same point and they roll back out
   to off-screen, the exact reverse. A one-shot CSS-transition + .rv reveal (what v98
   used) can only ever play forward once, so the animation itself moved here, onto a
   GSAP timeline driven by ScrollTrigger's own onEnter/onLeaveBack callbacks -- the
   documented pattern for "plays going one way past a point, reverses going back past
   it the other way," with no pin and no scrub distance to tune.
   "From off past each screen edge": rather than a fixed vw guess (v98's approach,
   which put each tablet a little further out than the edge itself at most widths),
   each tablet's starting x is measured live against the actual browser-window edge --
   offsetLeft/offsetWidth are layout-box values transform never touches, so they give
   the tablet's true untransformed position regardless of the current animation state,
   and from that plus the wrapper's own on-screen position it's simple arithmetic to
   find the exact x that lands the left tablet's right edge on the window's left edge
   (and the mirror for the right tablet) -- flush with the edge, not an approximation
   of it. Recomputed on load and on resize, since that edge distance changes with
   viewport width. "Slow them down by 50%": every duration below is exactly double
   v98's CSS-transition durations (opacity 1s -> 2s, transform 1.15s -> 2.3s) -- half
   the speed, twice the time, applied symmetrically since a GSAP timeline's .reverse()
   takes the same duration as its forward play by default. */
(function(){
  'use strict';
  var wrap = document.querySelector('.tablet-roll');
  var l = document.querySelector('.tablet-roll-l');
  var m = document.querySelector('.tablet-roll-m');
  var r = document.querySelector('.tablet-roll-r');
  if (!wrap || !l || !m || !r) return;

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* no JS, or reduced-motion: the plain CSS resting state (opacity:1, no transform,
     i.e. already met) is exactly right as a static fallback -- nothing to do here. */
  function fallback(){}

  function edgeOffsets(){
    /* offsetLeft/offsetWidth are pure layout-box values -- transform never touches
       them, at rest or mid-animation -- but offsetLeft is relative to the element's
       nearest POSITIONED ancestor, which turns out to be .sec (position:relative),
       not .tablet-roll itself (a plain static wrapper). Reading each image's own
       offsetParent rather than assuming it's wrap is what makes this correct
       regardless of how the surrounding markup is nested. */
    var lBase = l.offsetParent ? l.offsetParent.getBoundingClientRect().left : 0;
    var mBase = m.offsetParent ? m.offsetParent.getBoundingClientRect().left : 0;
    var rBase = r.offsetParent ? r.offsetParent.getBoundingClientRect().left : 0;
    var lLeft = lBase + l.offsetLeft, lWidth = l.offsetWidth;
    var mLeft = mBase + m.offsetLeft, mWidth = m.offsetWidth;
    var rLeft = rBase + r.offsetLeft;
    return {
      /* middle tablet leads in from the left: its right edge starts flush on the window's left edge */
      m: -(mLeft + mWidth),
      /* outer-left tablet trails it by a tablet width plus a gap, so the two arrive as a train
         and never cross: the order at rest (l, m, r) is the order they enter */
      l: -(lLeft + lWidth) - lWidth * 1.1,
      r: (window.innerWidth - rLeft)        /* right tablet's left edge -> window's right edge */
    };
  }

  function debounce(fn, ms){
    var t;
    return function(){
      clearTimeout(t);
      t = setTimeout(fn, ms);
    };
  }

  function boot(){
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined' || reduced){
      fallback();
      return;
    }
    gsap.registerPlugin(ScrollTrigger);

    var st, tl;

    function build(){
      if (st) st.kill();
      if (tl) tl.kill();
      var off = edgeOffsets();

      /* scroll-scrubbed: the tablets are tied to the scroll position, not a timed play.
         They start fully off-screen at their own side edge when the block first enters
         the bottom of the window and roll, rotating by exactly the distance travelled
         (angle = distance / radius), until they meet in place by the time the block
         reaches ~30% down the window. Scrolling back up rolls them back out. */
      var rad = (l.offsetWidth || 200) / 2;
      /* SP version: a Hexcell slides, it does not roll, so every rotation is zero */
      var degL = 0, degM = 0, degR = 0;
      tl = gsap.timeline({ paused: true, defaults: { ease: 'power1.out' } });
      tl.fromTo(l, { x: off.l, rotation: degL }, { x: 0, rotation: 0, duration: 1 }, 0);
      tl.fromTo(m, { x: off.m, rotation: degM }, { x: 0, rotation: 0, duration: 1 }, 0);
      tl.fromTo(r, { x: off.r, rotation: degR }, { x: 0, rotation: 0, duration: 1 }, 0);
      tl.fromTo([l, m, r], { opacity: 0 }, { opacity: 1, duration: 0.12, ease: 'none' }, 0);
      tl.progress(0);

      st = ScrollTrigger.create({
        trigger: wrap,
        start: 'top 78%',
        end: 'top 14%',
        scrub: 0.5,
        animation: tl
      });
    }

    build();
    window.addEventListener('resize', debounce(build, 200));
    window.addEventListener('load', function(){ if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh(); });
  }

  if (document.readyState === 'complete' || document.readyState === 'interactive'){
    setTimeout(boot, 0);
  } else {
    window.addEventListener('DOMContentLoaded', boot);
  }
})();

/* ---------- 'The unit' lite-site static-list scroll highlight (v313) ----------
   .unit.static is what renders on the lite site (<=1000px, or the true
   GSAP/reduced-motion fallback at any width) -- a plain stacked list with no
   scroll-linked cue at all, unlike the desktop pinned scroll's focus/scale
   effect above. Whichever .upanel row's own centre is closest to the
   vertical middle of the screen gets .active (highlighted/expanded, see the
   CSS above); every other row has it removed in the same pass, so exactly
   one line is ever highlighted at a time and it shrinks back the instant
   focus moves to the next one -- the same "closest to the mid-line wins"
   approach the ingredient-icon focus effect above already uses, just driven
   by page scroll instead of the pinned GSAP scrub. An IntersectionObserver
   on the section itself gates the scroll listener so this does no work
   while the section is off-screen. Scoped to .unit.static so it never fires
   while the desktop pinned mechanic owns the section, and skipped entirely
   under prefers-reduced-motion. */
(function(){
  'use strict';
  try {
    var unitEl = document.querySelector('.unit');
    var panels = unitEl ? Array.prototype.slice.call(unitEl.querySelectorAll('.unit-track .upanel')) : [];
    /* watch the panel list's own wrapper, not the whole (much taller) .unit
       section -- .unit also contains the ingredient-icon band further down,
       so gating on .unit itself kept the last panel "active" long after the
       list had scrolled out of view, for as long as the icon grid below it
       was still on screen. */
    var trackVp = unitEl ? (unitEl.querySelector('.unit-vp') || unitEl) : null;
    if (!unitEl || !trackVp || !panels.length) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    function isStatic(){ return unitEl.classList.contains('static'); }
    function clearActive(){ panels.forEach(function(p){ p.classList.remove('active'); }); }

    var nearViewport = false, queued = false;
    function mark(){
      queued = false;
      if (!nearViewport || !isStatic()){ clearActive(); return; }
      var mid = window.innerHeight * 0.5, best = null, bestD = Infinity;
      panels.forEach(function(p){
        var r = p.getBoundingClientRect();
        var d = Math.abs((r.top + r.height / 2) - mid);
        if (d < bestD){ bestD = d; best = p; }
      });
      panels.forEach(function(p){ p.classList.toggle('active', p === best); });
    }
    function queueMark(){
      if (queued) return;
      queued = true;
      requestAnimationFrame(mark);
    }

    if ('IntersectionObserver' in window){
      var vis = new IntersectionObserver(function(entries){
        nearViewport = entries[0].isIntersecting;
        queueMark();
      }, { rootMargin: '20% 0px 20% 0px' });
      vis.observe(trackVp);
    } else {
      nearViewport = true; // no IO support: just always evaluate on scroll
    }

    window.addEventListener('scroll', queueMark, { passive: true });
    window.addEventListener('resize', queueMark, { passive: true });
    queueMark();
  } catch (e) {
    console.warn('[unit-static-highlight] skipped', e);
  }
})();

/* ---------- 'The unit' lite-site ingredient icon slide-in (v313) ----------
   Same .unit.static context as just above, this time for the ingredient
   icon grid: each .ishot slides in from alternating sides as it scrolls
   into view, instead of the flat "just appears" static rendering. Adds
   .pre-anim itself (rather than baking the hidden start state into CSS
   unconditionally) so a script failure or missing IntersectionObserver
   support leaves the icons on the always-visible fallback rule instead of
   stuck invisible. Each icon reveals once and stays revealed. */
(function(){
  'use strict';
  try {
    var unitEl = document.querySelector('.unit');
    var shots = document.querySelectorAll('.iband-track .ishot');
    if (!unitEl || !shots.length || !('IntersectionObserver' in window)) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    function isStatic(){ return unitEl.classList.contains('static'); }

    Array.prototype.forEach.call(shots, function(s){ s.classList.add('pre-anim'); });

    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(entry){
        if (entry.isIntersecting && isStatic()){
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });

    Array.prototype.forEach.call(shots, function(s){ io.observe(s); });
  } catch (e) {
    console.warn('[unit-static-ishot-reveal] skipped', e);
  }
})();

/* ---------- hero glass video: a real, much lighter file for the lite site ----------
   The lite site was slow to load, and the tube, the M&#257;nuka banner and Rita Rocks
   (all further down the page) were slow to appear, because this video was pulling
   down the same several-megabyte, full-resolution file on every device, phones on
   a slow connection included, eating the bandwidth everything else was waiting on.
   Turning the video off entirely on the lite site fixed that but lost the video
   there. This instead gives the lite site its own much smaller encode --
   hero-glass-lite.mp4/.webm, downscaled to the size the video actually displays at
   on a phone and re-compressed, ~267KB / ~388KB versus the desktop file's 2.6MB /
   1.2MB -- picked automatically by the <source media="(max-width:1000px)"> entries
   above, the same technique already used for the M&#257;nuka banner and Rita Rocks
   lite images. Autoplay and preload="auto" are back on for every device, since the
   lite file is now light enough not to be a problem. */

/* ---------- hero keylines: gold connectors, tube to each active ingredient,
   drawn in sequentially as the ingredient list itself scrolls into view, AND
   (as of v305) the ingredient list itself loading in on that same stagger --
   each <li>'s text fades/slides up right as its own gold line finishes
   drawing to it, via the .active-in class toggled alongside the paths below.
   (as of v306) the trigger watches the list, not the whole hero block, so on
   a normal-height screen the reveal waits for the visitor to scroll down to
   the list instead of firing while they're still reading the headline above
   it. Plain vanilla JS/CSS only (IntersectionObserver + a CSS transition), no
   external library. Whole thing is wrapped in try/catch so a failure here
   can never take out anything else on the page, and logs to the console so
   it's diagnosable instead of just silently doing nothing. */
(function(){
  'use strict';
  try {

  var container = document.querySelector('.hero-lower');
  var tube = container && container.querySelector('.hero-tube-shot');
  var solutionText = container && container.querySelector('.hero-solution-desktop');
  var actives = container && container.querySelector('.hero-actives');
  var items = container ? container.querySelectorAll('.hero-actives li') : [];
  if (!container || !tube || !actives || !items.length){
    console.warn('[hero-keylines] required elements not found, skipping');
    return;
  }

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canObserve = ('IntersectionObserver' in window);
  /* the lite site (this page's own mobile/stacked layout, everything at or
     below the same 1000px breakpoint the MANUKA_PAN_lite / rita-ora-feature-
     lite image swaps use) does not get these keylines at all -- the tube and
     list stack vertically there with a lot more scroll distance between them,
     so the lines would be long, sparse, and not worth the motion. */
  var mqLite = window.matchMedia('(max-width:1000px)');

  var svg, paths = [];
  var SVGNS = 'http://www.w3.org/2000/svg';
  var STAGGER_MS = 90;
  var TICK_LEN = 9; // (v311) matches the CSS dash's own width -- see where it's added below

  /* measures the tube's real cap-end position and each ingredient's real
     position, and (re)builds one curved path per ingredient between them, in
     the coordinate space of .hero-lower itself (already position:relative).
     Re-run on resize/load/fonts-ready since both the row layout (side-by-
     side) and the stacked mobile/lite layout put these elements in very
     different real positions, and web fonts loading late can nudge that
     position after first paint.
     (v309) each line's endpoint is measured straight off the ingredient's own
     TEXT (a Range around its first text node, see readTextCenterY below), not
     off the little gold tick's (.keyact.flat li::before) computed CSS `top`
     as earlier versions did. That pseudo-element read was one legitimate way
     to do it, but it means "does the line land on the text" was only ever as
     correct as "does the tick's own top:Nem value happen to match where the
     text actually sits" -- and it didn't, by about .09em (~1.3px), on every
     row, the kind of small-but-real gap that gets more visible zoomed in on a
     real screen than it does in a quick headless check. Reading the text's
     own real rendered position removes that gap entirely, by construction,
     regardless of what the tick's own CSS says -- the tick's CSS (above) was
     separately corrected to the same measured value so it still visually
     sits on the line's endpoint, not because the line depends on it. */
  function readTextCenterY(li){
    var walker = document.createTreeWalker(li, NodeFilter.SHOW_TEXT);
    var tn = walker.nextNode();
    if (!tn) return null;
    var range = document.createRange();
    range.selectNodeContents(tn);
    var rects = range.getClientRects();
    if (!rects || !rects.length) return null;
    var r = rects[0]; // first line of text, in case a long item name wraps
    return r.top + r.height / 2;
  }
  /* (v45) positionActives() and positionTube() -- added in v35/v37 to push the
     ingredient list and tube shot clear of the v31-v44 full-height background
     video -- are removed. That video treatment is gone (see the CSS comment
     above .hero-copy-shift's base rule), so the tube and list are back in the
     same plain, un-pushed flow the main vNNN site's hero has always used; no
     JS positioning is needed for either any more. */
  /* (user request, v70) centre the ingredient list horizontally under the "Born in
     New Zealand > Made in USA" line above it, rather than sitting wherever the
     fixed --tubeshift margin (added earlier to fan the gold keylines out
     wider) happens to land it. Measured live off both elements' real rendered
     position on every rebuild -- the same live-measurement approach the
     removed positionTube() used for vertical centering -- rather than a fixed
     clamp() guess that would only hold at a few sampled widths. Desktop only,
     matching every other hero-actives horizontal-positioning rule; mobile/lite
     keeps its own plain, unshifted flow position untouched.
     A translateX shift is used rather than adjusting margin-left directly:
     .hero-actives is a block-level grid container with no explicit width, so
     its rendered width is itself derived from the available space left over
     after its margin (width:auto shrinks or grows to fill whatever margin
     doesn't take up) -- changing margin-left alone was found, while building
     this, to also silently change the list's own width and defeat the very
     centering math being applied. transform doesn't participate in that box
     calculation at all, so the list's width stays exactly as the surrounding
     CSS already sets it and only its drawn position moves.
     (user request, v71) the full centered position was moved too far off its
     original --tubeshift-margined spot, so this now only takes the list HALFWAY
     from that original position to the fully-centered one -- multiplying the
     same live-measured delta by 0.5 rather than applying it in full. */
  function centerActivesUnderBorn(){
    if (mqLite.matches) return;
    var born = document.getElementById('bornMadeLine');
    if (!born) return;
    actives.style.transform = ''; // reset to the natural (CSS-margined) position first
    var bornRect = born.getBoundingClientRect();
    var activesRect = actives.getBoundingClientRect();
    var delta = (bornRect.left + bornRect.width / 2) - (activesRect.left + activesRect.width / 2);
    actives.style.transform = 'translateX(' + (delta * 0.5) + 'px)';
  }
  /* (user request) tube reveal sits in its own kiwifruit-gold band BELOW the glass
     section. Desktop: the ingredient list is pushed down until it starts under the
     "morning solution" caption (which is the foot of the glass block), then a
     full-width gold backdrop is sized from just under that caption to just below the
     CTA buttons. Lite/stacked: same band, sized from the list to the CTA. Pure
     layout/colour, measured fresh on every build(); the keyline maths below is
     unchanged because it reads the list's real position afterwards. */
  var band, bandCta = container.querySelector('.hero-cta');
  function placeBand(){
    if (!band){
      band = document.createElement('div');
      band.className = 'tube-band';
      band.setAttribute('aria-hidden', 'true');
      container.insertBefore(band, container.firstChild);
      container.classList.add('has-tube-band');
    }
    var lite = mqLite.matches;
    actives.style.marginTop = '';
    var cr = container.getBoundingClientRect();
    var bandTop, ar = actives.getBoundingClientRect();
    if (!lite && solutionText && getComputedStyle(solutionText).display !== 'none'){
      solutionText.style.marginTop = '';
      var sr = solutionText.getBoundingClientRect();
      /* user request: halve the empty background between the glass base and the gold band.
         The hidden caption block (kept in layout for this maths) is pulled up by half the gap. */
      var glassEl = container.querySelector('.hero-glass-img');
      if (glassEl){
        var gap = (sr.bottom + 28) - glassEl.getBoundingClientRect().bottom;
        if (gap > 40){
          solutionText.style.marginTop = (-Math.round(gap / 2)) + 'px';
          sr = solutionText.getBoundingClientRect();
        }
      }
      bandTop = sr.bottom + 28;
      /* glass video removed: keep the gold band below the first screen (ritual video backdrop) */
      var heroTop = container.parentElement.getBoundingClientRect().top;
      var solR = container.querySelector('.hero-solution-right');
      var solB = (solR && getComputedStyle(solR).display !== 'none') ? solR.getBoundingClientRect().bottom + 44 : 0;
      bandTop = Math.max(bandTop, solB, heroTop + Math.max(window.innerHeight, 640) - 20);
      container.parentElement.style.setProperty('--herobg-h', Math.round(bandTop - heroTop + 2) + 'px');
      var need = (bandTop + 56) - ar.top;
      if (need > 0){
        actives.style.marginTop = (parseFloat(getComputedStyle(actives).marginTop) + need) + 'px';
        ar = actives.getBoundingClientRect();
      }
    } else {
      bandTop = ar.top - 12;
    }
    var bottom = (bandCta ? bandCta.getBoundingClientRect().bottom : ar.bottom) + 56;
    band.style.top = (bandTop - cr.top) + 'px';
    band.style.height = Math.max(0, bottom - bandTop) + 'px';
  }
  function build(){
    placeBand();
    centerActivesUnderBorn();
    var containerRect = container.getBoundingClientRect();
    var w = container.offsetWidth, h = container.offsetHeight;
    if (!w || !h) return false; // container not laid out yet -- caller retries later
    if (!svg){
      svg = document.createElementNS(SVGNS, 'svg');
      svg.setAttribute('class', 'hero-keylines');
      svg.setAttribute('aria-hidden', 'true');
      container.appendChild(svg);
    }
    svg.setAttribute('width', w);
    svg.setAttribute('height', h);
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    paths = [];

    /* (user request) always measure the tube from its plain, untransformed
       flow position -- any translateY applied by the centering step further
       below (on a PRIOR build()) must not be baked into this measurement, or
       the correction computed against it would be relative to an already-
       shifted position instead of the tube's true natural one, drifting
       further off target on every subsequent rebuild instead of settling. */
    tube.style.transform = '';
    var tubeRect = tube.getBoundingClientRect();
    var ax = tubeRect.right - containerRect.left;   // the tube's cap end -- also the spine's x position
    var ay = tubeRect.top + tubeRect.height / 2 - containerRect.top;

    /* first pass: read every ingredient's real (ex,ey) tick position before building
       any paths, so the shared vertical spine's top/bottom cap ticks (below) know the
       true top-most and bottom-most row height to span, rather than an assumed range.

       (v309) PRE_REVEAL_DROP_PX corrects for a second, larger alignment bug found
       alongside the tick-offset one above: a not-yet-revealed <li> sits under
       transform:translateY(10px) (see .hero-actives li in the CSS), which shifts
       its real, measured position down by 10px -- getBoundingClientRect/Range
       measurements both include the transform, so build() was capturing that
       10px-too-low PRE-reveal position for any item not revealed yet. Nothing
       forced a re-measure the instant an item's own reveal transition finished,
       only later, generic rebuild triggers (a resize, fonts loading, etc.) or a
       deferred catch-up rebuild timed to fire once the whole staggered reveal is
       done -- so every line sat visibly 10px low of its own text for the several
       seconds the reveal was still playing, only snapping to correct afterwards.
       Subtracting this known, fixed offset for any item that hasn't reached
       .active-in yet means build() always targets the item's FINAL resting
       position, so the line is correctly placed from the very first frame it's
       visible, not just eventually. Keep this in sync with the CSS value. */
    var PRE_REVEAL_DROP_PX = 10;
    var pts = [];
    Array.prototype.forEach.call(items, function(li){
      var liRect = li.getBoundingClientRect();
      var textCenterY = null;
      try { textCenterY = readTextCenterY(li); } catch (e) { /* fall through to the estimate below */ }
      var ey = (textCenterY != null && !isNaN(textCenterY))
        ? textCenterY - containerRect.top
        : liRect.top - containerRect.top + parseFloat(getComputedStyle(li).fontSize) * .694; // matches the tick's own CSS top, see above
      if (!li.classList.contains('active-in')) ey -= PRE_REVEAL_DROP_PX;
      pts.push({
        ex: liRect.left - containerRect.left,   // matches the tick's CSS left:0 exactly -- no ambiguity to measure there
        ey: ey
      });
    });
    /* (user request) centers the tube's cap-end point on the vertical midpoint
       of the ingredient list itself (the span between the first and last
       ingredient's own tick), not the taller box the CSS auto-margins center
       it against (which also includes the stats row and CTA buttons below the
       list, and previously left the tube sitting high with every line angling
       downward only). Applied as a transform on the image, never a layout
       change, so nothing else in the row shifts -- only the pixel the lines
       themselves fan out from moves, giving a symmetrical, fully-fanned
       spread above and below that point down the whole list. */
    if (pts.length){
      var listTopY = pts[0].ey, listBottomY = pts[pts.length - 1].ey;
      var desiredAy = (listTopY + listBottomY) / 2;
      var tubeShiftY = desiredAy - ay;
      /* (safety) at narrower desktop widths "HoniOra's morning solution:" above
         the tube can wrap onto extra lines and grow tall enough that centering
         the tube on the list's midpoint, unchecked, shoves it up over that copy
         (or even the video above that). Clamp the shift so the tube's real top
         edge can never rise above the solution copy's own bottom edge (plus a
         small gap) -- below that floor the lines simply fan out a little less
         symmetrically instead of the tube overlapping content above it. Uses
         the solution block's plain untransformed position, same as the tube's
         own measurement above, and only applies while that block is actually
         visible (display:none on mobile/lite, where this script doesn't run
         into this anyway since the list/column proportions differ there). */
      if (solutionText && getComputedStyle(solutionText).display !== 'none'){
        var solRect = solutionText.getBoundingClientRect();
        var minShiftY = (solRect.bottom + 16) - tubeRect.top;
        if (tubeShiftY < minShiftY) tubeShiftY = minShiftY;
      }
      tube.style.transform = 'translateY(' + tubeShiftY + 'px)';
      ay += tubeShiftY;
    }
    /* each ingredient's line fans straight out from the single point at the
       tube's cap end to that ingredient's own tick -- a classic single-point
       starburst, matching the reference mock, with no separate bracket/bar
       drawn at the list end. p.ex/p.ey (the text's own real left/center
       position, read fresh off the actual layout on every build()) are the
       exact spot the tick used to mark -- the path drawn below runs TICK_LEN
       past that point, matching the length the CSS dash used to cover on
       its own, so the curve's own tail now IS that mark, at the curve's own
       stroke-width and opacity throughout, rather than handing off to a
       separately-styled element for the last few pixels. (v311: this is why
       the CSS dash is hidden on desktop above -- drawing it twice, once as
       part of this path and once as that dash, would double it up.) */
    pts.forEach(function(p, i){
      var ex = p.ex + TICK_LEN, ey = p.ey;
      var midX = ax + (ex - ax) * 0.5;
      var d = 'M' + ax + ',' + ay + ' C' + midX + ',' + ay + ' ' + midX + ',' + ey + ' ' + ex + ',' + ey;
      var path = document.createElementNS(SVGNS, 'path');
      path.setAttribute('d', d);
      path.style.transitionDelay = (i * STAGGER_MS) + 'ms';
      svg.appendChild(path);
      var len = path.getTotalLength();
      path.style.strokeDasharray = len;
      path.style.strokeDashoffset = reduced ? 0 : len; // reduced-motion: just always show them, no animation
      path._len = len;
      paths.push(path);
    });
    /* the ingredient TEXT reveals on this exact same per-item delay, so each
       line finishes drawing right as its own ingredient's name appears --
       one coherent "loading in" sequence instead of two unrelated effects.
       Set fresh on every build() (cheap, idempotent) since a rebuild can
       change the row order/positions on a breakpoint change. */
    Array.prototype.forEach.call(items, function(li, i){
      li.style.transitionDelay = (i * STAGGER_MS) + 'ms';
    });
    return true;
  }

  /* `shown` is the logical state (are the lines currently supposed to be
     visible), independent of whatever a geometry rebuild does to the DOM --
     a rebuild must never just blindly hide the lines, since it can happen
     at any time, including while the visitor is actively looking at them. */
  var shown = false;

  function setInstant(toZero){
    if (!paths.length) return;
    /* toggle transition-PROPERTY only (not the "transition" shorthand) to kill
       the animation for this one instant update: setting the shorthand to
       'none' and back to '' clears every longhand it expands to, INCLUDING
       transition-delay -- which would silently wipe out each path/li's own
       per-item stagger delay (set once, in build(), below) every time a
       geometry resync runs, collapsing the whole staggered reveal into one
       simultaneous jump. transition-property alone has no such side effect. */
    paths.forEach(function(p){ p.style.transitionProperty = 'none'; });
    Array.prototype.forEach.call(items, function(li){ li.style.transitionProperty = 'none'; });
    void svg.getBoundingClientRect(); // force the 'none' transition to commit first
    paths.forEach(function(p){ p.style.strokeDashoffset = toZero ? '0' : p._len; });
    Array.prototype.forEach.call(items, function(li){ li.classList.toggle('active-in', toZero); });
    void svg.getBoundingClientRect();
    paths.forEach(function(p){ p.style.transitionProperty = ''; }); // restore the CSS transition for next time
    Array.prototype.forEach.call(items, function(li){ li.style.transitionProperty = ''; });
  }
  /* covers the full spread of the stagger (last item's delay) plus the
     longer of the two transition durations (.55s path / .5s li) and a small
     margin -- this is how long play()'s own animated sequence needs to run
     undisturbed once, see firstPlayAt and guardedRebuild below. */
  var REVEAL_SPAN = (items.length - 1) * STAGGER_MS + 700;
  var firstPlayAt = 0;
  function play(){
    shown = true;
    if (!firstPlayAt) firstPlayAt = performance.now();
    paths.forEach(function(p){ p.style.strokeDashoffset = '0'; }); // animated: the CSS transition is active
    Array.prototype.forEach.call(items, function(li){ li.classList.add('active-in'); }); // ingredient text fades/slides in on the same stagger
  }
  /* snaps back to hidden instantly (no stagger, no visible retreat) so the
     next scroll-up replays cleanly from the start */
  function reset(){
    shown = false;
    firstPlayAt = 0; // a future re-entry (scroll back up) is a fresh reveal, stagger and all
    if (reduced) return; // reduced-motion: they stay drawn permanently, nothing to reset
    setInstant(false);
  }
  /* re-applies whatever `shown` currently is, instantly and with no
     transition -- this is what a geometry rebuild calls, never play()/
     reset() directly, so truing up the line positions can't itself toggle
     whether the visitor currently sees them */
  function resync(){
    if (reduced) return;
    setInstant(shown);
  }
  /* the one gate every later geometry rebuild (trackDuringReveal's per-frame
     loop, and scheduleRebuild's resize/font-load/orientation debounce, both
     below) goes through instead of calling build()+resync() directly. build()
     recreates every <path> element from scratch and resync() forces an
     instant, no-transition jump to the final state -- exactly right for
     truing up geometry after something shifts, but if either fires while
     play()'s own staggered entrance is still actively animating on these
     same elements, it cuts that animation short on whichever frame it
     happens to land on, so every item/line ends up appearing to snap in at
     once instead of one by one. While still inside that window this instead
     reschedules itself for right after the reveal finishes, so nothing a
     caller asked for is ever silently dropped, only deferred until it can't
     collide with it. */
  var deferredRebuildTimer;
  function guardedRebuild(){
    if (firstPlayAt && performance.now() - firstPlayAt < REVEAL_SPAN){
      clearTimeout(deferredRebuildTimer);
      deferredRebuildTimer = setTimeout(guardedRebuild, (firstPlayAt + REVEAL_SPAN) - performance.now() + 20);
      return;
    }
    build(); resync();
  }

  /* (v306) two separate observers, on purpose, because "when does it start"
     and "when does it reset" turned out to need different targets:

     - ioReveal watches the ingredient LIST itself, at a HIGH threshold, and
       only ever calls play() -- never reset(). On most laptop/desktop
       screens the headline fills the first viewport and the list sits below
       the fold at load, so this is what makes the reveal wait for the
       visitor to actually scroll down to roughly where the ingredients are,
       instead of firing the instant a sliver of the list (or, worse, a
       sliver of the whole hero above it) first touches the bottom edge of
       the screen. It still fires immediately with no scroll at all on a
       screen tall enough to fit the whole hero at once.
     - ioLeave watches the whole .hero-lower block, at the original LOW
       threshold, and only ever calls reset(). This is deliberately the
       generous, hard-to-leave target: once revealed, the list must stay
       revealed while the visitor keeps scrolling normally past it and on
       down the page -- it should only reset (so a scroll back UP replays it
       cleanly) once they've scrolled essentially the whole hero out of
       view, the same "have they left the hero" check v305 used. Gating
       reset on the same high-threshold list target as the reveal would mean
       the text disappears again the moment the list's top edge drifts just
       past the viewport, while the visitor is still mid-scroll reading
       further down the page -- not a reset, a flicker. */
  var isIn = false; // whole-hero in/out state, drives reset() only
  function onLeaveCheck(entries){
    entries.forEach(function(entry){
      if (entry.isIntersecting){
        isIn = true;
      } else {
        if (isIn && !mqLite.matches) reset();
        isIn = false;
      }
    });
  }
  function onRevealCheck(entries){
    entries.forEach(function(entry){
      if (entry.isIntersecting && !shown && !reduced && !mqLite.matches) play();
    });
  }

  /* layout watcher: anything above or inside the hero that changes size AFTER the last
     build (a late web font, the glass video's real dimensions, a lazy image, a browser
     zoom or a window dragged between screens) used to leave the gold band at its old
     height so the last ingredients ran off the bottom of it. A ResizeObserver on the
     blocks the band is measured from re-runs the placement whenever their size really
     changes (signature compare, so it settles and never loops). */
  function watchLayout(run){
    if (!('ResizeObserver' in window)) return;
    var sig = '', t;
    function signature(){
      var parts = [container, actives, solutionText, bandCta].map(function(el){
        if (!el) return '0';
        var r = el.getBoundingClientRect();
        return Math.round(r.width) + 'x' + Math.round(r.height) + '@' + Math.round(r.top - container.getBoundingClientRect().top);
      });
      return parts.join('|') + '|' + window.innerWidth;
    }
    sig = signature();
    var ro = new ResizeObserver(function(){
      clearTimeout(t);
      t = setTimeout(function(){
        var n = signature();
        if (n === sig) return;
        run();
        sig = signature();
      }, 80);
    });
    [container, actives, solutionText, bandCta].forEach(function(el){ if (el) ro.observe(el); });
  }

  function boot(){
    if (mqLite.matches){
      // lite/mobile layout -- skip entirely, but keep watching in case the
      // viewport grows past 1000px later (a rotated tablet, a resized window)
      watchForDesktop();
      /* gold band only (no keylines on lite): size it now and on every resize/load */
      var liteBand = function(){ if (mqLite.matches) { try { placeBand(); } catch(e){} } };
      liteBand();
      window.addEventListener('resize', liteBand, { passive: true });
      window.addEventListener('load', liteBand);
      setTimeout(liteBand, 1200); setTimeout(liteBand, 3000);
      watchLayout(liteBand);
      return;
    }
    var ok = build();
    if (!ok){
      // container had no size yet (e.g. images/fonts still resolving) -- try again shortly
      setTimeout(boot, 200);
      return;
    }
    if (canObserve && !reduced){
      var ioLeave = new IntersectionObserver(onLeaveCheck, { threshold: .15 });
      ioLeave.observe(container);
      /* (v308) .95, raised again from v307's .85 at the user's request --
         essentially the whole list has to be on screen before the reveal
         starts. */
      var ioReveal = new IntersectionObserver(onRevealCheck, { threshold: .95 });
      ioReveal.observe(actives);
    }
    /* the ingredient list (and the headline, tag line, etc. around it) animate
       into their resting position via the site-wide .rv scroll-reveal -- a
       ~0.9s translateY/opacity CSS transition triggered by toggling an "in"
       class -- and a rebuild only at the very END of that transition (below)
       means the lines point at each ingredient's PRE-reveal position for
       nearly a full second first, then visibly snap into place. Watching for
       that class toggle and rebuilding on every animation frame for the
       transition's duration instead keeps the lines tracking the list's real,
       currently-animating position throughout, so they never read as
       misaligned even mid-reveal. */
    if ('MutationObserver' in window){
      var revealTrackUntil = 0;
      function trackDuringReveal(){
        if (performance.now() > revealTrackUntil) return;
        guardedRebuild();
        requestAnimationFrame(trackDuringReveal);
      }
      var wasTracking = false;
      var mo = new MutationObserver(function(){
        revealTrackUntil = performance.now() + 1100; // 0.9s transition + a small buffer
        if (!wasTracking){ wasTracking = true; requestAnimationFrame(function(){ wasTracking = false; trackDuringReveal(); }); }
      });
      container.querySelectorAll('.rv').forEach(function(el){
        mo.observe(el, { attributes: true, attributeFilter: ['class'] });
      });
    }
    var rebuildTimer;
    function scheduleRebuild(){
      clearTimeout(rebuildTimer);
      rebuildTimer = setTimeout(guardedRebuild, 150);
    }
    window.addEventListener('resize', scheduleRebuild, { passive: true });
    window.addEventListener('orientationchange', scheduleRebuild);
    window.addEventListener('load', scheduleRebuild);
    if (document.fonts && document.fonts.ready){ document.fonts.ready.then(scheduleRebuild); }
    if (!tube.complete){ tube.addEventListener('load', scheduleRebuild); }
    /* several separate elements in the hero (the headline, the tag line, the
       ingredient list itself, the CTAs...) each carry the site-wide .rv
       scroll-reveal treatment and fade/slide into their final position on
       their own independently staggered delay -- so their settled position
       isn't there yet at first build. scheduleRebuild's own 150ms debounce
       means any number of these finishing in quick succession collapses into
       one rebuild, 150ms after the LAST one, which is exactly what's wanted:
       true up geometry once everything has actually settled, however many
       separate transitions that took. Stop listening after a few seconds so
       a much later, unrelated transition (a CTA button hover, say) can't
       rebuild-and-reset mid-visit and hide lines the visitor just scrolled
       up to see; the fixed-delay call below is just a backstop in case no
       transitionend ever fires (e.g. this device has no matching .rv reveal
       to begin with). */
    container.addEventListener('transitionend', scheduleRebuild);
    setTimeout(function(){ container.removeEventListener('transitionend', scheduleRebuild); }, 4000);
    setTimeout(scheduleRebuild, 1800);
    watchLayout(guardedRebuild);
  }

  function watchForDesktop(){
    function maybeStart(){
      if (!mqLite.matches){
        window.removeEventListener('resize', maybeStart);
        window.removeEventListener('orientationchange', maybeStart);
        boot();
      }
    }
    window.addEventListener('resize', maybeStart, { passive: true });
    window.addEventListener('orientationchange', maybeStart);
  }

  if (document.readyState === 'complete' || document.readyState === 'interactive'){
    setTimeout(boot, 0);
  } else {
    window.addEventListener('DOMContentLoaded', boot);
  }

  } catch (err) {
    console.error('[hero-keylines] failed to initialise:', err);
  }
})();

/* ---------- ikigai diagram: hover-to-build colour, plus a one-time
   scroll-triggered intro ---------- */
(function(){
  try {
    var wrap = document.getElementById('ikigaiDiagram');
    if (!wrap) return;
    var rings = wrap.querySelectorAll('.ikigai-ring');
    var centerLabel = document.getElementById('ikigaiCenterLabel');
    var core = document.getElementById('ikigaiCore');
    if (!rings.length) return;

    function labelFor(pillar){
      return wrap.querySelector('.ikigai-label[data-pillar-label="' + pillar + '"]');
    }
    /* overlap colours: paint every region from the pillars currently seen */
    var PILLAR_RGB = {brain:[8,114,130], gut:[243,112,30], strength:[53,36,119], heart:[178,23,54]};
    var REG_ALPHA = .82;
    var paper = [247,245,239];
    (function(){
      var el = wrap;
      while (el){
        var m = getComputedStyle(el).backgroundColor.match(/rgba?\(([^)]+)\)/);
        if (m){ var v = m[1].split(',').map(parseFloat); if (v.length < 4 || v[3] === 1){ paper = v.slice(0,3); break; } }
        el = el.parentElement;
      }
    })();
    var regs = wrap.querySelectorAll('.ikigai-reg');
    function mixColour(names){
      var out = [0,0,0];
      for (var c = 0; c < 3; c++){
        var prod = 1;
        names.forEach(function(n){ prod *= PILLAR_RGB[n][c]; });
        var gm = Math.pow(prod, 1 / names.length);
        out[c] = Math.round(paper[c] * (1 - REG_ALPHA) + gm * REG_ALPHA);
      }
      return 'rgb(' + out.join(',') + ')';
    }
    function paintRegions(){
      var seenNames = {};
      rings.forEach(function(r){ if (r.classList.contains('seen')) seenNames[r.getAttribute('data-pillar')] = 1; });
      regs.forEach(function(rect){
        var members = rect.getAttribute('data-set').split(',').filter(function(n){ return seenNames[n]; });
        rect.style.fill = members.length ? mixColour(members) : 'transparent';
      });
    }
    function updateCenter(){
      paintRegions();
      var allSeen = true;
      var anySeen = false;
      rings.forEach(function(r){
        if (r.classList.contains('seen')) { anySeen = true; } else { allSeen = false; }
      });
      /* HoniOra centre label switches to white as soon as any single ring rollover
         starts (anySeen), rather than waiting for all four rings to be hovered.
         The core shape's full gold reveal still waits for allSeen -- that's the
         "build the colour" payoff -- but the label itself needs to read white
         immediately since even one ring's fill shows through the still-transparent
         core underneath it. */
      if (centerLabel) centerLabel.classList.toggle('seen', anySeen);
      if (core) core.classList.toggle('seen', allSeen);
    }
    function clearAll(){
      rings.forEach(function(ring){
        ring.classList.remove('seen');
        var lbl = labelFor(ring.getAttribute('data-pillar'));
        if (lbl) lbl.classList.remove('seen');
      });
      if (centerLabel) centerLabel.classList.remove('seen');
      if (core) core.classList.remove('seen');
      paintRegions();
    }

    /* colours stay after the mouse leaves the diagram and are only reset when the
       next rollover starts: the first ring entered from outside clears the old
       state, then the rings build up again. A visitor's first rollover also
       cancels any intro animation still running so it cannot wipe their state. */
    var insideDiagram = false;
    var introTimers = [];
    var userTouched = false;
    function activate(ring){
      userTouched = true;
      if (introTimers.length){ introTimers.forEach(clearTimeout); introTimers = []; }
      if (!insideDiagram){ clearAll(); insideDiagram = true; }
      ring.classList.add('seen');
      var lbl = labelFor(ring.getAttribute('data-pillar'));
      if (lbl) lbl.classList.add('seen');
      updateCenter();
    }
    rings.forEach(function(ring){
      ring.addEventListener('mouseenter', function(){ activate(ring); });
    });
    /* a column rollover lights its own circle, same as rolling over the circle */
    var triad = document.querySelector('.triad');
    Array.prototype.forEach.call(document.querySelectorAll('.tri[data-pillar]'), function(col){
      col.addEventListener('mouseenter', function(){
        var ring = wrap.querySelector('.ikigai-ring[data-pillar="' + col.getAttribute('data-pillar') + '"]');
        if (ring) activate(ring);
      });
    });
    if (triad) triad.addEventListener('mouseleave', function(){ insideDiagram = false; });
    wrap.addEventListener('mouseleave', function(){ insideDiagram = false; });

    /* One-time intro: the first time the diagram scrolls into view, the four
       rings build their gold colour on their own, one at a time in a freshly
       shuffled random order, the same way a visitor hovering through them
       would. Once all four have landed (and the gold core has faded in
       behind "HoniOra"), it holds for a beat, then clears back to the plain
       black-on-white outline -- then reshuffles and builds again. This
       build-hold-clear cycle repeats CYCLES (3) times total, each with its
       own independent random order, before settling on the final cleared
       outline. From there it's the ordinary hover-to-build above -- this
       intro never replays, so scrolling past the section again later shows
       only the outline until the visitor hovers it themselves. Skipped
       entirely for prefers-reduced-motion.
       stepMs (1200) and the per-cycle hold (5600) are unchanged from the
       single-pass version; only the repeat count is new. */
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduceMotion && 'IntersectionObserver' in window){
      var stepMs = 1200;
      var holdMs = 5600;
      var CYCLES = 3;
      var played = false;

      function shuffledRings(){
        var arr = Array.prototype.slice.call(rings);
        for (var i = arr.length - 1; i > 0; i--){
          var j = Math.floor(Math.random() * (i + 1));
          var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
        }
        return arr;
      }

      function runCycle(cycleIdx){
        var order = shuffledRings();
        order.forEach(function(ring, idx){
          introTimers.push(setTimeout(function(){
            ring.classList.add('seen');
            var lbl = labelFor(ring.getAttribute('data-pillar'));
            if (lbl) lbl.classList.add('seen');
            updateCenter();
          }, idx * stepMs));
        });
        introTimers.push(setTimeout(function(){
          clearAll();
          if (cycleIdx + 1 < CYCLES) runCycle(cycleIdx + 1);
        }, order.length * stepMs + holdMs));
      }

      var ioIntro = new IntersectionObserver(function(entries){
        entries.forEach(function(e){
          if (!e.isIntersecting || played) return;
          played = true;
          if (userTouched) { ioIntro.unobserve(wrap); return; }
          ioIntro.unobserve(wrap);
          runCycle(0);
        });
      }, {threshold:.5});
      ioIntro.observe(wrap);
    }
  } catch (err) {
    console.error('[ikigai-hover] failed to initialise:', err);
  }
})();

/* ---------- pack section: ZOOMMASTER ingredient-converge effect (GSAP ScrollTrigger) ----------
   Ports the mechanism from the ZOOMMASTER mockup almost directly: a scrubbed GSAP timeline,
   driven by position:sticky + ScrollTrigger (start 'top top', end 'bottom bottom' on the tall
   .pconv-track), moves each of the 17 ingredient badges from the shoulder inward and converges
   it into the tube, whose on-screen centre is measured live via getBoundingClientRect() so the
   convergence point stays correct at any viewport size. No Lenis here -- ZOOMMASTER used it for
   buttery smoothing on its own standalone page, but this runs against native scroll only, so it
   can't change the feel of scrolling anywhere else on this page. */
(function(){
  'use strict';
  var track = document.getElementById('packConvergeTrack');
  var stage = document.getElementById('packConvergeStage');
  var tubeEl = document.getElementById('packConvergeTube');
  if (!track || !stage || !tubeEl) return;

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function fallback(){ track.classList.add('pconv-static'); }

  function boot(){
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined' || reduced){
      fallback();
      return;
    }
    gsap.registerPlugin(ScrollTrigger);

    var STAGGER = 0.07;
    var DUR = 0.3;

    function getTubeXY(){
      var r = tubeEl.getBoundingClientRect();
      var cx = r.left + r.width / 2;
      var cy = r.top + r.height / 2;
      return {
        x: (cx - window.innerWidth / 2) / window.innerWidth * 100,
        y: (cy - window.innerHeight / 2) / window.innerHeight * 100
      };
    }

    var IMAGES = [
      { side: -1, y0: '-4vh', edgeX: 42, startScale: 3.2, midDy: -0.4 },
      { side:  1, y0:  '6vh', edgeX: 46, startScale: 2.8, midDy:  0.5 },
      { side: -1, y0:  '8vh', edgeX: 38, startScale: 3.6, midDy:  0.3 },
      { side:  1, y0: '-6vh', edgeX: 44, startScale: 3.0, midDy: -0.5 },
      { side: -1, y0: '-8vh', edgeX: 40, startScale: 3.4, midDy: -0.2 },
      { side:  1, y0:  '3vh', edgeX: 42, startScale: 3.2, midDy:  0.4 },
      { side: -1, y0:  '5vh', edgeX: 44, startScale: 2.8, midDy:  0.2 },
      { side:  1, y0: '-5vh', edgeX: 38, startScale: 3.6, midDy: -0.3 },
      { side: -1, y0: '-3vh', edgeX: 46, startScale: 3.0, midDy:  0.5 },
      { side:  1, y0:  '7vh', edgeX: 40, startScale: 3.4, midDy: -0.4 },
      { side: -1, y0: '-7vh', edgeX: 42, startScale: 3.2, midDy:  0.3 },
      { side: -1, y0: '-5vh', edgeX: 44, startScale: 3.2, midDy: -0.3 },
      { side:  1, y0:  '6vh', edgeX: 42, startScale: 2.8, midDy:  0.4 },
      { side: -1, y0: '-4vh', edgeX: 44, startScale: 3.0, midDy: -0.3 },
      { side:  1, y0:  '5vh', edgeX: 40, startScale: 3.2, midDy:  0.3 },
      { side: -1, y0: '-6vh', edgeX: 42, startScale: 3.0, midDy: -0.4 },
      { side:  1, y0:  '4vh', edgeX: 40, startScale: 3.0, midDy:  0.3 },
      { side: -1, y0: '-5vh', edgeX: 44, startScale: 3.2, midDy: -0.3 },
      { side:  1, y0: '-3vh', edgeX: 42, startScale: 3.0, midDy:  0.4 }
    ];

    /* v81 (user request) lift the converge pane up behind the 13 / Format heading so the stack
       pack sits in the middle of the screen on arrival, not low under the heading. The track's
       top is pulled up to 40px above the eyebrow; the heading paints above the pane (z-index). */
    function liftPane(){
      var head = track.parentElement.querySelector('.sec-head');
      if (!head) return;
      track.style.marginTop = '0px';
      var hty = 0;
      try { var htf = getComputedStyle(head).transform; hty = (htf && htf !== 'none') ? new DOMMatrix(htf).m42 : 0; } catch(_){ hty = 0; }
      var headTop = head.getBoundingClientRect().top - hty;
      var d = track.getBoundingClientRect().top - (headTop - 40);
      track.style.marginTop = (-Math.max(0, d)) + 'px';
    }
    liftPane();
    window.addEventListener('resize', liftPane);
    ScrollTrigger.addEventListener('refreshInit', liftPane);

    var tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: track,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 1.2,
        invalidateOnRefresh: true
      }
    });

    IMAGES.forEach(function(cfg, i){
      var item = stage.querySelector('.pconv-item[data-img="' + i + '"]');
      if (!item) return;
      var t0 = i * STAGGER;
      var x0 = cfg.side * cfg.edgeX;
      var midX = cfg.side * cfg.edgeX * 0.42;
      var midY = cfg.midDy * 6;

      gsap.set(item, { x: x0 + 'vw', y: cfg.y0, scale: cfg.startScale, opacity: 0, filter: 'blur(6px)' });

      tl.to(item, { opacity: 1, filter: 'blur(0px)', duration: DUR * 0.15 }, t0);
      tl.to(item, {
        x: midX + 'vw', y: midY + 'vh', scale: cfg.startScale * 0.55,
        ease: 'power1.in', duration: DUR * 0.42
      }, t0);
      tl.to(item, {
        x: function(){ return getTubeXY().x + 'vw'; },
        y: function(){ return getTubeXY().y + 'vh'; },
        scale: 0.14, opacity: 0, filter: 'blur(3px)',
        ease: 'power2.in', duration: DUR * 0.43
      }, t0 + DUR * 0.57);
    });

    window.addEventListener('load', function(){ ScrollTrigger.refresh(); });
    if (document.fonts && document.fonts.ready){
      document.fonts.ready.then(function(){ ScrollTrigger.refresh(); });
    }
    /* lazy images settling in after the visitor has already scrolled near this
       section would otherwise snap the pin mid-scrub -- same reasoning as the
       'unit' section's iband handling above. */
    Array.prototype.forEach.call(stage.querySelectorAll('img'), function(im){
      if (!im.complete){ im.addEventListener('load', function(){ ScrollTrigger.refresh(); }); }
    });
    var tubeImg = tubeEl.querySelector('img');
    if (tubeImg && !tubeImg.complete){
      tubeImg.addEventListener('load', function(){ ScrollTrigger.refresh(); });
    }
    window.addEventListener('resize', function(){ ScrollTrigger.refresh(); });
  }

  if (document.readyState === 'complete' || document.readyState === 'interactive'){
    setTimeout(boot, 0);
  } else {
    window.addEventListener('DOMContentLoaded', boot);
  }
  setTimeout(function(){
    if (typeof gsap === 'undefined') fallback();
  }, 4000);
})();

