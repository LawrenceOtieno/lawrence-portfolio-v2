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

  // Initialize
  updateSlidePosition(false);
  startCarousel();
});
