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
        else mobileWrapper.style.animationPlayState = 'running';
      } else {
        if (window.innerWidth > 768) orbitWrapper.style.animationPlayState = 'paused';
        else mobileWrapper.style.animationPlayState = 'paused';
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

  // Rebuild the mobile slider HTML to ensure perfectly seamless looping after filtering
  function rebuildMobileSlider(visibleCards) {
    const trackHTML = visibleCards.map(card => {
      return `<div class="mobile-card group" data-tag="${card.dataset.tag}" data-title="${card.dataset.title}" data-img="${card.dataset.img}">
                ${card.innerHTML}
              </div>`;
    }).join('');
    
    mobileWrapper.innerHTML = `<div class="mobile-slide-track">${trackHTML}</div><div class="mobile-slide-track">${trackHTML}</div>`;
    
    // Reattach lightbox listeners to new elements
    mobileWrapper.querySelectorAll('.mobile-card').forEach(card => {
      attachLightbox(card);
    });
  }

  const allGalleryCards = document.querySelectorAll('.orbit-card, .mobile-card');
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

  if (filterChips.length > 0) {
    layoutOrbit(); 
    allGalleryCards.forEach(attachLightbox);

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
        const visibleMobileCards = Array.from(document.querySelectorAll('.mobile-card')).filter(card => filter === 'all' || card.dataset.tag === filter);
        // Remove duplicates for rebuilding
        const uniqueVisibleCards = visibleMobileCards.filter((v, i, a) => a.findIndex(t => t.dataset.title === v.dataset.title) === i);
        rebuildMobileSlider(uniqueVisibleCards);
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