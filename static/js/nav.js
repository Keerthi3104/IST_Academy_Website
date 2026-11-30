/**
 * Inovate Institute of Technology - Navigation, Utility Strip, Mega-Menu & Search
 */

import { showToast } from './animations.js?v=10';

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

  // 2. Courses Mega-Menu (3-Column Layout)
  initMegaMenu(contentData);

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
    if (currentScrollY > 20) {
      header.classList.add('is-scrolled');
    } else {
      header.classList.remove('is-scrolled');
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
 * 3-Column Courses Mega-Menu Initializer
 */
function initMegaMenu(contentData) {
  const tracksCol = document.getElementById('megaTracksCol');
  const coursesCol = document.getElementById('megaCoursesCol');
  const previewCol = document.getElementById('megaPreviewCol');

  if (!tracksCol || !coursesCol || !previewCol || !contentData || !contentData.courses) return;

  const courses = contentData.courses;

  // Extract unique categories
  const categories = Array.from(new Set(courses.map(c => c.category || 'Engineering'))).filter(Boolean);
  let activeCategory = categories[0] || 'Full Stack';

  function renderTracks() {
    tracksCol.innerHTML = categories.map(cat => `
      <button type="button" class="mega-track-btn ${cat === activeCategory ? 'is-active' : ''}" data-category="${cat}">
        <span>${escapeHTML(cat)}</span>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"></polyline></svg>
      </button>
    `).join('');

    tracksCol.querySelectorAll('.mega-track-btn').forEach(btn => {
      btn.addEventListener('mouseenter', () => selectCategory(btn.dataset.category));
      btn.addEventListener('click', () => selectCategory(btn.dataset.category));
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
      item.addEventListener('mouseenter', () => {
        coursesCol.querySelectorAll('.mega-course-item').forEach(i => i.classList.remove('is-selected'));
        item.classList.add('is-selected');
        const course = courses.find(c => c.id === item.dataset.courseId);
        if (course) renderPreview(course);
      });
    });

    if (displayList[0]) {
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

/**
 * Sliding Active Indicator Pill
 */
function initActivePill() {
  const pill = document.getElementById('navActivePill');
  const navMenu = document.getElementById('desktopNavMenu');
  if (!pill || !navMenu) return;

  function movePillTo(element) {
    if (!element) {
      pill.classList.remove('is-active');
      return;
    }
    const menuRect = navMenu.getBoundingClientRect();
    const itemRect = element.getBoundingClientRect();

    const left = itemRect.left - menuRect.left;
    const width = itemRect.width;

    pill.style.transform = `translateY(-50%) translateX(${left}px)`;
    pill.style.width = `${width}px`;
    pill.classList.add('is-active');
  }

  // Update on route change
  window.updateActiveNavPill = function(currentPath) {
    const activeLink = navMenu.querySelector(`a[href="${currentPath}"]`);
    if (activeLink) {
      movePillTo(activeLink);
    } else if (currentPath.startsWith('/courses')) {
      movePillTo(document.getElementById('coursesNavLink'));
    } else if (currentPath.startsWith('/services')) {
      movePillTo(document.getElementById('servicesNavLink'));
    } else {
      pill.classList.remove('is-active');
    }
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
  document.querySelectorAll('[data-link]').forEach(link => {
    const href = link.getAttribute('href');
    if (href === path || (href !== '/' && path.startsWith(href))) {
      link.classList.add('is-active');
    } else {
      link.classList.remove('is-active');
    }
  });

  if (window.updateActiveNavPill) {
    window.updateActiveNavPill(path);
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
