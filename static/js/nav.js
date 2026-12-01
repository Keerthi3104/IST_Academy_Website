/**
 * Inovate Institute of Technology - Navigation, Utility Strip, Mega-Menu & Search
 */

import { showToast } from './animations.js?v=14';

export function computeIndiaWorkingHours() {
  // Current time in IST (UTC+5:30)
  const now = new Date();
  const utcTime = now.getTime() + (now.getTimezoneOffset() * 60000);
  const istTime = new Date(utcTime + (3600000 * 5.5));

  const day = istTime.getDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
  const hours = istTime.getHours();
  const minutes = istTime.getMinutes();
  const currentMins = hours * 60 + minutes;

  const openMins = 9 * 60;   // 9:00 AM
  const closeMins = 18 * 60; // 6:00 PM

  const isWorkingDay = (day >= 1 && day <= 6); // Mon-Sat
  const isOpen = isWorkingDay && (currentMins >= openMins && currentMins < closeMins);

  if (isOpen) {
    return {
      isOpen: true,
      text: 'Open now',
      subtext: 'Mon-Sat, 9:00 AM - 6:00 PM'
    };
  } else {
    let nextOpenMsg = 'Opens Mon 9:00 AM';
    if (day === 0) {
      nextOpenMsg = 'Opens Mon 9:00 AM';
    } else if (currentMins < openMins) {
      nextOpenMsg = 'Opens today 9:00 AM';
    } else if (day === 6) {
      nextOpenMsg = 'Opens Mon 9:00 AM';
    } else {
      nextOpenMsg = 'Opens tomorrow 9:00 AM';
    }
    return {
      isOpen: false,
      text: 'Closed now',
      subtext: nextOpenMsg
    };
  }
}

export function initNav(contentData) {
  const header = document.getElementById('floatingHeader');
  const utilityBar = document.getElementById('topUtilityBar');
  const toggleBtn = document.getElementById('mobileNavToggle');
  const drawer = document.getElementById('mobileDrawer');
  const liveBadge = document.getElementById('liveStatusBadge');
  const mobileLiveBadge = document.getElementById('mobileLiveBadge');
  const navActivePill = document.getElementById('navActivePill');
  const bottomProgress = document.getElementById('navbarBottomProgress');
  const searchOverlay = document.getElementById('searchOverlay');
  const searchBtn = document.getElementById('navSearchBtn');
  const searchInput = document.getElementById('globalSearchInput');
  const searchResults = document.getElementById('searchResultsBox');
  const stickyBottomBar = document.getElementById('stickyBottomBar');

  if (!header) return;

  // 1. Live Working Hours Badge
  function updateLiveStatus() {
    const status = computeIndiaWorkingHours();
    const html = `<span class="status-dot"></span><span>${status.text} &bull; ${status.subtext}</span>`;
    
    if (liveBadge) {
      liveBadge.className = `live-status-badge ${status.isOpen ? 'is-open' : 'is-closed'}`;
      liveBadge.innerHTML = html;
    }
    if (mobileLiveBadge) {
      mobileLiveBadge.className = `live-status-badge ${status.isOpen ? 'is-open' : 'is-closed'}`;
      mobileLiveBadge.innerHTML = html;
    }
  }
  updateLiveStatus();
  setInterval(updateLiveStatus, 30000); // Check every 30s

  // Copy Buttons in Top Bar
  document.querySelectorAll('[data-copy]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const val = btn.dataset.copy;
      if (val) {
        navigator.clipboard.writeText(val).then(() => {
          showToast(`Copied to clipboard: ${val}`, 'info', 2500);
        }).catch(() => {
          showToast(`Copied: ${val}`, 'info', 2500);
        });
      }
    });
  });

  // 2. Courses Mega-Menu (3-Column Layout) & Dropdown Controllers (Hover Intent + Menu-Aim)
  initMegaMenu(contentData);
  initDropdownControllers();

  // 3. Scroll behavior: Shrink, Hide on Scroll Down, Bottom Progress Line
  let lastScrollY = window.scrollY;
  let ticking = false;

  function updateNavScroll() {
    const currentScrollY = window.scrollY;

    // Utility bar hides on scroll down, returns at top
    if (utilityBar) {
      if (currentScrollY > 40 && currentScrollY > lastScrollY) {
        utilityBar.style.transform = 'translateY(-100%)';
      } else {
        utilityBar.style.transform = 'translateY(0)';
      }
    }

    // Shrink header style when scrolled past 20px
    const wasScrolled = header.classList.contains('is-scrolled');
    const shouldScroll = currentScrollY > 20;
    if (shouldScroll !== wasScrolled) {
      header.classList.toggle('is-scrolled', shouldScroll);
      if (window.syncActiveNavPill) {
        window.requestAnimationFrame(() => window.syncActiveNavPill(true));
      }
    }

    // Auto-hide navbar on scroll down, show on scroll up
    if (currentScrollY > 140 && currentScrollY > lastScrollY && (!drawer || !drawer.classList.contains('is-open'))) {
      header.classList.add('is-hidden');
    } else {
      header.classList.remove('is-hidden');
    }

    // Bottom progress line
    if (bottomProgress) {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = docHeight > 0 ? Math.min(Math.max(currentScrollY / docHeight, 0), 1) : 0;
      bottomProgress.style.transform = `scaleX(${progress})`;
    }

    lastScrollY = currentScrollY <= 0 ? 0 : currentScrollY;
    ticking = false;
  }

  window.addEventListener('scroll', () => {
    if (!ticking) {
      window.requestAnimationFrame(updateNavScroll);
      ticking = true;
    }
  }, { passive: true });

  // 4. Sliding Active Indicator Pill
  initActivePill();

  // 5. Global Search Overlay (Ctrl+K and "/")
  initSearchOverlay(contentData);

  // 6. Mobile Navigation Drawer & Accordions
  if (toggleBtn && drawer) {
    function toggleDrawer(forceState) {
      const isOpen = typeof forceState === 'boolean' ? forceState : !drawer.classList.contains('is-open');
      drawer.classList.toggle('is-open', isOpen);
      toggleBtn.classList.toggle('is-open', isOpen);
      toggleBtn.setAttribute('aria-expanded', String(isOpen));
      drawer.setAttribute('aria-hidden', String(!isOpen));
      document.body.style.overflow = isOpen ? 'hidden' : '';
    }

    toggleBtn.addEventListener('click', () => toggleDrawer());

    drawer.querySelectorAll('a:not(.drawer-accordion-btn)').forEach(link => {
      link.addEventListener('click', () => toggleDrawer(false));
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawer.classList.contains('is-open')) {
        toggleDrawer(false);
      }
    });

    // Accordions inside mobile drawer
    drawer.querySelectorAll('.drawer-accordion-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const isCurrentOpen = btn.classList.contains('is-open');
        drawer.querySelectorAll('.drawer-accordion-btn').forEach(b => b.classList.remove('is-open'));
        if (!isCurrentOpen) {
          btn.classList.add('is-open');
        }
      });
    });
  }

  // 7. Sticky Bottom Action Bar Auto-Hide on Input Focus
  document.addEventListener('focusin', (e) => {
    if (e.target.matches('input, textarea, select')) {
      document.body.classList.add('input-focused');
    }
  });

  document.addEventListener('focusout', (e) => {
    if (e.target.matches('input, textarea, select')) {
      document.body.classList.remove('input-focused');
    }
  });

  // 8. Desktop Magnetic CTA Button
  const enquireBtn = document.getElementById('navEnquireBtn');
  if (enquireBtn && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    enquireBtn.addEventListener('mousemove', (e) => {
      const rect = enquireBtn.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;
      enquireBtn.style.transform = `translate(${x * 0.22}px, ${y * 0.22}px)`;
    });

    enquireBtn.addEventListener('mouseleave', () => {
      enquireBtn.style.transform = 'translate(0px, 0px)';
    });
  }
}

/**
 * Geometry helper: check if point P lies inside triangle ABC (for menu-aim)
 */
function pointInTriangle(p, a, b, c) {
  const s1 = (p.x - b.x) * (a.y - b.y) - (a.x - b.x) * (p.y - b.y);
  const s2 = (p.x - c.x) * (b.y - c.y) - (b.x - c.x) * (p.y - c.y);
  const s3 = (p.x - a.x) * (c.y - a.y) - (c.x - a.x) * (p.y - a.y);
  const hasNeg = (s1 < 0) || (s2 < 0) || (s3 < 0);
  const hasPos = (s1 > 0) || (s2 > 0) || (s3 > 0);
  return !(hasNeg && hasPos);
}

/**
 * Dropdown & Mega-Menu Behaviour Controller (Hover Intent, Safe Close, Touch & Keyboard)
 */
function initDropdownControllers() {
  const navMenu = document.getElementById('desktopNavMenu');
  if (!navMenu) return;

  const dropdownItems = Array.from(navMenu.querySelectorAll(':scope > .nav-item.has-dropdown'));
  const canHover = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  let openItem = null;
  let openIntentTimer = null;
  let closeDelayTimer = null;
  let openScrollY = window.scrollY;
  let lastTouchTs = 0;

  function clearTimers() {
    if (openIntentTimer) {
      clearTimeout(openIntentTimer);
      openIntentTimer = null;
    }
    if (closeDelayTimer) {
      clearTimeout(closeDelayTimer);
      closeDelayTimer = null;
    }
  }

  function closeDropdown(targetItem = openItem, returnFocus = false) {
    clearTimers();
    const itemsToClose = targetItem ? [targetItem] : dropdownItems;
    itemsToClose.forEach(item => {
      if (!item) return;
      item.classList.remove('is-open');
      const trig = item.querySelector(':scope > .nav-link');
      if (trig) trig.setAttribute('aria-expanded', 'false');
    });
    if (!targetItem || openItem === targetItem) {
      const prev = openItem;
      openItem = null;
      if (returnFocus && prev) {
        const trig = prev.querySelector(':scope > .nav-link');
        if (trig) trig.focus();
      }
    }
  }

  function openDropdown(item, focusFirst = false) {
    clearTimers();
    if (openItem && openItem !== item) {
      closeDropdown(openItem, false);
    }
    item.classList.add('is-open');
    const trig = item.querySelector(':scope > .nav-link');
    if (trig) trig.setAttribute('aria-expanded', 'true');
    openItem = item;
    openScrollY = window.scrollY;

    if (focusFirst) {
      const panel = item.querySelector('.mega-menu-wide, .nav-dropdown-menu');
      const firstFocusable = panel && panel.querySelector('a, button:not([disabled])');
      if (firstFocusable) firstFocusable.focus();
    }
  }

  dropdownItems.forEach(item => {
    const trigger = item.querySelector(':scope > .nav-link');
    const panel = item.querySelector('.mega-menu-wide, .nav-dropdown-menu');
    if (!trigger) return;

    trigger.setAttribute('aria-haspopup', 'true');
    trigger.setAttribute('aria-expanded', 'false');

    // Hover Intent (120 ms resting on trigger before opening)
    trigger.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'touch' || !canHover()) return;
      clearTimeout(closeDelayTimer);
      if (openItem === item) return;
      clearTimeout(openIntentTimer);
      openIntentTimer = setTimeout(() => {
        openDropdown(item, false);
      }, 120);
    });

    trigger.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'touch' || !canHover()) return;
      if (openIntentTimer) {
        clearTimeout(openIntentTimer);
        openIntentTimer = null;
      }
    });

    // Shared region (trigger + hover bridge + panel): keep open while inside, close 250 ms after leaving BOTH
    item.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'touch' || !canHover()) return;
      clearTimeout(closeDelayTimer);
    });

    item.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'touch' || !canHover()) return;
      clearTimeout(openIntentTimer);
      openIntentTimer = null;
      const next = e.relatedTarget;
      if (next && item.contains(next)) return;
      clearTimeout(closeDelayTimer);
      closeDelayTimer = setTimeout(() => {
        if (openItem === item) {
          closeDropdown(item, false);
        }
      }, 250);
    });

    // Track touch timestamps cleanly
    trigger.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') {
        lastTouchTs = Date.now();
      }
    });

    // Click handler: touch toggles first tap; desktop click navigates (except '#' toggle)
    trigger.addEventListener('click', (e) => {
      const isTouch = (Date.now() - lastTouchTs < 600) || !canHover();
      const isMoreHash = (trigger.getAttribute('href') === '#');

      if (isMoreHash) {
        e.preventDefault();
        if (openItem === item) closeDropdown(item, false);
        else openDropdown(item, false);
        return;
      }

      if (isTouch) {
        if (openItem !== item) {
          e.preventDefault();
          e.stopPropagation();
          openDropdown(item, false);
        } else {
          closeDropdown(item, false);
        }
      } else {
        // Desktop click on link closes dropdown cleanly and allows normal SPA navigation
        closeDropdown(null, false);
      }
    });

    // Clicking any menu link inside dropdown closes immediately
    if (panel) {
      panel.addEventListener('click', (e) => {
        if (e.target.closest('a[data-link]')) {
          closeDropdown(null, false);
        }
      });
    }

    // Keyboard support on trigger
    trigger.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        openDropdown(item, true);
      } else if (e.key === 'ArrowUp') {
        if (openItem === item) {
          e.preventDefault();
          closeDropdown(item, true);
        }
      } else if (e.key === ' ' || (e.key === 'Enter' && trigger.getAttribute('href') === '#')) {
        e.preventDefault();
        if (openItem === item) closeDropdown(item, true);
        else openDropdown(item, true);
      }
    });

    // Keyboard navigation inside dropdown menu
    if (panel) {
      panel.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          closeDropdown(item, true);
          return;
        }
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          const focusables = Array.from(panel.querySelectorAll('a[href], button:not([disabled])')).filter(el => el.offsetParent !== null);
          if (!focusables.length) return;
          e.preventDefault();
          const idx = focusables.indexOf(document.activeElement);
          const nextIdx = e.key === 'ArrowDown'
            ? (idx + 1) % focusables.length
            : (idx - 1 + focusables.length) % focusables.length;
          focusables[nextIdx].focus();
        }
      });
    }

    // Close if focus leaves this menu item completely
    item.addEventListener('focusout', (e) => {
      const nextTarget = e.relatedTarget;
      if (openItem === item && (!nextTarget || !item.contains(nextTarget))) {
        closeDropdown(item, false);
      }
    });
  });

  // Global closes: Escape, Outside click, Scroll > 40px, Window blur
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && openItem) {
      e.preventDefault();
      closeDropdown(openItem, true);
    }
  });

  document.addEventListener('pointerdown', (e) => {
    if (openItem && !openItem.contains(e.target)) {
      closeDropdown(openItem, false);
    }
  });

  window.addEventListener('scroll', () => {
    if (openItem && Math.abs(window.scrollY - openScrollY) > 40) {
      closeDropdown(openItem, false);
    }
  }, { passive: true });

  window.addEventListener('blur', () => {
    if (openItem) closeDropdown(openItem, false);
  });

  window.closeAllNavDropdowns = () => closeDropdown(null, false);
}

/**
 * 3-Column Courses Mega-Menu Initializer with 150ms Hover Intent & Menu-Aim Safe Triangle
 */
function initMegaMenu(contentData) {
  const tracksCol = document.getElementById('megaTracksCol');
  const coursesCol = document.getElementById('megaCoursesCol');
  const previewCol = document.getElementById('megaPreviewCol');

  if (!tracksCol || !coursesCol || !previewCol || !contentData || !contentData.courses) return;

  const courses = contentData.courses;
  const canHover = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // Extract unique categories
  const categories = Array.from(new Set(courses.map(c => c.category || 'Engineering'))).filter(Boolean);
  let activeCategory = categories[0] || 'Full Stack';
  let activeCourseId = null;

  let trackIntentTimer = null;
  let courseIntentTimer = null;
  let trackPointerLocs = [];
  let coursePointerLocs = [];

  function recordLoc(arr, e) {
    arr.push({ x: e.clientX, y: e.clientY, t: performance.now() });
    if (arr.length > 5) arr.shift();
  }

  tracksCol.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'touch') recordLoc(trackPointerLocs, e);
  });

  coursesCol.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'touch') recordLoc(coursePointerLocs, e);
  });

  // If pointer enters preview card, cancel any pending course/track switch so preview stays locked & stable
  previewCol.addEventListener('pointerenter', () => {
    clearTimeout(courseIntentTimer);
    clearTimeout(trackIntentTimer);
    courseIntentTimer = null;
    trackIntentTimer = null;
  });

  function isAimingAtColumn(locs, targetEl) {
    if (locs.length < 2 || !targetEl) return false;
    const prev = locs[0];
    const curr = locs[locs.length - 1];
    if (curr.x - prev.x <= 2) return false; // Must be moving right toward target panel
    const rect = targetEl.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return false;
    const upperLeft = { x: rect.left, y: rect.top - 16 };
    const lowerLeft = { x: rect.left, y: rect.bottom + 24 };
    const upperRight = { x: rect.right, y: rect.top - 16 };
    const lowerRight = { x: rect.right, y: rect.bottom + 24 };
    return (
      pointInTriangle(curr, prev, upperLeft, lowerLeft) ||
      pointInTriangle(curr, prev, upperRight, lowerRight)
    );
  }

  function scheduleTrackSwitch(cat) {
    clearTimeout(trackIntentTimer);
    const delay = isAimingAtColumn(trackPointerLocs, coursesCol) ? 260 : 150;
    trackIntentTimer = setTimeout(() => {
      if (isAimingAtColumn(trackPointerLocs, coursesCol)) {
        // Re-defer once if pointer is still sweeping diagonally into courses column
        trackIntentTimer = setTimeout(() => {
          if (tracksCol.matches(':hover') && !coursesCol.matches(':hover')) {
            selectCategory(cat);
          }
        }, 160);
        return;
      }
      selectCategory(cat);
    }, delay);
  }

  function scheduleCourseSwitch(item, courseId) {
    clearTimeout(courseIntentTimer);
    const aiming = isAimingAtColumn(coursePointerLocs, previewCol);
    const delay = aiming ? 280 : 150;
    courseIntentTimer = setTimeout(() => {
      // Never switch if pointer has entered previewCol or left the target item
      if (previewCol.matches(':hover') || !item.matches(':hover')) return;
      if (isAimingAtColumn(coursePointerLocs, previewCol)) return;
      activateCourseItem(item, courseId);
    }, delay);
  }

  function activateCourseItem(item, courseId) {
    activeCourseId = courseId;
    coursesCol.querySelectorAll('.mega-course-item').forEach(i => i.classList.toggle('is-selected', i === item));
    const course = courses.find(c => c.id === courseId);
    if (course) renderPreview(course);
  }

  function renderTracks() {
    tracksCol.innerHTML = categories.map(cat => `
      <button type="button" class="mega-track-btn ${cat === activeCategory ? 'is-active' : ''}" data-category="${escapeHTML(cat)}">
        <span>${escapeHTML(cat)}</span>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"></polyline></svg>
      </button>
    `).join('');

    tracksCol.querySelectorAll('.mega-track-btn').forEach(btn => {
      btn.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'touch' || !canHover()) return;
        if (btn.dataset.category !== activeCategory) {
          scheduleTrackSwitch(btn.dataset.category);
        }
      });
      btn.addEventListener('pointerleave', () => {
        clearTimeout(trackIntentTimer);
        trackIntentTimer = null;
      });
      btn.addEventListener('click', () => {
        clearTimeout(trackIntentTimer);
        selectCategory(btn.dataset.category);
      });
      btn.addEventListener('focus', () => {
        selectCategory(btn.dataset.category);
      });
    });
  }

  function selectCategory(cat) {
    activeCategory = cat;
    tracksCol.querySelectorAll('.mega-track-btn').forEach(b => {
      b.classList.toggle('is-active', b.dataset.category === cat);
    });
    renderCourses();
  }

  function renderCourses() {
    const trackCourses = courses.filter(c => (c.category || '').toLowerCase() === activeCategory.toLowerCase());
    const displayList = trackCourses.length > 0 ? trackCourses : courses.slice(0, 4);

    coursesCol.innerHTML = displayList.map((c, idx) => `
      <a href="/courses/${c.id}" class="mega-course-item ${idx === 0 ? 'is-selected' : ''}" data-course-id="${c.id}" data-link>
        <div class="mega-course-item-title">${escapeHTML(c.title)}</div>
        <div class="mega-course-item-meta">
          <span>${escapeHTML(c.duration || '8 Weeks')}</span>
          &bull;
          <span>${escapeHTML(c.level || 'Beginner')}</span>
        </div>
      </a>
    `).join('');

    coursesCol.querySelectorAll('.mega-course-item').forEach(item => {
      item.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'touch' || !canHover()) return;
        if (item.dataset.courseId === activeCourseId) {
          clearTimeout(courseIntentTimer);
          return;
        }
        scheduleCourseSwitch(item, item.dataset.courseId);
      });
      item.addEventListener('pointerleave', () => {
        clearTimeout(courseIntentTimer);
        courseIntentTimer = null;
      });
      item.addEventListener('focus', () => {
        activateCourseItem(item, item.dataset.courseId);
      });
    });

    if (displayList[0]) {
      activeCourseId = displayList[0].id;
      renderPreview(displayList[0]);
    }
  }

  function renderPreview(course) {
    const tools = (course.tools || ['Git', 'VS Code']).slice(0, 4);
    previewCol.innerHTML = `
      <div>
        <span class="mega-preview-badge">${escapeHTML(course.level || 'Intermediate')}</span>
        <h4 class="mega-preview-title">${escapeHTML(course.title)}</h4>
        <p class="mega-preview-desc">${escapeHTML(course.shortDesc || course.shortDescription || course.subtitle || '')}</p>
        <div class="mega-preview-chips">
          ${tools.map(t => `<span class="mega-preview-chip">${escapeHTML(t)}</span>`).join('')}
        </div>
      </div>
      <div>
        <div style="font-size: 0.75rem; color: var(--color-muted); margin-bottom: 8px;">
          <strong>Mode:</strong> ${escapeHTML(course.mode || 'Classroom / Hybrid')} &bull; <strong>Duration:</strong> ${escapeHTML(course.duration || 'Flexible')}
        </div>
        <a href="/courses/${course.id}" class="btn btn-primary btn-sm btn-pill" data-link>
          View Course Syllabus &rarr;
        </a>
      </div>
    `;
  }

  renderTracks();
  renderCourses();
}

function resolveTopNavLink(navMenu, cleanPath, hash = '') {
  if (!navMenu) return null;

  if (cleanPath === '/') {
    return navMenu.querySelector(':scope > .nav-item > a.nav-link[href="/"]');
  }
  if (cleanPath === '/courses' && hash === '#programs') {
    return document.getElementById('programsNavLink');
  }
  if (cleanPath === '/programs' || cleanPath.startsWith('/programs/')) {
    return document.getElementById('programsNavLink');
  }
  if (cleanPath === '/courses' || cleanPath.startsWith('/courses/')) {
    return document.getElementById('coursesNavLink');
  }
  if (cleanPath === '/services' || cleanPath.startsWith('/services/')) {
    return document.getElementById('servicesNavLink');
  }
  if (cleanPath === '/why-ist' || cleanPath.startsWith('/why-ist/')) {
    return navMenu.querySelector(':scope > .nav-item > a.nav-link[href="/why-ist"]');
  }
  if (cleanPath === '/about' || cleanPath.startsWith('/about/')) {
    return navMenu.querySelector(':scope > .nav-item > a.nav-link[href="/about"]');
  }
  if (cleanPath === '/contact' || cleanPath.startsWith('/contact/')) {
    return navMenu.querySelector(':scope > .nav-item > a.nav-link[href="/contact"]');
  }
  if (['/faq', '/verify-certificate', '/privacy-policy', '/terms'].includes(cleanPath)) {
    return document.getElementById('moreNavLink');
  }
  return null;
}

/**
 * Sliding Active Indicator Pill (Single-Element Guarantee)
 */
function initActivePill() {
  const pill = document.getElementById('navActivePill');
  const navMenu = document.getElementById('desktopNavMenu');
  const header = document.getElementById('floatingHeader');
  if (!pill || !navMenu) return;

  // Guarantee strictly one indicator element exists
  navMenu.querySelectorAll('.nav-active-pill').forEach((el, idx) => {
    if (idx > 0) el.remove();
  });

  const canHover = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const topLinks = Array.from(navMenu.querySelectorAll(':scope > .nav-item > .nav-link'));

  let activeRouteLink = null;
  let hoveredLink = null;
  let focusedLink = null;
  let isKeyboardInput = false;

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Tab' || e.key.startsWith('Arrow') || e.key === 'Enter' || e.key === ' ') {
      isKeyboardInput = true;
    }
  }, true);

  window.addEventListener('pointerdown', (e) => {
    isKeyboardInput = false;
    if (!navMenu.contains(e.target) && (hoveredLink !== null || focusedLink !== null)) {
      hoveredLink = null;
      focusedLink = null;
      syncPill(false);
    }
  }, true);

  function syncPill(immediate = false) {
    const hasInteraction = Boolean(hoveredLink || focusedLink);
    navMenu.classList.toggle('has-hover-or-focus', hasInteraction);

    const targetLink = hoveredLink || focusedLink || activeRouteLink;
    topLinks.forEach(link => {
      link.classList.toggle('is-pill-target', link === targetLink);
    });

    if (!targetLink || navMenu.offsetParent === null) {
      pill.classList.remove('is-active');
      return;
    }

    const menuRect = navMenu.getBoundingClientRect();
    const itemRect = targetLink.getBoundingClientRect();

    if (menuRect.width === 0 || itemRect.width === 0 || itemRect.height === 0) {
      pill.classList.remove('is-active');
      return;
    }

    const left = itemRect.left - menuRect.left;
    const top = itemRect.top - menuRect.top;
    const width = itemRect.width;
    const height = itemRect.height;

    const wasHidden = !pill.classList.contains('is-active');
    if (immediate || wasHidden) {
      pill.style.transition = 'none';
    }

    pill.style.width = `${width}px`;
    pill.style.height = `${height}px`;
    pill.style.transform = `translate3d(${left}px, ${top}px, 0)`;

    if (immediate || wasHidden) {
      void pill.offsetWidth;
      pill.style.transition = '';
    }

    pill.classList.add('is-active');
  }

  topLinks.forEach(link => {
    link.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'touch' || !canHover()) return;
      if (hoveredLink !== link) {
        hoveredLink = link;
        syncPill(false);
      }
    });
  });

  navMenu.querySelectorAll(':scope > .nav-item').forEach(item => {
    const parentLink = item.querySelector(':scope > .nav-link');
    if (!parentLink) return;

    item.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'touch' || !canHover()) return;
      if (hoveredLink !== parentLink) {
        hoveredLink = parentLink;
        syncPill(false);
      }
    });

    item.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'touch' || !canHover()) return;
      const related = e.relatedTarget;
      if (!related || !navMenu.contains(related)) {
        hoveredLink = null;
        syncPill(false);
      }
    });
  });

  navMenu.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'touch') return;
    if (hoveredLink !== null) {
      hoveredLink = null;
      syncPill(false);
    }
  });

  navMenu.addEventListener('focusin', (e) => {
    const navItem = e.target.closest('.nav-item');
    if (!navItem || !navMenu.contains(navItem)) return;
    const topLink = navItem.querySelector(':scope > .nav-link');
    if (!topLink) return;

    const isVisibleFocus = isKeyboardInput || (typeof e.target.matches === 'function' && e.target.matches(':focus-visible'));
    if (isVisibleFocus) {
      focusedLink = topLink;
      syncPill(false);
    }
  });

  navMenu.addEventListener('focusout', (e) => {
    const nextTarget = e.relatedTarget;
    if (!nextTarget || !navMenu.contains(nextTarget)) {
      if (focusedLink !== null) {
        focusedLink = null;
        syncPill(false);
      }
    }
  });

  window.addEventListener('blur', () => {
    if (hoveredLink !== null || focusedLink !== null) {
      hoveredLink = null;
      focusedLink = null;
      syncPill(false);
    }
  });

  window.addEventListener('resize', () => syncPill(true));

  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => {
      syncPill(true);
    });
    ro.observe(navMenu);
    topLinks.forEach(link => ro.observe(link));
  }

  if (document.fonts) {
    if (document.fonts.ready) {
      document.fonts.ready.then(() => syncPill(true));
    }
    if (typeof document.fonts.addEventListener === 'function') {
      document.fonts.addEventListener('loadingdone', () => syncPill(true));
    }
  }

  if (header) {
    header.addEventListener('transitionend', (e) => {
      if (e.propertyName === 'height' || e.propertyName === 'padding' || e.propertyName === 'transform') {
        syncPill(true);
      }
    });
  }

  // Update on route change
  window.updateActiveNavPill = function(currentPath) {
    const cleanPath = (currentPath || '/').split('?')[0].split('#')[0] || '/';
    const hash = window.location.hash || '';
    activeRouteLink = resolveTopNavLink(navMenu, cleanPath, hash);
    if (!navMenu.matches(':hover')) {
      hoveredLink = null;
    }
    if (!navMenu.contains(document.activeElement)) {
      focusedLink = null;
    }
    syncPill(false);
  };

  window.syncActiveNavPill = function(immediate = true) {
    syncPill(immediate);
  };
}

/**
 * Global Search Overlay (Ctrl+K and "/")
 */
function initSearchOverlay(contentData) {
  const overlay = document.getElementById('searchOverlay');
  const openBtn = document.getElementById('navSearchBtn');
  const closeBtn = document.getElementById('searchCloseBtn');
  const input = document.getElementById('globalSearchInput');
  const resultsBox = document.getElementById('searchResultsBox');
  const recentBox = document.getElementById('searchRecentBox');

  if (!overlay || !input || !resultsBox) return;

  let selectedIdx = -1;
  let currentItems = [];

  function openSearch() {
    overlay.classList.add('is-open');
    overlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    input.value = '';
    renderRecentSearches();
    setTimeout(() => input.focus(), 50);
  }

  function closeSearch() {
    overlay.classList.remove('is-open');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  if (openBtn) openBtn.addEventListener('click', openSearch);
  if (closeBtn) closeBtn.addEventListener('click', closeSearch);

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeSearch();
  });

  // Keyboard shortcut listener: Ctrl+K, Cmd+K, "/"
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (overlay.classList.contains('is-open')) closeSearch();
      else openSearch();
    } else if (e.key === '/' && !overlay.classList.contains('is-open')) {
      const activeTag = (document.activeElement || {}).tagName;
      if (activeTag !== 'INPUT' && activeTag !== 'TEXTAREA' && !document.activeElement.isContentEditable) {
        e.preventDefault();
        openSearch();
      }
    } else if (e.key === 'Escape' && overlay.classList.contains('is-open')) {
      closeSearch();
    }
  });

  function getRecentSearches() {
    try {
      return JSON.parse(sessionStorage.getItem('ist_recent_searches') || '[]');
    } catch {
      return [];
    }
  }

  function saveRecentSearch(q) {
    if (!q || !q.trim()) return;
    try {
      let list = getRecentSearches().filter(item => item.toLowerCase() !== q.toLowerCase());
      list.unshift(q.trim());
      sessionStorage.setItem('ist_recent_searches', JSON.stringify(list.slice(0, 5)));
    } catch {}
  }

  function renderRecentSearches() {
    const recent = getRecentSearches();
    if (!recent.length || !recentBox) {
      if (recentBox) recentBox.style.display = 'none';
      renderResults('');
      return;
    }
    recentBox.style.display = 'block';
    recentBox.innerHTML = `
      <div class="search-group-title">Recent Searches</div>
      <div class="search-recent-chips">
        ${recent.map(r => `<button type="button" class="search-recent-chip" data-query="${escapeHTML(r)}">${escapeHTML(r)}</button>`).join('')}
      </div>
    `;
    recentBox.querySelectorAll('.search-recent-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        input.value = btn.dataset.query;
        handleSearch();
      });
    });
    renderResults('');
  }

  function handleSearch() {
    const query = input.value.trim();
    if (recentBox) recentBox.style.display = query ? 'none' : 'block';
    renderResults(query);
  }

  input.addEventListener('input', handleSearch);

  function highlight(text, query) {
    if (!query) return escapeHTML(text);
    const escaped = escapeHTML(text);
    const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    return escaped.replace(regex, '<mark>$1</mark>');
  }

  function renderResults(query) {
    selectedIdx = -1;
    currentItems = [];

    if (!query) {
      resultsBox.innerHTML = `
        <div class="search-empty-state">
          <p>Type to search courses, services, programs, and FAQs...</p>
        </div>
      `;
      return;
    }

    const q = query.toLowerCase();
    const courses = (contentData.courses || []).filter(c => 
      c.title.toLowerCase().includes(q) || 
      (c.category && c.category.toLowerCase().includes(q)) ||
      (c.tools && c.tools.some(t => t.toLowerCase().includes(q)))
    );

    const services = (contentData.services || []).filter(s => 
      s.title.toLowerCase().includes(q) || 
      (s.shortDesc && s.shortDesc.toLowerCase().includes(q))
    );

    const programs = (contentData.programs || []).filter(p => 
      p.title.toLowerCase().includes(q)
    );

    const faqs = (contentData.faqs || contentData.contactFAQs || []).filter(f => 
      (f.q && f.q.toLowerCase().includes(q)) || (f.a && f.a.toLowerCase().includes(q))
    );

    const pages = [
      { title: 'About Inovate Institute of Technology', url: '/about' },
      { title: 'Verify Certificate', url: '/verify-certificate' },
      { title: 'Admissions & Campus Visit', url: '/contact' },
      { title: 'Frequently Asked Questions', url: '/faq' },
      { title: 'Why Choose IST Academy', url: '/why-ist' }
    ].filter(p => p.title.toLowerCase().includes(q));

    let html = '';

    if (courses.length > 0) {
      html += `<div class="search-group-title">Courses (${courses.length})</div>`;
      courses.forEach(c => {
        html += `
          <a href="/courses/${c.id}" class="search-item" data-url="/courses/${c.id}" data-link>
            <div>
              <span>${highlight(c.title, query)}</span>
            </div>
            <span class="search-item-badge">${escapeHTML(c.category || 'Course')}</span>
          </a>
        `;
        currentItems.push({ url: `/courses/${c.id}`, title: c.title });
      });
    }

    if (services.length > 0) {
      html += `<div class="search-group-title">Services &amp; Offerings (${services.length})</div>`;
      services.forEach(s => {
        html += `
          <a href="/services/${s.id}" class="search-item" data-url="/services/${s.id}" data-link>
            <div>
              <span>${highlight(s.title, query)}</span>
            </div>
            <span class="search-item-badge">Service</span>
          </a>
        `;
        currentItems.push({ url: `/services/${s.id}`, title: s.title });
      });
    }

    if (programs.length > 0) {
      html += `<div class="search-group-title">Career Programs (${programs.length})</div>`;
      programs.forEach(p => {
        html += `
          <a href="/programs/${p.id}" class="search-item" data-url="/programs/${p.id}" data-link>
            <div>
              <span>${highlight(p.title, query)}</span>
            </div>
            <span class="search-item-badge">Program</span>
          </a>
        `;
        currentItems.push({ url: `/programs/${p.id}`, title: p.title });
      });
    }

    if (faqs.length > 0) {
      html += `<div class="search-group-title">FAQs (${faqs.length})</div>`;
      faqs.slice(0, 4).forEach((f, idx) => {
        html += `
          <a href="/faq#faq-${idx}" class="search-item" data-url="/faq" data-link>
            <div>
              <span>${highlight(f.q, query)}</span>
            </div>
            <span class="search-item-badge">FAQ</span>
          </a>
        `;
        currentItems.push({ url: '/faq', title: f.q });
      });
    }

    if (pages.length > 0) {
      html += `<div class="search-group-title">Pages</div>`;
      pages.forEach(p => {
        html += `
          <a href="${p.url}" class="search-item" data-url="${p.url}" data-link>
            <div>
              <span>${highlight(p.title, query)}</span>
            </div>
            <span class="search-item-badge">Page</span>
          </a>
        `;
        currentItems.push({ url: p.url, title: p.title });
      });
    }

    if (!html) {
      resultsBox.innerHTML = `
        <div class="search-empty-state">
          <p>No results found for "<strong>${escapeHTML(query)}</strong>"</p>
          <p style="font-size: 0.75rem; margin-top: 6px;">Try searching for "Python", "Full Stack", "Internships", or "Certificate".</p>
        </div>
      `;
    } else {
      resultsBox.innerHTML = html;
      resultsBox.querySelectorAll('.search-item').forEach(item => {
        item.addEventListener('click', () => {
          saveRecentSearch(query);
          closeSearch();
        });
      });
    }
  }

  // Keyboard navigation inside search results
  input.addEventListener('keydown', (e) => {
    const items = resultsBox.querySelectorAll('.search-item');
    if (!items.length) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      selectedIdx = (selectedIdx + 1) % items.length;
      updateSelected(items);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      selectedIdx = (selectedIdx - 1 + items.length) % items.length;
      updateSelected(items);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (selectedIdx >= 0 && items[selectedIdx]) {
        saveRecentSearch(input.value);
        items[selectedIdx].click();
      }
    }
  });

  function updateSelected(items) {
    items.forEach((item, idx) => {
      item.classList.toggle('is-selected', idx === selectedIdx);
      if (idx === selectedIdx) item.scrollIntoView({ block: 'nearest' });
    });
  }
}

export function updateActiveNav(path) {
  if (window.closeAllNavDropdowns) {
    window.closeAllNavDropdowns();
  }
  const cleanPath = (path || '/').split('?')[0].split('#')[0] || '/';
  const hash = window.location.hash || '';

  const navMenu = document.getElementById('desktopNavMenu');
  if (navMenu) {
    const activeTop = resolveTopNavLink(navMenu, cleanPath, hash);
    navMenu.querySelectorAll(':scope > .nav-item > .nav-link').forEach(link => {
      const isAct = link === activeTop;
      link.classList.toggle('is-active', isAct);
      if (isAct && link.getAttribute('href') === cleanPath) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  document.querySelectorAll('.mobile-drawer-link[data-link], .drawer-sublink[data-link], .nav-dropdown-menu a[data-link], .mega-menu-wide a[data-link]').forEach(link => {
    const href = (link.getAttribute('href') || '').split('?')[0];
    const hrefPath = href.split('#')[0] || '/';
    const isMatch = href.includes('#')
      ? (cleanPath + hash) === href
      : (hrefPath === cleanPath || (hrefPath !== '/' && cleanPath.startsWith(hrefPath + '/')));
    link.classList.toggle('is-active', isMatch);
  });

  if (window.updateActiveNavPill) {
    window.updateActiveNavPill(cleanPath);
  }
}

function escapeHTML(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
