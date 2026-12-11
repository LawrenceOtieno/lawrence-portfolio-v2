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
  // Performance design: the slide itself is a CSS transition (runs on the GPU), and
  // JS only wakes up once per step (no per-frame work, nothing running during the dwell).
  // Desktop never runs any of this (orbit above is untouched).
  const mobileMQ = window.matchMedia('(max-width: 768px)');
  const DWELL_MS = 1400;   // time each card rests in the centre
  const MOVE_MS = 450;     // slide duration
  const STEP_RATIO = 0.62; // card-to-card spacing as a fraction of card width
  const MOTION_BLUR = 0;   // px blur while sliding (off: animating blur makes phones stutter)
  const MIN_SLOTS = 6;     // cards are repeated until the loop has at least this many
  const EASE = 'cubic-bezier(0.65, 0, 0.35, 1)';

  // Capture the original cards once (data + markup), then build the track from them
  const mobileSource = Array.from(document.querySelectorAll('#mobile-slider-wrapper .mobile-card')).map(card => ({
    tag: card.dataset.tag,
    title: card.dataset.title,
    img: card.dataset.img,
    html: card.innerHTML
  }));

  let mobileInView = false;
  const mc = { slots: [], dist: [], n: 0, index: 0, running: false, timers: [], cardW: 0 };

  function escapeAttr(str) {
    return String(str).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  }

  // Wrap a signed distance into [-n/2, n/2) so cards loop around the track
  function wrapDist(d, n) {
    return ((d + n / 2) % n + n) % n - n / 2;
  }

  // Place every card for the given centre index. animate=true -> CSS transition does the work.
  function layoutMobile(index, animate) {
    const n = mc.n;
    if (!n) return;
    if (!mc.cardW) mc.cardW = mc.slots[0].offsetWidth;
    const step = mc.cardW * STEP_RATIO;

    for (let i = 0; i < n; i++) {
      const d = wrapDist(i - index, n);
      const prev = mc.dist[i];
      const card = mc.slots[i];
      // A card wrapping from far-left to far-right must jump instantly (it is off-screen both times)
      const jumped = prev === undefined || Math.abs(d - prev) > 1.5;
      const wasNear = prev !== undefined && Math.abs(prev) <= 2;
      const isNear = Math.abs(d) <= 2;

      card.style.transition = (animate && !jumped)
        ? `transform ${MOVE_MS}ms ${EASE}`
        : 'none';
      card.style.transform = `translate3d(${(d * step).toFixed(1)}px, -50%, 0)`;
      // Closest to centre = on top; incoming (right-hand) card lands above the outgoing one
      card.style.zIndex = Math.round(1000 - Math.abs(d) * 100 + (d > 0 ? 1 : 0));
      // Cards far off-screen are not painted at all
      card.style.visibility = (isNear || wasNear) ? '' : 'hidden';
      mc.dist[i] = d;
    }
  }

  function setMotionBlur(on) {
    if (!MOTION_BLUR) return;
    mc.slots.forEach((card, i) => {
      const near = Math.abs(mc.dist[i]) <= 1.5;
      card.style.filter = (on && near) ? `blur(${MOTION_BLUR}px)` : '';
    });
  }

  // Load and decode the next few images while the track is resting, not mid-slide
  function warmImages() {
    mc.slots.forEach((card, i) => {
      if (Math.abs(wrapDist(i - mc.index, mc.n)) > 3) return;
      const img = card.querySelector('img');
      if (!img || img.dataset.warm) return;
      img.dataset.warm = '1';
      img.loading = 'eager';
      if (img.decode) img.decode().catch(() => {});
    });
  }

  function mobileStep() {
    mobileWrapper.classList.add('is-moving');           // promotes layers only while sliding
    mc.index = (mc.index + 1) % mc.n;
    layoutMobile(mc.index, true);
    setMotionBlur(true);
    mc.timers.push(setTimeout(() => setMotionBlur(false), MOVE_MS * 0.5));
    mc.timers.push(setTimeout(() => {
      mobileWrapper.classList.remove('is-moving');
      // hide anything that ended up far off-screen after the slide
      mc.slots.forEach((card, i) => { if (Math.abs(mc.dist[i]) > 2) card.style.visibility = 'hidden'; });
      warmImages();
      scheduleMobileStep();
    }, MOVE_MS + 40));
  }

  function scheduleMobileStep() {
    if (!mc.running) return;
    mc.timers.push(setTimeout(mobileStep, DWELL_MS));
  }

  function startMobileCarousel() {
    if (mc.running || !mobileMQ.matches || !mobileInView || document.hidden || dialog.open || mc.n < 2) return;
    mc.running = true;
    warmImages();
    scheduleMobileStep();
  }

  function stopMobileCarousel() {
    mc.running = false;
    mc.timers.forEach(clearTimeout);
    mc.timers = [];
    mobileWrapper.classList.remove('is-moving');
    setMotionBlur(false);
  }

  // Build the track for the given filter (re-used by the filter chips)
  function rebuildMobileSlider(filter) {
    stopMobileCarousel();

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
    mc.dist = [];
    mc.index = 0;
    mc.cardW = 0;
    mc.slots.forEach(card => {
      card.addEventListener('click', stopMobileCarousel); // pause while the lightbox is open
      attachLightbox(card);
    });

    layoutMobile(0, false);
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

  // Pause when the tab is hidden or the lightbox is open; re-measure on resize / rotation
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopMobileCarousel(); else startMobileCarousel();
  });
  dialog.addEventListener('close', startMobileCarousel);
  let mobileResizeTimer;
  let lastWidth = window.innerWidth;
  window.addEventListener('resize', () => {
    // Phones fire resize when the address bar shows or hides while scrolling; ignore those
    if (window.innerWidth === lastWidth) return;
    lastWidth = window.innerWidth;
    clearTimeout(mobileResizeTimer);
    mobileResizeTimer = setTimeout(() => {
      mc.cardW = 0;
      if (mobileMQ.matches) { layoutMobile(mc.index, false); startMobileCarousel(); }
      else stopMobileCarousel();
    }, 150);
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

      // Detect if we are at the absolute start or end of the scroll track
      const isAtStart = testTrack.scrollLeft <= 10;
      const isAtEnd = testTrack.scrollLeft + testTrack.offsetWidth >= testTrack.scrollWidth - 10;

      if (isAtStart) {
        closestCard = testCards[0];
      } else if (isAtEnd) {
        closestCard = testCards[testCards.length - 1];
      } else {
        testCards.forEach(card => {
          const cardCenter = card.offsetLeft + card.offsetWidth / 2;
          const distance = Math.abs(trackCenter - cardCenter);
          
          if (distance < minDistance) {
            minDistance = distance;
            closestCard = card;
          }
        });
      }

      testCards.forEach(card => {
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