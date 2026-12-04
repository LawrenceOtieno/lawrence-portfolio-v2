document.addEventListener('DOMContentLoaded', () => {
  // --- 1. Scroll Reveal ---
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('active');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });
  document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

  // --- 2. Sticky About Timeline ---
  const chapters = document.querySelectorAll('.about-chapter');
  const progressBar = document.getElementById('timeline-progress');
  if (chapters.length > 0 && progressBar) {
    const chapterObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          chapters.forEach(c => c.classList.remove('active'));
          entry.target.classList.add('active');
          const index = Array.from(chapters).indexOf(entry.target);
          const progress = ((index + 1) / chapters.length) * 100;
          progressBar.style.height = progress + '%';
        }
      });
    }, { threshold: 0.6, rootMargin: '-10% 0px -40% 0px' });
    chapters.forEach(chapter => chapterObserver.observe(chapter));
  }

  // --- 3. Gallery Filters & Animation Control ---
  const filterChips = document.querySelectorAll('.filter-chip');
  const allOrbitCards = Array.from(document.querySelectorAll('.orbit-card'));
  const dialog = document.getElementById('gallery-dialog');
  const orbitWrapper = document.getElementById('orbit-wrapper');
  const mobileWrapper = document.getElementById('mobile-slider-wrapper');
  
  let activeOrbitCards = [...allOrbitCards];

  // Intersection Observer to pause/play animations only when in view
  const galleryContainer = document.getElementById('gallery-container');
  const galleryObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        if (window.innerWidth > 768) orbitWrapper.style.animationPlayState = 'running';
        else { mobileInView = true; startMobileCarousel(); }
      } else {
        if (window.innerWidth > 768) orbitWrapper.style.animationPlayState = 'paused';
        else { mobileInView = false; stopMobileCarousel(); }
      }
    });
  }, { threshold: 0.1 });
  
  if (galleryContainer) galleryObserver.observe(galleryContainer);

  // Dynamic Radius Calculation for Desktop Orbit
  function layoutOrbit() {
    const total = activeOrbitCards.length;
    if (total === 0) return;
    
    const angleStep = 360 / total;
    let radius = total === 1 ? 0 : total === 2 ? 150 : Math.round(400 / (2 * Math.tan(Math.PI / total)));

    activeOrbitCards.forEach((card, index) => {
      const angle = index * angleStep;
      card.style.transform = `rotateY(${angle}deg) translateZ(${radius}px)`;
      card.style.display = 'block';
    });

    allOrbitCards.forEach(card => {
      if (!activeOrbitCards.includes(card)) card.style.display = 'none';
    });
  }

  // ═══ 3b. MOBILE ONLY: stepped card carousel ═══════════════════════════
  // Centre card sits on top, neighbours peek out from behind on both sides.
  // It dwells, slides one card to the left with a quick motion blur, dwells again.
  // Desktop never runs any of this (orbit above is untouched).
  const mobileMQ = window.matchMedia('(max-width: 768px)');
  const DWELL_MS = 1400;   // time each card rests in the centre
  const MOVE_MS = 450;     // slide duration
  const STEP_RATIO = 0.62; // card-to-card spacing as a fraction of card width
  const MAX_BLUR = 3;      // px, peak motion blur mid-slide
  const MIN_SLOTS = 6;     // cards are repeated until the loop has at least this many

  // Capture the original cards once (data + markup), then build the track from them
  const mobileSource = Array.from(document.querySelectorAll('#mobile-slider-wrapper .mobile-card')).map(card => ({
    tag: card.dataset.tag,
    title: card.dataset.title,
    img: card.dataset.img,
    html: card.innerHTML.replace(/loading="lazy"/g, 'loading="eager"')
  }));

  let mobileInView = false;
  const mc = { slots: [], n: 0, index: 0, pos: 0, from: 0, to: 0, t: 0, moving: false, raf: null, last: 0, cardW: 0 };

  const easeInOutCubic = p => p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;

  function escapeAttr(str) {
    return String(str).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  }

  // Wrap a signed distance into [-n/2, n/2) so cards loop around the track
  function wrapDist(d, n) {
    return ((d + n / 2) % n + n) % n - n / 2;
  }

  function renderMobile(pos, motion) {
    const n = mc.n;
    if (!n) return;
    if (!mc.cardW) mc.cardW = mc.slots[0].offsetWidth;
    const step = mc.cardW * STEP_RATIO;
    const blur = motion * MAX_BLUR;
    const filter = blur > 0.2 ? `blur(${blur.toFixed(2)}px)` : '';

    for (let i = 0; i < n; i++) {
      const d = wrapDist(i - pos, n);
      const card = mc.slots[i];
      card.style.transform = `translate3d(${(d * step).toFixed(2)}px, -50%, 0)`;
      // Closest to centre = on top; on a tie the incoming (right-hand) card wins
      card.style.zIndex = Math.round(1000 - Math.abs(d) * 100 + (d > 0 ? 1 : 0));
      card.style.filter = filter;
    }
  }

  function mobileFrame(now) {
    mc.raf = requestAnimationFrame(mobileFrame);
    const dt = Math.min(now - (mc.last || now), 50);
    mc.last = now;
    mc.t += dt;

    if (mc.moving) {
      const p = Math.min(mc.t / MOVE_MS, 1);
      mc.pos = mc.from + (mc.to - mc.from) * easeInOutCubic(p);
      renderMobile(mc.pos, Math.sin(Math.PI * p));
      if (p >= 1) {
        mc.moving = false;
        mc.t = 0;
        mc.index = mc.to % mc.n;
        mc.pos = mc.index;
        renderMobile(mc.pos, 0);
      }
    } else if (mc.t >= DWELL_MS) {
      mc.moving = true;
      mc.t = 0;
      mc.from = mc.index;
      mc.to = mc.index + 1;
    }
  }

  function startMobileCarousel() {
    if (!mobileMQ.matches || !mobileInView || document.hidden || mc.raf || mc.n < 2) return;
    mc.cardW = 0;
    mc.last = 0;
    mc.raf = requestAnimationFrame(mobileFrame);
  }

  function stopMobileCarousel() {
    if (mc.raf) cancelAnimationFrame(mc.raf);
    mc.raf = null;
    mc.last = 0;
  }

  // Build the track for the given filter (re-used by the filter chips)
  function rebuildMobileSlider(filter) {
    const visible = mobileSource.filter(c => filter === 'all' || c.tag === filter);
    let list = [...visible];
    if (visible.length > 1) {
      // Repeat cards so the loop never shows a card popping in at the edge
      while (list.length < MIN_SLOTS) list = list.concat(visible);
    }

    mobileWrapper.innerHTML = list.map(c =>
      `<div class="mobile-card group" data-tag="${escapeAttr(c.tag)}" data-title="${escapeAttr(c.title)}" data-img="${escapeAttr(c.img)}">${c.html}</div>`
    ).join('');

    mc.slots = Array.from(mobileWrapper.querySelectorAll('.mobile-card'));
    mc.n = mc.slots.length;
    mc.index = 0; mc.pos = 0; mc.t = 0; mc.moving = false; mc.cardW = 0;
    mc.slots.forEach(card => attachLightbox(card));

    stopMobileCarousel();
    renderMobile(0, 0);
    startMobileCarousel();
  }

  function attachLightbox(card) {
    card.addEventListener('click', () => {
      document.getElementById('dialog-img').src = card.dataset.img;
      document.getElementById('dialog-title').textContent = card.dataset.title;
      document.getElementById('dialog-tag').textContent = card.dataset.tag;
      if (typeof dialog.showModal === "function") {
        dialog.showModal();
      }
    });
  }

  // Pause when the tab is hidden, re-measure on resize / rotation, switch cleanly across the breakpoint
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopMobileCarousel(); else startMobileCarousel();
  });
  window.addEventListener('resize', () => {
    mc.cardW = 0;
    if (mobileMQ.matches) { renderMobile(mc.pos, 0); startMobileCarousel(); }
    else stopMobileCarousel();
  });

  rebuildMobileSlider('all');

  // Desktop orbit lightbox (unchanged behaviour)
  const allOrbitLightboxCards = document.querySelectorAll('.orbit-card');

  if (filterChips.length > 0) {
    layoutOrbit(); 
    allOrbitLightboxCards.forEach(attachLightbox);

    filterChips.forEach(chip => {
      chip.addEventListener('click', () => {
        // Update button styles
        filterChips.forEach(c => {
          c.classList.remove('active', 'bg-teal-900', 'text-white');
          c.classList.add('bg-white', 'dark:bg-white/5', 'text-ink-500', 'dark:text-paper-100', 'border', 'border-line', 'dark:border-white/10');
        });
        chip.classList.add('active', 'bg-teal-900', 'text-white');
        chip.classList.remove('bg-white', 'dark:bg-white/5', 'text-ink-500', 'dark:text-paper-100', 'border', 'border-line', 'dark:border-white/10');

        const filter = chip.dataset.filter;

        // 1. Filter Desktop Orbit
        activeOrbitCards = allOrbitCards.filter(card => filter === 'all' || card.dataset.tag === filter);
        layoutOrbit();

        // 2. Rebuild Mobile Slider
        rebuildMobileSlider(filter);
      });
    });
  }

  // Lightbox closing
  document.getElementById('close-dialog').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });

  // --- 4. Testimonials Center Focus Carousel ---
  const testTrack = document.getElementById('testimonials-track');
  const testCards = document.querySelectorAll('.testimonial-card');
  const testCounter = document.getElementById('test-counter');
  
  if (testTrack && testCards.length > 0) {
    const updateTestimonialFocus = () => {
      const trackCenter = testTrack.scrollLeft + testTrack.offsetWidth / 2;
      let closestCard = null;
      let minDistance = Infinity;

      testCards.forEach(card => {
        const cardCenter = card.offsetLeft + card.offsetWidth / 2;
        const distance = Math.abs(trackCenter - cardCenter);
        
        if (distance < minDistance) {
          minDistance = distance;
          closestCard = card;
        }
        
        card.classList.remove('focused', 'dimmed');
        card.classList.add('dimmed');
      });

      if (closestCard) {
        closestCard.classList.remove('dimmed');
        closestCard.classList.add('focused');
        const index = closestCard.dataset.index;
        if (testCounter) testCounter.textContent = `${parseInt(index) + 1} / ${testCards.length}`;
      }
    };

    let scrollTimeout;
    testTrack.addEventListener('scroll', () => {
      clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(updateTestimonialFocus, 50);
    }, { passive: true });

    setTimeout(updateTestimonialFocus, 100);

    document.getElementById('prev-test').addEventListener('click', () => {
      testTrack.scrollBy({ left: -380, behavior: 'smooth' });
    });
    document.getElementById('next-test').addEventListener('click', () => {
      testTrack.scrollBy({ left: 380, behavior: 'smooth' });
    });

    testCards.forEach(card => {
      card.addEventListener('click', () => {
        const offset = card.offsetLeft - (testTrack.offsetWidth / 2) + (card.offsetWidth / 2);
        testTrack.scrollTo({ left: offset, behavior: 'smooth' });
      });
    });
  }
});