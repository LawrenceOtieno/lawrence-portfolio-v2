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

  // --- 3. Gallery Stacked Deck ---
  const deckContainer = document.getElementById('gallery-deck');
  const allCards = Array.from(document.querySelectorAll('.deck-card'));
  const prevBtn = document.getElementById('gallery-prev');
  const nextBtn = document.getElementById('gallery-next');
  const counter = document.getElementById('gallery-counter');
  const filterChips = document.querySelectorAll('.filter-chip');
  const dialog = document.getElementById('gallery-dialog');

  let activeCards = [...allCards];
  let currentIndex = 0;

  function updateDeck() {
    if (activeCards.length === 0) {
      counter.textContent = '0 / 0';
      return;
    }
    counter.textContent = `${currentIndex + 1} / ${activeCards.length}`;
    
    // Hide all first
    allCards.forEach(c => c.setAttribute('data-pos', 'hidden'));

    // Position active cards
    activeCards.forEach((card, index) => {
      let pos = index - currentIndex;
      if (pos < 0) pos += activeCards.length; // wrap around

      if (pos === 0) card.setAttribute('data-pos', '0');
      else if (pos === 1) card.setAttribute('data-pos', '1');
      else if (pos === 2) card.setAttribute('data-pos', '2');
      else card.setAttribute('data-pos', 'hidden');
    });
  }

  function nextCard() {
    if (activeCards.length <= 1) return;
    currentIndex = (currentIndex + 1) % activeCards.length;
    updateDeck();
  }

  function prevCard() {
    if (activeCards.length <= 1) return;
    currentIndex = (currentIndex - 1 + activeCards.length) % activeCards.length;
    updateDeck();
  }

  // Init
  if (allCards.length > 0) {
    updateDeck();
    nextBtn.addEventListener('click', nextCard);
    prevBtn.addEventListener('click', prevCard);

    // Filter logic
    filterChips.forEach(chip => {
      chip.addEventListener('click', () => {
        // Reset styles
        filterChips.forEach(c => {
          c.classList.remove('active', 'bg-teal-900', 'text-white');
          c.classList.add('bg-white', 'dark:bg-white/5', 'text-ink-500', 'dark:text-paper-100', 'border', 'border-line', 'dark:border-white/10');
        });
        chip.classList.add('active', 'bg-teal-900', 'text-white');
        chip.classList.remove('bg-white', 'dark:bg-white/5', 'text-ink-500', 'dark:text-paper-100', 'border', 'border-line', 'dark:border-white/10');

        const filter = chip.dataset.filter;
        
        // Filter cards and reset index
        activeCards = allCards.filter(card => filter === 'all' || card.dataset.tag === filter);
        currentIndex = 0;
        updateDeck();
      });
    });

    // Lightbox open on top card click
    deckContainer.addEventListener('click', (e) => {
      const card = e.target.closest('.deck-card');
      if (card && card.getAttribute('data-pos') === '0') {
        document.getElementById('dialog-img').src = card.dataset.img;
        document.getElementById('dialog-title').textContent = card.dataset.title;
        document.getElementById('dialog-tag').textContent = card.dataset.tag;
        if (typeof dialog.showModal === "function") {
          dialog.showModal();
        }
      }
    });

    // Lightbox close
    document.getElementById('close-dialog').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) dialog.close();
    });

    // Swipe support for mobile
    let touchStartX = 0;
    let touchEndX = 0;
    deckContainer.addEventListener('touchstart', e => {
      touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });
    
    deckContainer.addEventListener('touchend', e => {
      touchEndX = e.changedTouches[0].screenX;
      if (touchStartX - touchEndX > 50) nextCard(); // Swipe left
      if (touchEndX - touchStartX > 50) prevCard(); // Swipe right
    }, { passive: true });
  }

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