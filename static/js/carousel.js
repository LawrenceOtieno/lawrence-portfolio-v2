// Calls onChange(true/false) as an element enters or leaves the screen
function watchVisibility(el, onChange) {
  if (!("IntersectionObserver" in window)) { onChange(true); return; }
  new IntersectionObserver(entries => onChange(entries[entries.length - 1].isIntersecting), { threshold: 0.2 }).observe(el);
}

document.addEventListener("DOMContentLoaded", () => {
  const track = document.getElementById("work-carousel");
  if (!track) return;

  const slides = Array.from(track.querySelectorAll(".carousel-slide"));
  if (slides.length === 0) return;

  const TRANSITION = "transform 850ms cubic-bezier(0.65, 0, 0.35, 1)";
  const SLIDE_MS = 4000;        // time between slides
  const POINTER_IDLE_MS = 3000; // resume if the pointer rests this long (TV cursors never "leave")

  // 1. Create a wrapper for smooth CSS transforms
  const wrapper = document.createElement("div");
  wrapper.style.display = "flex";
  wrapper.style.transition = TRANSITION;
  wrapper.style.width = "100%";
  wrapper.style.willChange = "transform";

  // 2. Move the slides into the wrapper
  slides.forEach(slide => {
    slide.style.flex = "0 0 100%";
    slide.style.width = "100%";
    wrapper.appendChild(slide);
  });

  // 3. Clone the first slide to create a seamless infinite loop
  const firstClone = slides[0].cloneNode(true);
  wrapper.appendChild(firstClone);

  // 4. Replace the track content with our new animated wrapper
  track.innerHTML = "";
  track.appendChild(wrapper);

  let currentIndex = 0;
  let intervalId;
  let idleId;
  let inView = false;
  const TOTAL_REAL_SLIDES = slides.length;

  // Update the transform position
  function updateSlidePosition(animate = true) {
    wrapper.style.transition = animate ? TRANSITION : "none";
    wrapper.style.transform = `translate3d(${-(currentIndex * 100)}%, 0, 0)`;
  }

  // Auto-play logic
  function startCarousel() {
    clearTimeout(idleId);
    clearInterval(intervalId);
    if (!inView) return;
    intervalId = setInterval(() => {
      currentIndex++;
      updateSlidePosition(true);

      // After sliding into the clone, snap back to the real first slide
      if (currentIndex === TOTAL_REAL_SLIDES) {
        setTimeout(() => {
          currentIndex = 0;
          updateSlidePosition(false);
        }, 850);
      }
    }, SLIDE_MS);
  }

  // Pause logic
  function stopCarousel() {
    clearTimeout(idleId);
    clearInterval(intervalId);
  }

  // Pause while the pointer is moving over the carousel, resume once it rests
  function pauseForPointer() {
    stopCarousel();
    idleId = setTimeout(startCarousel, POINTER_IDLE_MS);
  }

  track.addEventListener("mouseenter", pauseForPointer);
  track.addEventListener("mousemove", pauseForPointer);
  track.addEventListener("mouseleave", startCarousel);
  track.addEventListener("touchstart", stopCarousel, { passive: true });
  track.addEventListener("touchend", startCarousel, { passive: true });
  track.addEventListener("touchcancel", startCarousel, { passive: true });

  // Initialize: play only while on screen
  updateSlidePosition(false);
  watchVisibility(track, visible => {
    inView = visible;
    if (visible) startCarousel(); else stopCarousel();
  });
});

// Testimonials: same timing and easing as Selected Work, centred card in focus, endless loop
document.addEventListener("DOMContentLoaded", () => {
  const track = document.getElementById("testimonials-slider");
  if (!track) return;
  const originals = Array.from(track.querySelectorAll(".testimonial-card"));
  const n = originals.length;
  if (n < 2) return;

  // Always open on this person (centred, counter at 1); the others keep their order
  const FIRST_NAME = "Newton Mbugua";
  const first = originals.findIndex(card => card.querySelector("h4")?.textContent.includes(FIRST_NAME));
  if (first > 0) originals.push(...originals.splice(0, first));
  originals.forEach((card, i) => { card.dataset.index = i; });

  const counter = document.getElementById("test-counter");
  const EASING = "850ms cubic-bezier(0.65, 0, 0.35, 1)";

  // Three copies of the set, so there are always neighbours on both sides
  const wrapper = document.createElement("div");
  wrapper.className = "flex gap-6 items-center";
  wrapper.style.position = "relative";
  for (let copy = 0; copy < 3; copy++) {
    originals.forEach(card => wrapper.appendChild(copy === 1 ? card : card.cloneNode(true)));
  }
  track.innerHTML = "";
  track.appendChild(wrapper);
  const cards = Array.from(wrapper.children);

  let pos = n; // first card of the middle copy
  let timer, idle, snap, touchX = null;
  let inView = false;

  function render(animate) {
    wrapper.style.transition = animate ? "transform " + EASING : "none";
    cards.forEach((card, i) => {
      card.style.transition = animate ? "" : "none";
      card.classList.toggle("focused", i === pos);
      card.classList.toggle("dimmed", i !== pos);
    });
    const card = cards[pos];
    const x = card.offsetLeft + card.offsetWidth / 2 - track.clientWidth / 2;
    wrapper.style.transform = `translate3d(${-x}px, 0, 0)`;
    if (counter) counter.textContent = `${(pos % n) + 1} / ${n}`;
  }

  // Jump invisibly back to the middle copy
  function normalise() {
    clearTimeout(snap);
    if (pos >= n && pos < 2 * n) return;
    pos = (pos % n) + n;
    render(false);
    void wrapper.offsetWidth; // apply the jump before the next animation
  }

  function go(step) {
    normalise();
    pos += step;
    render(true);
    snap = setTimeout(normalise, 880);
  }

  function stop() { clearInterval(timer); clearTimeout(idle); }
  function start() { stop(); if (inView) timer = setInterval(() => go(1), 6000); }
  function pauseForPointer() { stop(); idle = setTimeout(start, 3000); }

  track.addEventListener("mouseenter", pauseForPointer);
  track.addEventListener("mousemove", pauseForPointer);
  track.addEventListener("mouseleave", start);
  track.addEventListener("touchstart", e => { touchX = e.touches[0].clientX; stop(); }, { passive: true });
  track.addEventListener("touchend", e => {
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
    start();
  }, { passive: true });
  track.addEventListener("touchcancel", start, { passive: true });

  cards.forEach((card, i) => card.addEventListener("click", () => { if (i !== pos) { go(i - pos); start(); } }));
  [["prev-test", -1], ["next-test", 1]].forEach(([id, step]) => {
    const button = document.getElementById(id);
    if (button) button.addEventListener("click", () => { go(step); start(); });
  });
  window.addEventListener("resize", () => render(false));

  render(false);
  watchVisibility(track, visible => {
    inView = visible;
    if (visible) start(); else stop();
  });
});

// Hero ticker and pulsing dot: pause while off screen
document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".animate-marquee, .animate-pulse").forEach(el => {
    watchVisibility(el.parentElement, visible => { el.style.animationPlayState = visible ? "" : "paused"; });
  });
});
