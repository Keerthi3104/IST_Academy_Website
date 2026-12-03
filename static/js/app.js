/**
 * Inovate Institute of Technology - Main Application Entrypoint
 */

import { api } from './api.js?v=14';
import { Router } from './router.js?v=14';
import { initNav, updateActiveNav } from './nav.js?v=14';
import { initAnimations, initJourneySteps, initIntersectionReveals, showToast } from './animations.js?v=14';
import { initHeroCanvas } from './hero-canvas.js?v=14';
import { initHeroPathFinder } from './hero-pathfinder.js?v=14';
import { mountAdminWorkspace } from './admin/admin-app.js?v=14';
import {
  renderCoursesPageContent,
  renderCourseDetailPage,
  renderProgramCard,
  renderServiceCard,
  renderFiveStageSyllabusHTML,
  attachClickableCards,
  renderBreadcrumb,
  getTrackTheme,
  getToolBadgeHTML
} from './catalog-ui.js?v=14';
import { enhancePasswordField } from './password-ui.js?v=14';

function setClientHeadMeta(title, description) {
  if (title) {
    document.title = title;
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', title);
  }
  if (description) {
    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) descMeta.setAttribute('content', description);
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute('content', description);
  }
}

let appState = {
  content: null,
  version: 1
};

async function init() {
  const appContainer = document.getElementById('app');

  try {
    const response = await api.getContent();
    appState.content = response.data;
    appState.version = response.version;

    // Initialize floating navigation, animations, and Back-to-Top button
    initNav(appState.content);
    initAnimations();
    initBackToTop();

    // Define route handlers
    const routes = {
      '/': () => renderHome(appContainer),
      '/about': () => renderAbout(appContainer),
      '/courses': () => renderCourses(appContainer),
      '/courses/:slug': (params) => renderCourseDetail(appContainer, params.slug),
      '/services': () => renderServices(appContainer),
      '/services/:slug': (params) => renderServiceDetail(appContainer, params.slug),
      '/programs/:slug': (params) => renderProgramDetail(appContainer, params.slug),
      '/why-ist': () => renderWhyIST(appContainer),
      '/faq': () => renderFAQ(appContainer),
      '/contact': () => renderContact(appContainer),
      '/verify-certificate': () => renderVerifyCertificate(appContainer),
      '/privacy-policy': () => renderLegal(appContainer, 'privacy'),
      '/terms': () => renderLegal(appContainer, 'terms'),
      '/admin': () => handleAdminRoute(appContainer, 'dashboard'),
      '/admin/enquiries': () => handleAdminRoute(appContainer, 'enquiries'),
      '/admin/content': () => handleAdminRoute(appContainer, 'courses'),
      '/admin/courses': () => handleAdminRoute(appContainer, 'courses'),
      '/admin/services': () => handleAdminRoute(appContainer, 'services'),
      '/admin/programs': () => handleAdminRoute(appContainer, 'programs'),
      '/admin/faqs': () => handleAdminRoute(appContainer, 'faqs'),
      '/admin/testimonials': () => handleAdminRoute(appContainer, 'testimonials'),
      '/admin/team': () => handleAdminRoute(appContainer, 'team'),
      '/admin/media': () => handleAdminRoute(appContainer, 'media'),
      '/admin/users': () => handleAdminRoute(appContainer, 'users'),
      '/admin/settings': () => handleAdminRoute(appContainer, 'settings'),
      '/admin/activity': () => handleAdminRoute(appContainer, 'activity'),
      '/admin/password': () => handleAdminRoute(appContainer, 'password'),
      '/admin/help': () => handleAdminRoute(appContainer, 'help'),
      '*': () => render404(appContainer)
    };

    // Instantiate client-side router
    new Router(routes, (path) => {
      updateActiveNav(path);
    });

  } catch (err) {
    console.error('Initialization error:', err);
    if (appContainer) {
      appContainer.innerHTML = `
        <div class="container" style="padding: 80px 20px; text-align: center;">
          <div class="card" style="max-width: 500px; margin: 0 auto; padding: 40px;">
            <div class="eyebrow" style="color: #dc2626; border-color: #fca5a5; background: #fee2e2;">Connection Notice</div>
            <h2>Service Unavailable</h2>
            <p style="margin-top: 12px;">Unable to load curriculum content from server. Please verify your connection.</p>
            <button class="btn btn-primary" onclick="window.location.reload()" style="margin-top: 20px;">
              Retry Connection
            </button>
          </div>
        </div>
      `;
    }
  }
}

// ============================================================================
// VIEW RENDERERS
// ============================================================================

function getCourseSymbol(category) {
  const cat = (category || '').toLowerCase();
  if (cat.includes('full stack')) return '&lt;/&gt;';
  if (cat.includes('data') || cat.includes('ai')) return '{ }';
  if (cat.includes('cloud') || cat.includes('devops')) return '~/';
  if (cat.includes('cyber')) return '[ ]';
  if (cat.includes('ui') || cat.includes('ux')) return 'Aa';
  if (cat.includes('program')) return 'fx';
  return '&lt;/&gt;';
}

function renderHome(container) {
  const content = appState.content;
  const site = content.site || {};
  const homeData = content.home || {};
  const counters = content.counters || [];
  const courses = content.courses || [];
  const istProducts = content.istProducts || [];

  const marqueeTools = [
    'Python', 'React', 'Docker', 'PostgreSQL', 'FastAPI', 'Git', 'AWS', 
    'Kubernetes', 'Node.js', 'Linux', 'TypeScript', 'SQL', 'Figma', 
    'TensorFlow', 'REST APIs', 'Flutter', 'Express', 'MongoDB'
  ];

  const journeySteps = [
    { step: '01', title: 'Discover', desc: 'Select an engineering specialization track matched to your baseline goals.' },
    { step: '02', title: 'Enrol', desc: 'Choose a batch cadence and preferred delivery mode.' },
    { step: '03', title: 'Learn', desc: 'Join live engineering sessions and architecture walkthroughs.' },
    { step: '04', title: 'Build', desc: 'Deliver production briefs with code reviews and mentor feedback.' },
    { step: '05', title: 'Placement Enablement', desc: 'Graduate with verified capstones and technical interview readiness.' }
  ];

  const headingRaw = homeData.heading || 'Engineering Excellence. Built for Production.';
  const dotSplitIdx = headingRaw.indexOf('. ');
  const heroHeadingHTML = dotSplitIdx > -1
    ? `${escapeHTML(headingRaw.slice(0, dotSplitIdx + 1))} <span class="hero-headline-accent">${escapeHTML(headingRaw.slice(dotSplitIdx + 2))}</span>`
    : escapeHTML(headingRaw);
  const heroIntroText = homeData.intro || 'Partner with practising software engineers at Inovate Solution Technology. Structured, cohort-based engineering tracks and enterprise upskilling designed around real-world system architecture, CI/CD workflows, and measurable career outcomes.';

  setClientHeadMeta(`${site.name || 'Inovate Institute of Technology'} | ${headingRaw}`, heroIntroText);

  container.innerHTML = `
    <!-- Hero Section (Full Viewport svh) -->
    <section class="hero-section-wrap" aria-label="Hero Section">
      <!-- Background Engineering Grid Canvas -->
      <canvas id="heroCanvas" class="hero-canvas" aria-hidden="true"></canvas>

      <div class="container" style="display: flex; flex-direction: column; flex: 1;">
        <div class="hero-inner">
          <!-- Left: Headline, Subtitle with Rotating Word & CTAs -->
          <div class="hero-copy">
            <div class="hero-tagline-badge">
              Inovate Solution Technology &bull; Education Wing
            </div>

            <h1 class="hero-heading">
              ${heroHeadingHTML}
            </h1>

            <div class="hero-rotating-box">
              <span>Practical engineering courses in</span>
              <span id="heroRotatingWord" class="hero-rotating-word">Full Stack</span>
            </div>

            <p class="hero-intro">
              ${escapeHTML(heroIntroText)}
            </p>

            <div class="hero-actions">
              <a href="/courses" class="btn btn-primary btn-lg btn-pill btn-magnetic" data-link>
                Explore Courses &amp; Tracks &rarr;
              </a>
              <a href="/contact" class="btn btn-secondary btn-lg btn-pill btn-magnetic" data-link>
                Book Campus Visit
              </a>
            </div>
          </div>

          <!-- Right: Interactive Path Finder Card with 3D Tilt -->
          <div class="hero-interactive-wrap">
            <!-- 4 Floating Parallax Badges -->
            <div class="floating-badge badge-python" aria-hidden="true">
              <span class="floating-badge-icon"></span> Python
            </div>
            <div class="floating-badge badge-cloud" aria-hidden="true">
              <span class="floating-badge-icon"></span> Cloud
            </div>
            <div class="floating-badge badge-react" aria-hidden="true">
              <span class="floating-badge-icon"></span> React
            </div>
            <div class="floating-badge badge-sql" aria-hidden="true">
              <span class="floating-badge-icon"></span> SQL
            </div>

            <!-- Path Finder Card -->
            <div class="pathfinder-card" id="pathFinderCard">
              <div class="pathfinder-highlight" aria-hidden="true"></div>

              <div class="pathfinder-header">
                <span class="pathfinder-badge">Curriculum Studio</span>
                <span class="pathfinder-hint">Pick track &amp; level</span>
              </div>

              <div class="pathfinder-selectors">
                <div>
                  <span class="pathfinder-label">1. Choose Track</span>
                  <div class="pathfinder-chips">
                    <button type="button" class="pathfinder-chip is-active" data-filter-type="category" data-filter-val="Full Stack">Full Stack</button>
                    <button type="button" class="pathfinder-chip" data-filter-type="category" data-filter-val="Data & AI">Data &amp; AI</button>
                    <button type="button" class="pathfinder-chip" data-filter-type="category" data-filter-val="Cloud & DevOps">Cloud</button>
                    <button type="button" class="pathfinder-chip" data-filter-type="category" data-filter-val="Cybersecurity">Security</button>
                    <button type="button" class="pathfinder-chip" data-filter-type="category" data-filter-val="UI/UX">UI/UX</button>
                  </div>
                </div>

                <div>
                  <span class="pathfinder-label">2. Experience Level</span>
                  <div class="pathfinder-chips">
                    <button type="button" class="pathfinder-chip is-active" data-filter-type="level" data-filter-val="Beginner">Beginner</button>
                    <button type="button" class="pathfinder-chip" data-filter-type="level" data-filter-val="Intermediate">Intermediate</button>
                    <button type="button" class="pathfinder-chip" data-filter-type="level" data-filter-val="Advanced">Advanced</button>
                  </div>
                </div>
              </div>

              <!-- Matched Course Result -->
              <div class="pathfinder-result" id="pathFinderResult">
                <div class="pathfinder-result-inner">
                  <div class="pathfinder-meta">
                    <span class="pathfinder-level-tag">Beginner</span>
                    <span class="pathfinder-duration">16 weeks</span>
                  </div>
                  <h4 class="pathfinder-course-title">Full Stack Web Development</h4>
                  <div class="pathfinder-tools">
                    <span class="pathfinder-tool-pill">React</span>
                    <span class="pathfinder-tool-pill">Node.js</span>
                    <span class="pathfinder-tool-pill">Git</span>
                    <span class="pathfinder-tool-pill">REST</span>
                  </div>
                  <div class="pathfinder-cta-row">
                    <a href="/courses/fullstack-web" class="btn btn-primary btn-sm btn-pill pathfinder-explore-btn" data-link>
                      Explore Syllabus &rarr;
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Scroll Indicator -->
        <a href="#statsRibbon" class="hero-scroll-indicator" aria-label="Scroll down to explore curriculum">
          <span>Scroll to explore</span>
          <svg class="hero-scroll-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
        </a>
      </div>
    </section>

    <!-- Infinite Marquee Strip: Tools & Technologies from content.json -->
    <section class="marquee-section" aria-label="Technology Stack Ticker">
      <div class="marquee-track">
        <div class="marquee-group">
          ${marqueeTools.map(tool => `
            <span class="marquee-item"><span class="marquee-dot"></span> ${escapeHTML(tool)}</span>
          `).join('')}
        </div>
        <div class="marquee-group" aria-hidden="true">
          ${marqueeTools.map(tool => `
            <span class="marquee-item"><span class="marquee-dot"></span> ${escapeHTML(tool)}</span>
          `).join('')}
        </div>
      </div>
    </section>

    <!-- Stats Ribbon: Strictly 4 Columns on Desktop, 2x2 on Tablet & Mobile -->
    <section class="stats-ribbon-section" id="statsRibbon" aria-label="Key Academy Metrics">
      <div class="container">
        <div class="stats-grid-strict">
          ${counters.map(item => `
            <div class="stat-item-card">
              <div class="stat-num-val">
                <span data-counter-target="${parseInt(item.value, 10) || 0}">0</span>${escapeHTML(item.suffix || '')}
              </div>
              <div class="stat-label-text">
                ${escapeHTML(item.label)}
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    </section>

    <!-- Self-drawing Section Divider -->
    <div class="section-divider-draw" data-reveal></div>

    <!-- Connected Interactive Journey Section -->
    <section style="padding: 72px 0; background: #ffffff;" aria-label="Learning Journey">
      <div class="container">
        <div style="max-width: 640px; margin-bottom: 32px;" data-reveal>
          <div class="eyebrow">The Learning Model</div>
          <h2>From Foundation to Technical Readiness</h2>
          <p style="margin-top: 8px;">A structured 5-stage progression designed around practical implementation and software engineering discipline.</p>
        </div>

        <div class="journey-timeline-wrap" data-reveal>
          <!-- Track & Fill Line -->
          <div class="journey-track-line">
            <div class="journey-progress-fill" id="journeyProgressFill"></div>
          </div>

          <!-- 5 Steps Grid -->
          <div class="journey-steps-grid">
            ${journeySteps.map((step, idx) => `
              <div class="journey-step-card ${idx === 0 ? 'is-active' : ''}">
                <div class="journey-step-badge">${step.step}</div>
                <div class="journey-step-title">${escapeHTML(step.title)}</div>
                <div class="journey-step-desc">${escapeHTML(step.desc)}</div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    </section>

    <!-- Self-drawing Section Divider -->
    <div class="section-divider-draw" data-reveal></div>

    <!-- Flagship Courses Preview with Animated Symbol Tiles -->
    <section class="section-dot-grid" style="padding: 72px 0;" aria-label="Technical Curriculum Preview">
      <div class="container">
        <div style="display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 40px; flex-wrap: wrap; gap: 16px;" data-reveal>
          <div>
            <div class="eyebrow">Practical Curriculum</div>
            <h2>Modular Technology Courses</h2>
            <p style="max-width: 600px; margin-top: 8px;">Explore engineering subjects with hands-on exercises, code reviews, and structured modules.</p>
          </div>
          <a href="/courses" class="btn btn-secondary btn-pill" data-link>View All ${courses.length} Courses &rarr;</a>
        </div>

        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(min(320px, 100%), 1fr)); gap: 24px;">
          ${courses.slice(0, 6).map((course, idx) => `
            <div class="course-card-motion" data-reveal data-delay="${((idx % 3) + 1) * 100}">
              <div>
                <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px;">
                  <div class="course-symbol-tile" aria-hidden="true">${getCourseSymbol(course.category)}</div>
                  <span class="tag">${escapeHTML(course.level || 'Intermediate')}</span>
                </div>
                <div style="font-size: 0.8125rem; font-weight: 600; color: var(--color-muted); margin-bottom: 6px;">${escapeHTML(course.duration || '8 Weeks')}</div>
                <h3 style="font-size: 1.25rem; margin-bottom: 8px;">${escapeHTML(course.title)}</h3>
                <p style="font-size: 0.9375rem; color: var(--color-muted); line-height: 1.5; margin-bottom: 16px;">
                  ${escapeHTML(course.shortDescription || course.subtitle || course.shortDesc || '')}
                </p>
                <div style="display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 24px;">
                  ${(course.tools || []).slice(0, 4).map(t => `<span class="tag" style="background: #f1f5f9; color: #475569; border-color: #cbd5e1; font-size: 11px;">${escapeHTML(t)}</span>`).join('')}
                </div>
              </div>
              <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid var(--color-line); padding-top: 16px;">
                <span style="font-size: 0.8125rem; font-weight: 600; color: var(--primary);">${escapeHTML(course.mode || 'Classroom / Hybrid')}</span>
                <a href="/courses/${course.id}" class="link-draw" style="font-size: 0.875rem; font-weight: 600; color: var(--primary);" data-link>
                  View Syllabus &rarr;
                </a>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    </section>

    <!-- Self-drawing Section Divider -->
    <div class="section-divider-draw" data-reveal></div>

    <!-- Software Built by IST -->
    <section class="section-blueprint-lines" style="padding: 72px 0;" aria-label="Company Products Context">
      <div class="container">
        <div style="max-width: 700px; margin-bottom: 40px;" data-reveal>
          <div class="eyebrow">Production Context</div>
          <h2>Software Built by IST</h2>
          <p style="margin-top: 8px;">Learn in an environment where real software products are designed, built, and maintained by our parent company.</p>
        </div>

        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(min(320px, 100%), 1fr)); gap: 24px;">
          ${istProducts.map((prod, idx) => `
            <div class="card" style="background: var(--color-white);" data-reveal data-delay="${((idx % 3) + 1) * 100}">
              <h3 style="font-size: 1.125rem; margin-bottom: 8px; color: var(--primary);">${escapeHTML(prod.name)}</h3>
              <p style="font-size: 0.875rem; font-weight: 600; color: var(--color-ink); margin-bottom: 6px;">${escapeHTML(prod.tagline)}</p>
              <p style="font-size: 0.8125rem; color: var(--color-muted); line-height: 1.5; margin-bottom: 16px;">${escapeHTML(prod.description)}</p>
              <a href="${prod.url}" target="_blank" rel="noopener noreferrer" class="link-draw" style="font-size: 0.8125rem; font-weight: 600; color: var(--primary);">
                Learn More &rarr;
              </a>
            </div>
          `).join('')}
        </div>
      </div>
    </section>

    <!-- Contact & Admissions CTA -->
    <section style="padding: 72px 0; background: var(--color-paper);" aria-label="Admissions Banner">
      <div class="container">
        <div class="card" style="background: linear-gradient(135deg, var(--primary-soft-2) 0%, #ffffff 100%); border: 1px solid var(--primary-border); padding: 48px 36px; text-align: center; max-width: 840px; margin: 0 auto;" data-reveal>
          <div class="eyebrow">Admissions &amp; Enquiries</div>
          <h2 style="margin: 12px 0 16px;">Have questions about our training or campus?</h2>
          <p style="max-width: 580px; margin: 0 auto 28px; font-size: 1.0625rem;">
            Visit us in person at K.Pudur, Madurai, or reach out to our admissions advisors for guidance on course selections and schedules.
          </p>
          <div style="display: flex; gap: 14px; justify-content: center; flex-wrap: wrap;">
            <a href="/contact" class="btn btn-primary btn-lg btn-pill btn-magnetic" data-link>
              Send Admissions Enquiry
            </a>
            <a href="tel:+917708697677" class="btn btn-secondary btn-lg btn-pill btn-magnetic">
              Call +91 77086 97677
            </a>
          </div>
        </div>
      </div>
    </section>
  `;

  // Initialize Interactive Hero & Motion Modules
  initHeroCanvas();
  initHeroPathFinder(courses);
  initJourneySteps();
  initIntersectionReveals();
}

function initBackToTop() {
  const btn = document.getElementById('backToTopBtn');
  if (!btn) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const toggleBtn = () => {
    btn.classList.toggle('is-visible', window.scrollY > 450);
  };
  window.addEventListener('scroll', toggleBtn, { passive: true });
  btn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  });
  toggleBtn();
}

function renderAbout(container) {
  const site = appState.content.site || {};
  const copy = appState.content.pageCopy || {};
  const values = appState.content.values || [];
  const facilities = appState.content.facilities || [];
  const team = appState.content.teamMembers || [];
  const timeline = appState.content.timeline || [];
  const story = appState.content.story || [];
  const aboutTitle = copy.aboutTitle || 'About Inovate Institute of Technology';

  setClientHeadMeta(`${aboutTitle} | ${site.name || 'Inovate Institute of Technology'}`, site.subtagline || '');

  container.innerHTML = `
    <section class="page-top-section">
      <div class="container">
        ${renderBreadcrumb([{ label: 'Home', href: '/' }, { label: 'About' }])}
        <div class="eyebrow">${escapeHTML(site.name || 'Inovate Institute of Technology')}</div>
        <h1 style="margin: 12px 0 20px;">${escapeHTML(aboutTitle)}</h1>
        <p style="font-size: 1.0625rem; max-width: 780px; line-height: 1.7; color: var(--color-muted); margin-bottom: 36px;">
          ${escapeHTML(site.subtagline || 'Developing industry-ready software engineers through live product architecture, code reviews, and structured technical mentorship.')}
        </p>

        ${story.length ? `
          <div class="card" style="padding: 28px; margin-bottom: 40px; background: var(--color-paper);">
            <h2 style="font-size: 1.25rem; margin-bottom: 12px;">Our Story</h2>
            <div style="display: flex; flex-direction: column; gap: 12px; color: var(--color-muted); line-height: 1.65;">
              ${story.map(p => `<p style="margin: 0;">${escapeHTML(p)}</p>`).join('')}
            </div>
          </div>
        ` : ''}

        <h2 style="margin-bottom: 20px;">Core Engineering Values</h2>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr)); gap: 20px; margin-bottom: 52px;">
          ${values.map(v => `
            <div class="card" style="padding: 24px;">
              <h3 style="font-size: 1.125rem; color: var(--primary); margin-bottom: 8px;">${escapeHTML(v.title || v.name || '')}</h3>
              <p style="font-size: 0.9375rem; line-height: 1.6; color: var(--color-muted); margin: 0;">${escapeHTML(v.desc || v.description || v.text || '')}</p>
            </div>
          `).join('')}
        </div>

        ${timeline.length ? `
          <h2 style="margin-bottom: 20px;">Milestones</h2>
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr)); gap: 16px; margin-bottom: 52px;">
            ${timeline.map(t => `
              <div class="card" style="padding: 20px; border-top: 3px solid var(--primary);">
                <div style="font-size: 0.8125rem; font-weight: 700; color: var(--primary); margin-bottom: 4px;">${escapeHTML(t.year || '')}</div>
                <h3 style="font-size: 1.0625rem; margin: 0 0 6px;">${escapeHTML(t.event || '')}</h3>
                <p style="font-size: 0.875rem; color: var(--color-muted); margin: 0; line-height: 1.5;">${escapeHTML(t.detail || '')}</p>
              </div>
            `).join('')}
          </div>
        ` : ''}

        ${team.length ? `
          <h2 style="margin-bottom: 20px;">Mentors &amp; Engineering Team</h2>
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr)); gap: 20px; margin-bottom: 52px;">
            ${team.map(m => `
              <div class="card" style="padding: 22px;">
                <div style="font-size: 0.75rem; font-weight: 700; text-transform: uppercase; color: var(--primary); margin-bottom: 4px;">${escapeHTML(m.role || '')}</div>
                <h3 style="font-size: 1.0625rem; margin: 0 0 8px;">${escapeHTML(m.name || '')}</h3>
                <p style="font-size: 0.875rem; color: var(--color-muted); margin: 0; line-height: 1.55;">${escapeHTML(m.bio || '')}</p>
              </div>
            `).join('')}
          </div>
        ` : ''}

        <h2 style="margin-bottom: 20px;">Campus Facilities</h2>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr)); gap: 20px;">
          ${facilities.map(f => `
            <div class="card" style="background: var(--color-paper); padding: 22px;">
              <h3 style="font-size: 1.125rem; margin-bottom: 6px;">${escapeHTML(f.title || f.name || '')}</h3>
              <p style="font-size: 0.9375rem; color: var(--color-muted); margin: 0; line-height: 1.55;">${escapeHTML(f.desc || f.description || f.text || '')}</p>
            </div>
          `).join('')}
        </div>
      </div>
    </section>
  `;
}

function renderCourses(container) {
  const copy = appState.content.pageCopy || {};
  const site = appState.content.site || {};
  setClientHeadMeta(
    `${copy.coursesTitle || 'Technical Curriculum & Specializations'} | ${site.name || 'Inovate Institute of Technology'}`,
    copy.coursesIntro || ''
  );
  renderCoursesPageContent(container, appState, initIntersectionReveals);
}

function renderCourseDetail(container, slug) {
  const rendered = renderCourseDetailPage(container, appState, slug, initIntersectionReveals);
  if (!rendered) {
    render404(container);
    return;
  }
  const crs = (appState.content.courses || []).find(c => c.id === slug);
  const site = appState.content.site || {};
  if (crs) setClientHeadMeta(`${crs.title} | ${site.name || 'Inovate Institute of Technology'}`, crs.shortDesc || '');
}

function renderProgramDetail(container, slug) {
  const program = (appState.content.programs || []).find(p => p.id === slug && p.published !== false);
  if (!program) {
    render404(container);
    return;
  }

  const theme = getTrackTheme({ category: program.label || program.title, id: program.id, title: program.title });
  const roadmap = program.roadmap || [];
  const waText = encodeURIComponent(`Hello IST Admissions, I am interested in the ${program.title} (${program.duration}).`);

  container.innerHTML = `
    <section class="page-top-section">
      <div class="container">
        ${renderBreadcrumb([
          { label: 'Home', href: '/' },
          { label: 'Programs', href: '/courses#programs' },
          { label: program.title }
        ])}
        <a href="/courses#programs" class="btn btn-ghost btn-sm" style="margin-bottom: 16px;" data-link>&larr; Back to all programs</a>

        <div class="detail-hero-banner ${theme.pattern}" style="background-color: ${theme.softBg}; border-color: ${theme.borderTint}; --track-dot: ${theme.dotColor};">
          <div class="detail-banner-grid">
            <div>
              <span class="rich-card-track-pill" style="--track-accent: ${theme.accent}; --track-border: ${theme.borderTint};">Career Roadmap</span>
              <h1 style="margin: 14px 0 12px;">${escapeHTML(program.title)}</h1>
              <p style="font-size: 1.0625rem; color: var(--color-ink); opacity: 0.85; line-height: 1.65; max-width: 720px; margin: 0;">
                ${escapeHTML(program.description || program.subtitle || '')}
              </p>
            </div>
            <div class="detail-banner-art">${theme.svg}</div>
          </div>

          <div class="detail-facts-bar">
            <div class="detail-fact-cell"><div class="detail-fact-label">Duration</div><div class="detail-fact-value">${escapeHTML(program.duration || 'Multi-Month')}</div></div>
            <div class="detail-fact-cell"><div class="detail-fact-label">Milestones</div><div class="detail-fact-value">${roadmap.length} Months</div></div>
            <div class="detail-fact-cell"><div class="detail-fact-label">Schedule Modes</div><div class="detail-fact-value">${escapeHTML((program.modes || ['Full-time', 'Weekend']).join(' / '))}</div></div>
            <div class="detail-fact-cell"><div class="detail-fact-label">Best Suited For</div><div class="detail-fact-value">${escapeHTML((program.target || ['Learners']).slice(0, 2).join(', '))}</div></div>
          </div>
        </div>

        <div class="detail-two-col">
          <div style="display: flex; flex-direction: column; gap: 20px;">
            <h2 style="margin: 0 0 4px;">Month-by-Month Career Roadmap</h2>
            ${roadmap.map(m => `
              <div class="card" style="padding: 24px;">
                <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 12px;">
                  <span style="font-size: 0.75rem; font-weight: 700; color: var(--primary); background: var(--primary-soft); padding: 4px 10px; border-radius: 999px;">MONTH ${escapeHTML(String(m.month || ''))}</span>
                  <h3 style="margin: 0; font-size: 1.125rem; flex: 1;">${escapeHTML(m.label || '')}</h3>
                </div>
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 14px; font-size: 0.9375rem;">
                  <div>
                    <strong style="display: block; margin-bottom: 6px;">Skills Covered</strong>
                    <ul style="margin: 0; padding-left: 18px; color: var(--color-muted);">${(m.skills || []).map(s => `<li>${escapeHTML(s)}</li>`).join('')}</ul>
                  </div>
                  <div>
                    <strong style="display: block; margin-bottom: 6px;">Monthly Projects</strong>
                    <ul style="margin: 0; padding-left: 18px; color: var(--color-muted);">${(m.projects || []).map(p => `<li>${escapeHTML(p)}</li>`).join('')}</ul>
                  </div>
                </div>
                ${(m.tools || []).length ? `<div class="tool-logo-strip" style="margin-top: 14px;">${m.tools.map(t => getToolBadgeHTML(t)).join('')}</div>` : ''}
              </div>
            `).join('')}
          </div>

          <aside class="detail-sticky-aside">
            <div class="card" style="padding: 24px; border-color: var(--primary-border);">
              <h3 style="margin: 0 0 10px;">Roadmap Admissions</h3>
              <p style="font-size: 0.9375rem; color: var(--color-muted); line-height: 1.6; margin-bottom: 18px;">
                ${escapeHTML(program.fee || 'Contact admissions for current batch schedules and counseling.')}
              </p>
              <div style="display: flex; flex-direction: column; gap: 10px;">
                <a href="/contact?program=${encodeURIComponent(program.id)}" class="btn btn-primary btn-pill" style="justify-content: center;" data-link>Enquire for this Roadmap &rarr;</a>
                <a href="https://wa.me/917708697677?text=${waText}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-pill" style="justify-content: center;">Ask via WhatsApp</a>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  `;
}

function renderContact(container) {
  const site = appState.content.site || {};
  const copy = appState.content.pageCopy || {};
  const contactFaqs = (appState.content.contactFAQs || []).filter(f => f.published !== false);
  const courses = (appState.content.courses || []).filter(c => c.published !== false);
  const programs = (appState.content.programs || []).filter(p => p.published !== false);
  const services = (appState.content.services || []).filter(s => s.published !== false);
  const hoursDisplay = site.hours || 'Monday to Saturday, 09:00 to 18:00 IST';
  const contactTitle = copy.contactTitle || 'Admissions & Institutional Partnerships';
  const contactIntro = copy.contactIntro || 'Connect with our program advisors for cohort schedules, corporate training, or academic MoU inquiries.';

  setClientHeadMeta(`${contactTitle} | ${site.name || 'Inovate Institute of Technology'}`, contactIntro);

  const params = new URLSearchParams(window.location.search);
  const qCourse = params.get('course') || '';
  const qProgram = params.get('program') || '';
  const qService = params.get('service') || '';

  let preselectedInterest = 'Advisory Consultation / Track Selection';
  if (qCourse) {
    const found = courses.find(c => c.id === qCourse);
    if (found) preselectedInterest = `Course: ${found.title}`;
  } else if (qProgram) {
    const found = programs.find(p => p.id === qProgram);
    if (found) preselectedInterest = `Track: ${found.title}`;
  } else if (qService) {
    const found = services.find(s => s.id === qService);
    if (found) preselectedInterest = `Offering: ${found.title}`;
  }

  const interestOptions = [
    'Advisory Consultation / Track Selection',
    ...services.map(s => `Offering: ${s.title}`),
    ...courses.map(c => `Course: ${c.title}`),
    ...programs.map(p => `Track: ${p.title}`)
  ];

  const inquiryTiles = [
    { label: 'Course Admissions', intent: 'Course enrollment', interest: 'Advisory Consultation / Track Selection' },
    ...services.filter(s => ['college-collaboration', 'internships', 'workshops', 'subject-takeover', 'student-projects', 'placement-preparation'].includes(s.id)).map(s => ({
      label: s.title,
      intent: s.id === 'college-collaboration' || s.id === 'subject-takeover' ? 'Academic MoUs & Institutional Partnerships' : 'Industry-Integrated Internship / Capstone',
      interest: `Offering: ${s.title}`
    }))
  ];

  container.innerHTML = `
    <section class="page-top-section">
      <div class="container">
        ${renderBreadcrumb([{ label: 'Home', href: '/' }, { label: contactTitle }])}
        <div class="eyebrow">Admissions &amp; Advisory</div>
        <h1 style="margin: 12px 0 14px;">${escapeHTML(contactTitle)}</h1>
        <p style="font-size: 1.0625rem; color: var(--color-muted); line-height: 1.7; max-width: 740px; margin-bottom: 24px;">
          ${escapeHTML(contactIntro)}
        </p>

        <!-- Quick Inquiry-Type Tiles -->
        <div style="display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 28px;" role="group" aria-label="Quick Enquiry Types">
          ${inquiryTiles.map(tile => `
            <button type="button" class="catalog-chip contact-intent-tile ${preselectedInterest === tile.interest ? 'is-active' : ''}" data-tile-intent="${escapeHTML(tile.intent)}" data-tile-interest="${escapeHTML(tile.interest)}">
              ${escapeHTML(tile.label)}
            </button>
          `).join('')}
        </div>

        <div class="detail-two-col">
          <!-- Enquiry Form -->
          <div class="card" style="padding: 32px;">
            <h2 style="font-size: 1.375rem; margin: 0 0 8px;">Send an Enquiry</h2>
            <p style="font-size: 0.9375rem; color: var(--color-muted); margin-bottom: 24px;">All individual and institutional inquiries are acknowledged within one business day (${escapeHTML(hoursDisplay)}).</p>

            <div id="enquirySuccessBox" style="display: none; padding: 24px; border-radius: 12px; background: #ecfdf5; border: 1px solid #a7f3d0; margin-bottom: 20px;">
              <h3 style="color: #065f46; margin: 0 0 8px;">Enquiry Received</h3>
              <p style="color: #047857; margin: 0 0 10px;">Your admissions reference number is: <strong id="enquiryRefCode" style="font-family: monospace; font-size: 1.125rem;"></strong></p>
              <p style="color: #065f46; font-size: 0.875rem; margin: 0;">Our advisor team will reach out during your preferred callback window.</p>
            </div>

            <form id="admissionsEnquiryForm" style="display: grid; gap: 18px;">
              <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr)); gap: 16px;">
                <div>
                  <label class="form-label" for="enqName" style="display: block; font-weight: 600; margin-bottom: 6px;">Full Name <span style="color: #dc2626;">*</span></label>
                  <input type="text" id="enqName" class="form-input" required placeholder="e.g. Karthik Raja" style="width: 100%;">
                </div>
                <div>
                  <label class="form-label" for="enqPhone" style="display: block; font-weight: 600; margin-bottom: 6px;">Phone / WhatsApp <span style="color: #dc2626;">*</span></label>
                  <input type="tel" id="enqPhone" class="form-input" required placeholder="+91 98421 00000" style="width: 100%;">
                </div>
              </div>

              <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr)); gap: 16px;">
                <div>
                  <label class="form-label" for="enqEmail" style="display: block; font-weight: 600; margin-bottom: 6px;">Email Address <span style="color: #dc2626;">*</span></label>
                  <input type="email" id="enqEmail" class="form-input" required placeholder="name@example.com" style="width: 100%;">
                </div>
                <div>
                  <label class="form-label" for="enqInterest" style="display: block; font-weight: 600; margin-bottom: 6px;">Course / Offering Interest</label>
                  <select id="enqInterest" class="form-input" style="width: 100%;">
                    ${interestOptions.map(opt => `<option value="${escapeHTML(opt)}" ${opt === preselectedInterest ? 'selected' : ''}>${escapeHTML(opt)}</option>`).join('')}
                  </select>
                </div>
              </div>

              <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(170px, 100%), 1fr)); gap: 14px;">
                <div>
                  <label class="form-label" for="enqIntent" style="display: block; font-weight: 600; margin-bottom: 6px;">Goal / Inquiry Type</label>
                  <select id="enqIntent" class="form-input" style="width: 100%;">
                    <option value="Course enrollment">Course enrollment</option>
                    <option value="Enterprise / Corporate Upskilling">Enterprise / Corporate Upskilling</option>
                    <option value="Industry-Integrated Internship / Capstone">Industry-Integrated Internship / Capstone</option>
                    <option value="Academic MoUs & Institutional Partnerships">Academic MoUs &amp; Institutional Partnerships</option>
                    <option value="Campus visit">Campus visit</option>
                  </select>
                </div>
                <div>
                  <label class="form-label" for="enqMode" style="display: block; font-weight: 600; margin-bottom: 6px;">Preferred Mode</label>
                  <select id="enqMode" class="form-input" style="width: 100%;">
                    <option value="Hybrid">Hybrid</option>
                    <option value="Offline">Classroom (Madurai)</option>
                    <option value="Online">Live Online</option>
                  </select>
                </div>
                <div>
                  <label class="form-label" for="enqBatch" style="display: block; font-weight: 600; margin-bottom: 6px;">Batch Preference</label>
                  <select id="enqBatch" class="form-input" style="width: 100%;">
                    <option value="Weekday">Weekday</option>
                    <option value="Weekend">Weekend</option>
                    <option value="Flexible">Flexible</option>
                  </select>
                </div>
                <div>
                  <label class="form-label" for="enqCallback" style="display: block; font-weight: 600; margin-bottom: 6px;">Callback Time</label>
                  <select id="enqCallback" class="form-input" style="width: 100%;">
                    <option value="Morning (9 AM - 12 PM)">Morning (9 AM - 12 PM)</option>
                    <option value="Afternoon (12 PM - 3 PM)">Afternoon (12 PM - 3 PM)</option>
                    <option value="Evening (3 PM - 6 PM)">Evening (3 PM - 6 PM)</option>
                  </select>
                </div>
              </div>

              <div>
                <label class="form-label" for="enqNotes" style="display: block; font-weight: 600; margin-bottom: 6px;">Questions or Notes</label>
                <textarea id="enqNotes" class="form-input" rows="3" placeholder="Tell us your background or questions about the syllabus..." style="width: 100%;"></textarea>
              </div>

              <label style="display: flex; align-items: flex-start; gap: 10px; font-size: 0.9375rem; color: var(--color-muted); cursor: pointer;">
                <input type="checkbox" id="enqConsent" required style="margin-top: 4px; width: 18px; height: 18px;">
                <span>I consent to Inovate Institute of Technology contacting me regarding courses and admissions information.</span>
              </label>

              <div id="enqErrorMsg" style="display: none; color: #dc2626; font-size: 0.9375rem; font-weight: 600;"></div>

              <button type="submit" id="enqSubmitBtn" class="btn btn-primary btn-pill btn-lg" style="justify-self: start;">
                Submit Admissions Enquiry &rarr;
              </button>
            </form>
          </div>

          <!-- Campus Details Sidebar -->
          <aside class="detail-sticky-aside">
            <div class="card" style="padding: 24px;">
              <h3 style="font-size: 1.125rem; margin: 0 0 12px;">Campus Visit &amp; Address</h3>
              <div class="live-status-badge" id="contactLiveBadge" title="Working hours in India (IST)" style="margin-bottom: 14px;">
                <span class="status-dot"></span>
                <span>Checking hours...</span>
              </div>
              <p style="margin-bottom: 10px; line-height: 1.5;"><strong>Location:</strong> ${escapeHTML(site.address || 'MK Complex, 2nd Floor, K.Pudur, Madurai, Tamil Nadu 625007, India')}</p>
              <p style="margin-bottom: 10px;"><strong>Hours:</strong> ${escapeHTML(hoursDisplay)}</p>
              <p style="margin-bottom: 10px;"><strong>Direct Calling:</strong> <a href="tel:+917708697677">+91 77086 97677</a></p>
              <p style="margin-bottom: 16px;"><strong>Email:</strong> <a href="mailto:ist@inovatesolutiontechnology.in">ist@inovatesolutiontechnology.in</a></p>
              <div style="display: flex; flex-direction: column; gap: 10px;">
                <a href="https://wa.me/917708697677" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-pill" style="justify-content: center;">WhatsApp Admissions</a>
                ${site.mapUrl ? `<a href="${escapeHTML(site.mapUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-ghost" style="justify-content: center; border: 1px solid var(--color-line);">Open Campus Map &rarr;</a>` : ''}
              </div>
            </div>
          </aside>
        </div>

        ${contactFaqs.length ? `
          <div style="margin-top: 48px;">
            <h2 style="font-size: 1.5rem; margin: 0 0 18px;">Admissions &amp; Partnership FAQs</h2>
            <div style="display: flex; flex-direction: column; gap: 10px;">
              ${contactFaqs.map((f, idx) => `
                <div class="accordion-item ${idx === 0 ? 'is-open' : ''}">
                  <button type="button" class="accordion-trigger" aria-expanded="${idx === 0 ? 'true' : 'false'}">
                    <span>${escapeHTML(f.q)}</span>
                    <svg class="accordion-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>
                  </button>
                  <div class="accordion-body">
                    <p style="margin: 14px 0 0; font-size: 0.9375rem; color: var(--color-muted); line-height: 1.65;">${escapeHTML(f.a)}</p>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}
      </div>
    </section>
  `;

  if (window.refreshLiveStatusBadges) {
    window.refreshLiveStatusBadges();
  }

  container.querySelectorAll('.contact-intent-tile').forEach(btn => {
    btn.addEventListener('click', () => {
      container.querySelectorAll('.contact-intent-tile').forEach(b => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      const intSel = document.getElementById('enqInterest');
      const goalSel = document.getElementById('enqIntent');
      if (intSel && btn.dataset.tileInterest) intSel.value = btn.dataset.tileInterest;
      if (goalSel && btn.dataset.tileIntent) goalSel.value = btn.dataset.tileIntent;
    });
  });

  container.querySelectorAll('.accordion-trigger').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.accordion-item');
      const isOpen = item.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', String(isOpen));
    });
  });

  const form = document.getElementById('admissionsEnquiryForm');
  if (form) {
    // Generate 32-hex-char idempotent request ID per form render
    const requestId = Array.from(crypto.getRandomValues(new Uint8Array(16)))
      .map(b => b.toString(16).padStart(2, '0')).join('');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = document.getElementById('enqErrorMsg');
      const btn = document.getElementById('enqSubmitBtn');
      const successBox = document.getElementById('enquirySuccessBox');
      errBox.style.display = 'none';

      const payload = {
        name: document.getElementById('enqName').value.trim(),
        phone: document.getElementById('enqPhone').value.trim(),
        email: document.getElementById('enqEmail').value.trim(),
        interest: document.getElementById('enqInterest').value,
        intent: document.getElementById('enqIntent').value,
        mode: document.getElementById('enqMode').value,
        batch: document.getElementById('enqBatch').value,
        callback: document.getElementById('enqCallback').value,
        notes: document.getElementById('enqNotes').value.trim(),
        consent: document.getElementById('enqConsent').checked,
        requestId
      };

      btn.disabled = true;
      btn.textContent = 'Submitting...';
      try {
        const res = await api.submitEnquiry(payload);
        document.getElementById('enquiryRefCode').textContent = res.reference;
        successBox.style.display = 'block';
        form.reset();
        showToast(`Enquiry submitted (${res.reference})`, 'success');
      } catch (err) {
        errBox.textContent = err.message || 'Please check your contact fields and consent.';
        errBox.style.display = 'block';
      } finally {
        btn.disabled = false;
        btn.innerHTML = 'Submit Admissions Enquiry &rarr;';
      }
    });
  }
}

function renderVerifyCertificate(container) {
  container.innerHTML = `
    <section class="page-top-section">
      <div class="container" style="max-width: 720px;">
        ${renderBreadcrumb([{ label: 'Home', href: '/' }, { label: 'Verify Certificate' }])}
        <div class="eyebrow">Certificate Centre</div>
        <h1 style="margin: 12px 0 20px;">Verify Certificate</h1>
        <p style="font-size: 1.0625rem; color: var(--color-muted); line-height: 1.7; margin-bottom: 32px;">
          Credentials issued for technical training and internships are officially verified through the Inovate Solution Technology certificate verification portal.
        </p>
        <div class="card" style="padding: 40px; text-align: center;">
          <h3 style="margin-bottom: 12px;">Official Verification Portal</h3>
          <p style="font-size: 0.9375rem; color: var(--color-muted); margin-bottom: 24px;">
            Click below to open the official company verification lookup in a new tab.
          </p>
          <a href="https://www.inovatesolutiontechnology.in/certificate-verification" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-lg btn-pill">
            Open Verification Portal &rarr;
          </a>
        </div>
      </div>
    </section>
  `;
}

function renderLegal(container, type) {
  const isPrivacy = type === 'privacy';
  container.innerHTML = `
    <section class="page-top-section">
      <div class="container" style="max-width: 800px;">
        ${renderBreadcrumb([{ label: 'Home', href: '/' }, { label: isPrivacy ? 'Privacy Policy' : 'Terms & Conditions' }])}
        <div class="eyebrow">Legal Notice</div>
        <h1 style="margin: 12px 0 24px;">${isPrivacy ? 'Privacy Policy' : 'Terms & Conditions'}</h1>
        <div class="card" style="padding: 32px; line-height: 1.7;">
          <p>This policy outlines the terms and data handling standards for Inovate Institute of Technology, the education wing of Inovate Solution Technology, Madurai, India.</p>
          <p style="margin-top: 16px;">We collect personal contact details (such as your name, email, and phone number) exclusively when you submit an enquiry form or register for course consultations. We use this information solely to respond to your specific request.</p>
          <p style="margin-top: 16px;">For questions regarding our privacy practices or institutional terms, please email <a href="mailto:ist@inovatesolutiontechnology.in">ist@inovatesolutiontechnology.in</a>.</p>
        </div>
      </div>
    </section>
  `;
}

let currentAdminUser = null;

async function handleAdminRoute(container, subview = 'dashboard') {
  container.innerHTML = `
    <section class="page-top-section" style="min-height: 60vh; display: flex; align-items: center; justify-content: center;">
      <div style="text-align: center; color: var(--color-muted);">
        <div style="margin: 0 auto 16px; width: 36px; height: 36px; border: 3px solid var(--color-line); border-top-color: var(--primary); border-radius: 50%; animation: spin 0.8s linear infinite;"></div>
        <p>Checking staff credentials...</p>
      </div>
    </section>
  `;

  try {
    const sessionRes = await api.getAdminSession();
    if (sessionRes && sessionRes.authenticated && sessionRes.user) {
      currentAdminUser = sessionRes.user;
      mountAdminWorkspace(container, currentAdminUser, subview, async () => {
        try {
          await api.logout();
        } catch (_) {}
        currentAdminUser = null;
        renderAdminLogin(container, 'You have been signed out successfully.', true, subview);
      });
      return;
    }
  } catch (err) {
    currentAdminUser = null;
  }

  // Not authenticated: render the login form
  renderAdminLogin(container, '', false, subview);
}

function renderAdminLogin(container, initialMsg = '', isSuccess = false, targetSubview = 'dashboard') {
  container.innerHTML = `
    <section class="page-top-section">
      <div class="container" style="max-width: 480px;">
        <div class="card" style="padding: 36px 34px; box-shadow: var(--shadow-md);">
          <div class="eyebrow" style="margin-bottom: 12px;">Staff Portal</div>
          <h2 style="margin: 0 0 10px; font-size: 1.5rem;">Staff Sign In</h2>
          <p style="color: var(--color-muted); font-size: 0.9375rem; margin-bottom: 22px; line-height: 1.5;">
            Sign in with your staff account or administrator credentials to access admissions enquiries, course management, and settings.
          </p>

          <form id="adminLoginForm">
            <div class="form-group" style="margin-bottom: 16px;">
              <label class="form-label" for="adminUsernameInput" style="display: block; font-weight: 600; margin-bottom: 6px;">Staff Username</label>
              <input type="text" id="adminUsernameInput" name="username" class="form-input" value="admin" placeholder="e.g. admin" autocomplete="username" style="width: 100%; padding: 11px 14px; border-radius: 8px; border: 1px solid var(--color-line);">
            </div>
            <div class="form-group" style="margin-bottom: 20px;">
              <label class="form-label" for="adminPasswordInput" style="display: block; font-weight: 600; margin-bottom: 6px;">Password</label>
              <input type="password" id="adminPasswordInput" name="password" class="form-input" required placeholder="Enter password" autocomplete="current-password" style="width: 100%; padding: 11px 14px; border-radius: 8px; border: 1px solid var(--color-line);">
            </div>
            <button type="submit" id="adminLoginSubmitBtn" class="btn btn-primary btn-pill" style="width: 100%; padding: 12px; justify-content: center;">
              Sign In to Staff Portal &rarr;
            </button>
          </form>

          <div id="loginFeedback" role="status" aria-live="polite" style="margin-top: 16px; font-size: 0.875rem; line-height: 1.5; ${initialMsg ? (isSuccess ? 'color: #059669;' : 'color: #dc2626;') : ''}">
            ${initialMsg ? escapeHTML(initialMsg) : ''}
          </div>

          <div style="margin-top: 22px; padding-top: 18px; border-top: 1px solid var(--color-line); font-size: 0.8125rem; color: var(--color-muted); line-height: 1.6;">
            <strong>Security Notice:</strong> Sessions expire automatically after 8 hours of inactivity. Maximum 10 failed sign-in attempts before a 10-minute cooldown.
          </div>
        </div>
      </div>
    </section>
  `;

  const pwInput = document.getElementById('adminPasswordInput');
  const pwController = enhancePasswordField(pwInput);

  const form = document.getElementById('adminLoginForm');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (pwController) pwController.hideNow();
      const userEl = document.getElementById('adminUsernameInput');
      const feedback = document.getElementById('loginFeedback');
      const btn = document.getElementById('adminLoginSubmitBtn');
      if (!pwInput || !feedback) return;

      const username = (userEl ? userEl.value.trim() : '') || 'admin';
      const password = pwInput.value;
      if (!password) {
        feedback.textContent = 'Please enter your password.';
        feedback.style.color = '#dc2626';
        return;
      }

      feedback.textContent = 'Verifying credentials...';
      feedback.style.color = 'var(--primary)';
      if (btn) {
        btn.disabled = true;
        btn.textContent = 'Authenticating...';
      }

      try {
        const res = await api.login(password, username);
        feedback.textContent = 'Authenticated. Loading workspace...';
        feedback.style.color = '#059669';
        currentAdminUser = res.user || { username, role: 'admin', name: 'Administrator' };

        setTimeout(() => {
          mountAdminWorkspace(container, currentAdminUser, targetSubview, async () => {
            try {
              await api.logout();
            } catch (_) {}
            currentAdminUser = null;
            renderAdminLogin(container, 'You have been signed out successfully.', true, targetSubview);
          });
        }, 150);
      } catch (err) {
        if (btn) {
          btn.disabled = false;
          btn.textContent = 'Sign In to Staff Portal →';
        }
        let msg = err.message || 'Login failed';
        if (err.status === 401 || msg.includes('401') || msg.toLowerCase().includes('incorrect') || msg.toLowerCase().includes('invalid')) {
          msg = 'Incorrect username or password. Please try again.';
        } else if (err.status === 429 || msg.includes('429') || msg.toLowerCase().includes('too many') || msg.toLowerCase().includes('locked')) {
          msg = 'Too many failed login attempts. Temporarily locked out for 10 minutes.';
        } else if (err.status === 503 || msg.includes('503') || msg.toLowerCase().includes('configured') || msg.includes('12')) {
          msg = 'Server configuration required: INSTITUTE_ADMIN_PASSWORD is missing or shorter than 12 characters.';
        }
        feedback.textContent = msg;
        feedback.style.color = '#dc2626';
      }
    });
  }
}

function renderAdmin(container) {
  handleAdminRoute(container, 'dashboard');
}

function renderServices(container) {
  const services = (appState.content.services || []).filter(s => s.published !== false);
  const site = appState.content.site || {};
  setClientHeadMeta(
    `Education Services & Offerings | ${site.name || 'Inovate Institute of Technology'}`,
    site.tagline || 'Production-Grade Engineering Education & Enterprise Talent Enablement.'
  );
  container.innerHTML = `
    <section class="page-top-section">
      <div class="container">
        ${renderBreadcrumb([{ label: 'Home', href: '/' }, { label: 'Services & Offerings' }])}
        <div class="eyebrow">Institutional &amp; Enterprise Offerings</div>
        <h1 style="margin: 12px 0 14px;">Education Services &amp; Offerings</h1>
        <p style="font-size: 1.0625rem; max-width: 720px; color: var(--color-muted); margin-bottom: 36px; line-height: 1.65;">
          ${escapeHTML(site.tagline || 'Production-Grade Engineering Education & Enterprise Talent Enablement.')} Structured engagements for academic institutions, engineering cohorts, and enterprises.
        </p>

        <div id="servicesCatalogGrid" class="catalog-grid">
          ${services.map((s, idx) => renderServiceCard(s, idx)).join('')}
        </div>
      </div>
    </section>
  `;
  const grid = document.getElementById('servicesCatalogGrid');
  attachClickableCards(grid);
  if (grid) grid.querySelectorAll('[data-reveal]').forEach(el => el.classList.add('is-revealed'));
}

function renderServiceDetail(container, slug) {
  const services = (appState.content.services || []).filter(s => s.published !== false);
  const service = services.find(s => s.id === slug);
  if (!service) {
    render404(container);
    return;
  }

  const site = appState.content.site || {};
  setClientHeadMeta(`${service.title} | ${site.name || 'Inovate Institute of Technology'}`, service.shortDesc || '');

  const theme = getTrackTheme({ category: service.category || 'Full Stack', id: service.id, title: service.title });
  const related = services.filter(s => s.id !== service.id).slice(0, 3);
  const outcomes = service.outcomes || [];
  const syllabus = service.syllabus || [];

  container.innerHTML = `
    <section class="page-top-section">
      <div class="container">
        ${renderBreadcrumb([
          { label: 'Home', href: '/' },
          { label: 'Services', href: '/services' },
          { label: service.title }
        ])}
        <a href="/services" class="btn btn-ghost btn-sm" style="margin-bottom: 16px;" data-link>&larr; Back to all services</a>

        <div class="detail-hero-banner ${theme.pattern}" style="background-color: ${theme.softBg}; border-color: ${theme.borderTint}; --track-dot: ${theme.dotColor};">
          <div class="detail-banner-grid">
            <div>
              <span class="rich-card-track-pill" style="--track-accent: ${theme.accent}; --track-border: ${theme.borderTint};">${escapeHTML(service.category || 'Education Service')}</span>
              <h1 style="margin: 14px 0 12px;">${escapeHTML(service.title)}</h1>
              <p style="font-size: 1.0625rem; color: var(--color-ink); opacity: 0.85; line-height: 1.65; max-width: 720px; margin: 0;">
                ${escapeHTML(service.shortDesc || '')}
              </p>
            </div>
            <div class="detail-banner-art">${theme.svg}</div>
          </div>
        </div>

        <div class="detail-two-col">
          <div style="display: flex; flex-direction: column; gap: 24px;">
            <div class="card" style="padding: 28px;">
              <h2 style="font-size: 1.375rem; margin-bottom: 12px;">Overview &amp; Engineering Outcomes</h2>
              <p style="color: var(--color-muted); line-height: 1.7; margin-bottom: 16px;">
                Delivered directly by practising software engineers from Inovate Solution Technology in Madurai and online. Engagements are tailored to institutional objectives, measurable technical deliverables, and code-level reviews.
              </p>
              ${outcomes.length ? `
                <ul style="margin: 0; padding-left: 20px; color: var(--color-muted); line-height: 1.8;">
                  ${outcomes.map(o => `<li>${escapeHTML(o)}</li>`).join('')}
                </ul>
              ` : `
                <ul style="margin: 0; padding-left: 20px; color: var(--color-muted); line-height: 1.8;">
                  <li>Structured milestone schedule aligned with learner or college semester timelines</li>
                  <li>Hands-on engineering exercises using modern software repositories and workflows</li>
                  <li>Direct mentorship, code reviews, and completion feedback from IST engineers</li>
                </ul>
              `}
            </div>

            ${syllabus.length ? renderFiveStageSyllabusHTML(syllabus, '5-Stage Delivery Progression', 'Structured execution milestones from onboarding to final demonstration') : ''}
          </div>

          <aside class="detail-sticky-aside">
            <div class="card" style="padding: 24px; border-color: var(--primary-border);">
              <h3 style="margin: 0 0 10px;">Request This Offering</h3>
              <p style="font-size: 0.9375rem; color: var(--color-muted); line-height: 1.6; margin-bottom: 18px;">
                Discuss schedules, batch formats, or institutional MoU options with our coordinators.
              </p>
              <div style="display: flex; flex-direction: column; gap: 10px;">
                <a href="/contact?service=${encodeURIComponent(service.id)}" class="btn btn-primary btn-pill" style="justify-content: center;" data-link>
                  Enquire About This Service &rarr;
                </a>
                <a href="tel:+917708697677" class="btn btn-secondary btn-pill" style="justify-content: center;">Call +91 77086 97677</a>
              </div>
            </div>
          </aside>
        </div>

        ${related.length ? `
          <div style="margin-top: 56px;">
            <h2 style="margin-bottom: 20px;">Other Education Offerings</h2>
            <div id="relatedServicesGrid" class="catalog-grid">
              ${related.map((rs, idx) => renderServiceCard(rs, idx)).join('')}
            </div>
          </div>
        ` : ''}
      </div>
    </section>
  `;

  container.querySelectorAll('.accordion-trigger').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.accordion-item');
      const isOpen = item.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', String(isOpen));
    });
  });

  const toggleAllSrvBtn = document.getElementById('toggleAllServiceSyllabusBtn');
  if (toggleAllSrvBtn) {
    let allExpanded = false;
    toggleAllSrvBtn.onclick = () => {
      allExpanded = !allExpanded;
      toggleAllSrvBtn.textContent = allExpanded ? 'Collapse all' : 'Expand all';
      document.querySelectorAll('#serviceSyllabusAccordion .accordion-item').forEach(it => {
        it.classList.toggle('is-open', allExpanded);
        const trig = it.querySelector('.accordion-trigger');
        if (trig) trig.setAttribute('aria-expanded', String(allExpanded));
      });
    };
  }

  const relGrid = document.getElementById('relatedServicesGrid');
  attachClickableCards(relGrid);
  if (relGrid) relGrid.querySelectorAll('[data-reveal]').forEach(el => el.classList.add('is-revealed'));
}

function renderFAQ(container) {
  const site = appState.content.site || {};
  const generalFaqs = (appState.content.faqs || []).map(f => ({ ...f, cat: f.faqCategory || 'General & Courses' }));
  const contactFaqs = (appState.content.contactFAQs || []).map(f => ({ ...f, cat: f.faqCategory || 'Admissions' }));
  const allFaqs = [...generalFaqs, ...contactFaqs];
  const hoursDisplay = site.hours || 'Monday to Saturday, 09:00 to 18:00 IST';

  setClientHeadMeta(`Frequently Asked Questions | ${site.name || 'Inovate Institute of Technology'}`, 'Admissions SLA, campus visits, corporate upskilling pricing, and engineering curriculum answers.');

  container.innerHTML = `
    <section class="page-top-section">
      <div class="container" style="max-width: 820px;">
        ${renderBreadcrumb([{ label: 'Home', href: '/' }, { label: 'Frequently Asked Questions' }])}
        <div class="eyebrow">Help &amp; Answers</div>
        <h1 style="margin: 12px 0 14px;">Frequently Asked Questions</h1>
        <p style="font-size: 1.0625rem; color: var(--color-muted); margin-bottom: 36px;">
          Clear answers on engineering tracks, admissions response SLA, campus visits, group pricing, and credentials.
        </p>

        <div style="display: flex; flex-direction: column; gap: 12px;">
          ${allFaqs.map((f, idx) => `
            <div class="accordion-item ${idx === 0 ? 'is-open' : ''}">
              <button type="button" class="accordion-trigger" aria-expanded="${idx === 0 ? 'true' : 'false'}">
                <span>
                  <span style="display: inline-block; font-size: 0.75rem; font-weight: 700; color: var(--primary); background: var(--primary-soft); padding: 2px 8px; border-radius: 4px; margin-right: 10px;">
                    ${escapeHTML(f.cat)}
                  </span>
                  ${escapeHTML(f.q)}
                </span>
                <svg class="accordion-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>
              </button>
              <div class="accordion-body">
                <p style="margin: 14px 0 0; font-size: 0.9375rem; color: var(--color-muted); line-height: 1.65;">${escapeHTML(f.a)}</p>
              </div>
            </div>
          `).join('')}
        </div>

        <div style="margin-top: 48px; text-align: center; padding: 32px; background: var(--color-paper); border-radius: var(--radius-md);">
          <h3>Still have questions?</h3>
          <p style="color: var(--color-muted); margin: 8px 0 20px;">Our admissions team is available ${escapeHTML(hoursDisplay)}.</p>
          <a href="/contact" class="btn btn-primary btn-pill" data-link>Contact Admissions &rarr;</a>
        </div>
      </div>
    </section>
  `;

  container.querySelectorAll('.accordion-trigger').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.accordion-item');
      const isOpen = item.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', String(isOpen));
    });
  });
}

function renderWhyIST(container) {
  const site = appState.content.site || {};
  const copy = appState.content.pageCopy || {};
  const whyTitle = copy.whyTitle || 'The IST Engineering Advantage';
  const whyPoints = appState.content.whyUsPoints || [];
  const selfVsUs = appState.content.selfVsUs || [];

  setClientHeadMeta(`${whyTitle} | ${site.name || 'Inovate Institute of Technology'}`, site.tagline || '');

  container.innerHTML = `
    <section class="page-top-section">
      <div class="container" style="max-width: 920px;">
        ${renderBreadcrumb([{ label: 'Home', href: '/' }, { label: whyTitle }])}
        <div class="eyebrow">Engineering Standards</div>
        <h1 style="margin: 12px 0 14px;">${escapeHTML(whyTitle)}</h1>
        <p style="font-size: 1.0625rem; color: var(--color-muted); line-height: 1.7; margin-bottom: 40px;">
          ${escapeHTML(site.subtagline || 'Developing industry-ready software engineers through live product architecture, code reviews, and structured technical mentorship.')}
        </p>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr)); gap: 20px; margin-bottom: 48px;">
          ${whyPoints.map(p => `
            <div class="card" style="padding: 24px;">
              <h3 style="font-size: 1.1875rem; color: var(--primary); margin-bottom: 8px;">${escapeHTML(p.title || p.heading || '')}</h3>
              <p style="font-size: 0.9375rem; color: var(--color-muted); line-height: 1.6; margin: 0;">${escapeHTML(p.desc || p.description || p.text || '')}</p>
            </div>
          `).join('')}
        </div>

        ${selfVsUs.length ? `
          <div class="card" style="padding: 28px; margin-bottom: 48px;">
            <h2 style="font-size: 1.375rem; margin: 0 0 18px;">Self-Study vs. Mentored Engineering at IST</h2>
            <div style="overflow-x: auto;">
              <table style="width: 100%; border-collapse: collapse; font-size: 0.9375rem;">
                <thead>
                  <tr style="border-bottom: 2px solid var(--color-line); text-align: left;">
                    <th style="padding: 10px 12px; color: var(--color-muted);">Aspect</th>
                    <th style="padding: 10px 12px; color: var(--color-muted);">Self-Paced Alone</th>
                    <th style="padding: 10px 12px; color: var(--primary);">IST Academy</th>
                  </tr>
                </thead>
                <tbody>
                  ${selfVsUs.map(row => `
                    <tr style="border-bottom: 1px solid var(--color-line);">
                      <td style="padding: 12px; font-weight: 600;">${escapeHTML(row.aspect || '')}</td>
                      <td style="padding: 12px; color: var(--color-muted);">${escapeHTML(row.self || '')}</td>
                      <td style="padding: 12px; font-weight: 500; color: var(--color-ink);">${escapeHTML(row.us || '')}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        ` : ''}

        <div style="text-align: center;">
          <a href="/courses" class="btn btn-primary btn-pill btn-lg" data-link>Explore Our Courses &rarr;</a>
        </div>
      </div>
    </section>
  `;
}

function render404(container) {
  container.innerHTML = `
    <section class="page-top-section" style="text-align: center;">
      <div class="container" style="max-width: 540px;">
        <div class="eyebrow">Error 404</div>
        <h1 style="margin: 16px 0 16px;">Page Not Found</h1>
        <p style="color: var(--color-muted); margin-bottom: 28px;">
          The page or course you were looking for could not be found or has moved.
        </p>
        <a href="/" class="btn btn-primary btn-pill" data-link>
          Return to Homepage &rarr;
        </a>
      </div>
    </section>
  `;
}

function escapeHTML(str) {
  if (!str) return '';
  return String(str).replace(/[&<>'"]/g, tag => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;'
  }[tag] || tag));
}

// Global hook for login form submit (backward-compatibility alias)
window.handleAdminLogin = async function() {
  const form = document.getElementById('adminLoginForm');
  if (form) {
    form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
  }
};

// Start application
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
