/**
 * Inovate Institute of Technology - Main Application Entrypoint
 */

import { api } from './api.js?v=12';
import { Router } from './router.js?v=12';
import { initNav, updateActiveNav } from './nav.js?v=12';
import { initAnimations, initJourneySteps, initIntersectionReveals } from './animations.js?v=12';
import { initHeroCanvas } from './hero-canvas.js?v=12';
import { initHeroPathFinder } from './hero-pathfinder.js?v=12';
import { mountAdminWorkspace } from './admin/admin-app.js?v=12';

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

    // Initialize floating navigation and animations
    initNav(appState.content);
    initAnimations();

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
      '/admin/content': () => handleAdminRoute(appContainer, 'content'),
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
    { step: '01', title: 'Discover', desc: 'Choose a course or career program that fits your goals.' },
    { step: '02', title: 'Enrol', desc: 'Choose a batch and preferred learning mode.' },
    { step: '03', title: 'Learn', desc: 'Join live sessions with practising engineers and review walk-throughs.' },
    { step: '04', title: 'Build', desc: 'Work on real briefs with line-by-line reviews and mentor feedback.' },
    { step: '05', title: 'Placement preparation', desc: 'Graduate with a project portfolio and career guidance.' }
  ];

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
              Build skills. <span class="hero-headline-accent">Ship real projects.</span>
            </h1>

            <div class="hero-rotating-box">
              <span>Practical engineering courses in</span>
              <span id="heroRotatingWord" class="hero-rotating-word">Full Stack</span>
            </div>

            <p class="hero-intro">
              ${escapeHTML(homeData.intro || 'Learn with practising engineers in Madurai or online. Explore project-based courses and career programs, from your first line of code to your next role.')}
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
          <h2>From Foundation to Placement Preparation</h2>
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
    <section class="section-dot-grid" style="padding: 72px 0;" aria-label="Course Catalogue Preview">
      <div class="container">
        <div style="display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 40px; flex-wrap: wrap; gap: 16px;" data-reveal>
          <div>
            <div class="eyebrow">Practical Curriculum</div>
            <h2>Modular Technology Courses</h2>
            <p style="max-width: 600px; margin-top: 8px;">Explore engineering subjects with hands-on exercises, code reviews, and structured modules.</p>
          </div>
          <a href="/courses" class="btn btn-secondary btn-pill" data-link>View All ${courses.length} Courses &rarr;</a>
        </div>

        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 24px;">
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

        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 24px;">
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

function renderAbout(container) {
  const site = appState.content.site || {};
  const values = appState.content.values || [];
  const facilities = appState.content.facilities || [];

  container.innerHTML = `
    <section class="page-top-section">
      <div class="container">
        <div class="eyebrow">About Inovate Institute of Technology</div>
        <h1 style="margin: 16px 0 24px;">Practical Software Engineering Education</h1>
        <p style="font-size: 1.125rem; max-width: 760px; line-height: 1.7; color: var(--color-muted); margin-bottom: 48px;">
          Inovate Institute of Technology is the practical education wing of Inovate Solution Technology in Madurai, Tamil Nadu. We prepare students, graduates, and professionals for technology careers through project-driven training, code reviews, and direct faculty mentorship.
        </p>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 24px; margin-bottom: 64px;">
          ${values.map(v => `
            <div class="card">
              <h3 style="font-size: 1.25rem; color: var(--primary); margin-bottom: 8px;">${escapeHTML(v.title || v.name || '')}</h3>
              <p style="font-size: 0.9375rem; line-height: 1.6; color: var(--color-muted);">${escapeHTML(v.description || v.text || '')}</p>
            </div>
          `).join('')}
        </div>

        <h2 style="margin-bottom: 24px;">Campus Facilities</h2>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 20px;">
          ${facilities.map(f => `
            <div class="card" style="background: var(--color-paper);">
              <h3 style="font-size: 1.125rem; margin-bottom: 6px;">${escapeHTML(f.title || f.name || '')}</h3>
              <p style="font-size: 0.875rem; color: var(--color-muted);">${escapeHTML(f.description || f.text || '')}</p>
            </div>
          `).join('')}
        </div>
      </div>
    </section>
  `;
}

function renderCourses(container) {
  const courses = appState.content.courses || [];
  const programs = appState.content.programs || [];

  container.innerHTML = `
    <section class="page-top-section">
      <div class="container">
        <div class="eyebrow">Curriculum Catalogue</div>
        <h1 style="margin: 16px 0 16px;">Courses &amp; Career Tracks</h1>
        <p style="font-size: 1.125rem; max-width: 700px; color: var(--color-muted); margin-bottom: 48px;">
          Modular technology courses and multi-month career roadmaps designed around practical application.
        </p>

        <!-- Multi-Month Roadmaps -->
        <h2 style="margin-bottom: 24px;">Career Roadmaps (Programs)</h2>
        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 24px; margin-bottom: 64px;">
          ${programs.map(prog => `
            <div class="card" style="border-top: 4px solid var(--primary);">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                <span class="tag">${escapeHTML(prog.level || 'Full Roadmap')}</span>
                <span style="font-size: 0.8125rem; font-weight: 600; color: var(--color-muted);">${escapeHTML(prog.duration || 'Multi-Month')}</span>
              </div>
              <h3 style="margin-bottom: 8px;">${escapeHTML(prog.title)}</h3>
              <p style="font-size: 0.9375rem; color: var(--color-muted); margin-bottom: 20px; line-height: 1.5;">
                ${escapeHTML(prog.subtitle || prog.shortDescription || '')}
              </p>
              <a href="/programs/${prog.id}" class="btn btn-secondary btn-sm btn-pill" data-link>View Roadmap &rarr;</a>
            </div>
          `).join('')}
        </div>

        <!-- Modular Courses -->
        <h2 style="margin-bottom: 24px;">Modular Courses</h2>
        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 24px;">
          ${courses.map(c => `
            <div class="card" style="display: flex; flex-direction: column; justify-content: space-between;">
              <div>
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                  <span class="tag">${escapeHTML(c.level || 'Modular')}</span>
                  <span style="font-size: 0.8125rem; font-weight: 600; color: var(--color-muted);">${escapeHTML(c.duration || 'Flexible')}</span>
                </div>
                <h3 style="margin-bottom: 8px;">${escapeHTML(c.title)}</h3>
                <p style="font-size: 0.9375rem; color: var(--color-muted); margin-bottom: 16px; line-height: 1.5;">
                  ${escapeHTML(c.shortDescription || c.subtitle || '')}
                </p>
              </div>
              <a href="/courses/${c.id}" class="btn btn-secondary btn-sm btn-pill" style="align-self: flex-start;" data-link>
                View Syllabus &rarr;
              </a>
            </div>
          `).join('')}
        </div>
      </div>
    </section>
  `;
}

function renderCourseDetail(container, slug) {
  const course = (appState.content.courses || []).find(c => c.id === slug);
  if (!course) {
    render404(container);
    return;
  }

  container.innerHTML = `
    <section class="page-top-section">
      <div class="container">
        <a href="/courses" class="btn btn-ghost btn-sm" style="margin-bottom: 24px;" data-link>&larr; Back to all courses</a>
        <div class="eyebrow">${escapeHTML(course.level || 'Modular Course')} &bull; ${escapeHTML(course.duration || 'Flexible')}</div>
        <h1 style="margin: 16px 0 20px;">${escapeHTML(course.title)}</h1>
        <p style="font-size: 1.125rem; max-width: 760px; color: var(--color-muted); line-height: 1.7; margin-bottom: 40px;">
          ${escapeHTML(course.description || course.shortDescription || course.subtitle || '')}
        </p>

        <div style="display: grid; grid-template-columns: 1fr; gap: 40px;">
          <div class="card" style="max-width: 600px; padding: 32px;">
            <h3 style="margin-bottom: 16px;">Enquire About This Course</h3>
            <p style="font-size: 0.9375rem; color: var(--color-muted); margin-bottom: 24px;">
              Contact admissions to discuss syllabus details, upcoming batch options, and enrollment.
            </p>
            <a href="/contact" class="btn btn-primary btn-pill" data-link>
              Enquire for ${escapeHTML(course.title)} &rarr;
            </a>
          </div>
        </div>
      </div>
    </section>
  `;
}

function renderProgramDetail(container, slug) {
  const program = (appState.content.programs || []).find(p => p.id === slug);
  if (!program) {
    render404(container);
    return;
  }

  container.innerHTML = `
    <section class="page-top-section">
      <div class="container">
        <a href="/courses" class="btn btn-ghost btn-sm" style="margin-bottom: 24px;" data-link>&larr; Back to courses</a>
        <div class="eyebrow">Career Roadmap</div>
        <h1 style="margin: 16px 0 20px;">${escapeHTML(program.title)}</h1>
        <p style="font-size: 1.125rem; max-width: 760px; color: var(--color-muted); line-height: 1.7; margin-bottom: 40px;">
          ${escapeHTML(program.subtitle || program.description || '')}
        </p>
        <div class="card" style="max-width: 600px; padding: 32px;">
          <h3 style="margin-bottom: 16px;">Roadmap Enrollment</h3>
          <p style="font-size: 0.9375rem; color: var(--color-muted); margin-bottom: 24px;">
            Connect with an academic advisor to map your learning goals to this multi-month track.
          </p>
          <a href="/contact" class="btn btn-primary btn-pill" data-link>
            Enquire for Roadmap &rarr;
          </a>
        </div>
      </div>
    </section>
  `;
}

function renderContact(container) {
  const site = appState.content.site || {};

  container.innerHTML = `
    <section class="page-top-section">
      <div class="container">
        <div style="display: grid; grid-template-columns: 1fr; gap: 48px;">
          <div>
            <div class="eyebrow">Admissions Office</div>
            <h1 style="margin: 16px 0 20px;">Get in Touch with Admissions</h1>
            <p style="font-size: 1.0625rem; color: var(--color-muted); line-height: 1.7; margin-bottom: 32px;">
              Whether you are planning to join a modular course, an internship, or looking for college collaboration, we welcome your enquiry.
            </p>

            <div class="card" style="margin-bottom: 24px;">
              <h3 style="font-size: 1.125rem; margin-bottom: 12px;">Campus Visit &amp; Address</h3>
              <p style="margin-bottom: 8px;"><strong>Location:</strong> ${escapeHTML(site.address || 'MK Complex, 2nd Floor, K.Pudur, Madurai 625007')}</p>
              <p style="margin-bottom: 8px;"><strong>Hours:</strong> Mon-Sat, 9:00 AM - 6:00 PM</p>
              <p style="margin-bottom: 8px;"><strong>Direct Calling:</strong> <a href="tel:+917708697677">+91 77086 97677</a></p>
              <p style="margin-bottom: 0;"><strong>Email:</strong> <a href="mailto:ist@inovatesolutiontechnology.in">ist@inovatesolutiontechnology.in</a></p>
            </div>
          </div>
        </div>
      </div>
    </section>
  `;
}

function renderVerifyCertificate(container) {
  container.innerHTML = `
    <section class="page-top-section">
      <div class="container" style="text-align: center; max-width: 680px;">
        <div class="eyebrow">Certificate Centre</div>
        <h1 style="margin: 16px 0 20px;">Verify Certificate</h1>
        <p style="font-size: 1.0625rem; color: var(--color-muted); line-height: 1.7; margin-bottom: 32px;">
          Certificate credentials and credentials issued for technical training and internships are officially verified through the Inovate Solution Technology certificate verification portal.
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
        <div class="eyebrow">Legal Notice</div>
        <h1 style="margin: 16px 0 24px;">${isPrivacy ? 'Privacy Policy' : 'Terms & Conditions'}</h1>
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
        renderAdminLogin(container, 'You have been signed out successfully.', true);
      });
      return;
    }
  } catch (err) {
    currentAdminUser = null;
  }

  // Not authenticated: render the login form
  renderAdminLogin(container);
}

function renderAdminLogin(container, initialMsg = '', isSuccess = false) {
  container.innerHTML = `
    <section class="page-top-section">
      <div class="container" style="max-width: 480px;">
        <div class="card" style="padding: 40px; box-shadow: var(--shadow-md);">
          <div class="eyebrow" style="margin-bottom: 12px;">Staff Portal</div>
          <h2 style="margin: 0 0 12px; font-size: 1.5rem;">Staff Sign In</h2>
          <p style="color: var(--color-muted); font-size: 0.9375rem; margin-bottom: 24px; line-height: 1.5;">
            Sign in with administrator credentials to review enquiries, update lead statuses, and manage course offerings.
          </p>

          <form id="adminLoginForm">
            <div class="form-group" style="margin-bottom: 20px;">
              <label class="form-label" for="adminPasswordInput" style="display: block; font-weight: 600; margin-bottom: 8px;">Administrator Password</label>
              <input type="password" id="adminPasswordInput" class="form-input" required placeholder="Enter administrator password" autocomplete="current-password" style="width: 100%; padding: 12px 14px; border-radius: 8px; border: 1px solid var(--color-line);">
            </div>
            <button type="submit" id="adminLoginSubmitBtn" class="btn btn-primary btn-pill" style="width: 100%; padding: 12px; justify-content: center;">
              Sign In to Admissions Inbox &rarr;
            </button>
          </form>

          <div id="loginFeedback" style="margin-top: 16px; font-size: 0.875rem; line-height: 1.5; ${initialMsg ? (isSuccess ? 'color: #059669;' : 'color: #dc2626;') : ''}">
            ${initialMsg ? escapeHTML(initialMsg) : ''}
          </div>

          <div style="margin-top: 24px; padding-top: 20px; border-top: 1px solid var(--color-line); font-size: 0.8125rem; color: var(--color-muted); line-height: 1.6;">
            <strong>Security Notice:</strong> Staff sessions automatically expire after 8 hours of inactivity. Maximum 5 failed sign-in attempts before a 10-minute cooldown.
          </div>
        </div>
      </div>
    </section>
  `;

  const form = document.getElementById('adminLoginForm');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = document.getElementById('adminPasswordInput');
      const feedback = document.getElementById('loginFeedback');
      const btn = document.getElementById('adminLoginSubmitBtn');
      if (!input || !feedback) return;

      const password = input.value.trim();
      if (!password) {
        feedback.textContent = 'Please enter administrator password.';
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
        const res = await api.login(password);
        feedback.textContent = 'Authenticated. Loading workspace...';
        feedback.style.color = '#059669';
        currentAdminUser = res.user || { username: 'admin', role: 'admin', name: 'Administrator' };

        setTimeout(() => {
          mountAdminWorkspace(container, currentAdminUser, 'dashboard', async () => {
            try {
              await api.logout();
            } catch (_) {}
            currentAdminUser = null;
            renderAdminLogin(container, 'You have been signed out successfully.', true);
          });
        }, 200);
      } catch (err) {
        if (btn) {
          btn.disabled = false;
          btn.textContent = 'Sign In to Admissions Inbox →';
        }
        let msg = err.message || 'Login failed';
        if (msg.includes('401') || msg.toLowerCase().includes('incorrect') || msg.toLowerCase().includes('invalid')) {
          msg = 'Incorrect administrator password. Please try again.';
        } else if (msg.includes('429') || msg.toLowerCase().includes('too many') || msg.toLowerCase().includes('locked')) {
          msg = 'Too many failed login attempts. Temporarily locked out for 10 minutes.';
        } else if (msg.includes('503') || msg.toLowerCase().includes('configured') || msg.toLowerCase().includes('12')) {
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
  const services = appState.content.services || [];
  container.innerHTML = `
    <section class="page-top-section">
      <div class="container">
        <div class="eyebrow">Industry Offerings</div>
        <h1 style="margin: 16px 0 16px;">Education Services &amp; Offerings</h1>
        <p style="font-size: 1.125rem; max-width: 720px; color: var(--color-muted); margin-bottom: 48px;">
          Practical engineering education services designed for students, engineering colleges, and working professionals.
        </p>

        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 24px;">
          ${services.map(s => `
            <div class="card" style="display: flex; flex-direction: column; justify-content: space-between;">
              <div>
                <div style="margin-bottom: 8px;">
                  <span class="tag">${escapeHTML(s.category || 'Education')}</span>
                </div>
                <h3 style="font-size: 1.25rem; margin-bottom: 8px;">${escapeHTML(s.title)}</h3>
                <p style="font-size: 0.9375rem; color: var(--color-muted); line-height: 1.5; margin-bottom: 20px;">
                  ${escapeHTML(s.shortDesc || '')}
                </p>
              </div>
              <a href="/services/${s.id}" class="btn btn-secondary btn-sm btn-pill" style="align-self: flex-start;" data-link>
                Explore Service &rarr;
              </a>
            </div>
          `).join('')}
        </div>
      </div>
    </section>
  `;
}

function renderServiceDetail(container, slug) {
  const service = (appState.content.services || []).find(s => s.id === slug) || {
    id: slug,
    title: slug.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
    shortDesc: 'Comprehensive technology training and mentorship offering.',
    category: 'Education'
  };

  container.innerHTML = `
    <section class="page-top-section">
      <div class="container" style="max-width: 800px;">
        <a href="/services" class="btn btn-ghost btn-sm" style="margin-bottom: 24px;" data-link>&larr; Back to all services</a>
        <div class="eyebrow">${escapeHTML(service.category || 'Education Service')}</div>
        <h1 style="margin: 16px 0 16px;">${escapeHTML(service.title)}</h1>
        <p style="font-size: 1.125rem; color: var(--color-muted); line-height: 1.7; margin-bottom: 32px;">
          ${escapeHTML(service.shortDesc || '')}
        </p>
        <div class="card" style="background: var(--primary-soft-2); border-color: var(--primary-border); padding: 32px; margin-bottom: 32px;">
          <h3 style="margin-bottom: 12px; color: var(--primary);">How It Works</h3>
          <p style="margin-bottom: 24px; color: var(--color-muted); line-height: 1.6;">
            Delivered by practising software engineers from Inovate Solution Technology. Contact admissions for current schedules, batch requirements, and institutional collaboration details.
          </p>
          <a href="/contact?service=${service.id}" class="btn btn-primary btn-pill" data-link>
            Enquire About This Service &rarr;
          </a>
        </div>
      </div>
    </section>
  `;
}

function renderFAQ(container) {
  const faqs = appState.content.faqs || appState.content.contactFAQs || [];
  container.innerHTML = `
    <section class="page-top-section">
      <div class="container" style="max-width: 800px;">
        <div class="eyebrow">Help &amp; Answers</div>
        <h1 style="margin: 16px 0 16px;">Frequently Asked Questions</h1>
        <p style="font-size: 1.125rem; color: var(--color-muted); margin-bottom: 40px;">
          Honest answers to common questions about courses, admissions, learning modes, fees, and campus visits.
        </p>

        <div style="display: flex; flex-direction: column; gap: 16px;">
          ${faqs.map((f, idx) => `
            <div class="card" style="padding: 24px;">
              <h3 style="font-size: 1.125rem; margin-bottom: 8px; color: var(--color-ink);">${escapeHTML(f.q)}</h3>
              <p style="font-size: 0.9375rem; color: var(--color-muted); line-height: 1.6;">${escapeHTML(f.a)}</p>
            </div>
          `).join('')}
        </div>

        <div style="margin-top: 48px; text-align: center; padding: 32px; background: var(--color-paper); border-radius: var(--radius-md);">
          <h3>Still have questions?</h3>
          <p style="color: var(--color-muted); margin: 8px 0 20px;">Our admissions team is available Mon-Sat, 9:00 AM - 6:00 PM IST.</p>
          <a href="/contact" class="btn btn-primary btn-pill" data-link>Contact Admissions &rarr;</a>
        </div>
      </div>
    </section>
  `;
}

function renderWhyIST(container) {
  const whyPoints = appState.content.whyUsPoints || [];
  container.innerHTML = `
    <section class="page-top-section">
      <div class="container" style="max-width: 860px;">
        <div class="eyebrow">Practical Difference</div>
        <h1 style="margin: 16px 0 16px;">Why Choose IST Academy</h1>
        <p style="font-size: 1.125rem; color: var(--color-muted); line-height: 1.7; margin-bottom: 48px;">
          We bridge academic education and professional software engineering through direct project implementation, line-by-line code reviews, and mentorship by practising engineers.
        </p>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(360px, 1fr)); gap: 24px; margin-bottom: 48px;">
          ${whyPoints.map(p => `
            <div class="card">
              <h3 style="font-size: 1.1875rem; color: var(--primary); margin-bottom: 8px;">${escapeHTML(p.title || p.heading || '')}</h3>
              <p style="font-size: 0.9375rem; color: var(--color-muted); line-height: 1.6;">${escapeHTML(p.desc || p.description || p.text || '')}</p>
            </div>
          `).join('')}
        </div>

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
