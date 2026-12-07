document.addEventListener("DOMContentLoaded", () => {
  const track = document.getElementById("work-carousel");
  if (!track) return;

  const slides = Array.from(track.querySelectorAll(".carousel-slide"));
  if (slides.length === 0) return;

  // 1. Create a wrapper for smooth CSS transforms
  const wrapper = document.createElement("div");
  wrapper.style.display = "flex";
  wrapper.style.transition = "transform 850ms cubic-bezier(0.65, 0, 0.35, 1)";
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
  firstClone.style.flex = "0 0 100%";
  firstClone.style.width = "100%";
  wrapper.appendChild(firstClone);

  // 4. Replace the track content with our new animated wrapper
  track.innerHTML = "";
  track.appendChild(wrapper);

  let currentIndex = 0;
  let intervalId;
  const TOTAL_REAL_SLIDES = slides.length;

  // Update the transform position
  function updateSlidePosition(animate = true) {
    if (!animate) {
      wrapper.style.transition = "none";
    } else {
      wrapper.style.transition = "transform 850ms cubic-bezier(0.65, 0, 0.35, 1)";
    }
    // Move the wrapper left by 100% for each slide
    const offset = -(currentIndex * 100);
    wrapper.style.transform = `translate3d(${offset}%, 0, 0)`;
  }

  // Auto-play logic
  function startCarousel() {
    clearInterval(intervalId);
    intervalId = setInterval(() => {
      currentIndex++;
      updateSlidePosition(true);

      // If we just slid into the clone of the first slide
      if (currentIndex === TOTAL_REAL_SLIDES) {
        // Wait for the 850ms transition to finish, then instantly snap back to the real first slide
        setTimeout(() => {
          currentIndex = 0;
          updateSlidePosition(false); // false = disable animation for the instant snap
        }, 850); // Matches the CSS transition time
      }
    }, 4000); // 4 seconds per slide
  }

  // Pause logic
  function stopCarousel() {
    clearInterval(intervalId);
  }

  // Pause on hover or touch
  track.addEventListener("mouseenter", stopCarousel);
  track.addEventListener("mouseleave", startCarousel);
  track.addEventListener("touchstart", stopCarousel, { passive: true });
  track.addEventListener("touchend", startCarousel, { passive: true });

  // Initialize
  updateSlidePosition(false);
  startCarousel();
});