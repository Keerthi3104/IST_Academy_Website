/**
 * Inovate Institute of Technology - Animations, Cursor, Scroll Progress & Motion
 */

export function initAnimations() {
  initCustomCursor();
  initIntersectionReveals();
  initScrollProgressBar();
  initMagneticButtons();
}

/**
 * Top Scroll Progress Bar
 */
function initScrollProgressBar() {
  const progressBar = document.getElementById('scrollProgressBar');
  if (!progressBar) return;

  function updateProgress() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? Math.min(Math.max(scrollTop / docHeight, 0), 1) : 0;
    progressBar.style.transform = `scaleX(${progress})`;
  }

  window.addEventListener('scroll', updateProgress, { passive: true });
  updateProgress();
}

/**
 * Smooth Custom Cursor for Desktop (Fine pointer only)
 */
function initCustomCursor() {
  const dot = document.getElementById('cursorDot');
  const ring = document.getElementById('cursorRing');

  if (!dot || !ring) return;
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  let mouseX = window.innerWidth / 2;
  let mouseY = window.innerHeight / 2;
  let ringX = mouseX;
  let ringY = mouseY;
  let isMoving = false;

  window.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    dot.style.transform = `translate(${mouseX}px, ${mouseY}px)`;
    if (!isMoving) {
      isMoving = true;
      requestAnimationFrame(renderRing);
    }
  }, { passive: true });

  function renderRing() {
    ringX += (mouseX - ringX) * 0.18;
    ringY += (mouseY - ringY) * 0.18;
    ring.style.transform = `translate(${ringX}px, ${ringY}px)`;

    const diff = Math.abs(mouseX - ringX) + Math.abs(mouseY - ringY);
    if (diff > 0.1) {
      requestAnimationFrame(renderRing);
    } else {
      isMoving = false;
    }
  }

  // Hover states on interactive elements
  document.addEventListener('mouseover', (e) => {
    const target = e.target.closest('a, button, input, select, textarea, .card, .journey-step-card, .course-card-motion, [role="button"]');
    if (target) {
      document.body.classList.add('cursor-hover');
    } else {
      document.body.classList.remove('cursor-hover');
    }
  });
}

/**
 * Magnetic CTA Buttons (Fine pointer only)
 */
function initMagneticButtons() {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  document.querySelectorAll('.btn-magnetic').forEach(btn => {
    btn.addEventListener('mousemove', (e) => {
      const rect = btn.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;
      btn.style.transform = `translate(${x * 0.22}px, ${y * 0.22}px)`;
    });

    btn.addEventListener('mouseleave', () => {
      btn.style.transform = 'translate(0px, 0px)';
    });
  });
}

/**
 * Animate numeric counter elements smoothly
 */
export function animateCounter(element, targetNum, duration = 1400) {
  if (!element) return;
  const startTime = performance.now();
  const startNum = 0;

  function step(currentTime) {
    const progress = Math.min((currentTime - startTime) / duration, 1);
    // Ease out quart
    const easeProgress = 1 - Math.pow(1 - progress, 4);
    const currentVal = Math.round(startNum + (targetNum - startNum) * easeProgress);
    element.textContent = currentVal;

    if (progress < 1) {
      requestAnimationFrame(step);
    } else {
      element.textContent = targetNum;
    }
  }

  requestAnimationFrame(step);
}

/**
 * Intersection Observer for element reveals, counters, and drawing lines
 */
export function initIntersectionReveals() {
  if (typeof IntersectionObserver === 'undefined') return;

  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-revealed');

        // Counters trigger
        const counters = entry.target.querySelectorAll ? entry.target.querySelectorAll('[data-counter-target]') : [];
        counters.forEach(counter => {
          if (!counter.dataset.animated) {
            counter.dataset.animated = 'true';
            const target = parseInt(counter.dataset.counterTarget, 10);
            if (!isNaN(target)) {
              animateCounter(counter, target);
            }
          }
        });

        // Single element counter check
        if (entry.target.hasAttribute('data-counter-target') && !entry.target.dataset.animated) {
          entry.target.dataset.animated = 'true';
          const target = parseInt(entry.target.dataset.counterTarget, 10);
          if (!isNaN(target)) {
            animateCounter(entry.target, target);
          }
        }

        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  document.querySelectorAll('[data-reveal], .section-divider-draw, .stat-item-card').forEach(el => observer.observe(el));
}

/**
 * Interactive Journey Step Switcher
 */
export function initJourneySteps() {
  const steps = document.querySelectorAll('.journey-step-card');
  const progressFill = document.getElementById('journeyProgressFill');
  if (!steps.length || !progressFill) return;

  steps.forEach((step, idx) => {
    step.addEventListener('click', () => {
      steps.forEach(s => s.classList.remove('is-active'));
      step.classList.add('is-active');

      const isMobile = window.innerWidth <= 900;
      const pct = (idx / (steps.length - 1)) * 100;

      if (isMobile) {
        progressFill.style.height = `${pct}%`;
        progressFill.style.width = '100%';
      } else {
        progressFill.style.width = `${pct}%`;
        progressFill.style.height = '100%';
      }
    });
  });
}

/**
 * Toast notification
 */
export function showToast(message, type = 'info', duration = 3500) {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, duration);
}
