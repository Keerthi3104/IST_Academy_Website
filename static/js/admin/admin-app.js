/**
 * Inovate Institute of Technology - Full CRUD Staff Administration Portal
 */

import { api } from '../api.js?v=14';
import { getToolBadgeHTML } from '../catalog-ui.js?v=14';
import { enhancePasswordField } from '../password-ui.js?v=14';

function escapeHTML(str) {
  if (str === null || str === undefined) return '';
  return String(str).replace(/[&<>'"]/g, tag => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;'
  }[tag] || tag));
}

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || ('item-' + Date.now().toString(36));
}

const SECTION_META = {
  dashboard: { group: 'Overview', title: 'Dashboard', desc: 'Overview of admissions leads, curriculum status, and quick shortcuts.' },
  activity: { group: 'Overview', title: 'Activity Log', desc: 'Audit trail of content publishes, user changes, and deletions.' },
  enquiries: { group: 'Enquiries', title: 'Admissions Inbox', desc: 'Review candidate submissions, update status, log notes, and export CSV.' },
  courses: { group: 'Content', title: 'Modular Courses', desc: 'Create, edit, reorder, and manage weekly syllabi and tool stacks.' },
  services: { group: 'Content', title: 'Education Services', desc: 'Manage academy offerings for students, professionals, and colleges.' },
  programs: { group: 'Content', title: 'Career Roadmaps', desc: 'Manage multi-month guided career pathways and monthly milestones.' },
  faqs: { group: 'Content', title: 'FAQs (Categorised)', desc: 'Edit General Course FAQs and Admissions Contact FAQs.' },
  testimonials: { group: 'Content', title: 'Testimonials', desc: 'Manage student stories and track placeholder entries to replace.' },
  team: { group: 'Content', title: 'Team & Mentors', desc: 'Manage faculty and engineering mentor profiles shown on About.' },
  media: { group: 'Content', title: 'Media Library', desc: 'Upload, browse, copy URLs, and manage uploaded images and files.' },
  users: { group: 'Users & Access', title: 'Staff Users & Roles', desc: 'Admin-only management of Admin, Counselor, and Editor accounts.' },
  password: { group: 'Users & Access', title: 'My Password', desc: 'Update your account password securely (12+ characters required).' },
  settings: { group: 'Settings', title: 'Site Settings & Backup', desc: 'Configure contact details, announcement bar, and download backups.' },
  help: { group: 'Settings', title: 'Help & Quick Tour', desc: 'Documentation for every portal section, keyboard shortcuts, and guided tour.' }
};

export function mountAdminWorkspace(container, user, initialView = 'dashboard', onSignOut = null) {
  const role = user.role || 'admin';
  const isAdmin = role === 'admin';
  const canContent = role === 'admin' || role === 'editor';
  const canEnquiries = role === 'admin' || role === 'counselor';

  let currentView = initialView || 'dashboard';
  if (!SECTION_META[currentView]) currentView = 'dashboard';
  if (currentView === 'content') currentView = 'courses';
  if (currentView === 'enquiries' && !canEnquiries) currentView = 'courses';
  if (['courses', 'services', 'programs', 'faqs', 'testimonials', 'team', 'media', 'activity'].includes(currentView) && !canContent) {
    currentView = 'enquiries';
  }
  if (['users', 'settings'].includes(currentView) && !isAdmin) currentView = 'dashboard';

  let inboxData = [];
  let contentData = {};
  let contentVersion = 1;
  let mediaData = [];
  let usersData = [];
  let activityData = [];
  let highlightKey = null;
  let isLoading = true;
  let sidebarCollapsed = false;

  // Per-list filter/pagination state
  const listState = {
    search: '',
    filter: 'all',
    sort: 'order',
    page: 1,
    pageSize: 10,
    selected: new Set(),
    faqTab: 'faqs'
  };

  container.innerHTML = `
    <div class="admin-shell">
      <div class="container">
        <div id="adminLayoutGrid" class="admin-layout">
          <!-- Grouped Collapsible Sidebar -->
          <aside id="adminSidebar" class="admin-sidebar" aria-label="Admin navigation">
            <div class="admin-sidebar-top">
              <div class="admin-brand-pill">
                <span class="admin-brand-mark">IST</span>
                <div class="admin-brand-text">
                  <div style="font-weight: 700; font-size: 0.9375rem; color: var(--color-ink);">Staff Portal</div>
                  <div style="font-size: 0.75rem; color: var(--color-muted); text-transform: capitalize;">${escapeHTML(role)}</div>
                </div>
              </div>
              <button type="button" id="adminCollapseSidebarBtn" class="btn btn-ghost btn-sm" title="Collapse or expand sidebar" aria-label="Toggle sidebar width">
                &laquo;
              </button>
            </div>

            <nav id="adminSidebarNav">
              <div class="admin-nav-group">
                <div class="admin-nav-group-label">Overview</div>
                ${navBtnHTML('dashboard', 'Dashboard', '<rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/>')}
                ${canContent ? navBtnHTML('activity', 'Activity Log', '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>') : ''}
              </div>

              ${canEnquiries ? `
                <div class="admin-nav-group">
                  <div class="admin-nav-group-label">Enquiries</div>
                  ${navBtnHTML('enquiries', 'Admissions Inbox', '<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>', '<span id="sidebarNewLeadsBadge" class="admin-nav-badge" style="display:none;">0</span>')}
                </div>
              ` : ''}

              ${canContent ? `
                <div class="admin-nav-group">
                  <div class="admin-nav-group-label">Content</div>
                  ${navBtnHTML('courses', 'Courses', '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>')}
                  ${navBtnHTML('services', 'Services', '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>')}
                  ${navBtnHTML('programs', 'Programs', '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>')}
                  ${navBtnHTML('faqs', 'FAQs', '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>')}
                  ${navBtnHTML('testimonials', 'Testimonials', '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>')}
                  ${navBtnHTML('team', 'Team', '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>')}
                  ${navBtnHTML('media', 'Media Library', '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>')}
                </div>
              ` : ''}

              <div class="admin-nav-group">
                <div class="admin-nav-group-label">Users &amp; Access</div>
                ${isAdmin ? navBtnHTML('users', 'Staff Users', '<path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/>') : ''}
                ${navBtnHTML('password', 'My Password', '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>')}
              </div>

              <div class="admin-nav-group" style="margin-bottom: 8px;">
                <div class="admin-nav-group-label">Settings</div>
                ${isAdmin ? navBtnHTML('settings', 'Site & Backup', '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>') : ''}
                ${navBtnHTML('help', 'Help & Tour', '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>')}
                <a href="/" target="_blank" rel="noopener noreferrer" class="admin-nav-btn" title="Open public website in a new tab">
                  <span class="admin-nav-left">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                    <span class="admin-nav-label">View Website</span>
                  </span>
                </a>
              </div>
            </nav>
          </aside>

          <!-- Main Content Area -->
          <div class="admin-main">
            <!-- Topbar with Breadcrumbs, User Pill, Mobile Drawer Button & Sign Out -->
            <header class="admin-topbar">
              <div>
                <div id="adminBreadcrumbs" class="admin-breadcrumbs">Admin / <strong>${escapeHTML(SECTION_META[currentView].title)}</strong></div>
                <h1 id="adminPageTitle" style="font-size: 1.375rem; margin: 0 0 4px;">${escapeHTML(SECTION_META[currentView].title)}</h1>
                <p id="adminPageDesc" style="margin: 0; font-size: 0.875rem; color: var(--color-muted);">${escapeHTML(SECTION_META[currentView].desc)}</p>
              </div>
              <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
                <button type="button" id="adminMobileNavBtn" class="btn btn-secondary btn-sm admin-mobile-bar-btn" aria-label="Open admin menu">Menu</button>
                <span class="badge" style="background: var(--primary-soft); color: var(--primary); font-weight: 600; padding: 6px 12px; border-radius: 999px; font-size: 0.8125rem;">
                  ${escapeHTML(user.name || user.username)} (${escapeHTML(role)})
                </span>
                <button type="button" id="adminSignOutBtn" class="btn btn-secondary btn-sm btn-pill">Sign Out</button>
              </div>
            </header>

            <div id="adminNoticeBox" style="display: none; padding: 12px 16px; border-radius: 10px; font-size: 0.9375rem;"></div>

            <main id="adminSubviewContainer" aria-live="polite"></main>
          </div>
        </div>
      </div>
    </div>
  `;

  function navBtnHTML(viewId, label, iconSvg, rightHtml = '') {
    return `
      <button type="button" class="admin-nav-btn ${currentView === viewId ? 'is-active' : ''}" data-admin-view="${viewId}" title="${escapeHTML(label)}">
        <span class="admin-nav-left">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">${iconSvg}</svg>
          <span class="admin-nav-label">${escapeHTML(label)}</span>
        </span>
        ${rightHtml}
      </button>
    `;
  }

  function showNotice(msg, type = 'info') {
    const box = document.getElementById('adminNoticeBox');
    if (!box) return;
    if (!msg) {
      box.style.display = 'none';
      return;
    }
    box.style.display = 'block';
    box.textContent = msg;
    if (type === 'success') {
      box.style.background = '#ecfdf5';
      box.style.color = '#065f46';
      box.style.border = '1px solid #a7f3d0';
    } else if (type === 'error') {
      box.style.background = '#fef2f2';
      box.style.color = '#991b1b';
      box.style.border = '1px solid #fecaca';
    } else {
      box.style.background = 'var(--primary-soft-2)';
      box.style.color = 'var(--primary)';
      box.style.border = '1px solid var(--primary-border)';
    }
  }

  function showUndoToast(label, trashId) {
    const old = document.getElementById('adminUndoToast');
    if (old) old.remove();
    const toast = document.createElement('div');
    toast.id = 'adminUndoToast';
    toast.className = 'admin-undo-toast';
    toast.setAttribute('role', 'status');
    toast.innerHTML = `
      <span>Deleted <strong>${escapeHTML(label)}</strong></span>
      <button type="button" id="undoRestoreBtn" class="btn btn-primary btn-sm btn-pill">Undo (8s)</button>
    `;
    document.body.appendChild(toast);

    let remaining = 8;
    const btn = toast.querySelector('#undoRestoreBtn');
    const tick = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        clearInterval(tick);
        toast.remove();
      } else if (btn) {
        btn.textContent = `Undo (${remaining}s)`;
      }
    }, 1000);

    btn.onclick = async () => {
      clearInterval(tick);
      btn.disabled = true;
      btn.textContent = 'Restoring...';
      try {
        const res = await api.restoreTrash(trashId);
        if (res.data) contentData = res.data;
        if (res.version) contentVersion = res.version;
        toast.remove();
        showNotice(`Restored "${label}".`, 'success');
        await refreshData();
      } catch (err) {
        toast.remove();
        showNotice(err.message || 'Restore failed.', 'error');
      }
    };
  }

  function switchView(newView) {
    currentView = newView;
    listState.search = '';
    listState.filter = 'all';
    listState.sort = 'order';
    listState.page = 1;
    listState.selected.clear();

    const meta = SECTION_META[newView] || SECTION_META.dashboard;
    document.getElementById('adminBreadcrumbs').innerHTML = `Admin / ${escapeHTML(meta.group)} / <strong>${escapeHTML(meta.title)}</strong>`;
    document.getElementById('adminPageTitle').textContent = meta.title;
    document.getElementById('adminPageDesc').textContent = meta.desc;

    container.querySelectorAll('.admin-nav-btn[data-admin-view]').forEach(b => {
      b.classList.toggle('is-active', b.dataset.adminView === newView);
    });

    const sidebar = document.getElementById('adminSidebar');
    if (sidebar) sidebar.classList.remove('is-mobile-open');

    const targetUrl = newView === 'dashboard' ? '/admin' : `/admin/${newView}`;
    if (window.location.pathname !== targetUrl) {
      window.history.pushState(null, '', targetUrl);
    }

    renderCurrentView();
  }

  // Bind navigation & sidebar collapse
  container.querySelectorAll('.admin-nav-btn[data-admin-view]').forEach(btn => {
    btn.addEventListener('click', () => switchView(btn.dataset.adminView));
  });

  const collapseBtn = document.getElementById('adminCollapseSidebarBtn');
  const layoutGrid = document.getElementById('adminLayoutGrid');
  if (collapseBtn && layoutGrid) {
    collapseBtn.onclick = () => {
      sidebarCollapsed = !sidebarCollapsed;
      layoutGrid.classList.toggle('is-sidebar-collapsed', sidebarCollapsed);
      collapseBtn.innerHTML = sidebarCollapsed ? '&raquo;' : '&laquo;';
    };
  }

  const mobileNavBtn = document.getElementById('adminMobileNavBtn');
  const sidebarEl = document.getElementById('adminSidebar');
  if (mobileNavBtn && sidebarEl) {
    mobileNavBtn.onclick = () => sidebarEl.classList.toggle('is-mobile-open');
  }

  const signOutBtn = document.getElementById('adminSignOutBtn');
  if (signOutBtn) {
    signOutBtn.onclick = async () => {
      signOutBtn.disabled = true;
      try {
        await api.logout();
      } catch (_) {}
      if (typeof onSignOut === 'function') onSignOut();
      else window.location.href = '/admin';
    };
  }

  async function refreshData() {
    isLoading = true;
    renderCurrentView();
    try {
      const contentRes = await api.getContent(true);
      contentData = contentRes.data || {};
      contentVersion = contentRes.version || 1;

      const jobs = [];
      if (canEnquiries) jobs.push(api.getInbox().then(d => { inboxData = d || []; }));
      if (canContent) {
        jobs.push(api.getMedia().then(d => { mediaData = d || []; }));
        jobs.push(api.getActivity().then(d => { activityData = d || []; }));
      }
      if (isAdmin) {
        jobs.push(api.getUsers().then(d => { usersData = d || []; }));
      }
      await Promise.all(jobs);

      const badge = document.getElementById('sidebarNewLeadsBadge');
      if (badge) {
        const newCount = inboxData.filter(x => x.status === 'New').length;
        badge.textContent = String(newCount);
        badge.style.display = newCount > 0 ? 'inline-block' : 'none';
      }
    } catch (err) {
      if (err.status === 401) {
        showNotice('Your session has expired. Please sign in again.', 'error');
        setTimeout(() => { if (onSignOut) onSignOut(); }, 1000);
        return;
      }
      showNotice(err.message || 'Error loading workspace data.', 'error');
    } finally {
      isLoading = false;
      renderCurrentView();
    }
  }

  function renderCurrentView() {
    const sub = document.getElementById('adminSubviewContainer');
    if (!sub) return;

    if (isLoading && !Object.keys(contentData).length) {
      sub.innerHTML = `
        <div class="card" style="padding: 24px; display: flex; flex-direction: column; gap: 14px;">
          <div class="admin-skeleton" style="width: 40%; height: 22px;"></div>
          <div class="admin-skeleton" style="width: 100%; height: 48px;"></div>
          <div class="admin-skeleton" style="width: 100%; height: 48px;"></div>
          <div class="admin-skeleton" style="width: 85%; height: 48px;"></div>
        </div>
      `;
      return;
    }

    switch (currentView) {
      case 'dashboard': renderDashboard(sub); break;
      case 'enquiries': renderEnquiriesView(sub); break;
      case 'courses': renderListCrudView(sub, 'courses'); break;
      case 'services': renderListCrudView(sub, 'services'); break;
      case 'programs': renderListCrudView(sub, 'programs'); break;
      case 'faqs': renderListCrudView(sub, listState.faqTab); break;
      case 'testimonials': renderListCrudView(sub, 'testimonials'); break;
      case 'team': renderListCrudView(sub, 'teamMembers'); break;
      case 'media': renderMediaView(sub); break;
      case 'users': renderUsersView(sub); break;
      case 'password': renderChangePasswordView(sub); break;
      case 'settings': renderSettingsAndBackupView(sub); break;
      case 'activity': renderActivityView(sub); break;
      case 'help': renderHelpView(sub); break;
      default: renderDashboard(sub);
    }
  }

  // =========================================================================
  // 1. DASHBOARD VIEW
  // =========================================================================
  function renderDashboard(sub) {
    const courses = contentData.courses || [];
    const services = contentData.services || [];
    const programs = contentData.programs || [];
    const newLeads = inboxData.filter(x => x.status === 'New').length;
    const closedLeads = inboxData.filter(x => x.status === 'Closed').length;

    sub.innerHTML = `
      <div style="display: flex; flex-direction: column; gap: 22px;">
        <div class="card" style="padding: 26px; background: linear-gradient(135deg, #1571ba 0%, #0071bc 100%); color: #ffffff;">
          <div style="font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.08em; color: rgba(255,255,255,0.88);">Staff Overview</div>
          <h2 style="color: #ffffff; margin: 6px 0 8px;">Welcome back, ${escapeHTML(user.name || user.username)}</h2>
          <p style="color: #ffffff !important; opacity: 0.94; max-width: 680px; margin: 0; font-size: 0.9375rem; line-height: 1.55;">
            Signed in as <strong>${escapeHTML(role)}</strong>. Manage curriculum offerings, respond to admissions leads, and publish live updates.
          </p>
        </div>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(185px, 1fr)); gap: 16px;">
          ${canEnquiries ? `
            <div class="card" style="padding: 20px; border-left: 4px solid var(--primary);">
              <div style="font-size: 0.8125rem; color: var(--color-muted); font-weight: 600;">Total Enquiries</div>
              <div style="font-size: 1.875rem; font-weight: 700; margin: 4px 0;">${inboxData.length}</div>
              <div style="font-size: 0.75rem; color: var(--color-muted);">${newLeads} new &bull; ${closedLeads} closed</div>
            </div>
          ` : ''}
          <div class="card" style="padding: 20px; border-left: 4px solid #0d9488;">
            <div style="font-size: 0.8125rem; color: var(--color-muted); font-weight: 600;">Modular Courses</div>
            <div style="font-size: 1.875rem; font-weight: 700; margin: 4px 0;">${courses.length}</div>
            <div style="font-size: 0.75rem; color: var(--color-muted);">Content v${contentVersion}</div>
          </div>
          <div class="card" style="padding: 20px; border-left: 4px solid #6366f1;">
            <div style="font-size: 0.8125rem; color: var(--color-muted); font-weight: 600;">Services &amp; Programs</div>
            <div style="font-size: 1.875rem; font-weight: 700; margin: 4px 0;">${services.length + programs.length}</div>
            <div style="font-size: 0.75rem; color: var(--color-muted);">${services.length} services &bull; ${programs.length} tracks</div>
          </div>
        </div>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px;">
          ${canEnquiries ? `
            <div class="card" style="padding: 22px;">
              <h3 style="margin: 0 0 6px; font-size: 1.0625rem;">Admissions Inbox</h3>
              <p style="font-size: 0.875rem; color: var(--color-muted); margin-bottom: 14px;">Review incoming student leads and export CSV reports.</p>
              <button type="button" class="btn btn-primary btn-sm btn-pill" data-jump="enquiries">Open Inbox &rarr;</button>
            </div>
          ` : ''}
          ${canContent ? `
            <div class="card" style="padding: 22px;">
              <h3 style="margin: 0 0 6px; font-size: 1.0625rem;">Manage Courses</h3>
              <p style="font-size: 0.875rem; color: var(--color-muted); margin-bottom: 14px;">Add new courses, edit weekly syllabi, and update tools.</p>
              <button type="button" class="btn btn-secondary btn-sm btn-pill" data-jump="courses">Edit Courses &rarr;</button>
            </div>
          ` : ''}
          <div class="card" style="padding: 22px;">
            <h3 style="margin: 0 0 6px; font-size: 1.0625rem;">Portal Guide &amp; Tour</h3>
            <p style="font-size: 0.875rem; color: var(--color-muted); margin-bottom: 14px;">Launch the quick walkthrough or view keyboard shortcuts.</p>
            <button type="button" class="btn btn-secondary btn-sm btn-pill" data-jump="help">Open Help &rarr;</button>
          </div>
        </div>
      </div>
    `;

    sub.querySelectorAll('[data-jump]').forEach(btn => {
      btn.onclick = () => switchView(btn.dataset.jump);
    });
  }

  // =========================================================================
  // 2. ADMISSIONS INBOX VIEW (Search, Filter, Status, Notes, CSV Export, Bulk/Soft Delete)
  // =========================================================================
  function renderEnquiriesView(sub) {
    const q = listState.search.trim().toLowerCase();
    const filtered = inboxData.filter(item => {
      if (listState.filter !== 'all' && item.status !== listState.filter) return false;
      if (q) {
        const hay = `${item.id} ${item.name} ${item.email} ${item.phone} ${item.interest} ${item.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const totalPages = Math.max(1, Math.ceil(filtered.length / listState.pageSize));
    if (listState.page > totalPages) listState.page = totalPages;
    const paged = filtered.slice((listState.page - 1) * listState.pageSize, listState.page * listState.pageSize);

    sub.innerHTML = `
      <div style="display: flex; flex-direction: column; gap: 16px;">
        <div class="card" style="padding: 16px; display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between;">
          <div style="display: flex; flex-wrap: wrap; gap: 10px; flex: 1;">
            <input type="search" id="enqSearchInput" class="form-input" value="${escapeHTML(listState.search)}" placeholder="Search by name, ref ID, phone, or course..." style="min-width: 220px; flex: 1;">
            <select id="enqStatusFilter" class="form-input" style="width: 160px;">
              <option value="all" ${listState.filter === 'all' ? 'selected' : ''}>All Statuses</option>
              <option value="New" ${listState.filter === 'New' ? 'selected' : ''}>New</option>
              <option value="Contacted" ${listState.filter === 'Contacted' ? 'selected' : ''}>Contacted</option>
              <option value="Closed" ${listState.filter === 'Closed' ? 'selected' : ''}>Closed</option>
            </select>
          </div>
          <div style="display: flex; gap: 8px; flex-wrap: wrap;">
            <a href="/api/admin/enquiries/csv" class="btn btn-secondary btn-sm" download>Export CSV</a>
            ${isAdmin && listState.selected.size > 0 ? `<button type="button" id="bulkDelEnqBtn" class="btn btn-sm admin-btn-danger">Delete Selected (${listState.selected.size})</button>` : ''}
            <button type="button" id="refreshEnqBtn" class="btn btn-ghost btn-sm">Refresh</button>
          </div>
        </div>

        ${!paged.length ? `
          <div class="card" style="padding: 48px 24px; text-align: center;">
            <h3>No enquiries match</h3>
            <p style="color: var(--color-muted); margin-bottom: 16px;">Submitted enquiries from the public Contact page appear here.</p>
            <button type="button" id="clearEnqSearchBtn" class="btn btn-secondary btn-sm btn-pill">Clear filters</button>
          </div>
        ` : `
          <div style="display: flex; flex-direction: column; gap: 14px;">
            ${paged.map(item => `
              <div class="card" style="padding: 20px; border-left: 4px solid ${item.status === 'New' ? '#10b981' : (item.status === 'Contacted' ? '#f59e0b' : '#64748b')};">
                <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: start; gap: 12px;">
                  <div style="display: flex; gap: 12px; align-items: start;">
                    ${isAdmin ? `<input type="checkbox" class="enq-bulk-cb" data-id="${escapeHTML(item.id)}" ${listState.selected.has(item.id) ? 'checked' : ''} aria-label="Select ${escapeHTML(item.name)}" style="margin-top: 5px; width: 17px; height: 17px;">` : ''}
                    <div>
                      <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                        <strong style="font-size: 1.0625rem;">${escapeHTML(item.name)}</strong>
                        <span class="badge" style="background: var(--primary-soft); color: var(--primary); font-family: monospace; font-size: 0.75rem; padding: 2px 8px; border-radius: 6px;">${escapeHTML(item.id)}</span>
                        <span class="admin-badge ${item.status === 'New' ? 'admin-badge-published' : 'admin-badge-draft'}">${escapeHTML(item.status)}</span>
                      </div>
                      <div style="font-size: 0.875rem; color: var(--color-muted); margin-top: 4px;">
                        ${escapeHTML(item.interest || 'General')} &bull; ${escapeHTML(item.mode || 'Hybrid')} &bull; ${escapeHTML(item.phone || '')} &bull; ${escapeHTML(item.email || '')}
                      </div>
                    </div>
                  </div>

                  <div style="display: flex; align-items: center; gap: 8px;">
                    <select class="form-input enq-status-sel" data-id="${escapeHTML(item.id)}" aria-label="Status for ${escapeHTML(item.name)}" style="padding: 6px 10px;">
                      <option value="New" ${item.status === 'New' ? 'selected' : ''}>New</option>
                      <option value="Contacted" ${item.status === 'Contacted' ? 'selected' : ''}>Contacted</option>
                      <option value="Closed" ${item.status === 'Closed' ? 'selected' : ''}>Closed</option>
                    </select>
                    ${isAdmin ? `<button type="button" class="btn btn-sm admin-btn-danger enq-del-btn" data-id="${escapeHTML(item.id)}" data-name="${escapeHTML(item.name)}">Delete</button>` : ''}
                  </div>
                </div>

                ${item.notes ? `<div style="margin-top: 12px; padding: 10px 12px; background: var(--color-paper); border-radius: 8px; font-size: 0.875rem;"><strong>Candidate note:</strong> ${escapeHTML(item.notes)}</div>` : ''}

                <div style="margin-top: 12px; display: flex; gap: 8px; flex-wrap: wrap;">
                  <input type="text" class="form-input enq-note-input" data-id="${escapeHTML(item.id)}" value="${escapeHTML(item.staffNotes || '')}" placeholder="Add internal counselor follow-up note..." style="flex: 1; min-width: 220px;">
                  <button type="button" class="btn btn-secondary btn-sm enq-save-note-btn" data-id="${escapeHTML(item.id)}">Save Note</button>
                </div>
              </div>
            `).join('')}
          </div>

          ${renderPaginationHTML(totalPages)}
        `}
      </div>
    `;

    const sIn = document.getElementById('enqSearchInput');
    if (sIn) sIn.oninput = () => { listState.search = sIn.value; listState.page = 1; renderEnquiriesView(sub); };
    const stF = document.getElementById('enqStatusFilter');
    if (stF) stF.onchange = () => { listState.filter = stF.value; listState.page = 1; renderEnquiriesView(sub); };
    const rBtn = document.getElementById('refreshEnqBtn');
    if (rBtn) rBtn.onclick = refreshData;
    const clrBtn = document.getElementById('clearEnqSearchBtn');
    if (clrBtn) clrBtn.onclick = () => { listState.search = ''; listState.filter = 'all'; renderEnquiriesView(sub); };

    sub.querySelectorAll('.enq-bulk-cb').forEach(cb => {
      cb.onchange = () => {
        if (cb.checked) listState.selected.add(cb.dataset.id);
        else listState.selected.delete(cb.dataset.id);
        renderEnquiriesView(sub);
      };
    });

    const bulkBtn = document.getElementById('bulkDelEnqBtn');
    if (bulkBtn) {
      bulkBtn.onclick = () => openConfirmDialog(
        `Delete ${listState.selected.size} selected enquiries?`,
        'They will be moved to trash where they can be restored if needed.',
        async () => {
          await api.bulkDeleteEnquiries(Array.from(listState.selected));
          listState.selected.clear();
          showNotice('Selected enquiries moved to trash.', 'success');
          await refreshData();
        }
      );
    }

    sub.querySelectorAll('.enq-status-sel').forEach(sel => {
      sel.onchange = async () => {
        try {
          await api.updateStatus(sel.dataset.id, sel.value);
          showNotice(`Status updated to ${sel.value}.`, 'success');
          await refreshData();
        } catch (err) {
          showNotice(err.message, 'error');
        }
      };
    });

    sub.querySelectorAll('.enq-save-note-btn').forEach(btn => {
      btn.onclick = async () => {
        const inp = sub.querySelector(`.enq-note-input[data-id="${btn.dataset.id}"]`);
        try {
          await api.updateEnquiryNote(btn.dataset.id, inp ? inp.value : '');
          showNotice('Counselor note saved.', 'success');
          await refreshData();
        } catch (err) {
          showNotice(err.message, 'error');
        }
      };
    });

    sub.querySelectorAll('.enq-del-btn').forEach(btn => {
      btn.onclick = () => openConfirmDialog(
        `Delete enquiry "${btn.dataset.name}" (${btn.dataset.id})?`,
        'You can undo this deletion for 8 seconds after confirming.',
        async () => {
          const res = await api.deleteEnquiry(btn.dataset.id);
          await refreshData();
          if (res.trashId) showUndoToast(btn.dataset.name, res.trashId);
        }
      );
    });

    bindPaginationEvents(sub, () => renderEnquiriesView(sub));
  }

  // =========================================================================
  // 3. UNIFIED CONTENT LIST CRUD VIEW (Courses, Services, Programs, FAQs, Testimonials, Team)
  // =========================================================================
  function getItemTitle(section, item, idx) {
    if (section === 'faqs' || section === 'contactFAQs') return item.q || `FAQ #${idx + 1}`;
    if (section === 'testimonials') return `${item.author || 'Anonymous'} (${item.role || 'Learner'})`;
    return item.title || item.name || item.id || `Item #${idx + 1}`;
  }

  function getItemSubtitle(section, item) {
    if (section === 'courses') return `${item.category || ''} • ${item.level || ''} • ${item.duration || ''} • ${item.mode || ''}`;
    if (section === 'services') return `${item.category || 'Offering'} • ${(item.shortDesc || '').slice(0, 80)}`;
    if (section === 'programs') return `${item.duration || ''} • ${(item.roadmap || []).length} monthly milestones`;
    if (section === 'faqs' || section === 'contactFAQs') return `${item.faqCategory || (section === 'faqs' ? 'General' : 'Admissions')} • ${(item.a || '').slice(0, 85)}`;
    if (section === 'testimonials') return (item.text || '').slice(0, 90);
    if (section === 'teamMembers') return `${item.role || ''} • ${(item.bio || '').slice(0, 80)}`;
    return '';
  }

  function getPublicUrl(section, item) {
    if (item.published === false) return null;
    if (section === 'courses' && item.id) return `/courses/${item.id}`;
    if (section === 'services' && item.id) return `/services/${item.id}`;
    if (section === 'programs' && item.id) return `/programs/${item.id}`;
    if (section === 'faqs' || section === 'contactFAQs') return '/faq';
    if (section === 'teamMembers') return '/about';
    return '/';
  }

  function renderListCrudView(sub, sectionKey) {
    const rawItems = contentData[sectionKey] || [];
    const q = listState.search.trim().toLowerCase();

    const indexed = rawItems.map((item, origIdx) => ({ item, origIdx }));
    const categories = sectionKey === 'courses'
      ? Array.from(new Set(rawItems.map(i => i.category).filter(Boolean)))
      : (sectionKey === 'services' ? Array.from(new Set(rawItems.map(i => i.category).filter(Boolean))) : []);

    let filtered = indexed.filter(({ item, origIdx }) => {
      if (listState.filter !== 'all') {
        if (listState.filter === '__draft' && item.published !== false) return false;
        else if (listState.filter !== '__draft' && item.category !== listState.filter) return false;
      }
      if (q) {
        const hay = `${getItemTitle(sectionKey, item, origIdx)} ${getItemSubtitle(sectionKey, item)} ${item.id || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (listState.sort === 'alpha') {
      filtered.sort((a, b) => getItemTitle(sectionKey, a.item, a.origIdx).localeCompare(getItemTitle(sectionKey, b.item, b.origIdx)));
    } else if (listState.sort === 'alpha_desc') {
      filtered.sort((a, b) => getItemTitle(sectionKey, b.item, b.origIdx).localeCompare(getItemTitle(sectionKey, a.item, a.origIdx)));
    }

    const totalPages = Math.max(1, Math.ceil(filtered.length / listState.pageSize));
    if (listState.page > totalPages) listState.page = totalPages;
    const paged = filtered.slice((listState.page - 1) * listState.pageSize, listState.page * listState.pageSize);

    sub.innerHTML = `
      <div style="display: flex; flex-direction: column; gap: 16px;">
        ${(sectionKey === 'faqs' || sectionKey === 'contactFAQs') ? `
          <div style="display: flex; gap: 8px;">
            <button type="button" class="btn btn-sm ${sectionKey === 'faqs' ? 'btn-primary' : 'btn-secondary'} btn-pill" data-faq-tab="faqs">General &amp; Course FAQs (${(contentData.faqs || []).length})</button>
            <button type="button" class="btn btn-sm ${sectionKey === 'contactFAQs' ? 'btn-primary' : 'btn-secondary'} btn-pill" data-faq-tab="contactFAQs">Admissions &amp; Contact FAQs (${(contentData.contactFAQs || []).length})</button>
          </div>
        ` : ''}

        <!-- Toolbar -->
        <div class="card" style="padding: 16px; display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between;">
          <div style="display: flex; flex-wrap: wrap; gap: 10px; flex: 1;">
            <input type="search" id="crudSearchInput" class="form-input" value="${escapeHTML(listState.search)}" placeholder="Search ${escapeHTML(sectionKey)}..." style="min-width: 210px; flex: 1;">
            ${categories.length ? `
              <select id="crudFilterSelect" class="form-input" style="width: 170px;">
                <option value="all">All Categories</option>
                ${categories.map(c => `<option value="${escapeHTML(c)}" ${listState.filter === c ? 'selected' : ''}>${escapeHTML(c)}</option>`).join('')}
                <option value="__draft" ${listState.filter === '__draft' ? 'selected' : ''}>Drafts only</option>
              </select>
            ` : ''}
            <select id="crudSortSelect" class="form-input" style="width: 160px;">
              <option value="order" ${listState.sort === 'order' ? 'selected' : ''}>Display Order</option>
              <option value="alpha" ${listState.sort === 'alpha' ? 'selected' : ''}>Title A-Z</option>
              <option value="alpha_desc" ${listState.sort === 'alpha_desc' ? 'selected' : ''}>Title Z-A</option>
            </select>
          </div>

          <div style="display: flex; gap: 8px; flex-wrap: wrap;">
            ${isAdmin && listState.selected.size > 0 ? `<button type="button" id="crudBulkDeleteBtn" class="btn btn-sm admin-btn-danger">Delete Selected (${listState.selected.size})</button>` : ''}
            <button type="button" id="crudAddNewBtn" class="btn btn-primary btn-sm btn-pill">+ Add New</button>
          </div>
        </div>

        <!-- List -->
        ${!paged.length ? `
          <div class="card" style="padding: 48px 24px; text-align: center;">
            <h3>No entries found</h3>
            <p style="color: var(--color-muted); margin-bottom: 16px;">Try clearing your search or create a new entry.</p>
            <button type="button" id="crudEmptyAddBtn" class="btn btn-primary btn-sm btn-pill">+ Add New Entry</button>
          </div>
        ` : `
          <div id="crudRowsContainer" style="display: flex; flex-direction: column; gap: 10px;">
            ${paged.map(({ item, origIdx }) => {
              const title = getItemTitle(sectionKey, item, origIdx);
              const subText = getItemSubtitle(sectionKey, item);
              const isPublished = item.published !== false;
              const isPlaceholder = Boolean(item.is_placeholder);
              const rowKey = String(item.id || origIdx);
              const isHighlighted = highlightKey && highlightKey === rowKey;

              return `
                <div class="card admin-drag-row ${isHighlighted ? 'admin-row-highlight' : ''}" draggable="${listState.sort === 'order' && !q}" data-orig-idx="${origIdx}" data-row-key="${escapeHTML(rowKey)}" style="padding: 16px 18px; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px;">
                  <div style="display: flex; align-items: center; gap: 12px; min-width: 0; flex: 1;">
                    ${isAdmin ? `<input type="checkbox" class="crud-bulk-cb" data-orig-idx="${origIdx}" ${listState.selected.has(origIdx) ? 'checked' : ''} aria-label="Select ${escapeHTML(title)}" style="width: 17px; height: 17px; flex-shrink: 0;">` : ''}
                    <span title="Drag to reorder" style="cursor: grab; color: var(--color-muted); font-size: 1rem; user-select: none;">&#8942;&#8942;</span>
                    <div style="min-width: 0; flex: 1; cursor: pointer;" class="crud-read-trigger" data-orig-idx="${origIdx}">
                      <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                        <strong style="font-size: 1rem; color: var(--color-ink);">${escapeHTML(title)}</strong>
                        ${item.id ? `<span style="font-family: monospace; font-size: 0.75rem; color: var(--color-muted);">#${escapeHTML(item.id)}</span>` : ''}
                        <span class="admin-badge ${isPublished ? 'admin-badge-published' : 'admin-badge-draft'}">${isPublished ? 'Published' : 'Draft'}</span>
                        ${isPlaceholder ? `<span class="admin-badge admin-badge-placeholder">Placeholder</span>` : ''}
                      </div>
                      <div style="font-size: 0.875rem; color: var(--color-muted); margin-top: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                        ${escapeHTML(subText)}
                      </div>
                    </div>
                  </div>

                  <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                    <button type="button" class="btn btn-ghost btn-sm crud-move-up" data-orig-idx="${origIdx}" title="Move up" aria-label="Move ${escapeHTML(title)} up">&uarr;</button>
                    <button type="button" class="btn btn-ghost btn-sm crud-move-dn" data-orig-idx="${origIdx}" title="Move down" aria-label="Move ${escapeHTML(title)} down">&darr;</button>
                    <button type="button" class="btn btn-ghost btn-sm crud-toggle-pub" data-orig-idx="${origIdx}" title="Toggle Publish/Draft">${isPublished ? 'Unpublish' : 'Publish'}</button>
                    <button type="button" class="btn btn-secondary btn-sm crud-dup-btn" data-orig-idx="${origIdx}" title="Duplicate entry">Duplicate</button>
                    <button type="button" class="btn btn-secondary btn-sm crud-edit-btn" data-orig-idx="${origIdx}">Edit</button>
                    <button type="button" class="btn btn-sm admin-btn-danger crud-del-btn" data-orig-idx="${origIdx}" data-title="${escapeHTML(title)}">Delete</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          ${renderPaginationHTML(totalPages)}
        `}
      </div>
    `;

    sub.querySelectorAll('[data-faq-tab]').forEach(b => {
      b.onclick = () => {
        listState.faqTab = b.dataset.faqTab;
        listState.page = 1;
        listState.selected.clear();
        renderListCrudView(sub, listState.faqTab);
      };
    });

    const sIn = document.getElementById('crudSearchInput');
    if (sIn) sIn.oninput = () => { listState.search = sIn.value; listState.page = 1; renderListCrudView(sub, sectionKey); };
    const fSel = document.getElementById('crudFilterSelect');
    if (fSel) fSel.onchange = () => { listState.filter = fSel.value; listState.page = 1; renderListCrudView(sub, sectionKey); };
    const sortSel = document.getElementById('crudSortSelect');
    if (sortSel) sortSel.onchange = () => { listState.sort = sortSel.value; renderListCrudView(sub, sectionKey); };

    const addBtn = document.getElementById('crudAddNewBtn');
    const emptyAdd = document.getElementById('crudEmptyAddBtn');
    if (addBtn) addBtn.onclick = () => openEntityDrawer(sectionKey, null, null);
    if (emptyAdd) emptyAdd.onclick = () => openEntityDrawer(sectionKey, null, null);

    sub.querySelectorAll('.crud-bulk-cb').forEach(cb => {
      cb.onchange = () => {
        const idx = Number(cb.dataset.origIdx);
        if (cb.checked) listState.selected.add(idx);
        else listState.selected.delete(idx);
        renderListCrudView(sub, sectionKey);
      };
    });

    const bulkDel = document.getElementById('crudBulkDeleteBtn');
    if (bulkDel) {
      bulkDel.onclick = () => openConfirmDialog(
        `Delete ${listState.selected.size} selected items from ${sectionKey}?`,
        'Deleted items move to the undo trash log.',
        async () => {
          const res = await api.bulkDeleteContent(sectionKey, Array.from(listState.selected), contentVersion);
          contentData = res.data;
          contentVersion = res.version;
          listState.selected.clear();
          showNotice('Bulk deletion completed.', 'success');
          renderCurrentView();
        }
      );
    }

    // Read Detail Drawer on row click
    sub.querySelectorAll('.crud-read-trigger').forEach(el => {
      el.onclick = () => {
        const idx = Number(el.dataset.origIdx);
        openReadDrawer(sectionKey, rawItems[idx], idx);
      };
    });

    // Edit Drawer
    sub.querySelectorAll('.crud-edit-btn').forEach(btn => {
      btn.onclick = () => {
        const idx = Number(btn.dataset.origIdx);
        openEntityDrawer(sectionKey, rawItems[idx], idx);
      };
    });

    // Duplicate
    sub.querySelectorAll('.crud-dup-btn').forEach(btn => {
      btn.onclick = async () => {
        const idx = Number(btn.dataset.origIdx);
        const clone = JSON.parse(JSON.stringify(rawItems[idx]));
        if (clone.id) clone.id = `${clone.id}-copy-${Date.now().toString(36).slice(-4)}`;
        if (clone.title) clone.title = `${clone.title} (Copy)`;
        else if (clone.name) clone.name = `${clone.name} (Copy)`;
        else if (clone.q) clone.q = `${clone.q} (Copy)`;
        try {
          const res = await api.createContentItem(sectionKey, clone, contentVersion);
          contentData = res.data;
          contentVersion = res.version;
          highlightKey = String(clone.id || res.data[sectionKey].length - 1);
          showNotice('Duplicated entry created.', 'success');
          renderCurrentView();
        } catch (err) {
          showNotice(err.message, 'error');
        }
      };
    });

    // Inline Publish Toggle
    sub.querySelectorAll('.crud-toggle-pub').forEach(btn => {
      btn.onclick = async () => {
        const idx = Number(btn.dataset.origIdx);
        const updated = JSON.parse(JSON.stringify(rawItems[idx]));
        updated.published = updated.published === false ? true : false;
        try {
          const res = await api.updateContentItem(sectionKey, updated, contentVersion, updated.id || null, idx);
          contentData = res.data;
          contentVersion = res.version;
          showNotice(`Marked as ${updated.published ? 'Published' : 'Draft'}.`, 'success');
          renderCurrentView();
        } catch (err) {
          showNotice(err.message, 'error');
        }
      };
    });

    // Move Up / Down Reorder
    async function reorderItems(fromIdx, toIdx) {
      if (toIdx < 0 || toIdx >= rawItems.length || fromIdx === toIdx) return;
      const copy = [...rawItems];
      const [moved] = copy.splice(fromIdx, 1);
      copy.splice(toIdx, 0, moved);
      try {
        const res = await api.saveContentSection(sectionKey, copy, contentVersion);
        contentData[sectionKey] = copy;
        contentVersion = res.version;
        showNotice('Order updated and published.', 'success');
        renderCurrentView();
      } catch (err) {
        showNotice(err.message, 'error');
      }
    }

    sub.querySelectorAll('.crud-move-up').forEach(btn => {
      btn.onclick = () => reorderItems(Number(btn.dataset.origIdx), Number(btn.dataset.origIdx) - 1);
    });
    sub.querySelectorAll('.crud-move-dn').forEach(btn => {
      btn.onclick = () => reorderItems(Number(btn.dataset.origIdx), Number(btn.dataset.origIdx) + 1);
    });

    // Drag & Drop reorder
    let dragFromIdx = null;
    sub.querySelectorAll('.admin-drag-row[draggable="true"]').forEach(row => {
      row.addEventListener('dragstart', () => {
        dragFromIdx = Number(row.dataset.origIdx);
        row.classList.add('is-dragging');
      });
      row.addEventListener('dragend', () => row.classList.remove('is-dragging'));
      row.addEventListener('dragover', (e) => e.preventDefault());
      row.addEventListener('drop', (e) => {
        e.preventDefault();
        const dropToIdx = Number(row.dataset.origIdx);
        if (dragFromIdx !== null && dragFromIdx !== dropToIdx) {
          reorderItems(dragFromIdx, dropToIdx);
        }
      });
    });

    // Soft Delete with Confirm Dialog & 8s Undo Toast
    sub.querySelectorAll('.crud-del-btn').forEach(btn => {
      btn.onclick = () => {
        const idx = Number(btn.dataset.origIdx);
        const item = rawItems[idx];
        openConfirmDialog(
          `Delete "${btn.dataset.title}"?`,
          'It will be removed from the public site immediately. You can undo for 8 seconds.',
          async () => {
            const res = await api.deleteContentItem(sectionKey, contentVersion, item.id || null, idx);
            contentData = res.data;
            contentVersion = res.version;
            renderCurrentView();
            if (res.trashId) showUndoToast(btn.dataset.title, res.trashId);
          }
        );
      };
    });

    bindPaginationEvents(sub, () => renderListCrudView(sub, sectionKey));
  }

  function renderPaginationHTML(totalPages) {
    if (totalPages <= 1) return '';
    return `
      <div style="display: flex; justify-content: center; align-items: center; gap: 10px; margin-top: 8px;">
        <button type="button" class="btn btn-secondary btn-sm admin-page-prev" ${listState.page <= 1 ? 'disabled' : ''}>&larr; Prev</button>
        <span style="font-size: 0.875rem; font-weight: 600;">Page ${listState.page} of ${totalPages}</span>
        <button type="button" class="btn btn-secondary btn-sm admin-page-next" ${listState.page >= totalPages ? 'disabled' : ''}>Next &rarr;</button>
      </div>
    `;
  }

  function bindPaginationEvents(sub, rerender) {
    const prev = sub.querySelector('.admin-page-prev');
    const next = sub.querySelector('.admin-page-next');
    if (prev) prev.onclick = () => { if (listState.page > 1) { listState.page--; rerender(); } };
    if (next) next.onclick = () => { listState.page++; rerender(); };
  }

  // =========================================================================
  // 4. READ DETAIL DRAWER
  // =========================================================================
  function openReadDrawer(sectionKey, item, origIdx) {
    const title = getItemTitle(sectionKey, item, origIdx);
    const liveUrl = getPublicUrl(sectionKey, item);
    const backdrop = createDrawerBackdrop(`
      <div style="display: flex; justify-content: space-between; align-items: start; gap: 12px; margin-bottom: 18px; border-bottom: 1px solid var(--color-line); padding-bottom: 14px;">
        <div>
          <span class="admin-badge ${item.published !== false ? 'admin-badge-published' : 'admin-badge-draft'}">${item.published !== false ? 'Published' : 'Draft'}</span>
          <h2 style="margin: 8px 0 0; font-size: 1.375rem;">${escapeHTML(title)}</h2>
        </div>
        <button type="button" id="closeDrawerBtn" class="btn btn-ghost btn-sm">&times; Close</button>
      </div>

      <div style="display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 20px;">
        <button type="button" id="drawerEditBtn" class="btn btn-primary btn-sm btn-pill">Edit Entry</button>
        ${liveUrl ? `<a href="${escapeHTML(liveUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm btn-pill">View on site &rarr;</a>` : ''}
      </div>

      <div style="display: flex; flex-direction: column; gap: 14px; font-size: 0.9375rem;">
        ${Object.entries(item).map(([k, v]) => `
          <div style="padding: 12px; background: var(--color-paper); border-radius: 8px; border: 1px solid var(--color-line);">
            <div style="font-size: 0.75rem; font-weight: 700; text-transform: uppercase; color: var(--color-muted); margin-bottom: 4px;">${escapeHTML(k)}</div>
            <div style="color: var(--color-ink); word-break: break-word;">${typeof v === 'object' ? `<pre style="margin:0; white-space:pre-wrap; font-size:0.8125rem;">${escapeHTML(JSON.stringify(v, null, 2))}</pre>` : escapeHTML(String(v))}</div>
          </div>
        `).join('')}
      </div>
    `);

    backdrop.querySelector('#closeDrawerBtn').onclick = () => backdrop.remove();
    backdrop.querySelector('#drawerEditBtn').onclick = () => {
      backdrop.remove();
      openEntityDrawer(sectionKey, item, origIdx);
    };
  }

  // =========================================================================
  // 5. CREATE / EDIT SLIDE-OVER FORM DRAWER (Including Course Syllabus Builder & Tools Picker)
  // =========================================================================
  const AVAILABLE_TOOLS = [
    'Python', 'JavaScript', 'TypeScript', 'HTML/CSS', 'React', 'Node.js', 'Express',
    'MongoDB', 'PostgreSQL', 'SQL', 'FastAPI', 'Flutter', 'Dart', 'Firebase',
    'Docker', 'Kubernetes', 'AWS', 'Linux', 'Git', 'Terraform', 'Figma', 'TensorFlow', 'Vite'
  ];

  function openEntityDrawer(sectionKey, existingItem = null, origIdx = null) {
    const isEdit = existingItem !== null;
    const item = isEdit ? JSON.parse(JSON.stringify(existingItem)) : getBlankTemplate(sectionKey);
    let dirty = false;

    const backdrop = createDrawerBackdrop('');
    const panel = backdrop.querySelector('.admin-drawer-panel');

    function tryClose() {
      if (dirty && !window.confirm('You have unsaved changes. Discard and close this form?')) return;
      backdrop.remove();
    }

    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) tryClose(); });

    function renderForm(errorMsg = '') {
      panel.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 18px; border-bottom: 1px solid var(--color-line); padding-bottom: 14px;">
          <h2 style="margin: 0; font-size: 1.375rem;">${isEdit ? 'Edit Entry' : 'Add New Entry'} <span style="font-size: 0.875rem; color: var(--color-muted);">(${escapeHTML(sectionKey)})</span></h2>
          <button type="button" id="drawerCancelBtn" class="btn btn-ghost btn-sm">&times; Close</button>
        </div>

        ${errorMsg ? `<div style="padding: 12px 14px; border-radius: 8px; background: #fef2f2; border: 1px solid #fecaca; color: #991b1b; margin-bottom: 16px; font-weight: 600;">${escapeHTML(errorMsg)}</div>` : ''}

        <form id="entityCrudForm" style="display: flex; flex-direction: column; gap: 16px;">
          ${buildFieldsHTML(sectionKey, item)}

          <div style="position: sticky; bottom: 0; background: #ffffff; padding: 14px 0 4px; border-top: 1px solid var(--color-line); display: flex; justify-content: flex-end; gap: 10px;">
            <button type="button" id="formCancelBtn" class="btn btn-secondary btn-pill">Cancel</button>
            <button type="submit" id="formSaveBtn" class="btn btn-primary btn-pill">${isEdit ? 'Save Changes' : 'Create Entry'}</button>
          </div>
        </form>
      `;

      const form = panel.querySelector('#entityCrudForm');
      form.addEventListener('input', () => { dirty = true; });
      form.addEventListener('change', () => { dirty = true; });

      panel.querySelector('#drawerCancelBtn').onclick = tryClose;
      panel.querySelector('#formCancelBtn').onclick = tryClose;

      // Wire Course & Service Builders (5-Stage Syllabus, Tools Picker, Outcomes, Course FAQs)
      if (sectionKey === 'courses' || sectionKey === 'services') {
        bindCourseBuilders(panel, item, () => { dirty = true; });
      }

      form.onsubmit = async (e) => {
        e.preventDefault();
        const saveBtn = panel.querySelector('#formSaveBtn');
        const collected = collectFormValues(sectionKey, panel, item, isEdit);
        const valErr = validateFormItem(sectionKey, collected);
        if (valErr) {
          renderForm(valErr);
          return;
        }

        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving...';
        try {
          let res;
          if (isEdit) {
            res = await api.updateContentItem(sectionKey, collected, contentVersion, existingItem.id || null, origIdx);
            highlightKey = String(collected.id || origIdx);
            showNotice('Entry updated and published.', 'success');
          } else {
            res = await api.createContentItem(sectionKey, collected, contentVersion);
            highlightKey = String(collected.id || res.data[sectionKey].length - 1);
            showNotice('New entry created and published.', 'success');
          }
          contentData = res.data;
          contentVersion = res.version;
          dirty = false;
          backdrop.remove();
          renderCurrentView();
        } catch (err) {
          // Preserve user input on error
          Object.assign(item, collected);
          renderForm(err.message || 'Failed to save entry.');
        }
      };
    }

    renderForm();
  }

  const SYLLABUS_STAGES = [
    '1. Foundations & Tooling',
    '2. Core Engineering',
    '3. Integration & Security',
    '4. Deployment & Observability',
    '5. Production Capstone'
  ];

  function defaultFiveStageSyllabus(phaseLabel = 'Weeks') {
    return [
      { stage: SYLLABUS_STAGES[0], week: `${phaseLabel} 1 to 2`, topic: 'Core Foundations & Tooling', items: ['Environment setup', 'Core fundamentals'] },
      { stage: SYLLABUS_STAGES[1], week: `${phaseLabel} 3 to 4`, topic: 'Core Engineering Patterns', items: ['Architecture patterns', 'Core implementation'] },
      { stage: SYLLABUS_STAGES[2], week: `${phaseLabel} 5 to 6`, topic: 'Integration & Security', items: ['Service integration', 'Validation & security'] },
      { stage: SYLLABUS_STAGES[3], week: `${phaseLabel} 7`, topic: 'Deployment & Observability', items: ['Release automation', 'Health diagnostics'] },
      { stage: SYLLABUS_STAGES[4], week: `${phaseLabel} 8`, topic: 'Production Capstone', items: ['End-to-end capstone delivery'] }
    ];
  }

  function getBlankTemplate(sectionKey) {
    if (sectionKey === 'courses') {
      return {
        id: '',
        title: '',
        category: 'Full Stack',
        level: 'Beginner',
        mode: 'Hybrid',
        duration: '8 weeks',
        durationWeeks: 8,
        shortDesc: '',
        tools: ['Git', 'VS Code'],
        outcomes: ['Architect and deploy a practical engineering deliverable'],
        syllabus: defaultFiveStageSyllabus('Weeks'),
        courseFaqs: [],
        color: 'cobalt',
        icon: 'Code2',
        published: true
      };
    }
    if (sectionKey === 'services') {
      return {
        id: '',
        title: '',
        category: 'Practical Training',
        shortDesc: '',
        outcomes: ['Align institutional or cohort requirements with practical engineering workflows'],
        syllabus: defaultFiveStageSyllabus('Phase'),
        published: true
      };
    }
    if (sectionKey === 'programs') {
      return {
        id: '', label: 'Career Track', title: '', duration: '6 months',
        fee: 'Contact admissions for current fees.', modes: ['Full-time', 'Weekend batch'],
        target: ['Fresh graduates', 'Students'], description: '',
        roadmap: [{ month: 1, label: 'Foundations', skills: ['Core basics'], projects: ['Starter project'], tools: ['Git'] }],
        published: true
      };
    }
    if (sectionKey === 'faqs' || sectionKey === 'contactFAQs') return { q: '', a: '', faqCategory: sectionKey === 'faqs' ? 'General & Courses' : 'Admissions', published: true };
    if (sectionKey === 'testimonials') return { id: 'test-' + Date.now().toString(36), author: '', role: '', text: '', is_placeholder: true, published: true };
    if (sectionKey === 'teamMembers') return { name: '', role: '', bio: '', published: true };
    return {};
  }

  function buildFieldsHTML(sectionKey, item) {
    if (sectionKey === 'courses') {
      const syl = item.syllabus || [];
      const tools = item.tools || [];
      const outcomes = item.outcomes || [];
      const cfaqs = item.courseFaqs || [];

      return `
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
          <div>
            <label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Course Title <span style="color:#dc2626;">*</span></label>
            <input type="text" name="title" class="form-input" required value="${escapeHTML(item.title)}" style="width:100%;">
          </div>
          <div>
            <label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">URL Slug <span style="color:#dc2626;">*</span></label>
            <input type="text" name="id" class="form-input" value="${escapeHTML(item.id)}" placeholder="auto-from-title" style="width:100%;">
            <div class="admin-field-help">Lowercase letters, numbers, and hyphens only.</div>
          </div>
        </div>

        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px;">
          <div>
            <label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Track</label>
            <select name="category" class="form-input" style="width:100%;">
              ${['Full Stack', 'Data & AI', 'UI/UX', 'Cloud & DevOps', 'Cybersecurity', 'Programming Basics'].map(c => `<option value="${c}" ${item.category === c ? 'selected' : ''}>${c}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Level</label>
            <select name="level" class="form-input" style="width:100%;">
              ${['Beginner', 'Intermediate', 'Advanced'].map(l => `<option value="${l}" ${item.level === l ? 'selected' : ''}>${l}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Mode</label>
            <select name="mode" class="form-input" style="width:100%;">
              ${['Hybrid', 'Online', 'Offline'].map(m => `<option value="${m}" ${item.mode === m ? 'selected' : ''}>${m}</option>`).join('')}
            </select>
          </div>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
          <div>
            <label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Duration Label <span style="color:#dc2626;">*</span></label>
            <input type="text" name="duration" class="form-input" required value="${escapeHTML(item.duration)}" placeholder="e.g. 12 weeks" style="width:100%;">
          </div>
          <div>
            <label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Duration (Weeks)</label>
            <input type="number" name="durationWeeks" class="form-input" min="1" max="104" value="${Number(item.durationWeeks || 8)}" style="width:100%;">
          </div>
        </div>

        <div>
          <label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Short Summary <span style="color:#dc2626;">*</span></label>
          <textarea name="shortDesc" class="form-input" rows="2" required style="width:100%;">${escapeHTML(item.shortDesc || '')}</textarea>
        </div>

        <!-- Tools Picker with Logo Preview -->
        <div style="padding: 14px; background: var(--color-paper); border: 1px solid var(--color-line); border-radius: 10px;">
          <strong style="display: block; margin-bottom: 8px;">Tools Picker (with logo preview)</strong>
          <div id="courseToolsPreview" class="tool-logo-strip" style="margin-bottom: 10px;">
            ${tools.map(t => getToolBadgeHTML(t)).join('')}
          </div>
          <div style="display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px;">
            ${AVAILABLE_TOOLS.map(t => `
              <button type="button" class="btn btn-sm ${tools.includes(t) ? 'btn-primary' : 'btn-secondary'} tool-pick-btn" data-tool="${escapeHTML(t)}" style="padding: 4px 8px; font-size: 0.75rem;">${escapeHTML(t)}</button>
            `).join('')}
          </div>
          <div style="display: flex; gap: 8px;">
            <input type="text" id="customToolInput" class="form-input" placeholder="Add another tool name..." style="flex:1;">
            <button type="button" id="addCustomToolBtn" class="btn btn-secondary btn-sm">Add Tool</button>
          </div>
        </div>

        <!-- Syllabus Builder -->
        <div style="padding: 14px; background: var(--color-paper); border: 1px solid var(--color-line); border-radius: 10px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
            <strong>5-Stage Syllabus Builder</strong>
            <button type="button" id="addSylModuleBtn" class="btn btn-secondary btn-sm">+ Add Stage Row</button>
          </div>
          <div id="syllabusBuilderRows" style="display: flex; flex-direction: column; gap: 10px;">
            ${syl.map((m, idx) => renderSylRowHTML(m, idx)).join('')}
          </div>
        </div>

        <!-- Outcomes Builder -->
        <div>
          <label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Learning Outcomes (one per line)</label>
          <textarea name="outcomesText" class="form-input" rows="3" style="width:100%;">${escapeHTML(outcomes.join('\n'))}</textarea>
        </div>

        <!-- Per-Course FAQs -->
        <div style="padding: 14px; background: var(--color-paper); border: 1px solid var(--color-line); border-radius: 10px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
            <strong>Course-Specific FAQs (Optional)</strong>
            <button type="button" id="addCourseFaqBtn" class="btn btn-secondary btn-sm">+ Add FAQ</button>
          </div>
          <div id="courseFaqRows" style="display: flex; flex-direction: column; gap: 8px;">
            ${cfaqs.map((f, idx) => renderCourseFaqRowHTML(f, idx)).join('')}
          </div>
        </div>

        <label style="display:flex; align-items:center; gap:8px; font-weight:600;">
          <input type="checkbox" name="published" ${item.published !== false ? 'checked' : ''} style="width:17px; height:17px;">
          Published on live public website
        </label>
      `;
    }

    if (sectionKey === 'services') {
      const syl = (item.syllabus && item.syllabus.length) ? item.syllabus : defaultFiveStageSyllabus('Phase');
      item.syllabus = syl;
      const outcomes = item.outcomes || [];
      return `
        <div>
          <label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Offering Title <span style="color:#dc2626;">*</span></label>
          <input type="text" name="title" class="form-input" required value="${escapeHTML(item.title)}" style="width:100%;">
        </div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
          <div>
            <label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Slug ID</label>
            <input type="text" name="id" class="form-input" value="${escapeHTML(item.id)}" placeholder="auto-from-title" style="width:100%;">
          </div>
          <div>
            <label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Category</label>
            <input type="text" name="category" class="form-input" required value="${escapeHTML(item.category || 'Practical Training')}" style="width:100%;">
          </div>
        </div>
        <div>
          <label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Short Description (Outcome-Driven) <span style="color:#dc2626;">*</span></label>
          <textarea name="shortDesc" class="form-input" rows="3" required style="width:100%;">${escapeHTML(item.shortDesc || '')}</textarea>
        </div>
        <div>
          <label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Competency Outcomes (one per line)</label>
          <textarea name="outcomesText" class="form-input" rows="3" style="width:100%;">${escapeHTML(outcomes.join('\n'))}</textarea>
        </div>
        <div style="padding: 14px; background: var(--color-paper); border: 1px solid var(--color-line); border-radius: 10px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
            <strong>5-Stage Delivery Builder</strong>
            <button type="button" id="addSylModuleBtn" class="btn btn-secondary btn-sm">+ Add Stage Row</button>
          </div>
          <div id="syllabusBuilderRows" style="display: flex; flex-direction: column; gap: 10px;">
            ${syl.map((m, idx) => renderSylRowHTML(m, idx)).join('')}
          </div>
        </div>
        <label style="display:flex; align-items:center; gap:8px; font-weight:600;">
          <input type="checkbox" name="published" ${item.published !== false ? 'checked' : ''}> Published on website
        </label>
      `;
    }

    if (sectionKey === 'programs') {
      return `
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
          <div>
            <label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Program Title <span style="color:#dc2626;">*</span></label>
            <input type="text" name="title" class="form-input" required value="${escapeHTML(item.title)}" style="width:100%;">
          </div>
          <div>
            <label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Slug ID</label>
            <input type="text" name="id" class="form-input" value="${escapeHTML(item.id)}" placeholder="auto-from-title" style="width:100%;">
          </div>
        </div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
          <div>
            <label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Short Label <span style="color:#dc2626;">*</span></label>
            <input type="text" name="label" class="form-input" required value="${escapeHTML(item.label || '')}" style="width:100%;">
          </div>
          <div>
            <label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Duration <span style="color:#dc2626;">*</span></label>
            <input type="text" name="duration" class="form-input" required value="${escapeHTML(item.duration || '')}" style="width:100%;">
          </div>
        </div>
        <div>
          <label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Fee Note</label>
          <input type="text" name="fee" class="form-input" value="${escapeHTML(item.fee || 'Contact admissions for current fees.')}" style="width:100%;">
        </div>
        <div>
          <label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Description <span style="color:#dc2626;">*</span></label>
          <textarea name="description" class="form-input" rows="3" required style="width:100%;">${escapeHTML(item.description || '')}</textarea>
        </div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
          <div>
            <label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Modes (comma-separated)</label>
            <input type="text" name="modesStr" class="form-input" value="${escapeHTML((item.modes || []).join(', '))}" style="width:100%;">
          </div>
          <div>
            <label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Target Audience (comma-separated)</label>
            <input type="text" name="targetStr" class="form-input" value="${escapeHTML((item.target || []).join(', '))}" style="width:100%;">
          </div>
        </div>
        <label style="display:flex; align-items:center; gap:8px; font-weight:600;">
          <input type="checkbox" name="published" ${item.published !== false ? 'checked' : ''}> Published on website
        </label>
      `;
    }

    if (sectionKey === 'faqs' || sectionKey === 'contactFAQs') {
      return `
        <div>
          <label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Category</label>
          <input type="text" name="faqCategory" class="form-input" value="${escapeHTML(item.faqCategory || (sectionKey === 'faqs' ? 'General & Courses' : 'Admissions'))}" style="width:100%;">
        </div>
        <div>
          <label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Question <span style="color:#dc2626;">*</span></label>
          <input type="text" name="q" class="form-input" required value="${escapeHTML(item.q || '')}" style="width:100%;">
        </div>
        <div>
          <label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Answer <span style="color:#dc2626;">*</span></label>
          <textarea name="a" class="form-input" rows="4" required style="width:100%;">${escapeHTML(item.a || '')}</textarea>
        </div>
        <label style="display:flex; align-items:center; gap:8px; font-weight:600;">
          <input type="checkbox" name="published" ${item.published !== false ? 'checked' : ''}> Published on website
        </label>
      `;
    }

    if (sectionKey === 'testimonials') {
      return `
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
          <div>
            <label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Author Name <span style="color:#dc2626;">*</span></label>
            <input type="text" name="author" class="form-input" required value="${escapeHTML(item.author || '')}" style="width:100%;">
          </div>
          <div>
            <label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Role / Background <span style="color:#dc2626;">*</span></label>
            <input type="text" name="role" class="form-input" required value="${escapeHTML(item.role || '')}" style="width:100%;">
          </div>
        </div>
        <div>
          <label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Quote Text <span style="color:#dc2626;">*</span></label>
          <textarea name="text" class="form-input" rows="4" required style="width:100%;">${escapeHTML(item.text || '')}</textarea>
        </div>
        <label style="display:flex; align-items:center; gap:8px; font-weight:600;">
          <input type="checkbox" name="is_placeholder" ${item.is_placeholder ? 'checked' : ''}> Mark as Placeholder (needs real replacement)
        </label>
        <label style="display:flex; align-items:center; gap:8px; font-weight:600;">
          <input type="checkbox" name="published" ${item.published !== false ? 'checked' : ''}> Published on website
        </label>
      `;
    }

    // teamMembers
    return `
      <div>
        <label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Full Name <span style="color:#dc2626;">*</span></label>
        <input type="text" name="name" class="form-input" required value="${escapeHTML(item.name || '')}" style="width:100%;">
      </div>
      <div>
        <label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Role / Title <span style="color:#dc2626;">*</span></label>
        <input type="text" name="role" class="form-input" required value="${escapeHTML(item.role || '')}" style="width:100%;">
      </div>
      <div>
        <label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Bio <span style="color:#dc2626;">*</span></label>
        <textarea name="bio" class="form-input" rows="4" required style="width:100%;">${escapeHTML(item.bio || '')}</textarea>
      </div>
      <label style="display:flex; align-items:center; gap:8px; font-weight:600;">
        <input type="checkbox" name="published" ${item.published !== false ? 'checked' : ''}> Published on About page
      </label>
    `;
  }

  function renderSylRowHTML(m, idx) {
    const curStage = m.stage || SYLLABUS_STAGES[Math.min(idx, SYLLABUS_STAGES.length - 1)];
    return `
      <div class="syl-row card" style="padding: 10px 12px; display: grid; gap: 8px; background: #ffffff;">
        <div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center;">
          <select class="form-input syl-stage" aria-label="Stage" style="min-width: 210px;">
            ${SYLLABUS_STAGES.map(st => `<option value="${escapeHTML(st)}" ${curStage === st ? 'selected' : ''}>${escapeHTML(st)}</option>`).join('')}
          </select>
          <input type="text" class="form-input syl-week" value="${escapeHTML(m.week || '')}" placeholder="Weeks 1 to 3" style="width: 140px;">
          <input type="text" class="form-input syl-topic" value="${escapeHTML(m.topic || '')}" placeholder="Stage topic" style="flex: 1; min-width: 160px;">
          <button type="button" class="btn btn-ghost btn-sm syl-up-btn" data-idx="${idx}" title="Move up">&uarr;</button>
          <button type="button" class="btn btn-ghost btn-sm syl-dn-btn" data-idx="${idx}" title="Move down">&darr;</button>
          <button type="button" class="btn btn-sm admin-btn-danger syl-rem-btn" data-idx="${idx}">&times;</button>
        </div>
        <input type="text" class="form-input syl-items" value="${escapeHTML((m.items || []).join(', '))}" placeholder="Comma-separated topics (e.g. Hooks, Context API, Testing)">
        <input type="text" class="form-input syl-note" value="${escapeHTML(m.note || '')}" placeholder="Optional placeholder/review note (leave blank if complete)">
      </div>
    `;
  }

  function renderCourseFaqRowHTML(f, idx) {
    return `
      <div class="cfaq-row card" style="padding: 10px; display: grid; gap: 6px; background: #ffffff;">
        <div style="display: flex; gap: 8px;">
          <input type="text" class="form-input cfaq-q" value="${escapeHTML(f.q || '')}" placeholder="Course FAQ question" style="flex:1;">
          <button type="button" class="btn btn-sm admin-btn-danger cfaq-rem-btn" data-idx="${idx}">&times;</button>
        </div>
        <textarea class="form-input cfaq-a" rows="2" placeholder="Answer...">${escapeHTML(f.a || '')}</textarea>
      </div>
    `;
  }

  function bindCourseBuilders(panel, item, markDirty) {
    function syncToolsUI() {
      const prev = panel.querySelector('#courseToolsPreview');
      if (prev) prev.innerHTML = (item.tools || []).map(t => getToolBadgeHTML(t)).join('');
      panel.querySelectorAll('.tool-pick-btn').forEach(b => {
        const active = (item.tools || []).includes(b.dataset.tool);
        b.className = `btn btn-sm ${active ? 'btn-primary' : 'btn-secondary'} tool-pick-btn`;
      });
    }

    panel.querySelectorAll('.tool-pick-btn').forEach(btn => {
      btn.onclick = () => {
        const t = btn.dataset.tool;
        item.tools = item.tools || [];
        if (item.tools.includes(t)) item.tools = item.tools.filter(x => x !== t);
        else item.tools.push(t);
        markDirty();
        syncToolsUI();
      };
    });

    const addToolBtn = panel.querySelector('#addCustomToolBtn');
    if (addToolBtn) {
      addToolBtn.onclick = () => {
        const inp = panel.querySelector('#customToolInput');
        const val = (inp ? inp.value.trim() : '');
        if (!val) return;
        item.tools = item.tools || [];
        if (!item.tools.includes(val)) item.tools.push(val);
        inp.value = '';
        markDirty();
        syncToolsUI();
      };
    }

    function readSylFromDOM() {
      const rows = Array.from(panel.querySelectorAll('#syllabusBuilderRows .syl-row'));
      item.syllabus = rows.map((r, idx) => {
        const entry = {
          stage: r.querySelector('.syl-stage')?.value || SYLLABUS_STAGES[Math.min(idx, SYLLABUS_STAGES.length - 1)],
          week: r.querySelector('.syl-week').value.trim() || `Stage ${idx + 1}`,
          topic: r.querySelector('.syl-topic').value.trim() || 'Topic',
          items: r.querySelector('.syl-items').value.split(',').map(s => s.trim()).filter(Boolean)
        };
        const noteVal = r.querySelector('.syl-note')?.value.trim();
        if (noteVal) entry.note = noteVal;
        return entry;
      });
    }

    function refreshSylDOM() {
      const box = panel.querySelector('#syllabusBuilderRows');
      box.innerHTML = (item.syllabus || []).map((m, idx) => renderSylRowHTML(m, idx)).join('');
      bindSylRowActions();
    }

    function bindSylRowActions() {
      panel.querySelectorAll('.syl-rem-btn').forEach(b => {
        b.onclick = () => {
          readSylFromDOM();
          if (item.syllabus.length > 1) {
            item.syllabus.splice(Number(b.dataset.idx), 1);
            markDirty();
            refreshSylDOM();
          }
        };
      });
      panel.querySelectorAll('.syl-up-btn').forEach(b => {
        b.onclick = () => {
          readSylFromDOM();
          const i = Number(b.dataset.idx);
          if (i > 0) {
            [item.syllabus[i - 1], item.syllabus[i]] = [item.syllabus[i], item.syllabus[i - 1]];
            markDirty();
            refreshSylDOM();
          }
        };
      });
      panel.querySelectorAll('.syl-dn-btn').forEach(b => {
        b.onclick = () => {
          readSylFromDOM();
          const i = Number(b.dataset.idx);
          if (i < item.syllabus.length - 1) {
            [item.syllabus[i + 1], item.syllabus[i]] = [item.syllabus[i], item.syllabus[i + 1]];
            markDirty();
            refreshSylDOM();
          }
        };
      });
    }

    bindSylRowActions();
    const addSylBtn = panel.querySelector('#addSylModuleBtn');
    if (addSylBtn) {
      addSylBtn.onclick = () => {
        readSylFromDOM();
        const stIdx = Math.min(item.syllabus.length, SYLLABUS_STAGES.length - 1);
        item.syllabus.push({ stage: SYLLABUS_STAGES[stIdx], week: `Stage ${item.syllabus.length + 1}`, topic: 'New Stage Module', items: ['Hands-on lab'] });
        markDirty();
        refreshSylDOM();
      };
    }

    function readFaqFromDOM() {
      const rows = Array.from(panel.querySelectorAll('#courseFaqRows .cfaq-row'));
      item.courseFaqs = rows.map(r => ({
        q: r.querySelector('.cfaq-q').value.trim(),
        a: r.querySelector('.cfaq-a').value.trim()
      })).filter(x => x.q || x.a);
    }

    function refreshFaqDOM() {
      const box = panel.querySelector('#courseFaqRows');
      if (!box) return;
      box.innerHTML = (item.courseFaqs || []).map((f, idx) => renderCourseFaqRowHTML(f, idx)).join('');
      panel.querySelectorAll('.cfaq-rem-btn').forEach(b => {
        b.onclick = () => {
          readFaqFromDOM();
          item.courseFaqs.splice(Number(b.dataset.idx), 1);
          markDirty();
          refreshFaqDOM();
        };
      });
    }
    refreshFaqDOM();
    const addFaqBtn = panel.querySelector('#addCourseFaqBtn');
    if (addFaqBtn) {
      addFaqBtn.onclick = () => {
        readFaqFromDOM();
        item.courseFaqs = item.courseFaqs || [];
        item.courseFaqs.push({ q: '', a: '' });
        markDirty();
        refreshFaqDOM();
      };
    }
  }

  function collectFormValues(sectionKey, panel, baseItem, isEdit) {
    const fd = new FormData(panel.querySelector('#entityCrudForm'));
    const out = JSON.parse(JSON.stringify(baseItem));
    out.published = panel.querySelector('[name="published"]')?.checked !== false;

    if (sectionKey === 'courses') {
      out.title = String(fd.get('title') || '').trim();
      out.id = String(fd.get('id') || '').trim() || slugify(out.title);
      out.category = String(fd.get('category') || 'Full Stack');
      out.level = String(fd.get('level') || 'Beginner');
      out.mode = String(fd.get('mode') || 'Hybrid');
      out.duration = String(fd.get('duration') || '8 weeks').trim();
      out.durationWeeks = Number(fd.get('durationWeeks') || 8);
      out.shortDesc = String(fd.get('shortDesc') || '').trim();
      out.outcomes = String(fd.get('outcomesText') || '').split('\n').map(s => s.trim()).filter(Boolean);
      const sylRows = Array.from(panel.querySelectorAll('#syllabusBuilderRows .syl-row'));
      out.syllabus = sylRows.map((r, idx) => {
        const entry = {
          stage: r.querySelector('.syl-stage')?.value || SYLLABUS_STAGES[Math.min(idx, SYLLABUS_STAGES.length - 1)],
          week: r.querySelector('.syl-week').value.trim() || `Stage ${idx + 1}`,
          topic: r.querySelector('.syl-topic').value.trim() || 'Topic',
          items: r.querySelector('.syl-items').value.split(',').map(s => s.trim()).filter(Boolean)
        };
        const noteVal = r.querySelector('.syl-note')?.value.trim();
        if (noteVal) entry.note = noteVal;
        return entry;
      });
      const faqRows = Array.from(panel.querySelectorAll('#courseFaqRows .cfaq-row'));
      out.courseFaqs = faqRows.map(r => ({
        q: r.querySelector('.cfaq-q').value.trim(),
        a: r.querySelector('.cfaq-a').value.trim()
      })).filter(f => f.q && f.a);
    } else if (sectionKey === 'services') {
      out.title = String(fd.get('title') || '').trim();
      out.id = String(fd.get('id') || '').trim() || slugify(out.title);
      out.category = String(fd.get('category') || 'Practical Training').trim();
      out.shortDesc = String(fd.get('shortDesc') || '').trim();
      out.outcomes = String(fd.get('outcomesText') || '').split('\n').map(s => s.trim()).filter(Boolean);
      const sylRows = Array.from(panel.querySelectorAll('#syllabusBuilderRows .syl-row'));
      out.syllabus = sylRows.map((r, idx) => {
        const entry = {
          stage: r.querySelector('.syl-stage')?.value || SYLLABUS_STAGES[Math.min(idx, SYLLABUS_STAGES.length - 1)],
          week: r.querySelector('.syl-week').value.trim() || `Stage ${idx + 1}`,
          topic: r.querySelector('.syl-topic').value.trim() || 'Topic',
          items: r.querySelector('.syl-items').value.split(',').map(s => s.trim()).filter(Boolean)
        };
        const noteVal = r.querySelector('.syl-note')?.value.trim();
        if (noteVal) entry.note = noteVal;
        return entry;
      });
    } else if (sectionKey === 'programs') {
      out.title = String(fd.get('title') || '').trim();
      out.id = String(fd.get('id') || '').trim() || slugify(out.title);
      out.label = String(fd.get('label') || '').trim() || 'Career Track';
      out.duration = String(fd.get('duration') || '6 months').trim();
      out.fee = String(fd.get('fee') || 'Contact admissions for current fees.').trim();
      out.description = String(fd.get('description') || '').trim();
      out.modes = String(fd.get('modesStr') || '').split(',').map(s => s.trim()).filter(Boolean);
      out.target = String(fd.get('targetStr') || '').split(',').map(s => s.trim()).filter(Boolean);
    } else if (sectionKey === 'faqs' || sectionKey === 'contactFAQs') {
      out.faqCategory = String(fd.get('faqCategory') || 'General').trim();
      out.q = String(fd.get('q') || '').trim();
      out.a = String(fd.get('a') || '').trim();
    } else if (sectionKey === 'testimonials') {
      out.author = String(fd.get('author') || '').trim();
      out.role = String(fd.get('role') || '').trim();
      out.text = String(fd.get('text') || '').trim();
      out.is_placeholder = Boolean(panel.querySelector('[name="is_placeholder"]')?.checked);
      if (!isEdit && !out.id) out.id = slugify(out.author) + '-' + Date.now().toString(36).slice(-3);
    } else if (sectionKey === 'teamMembers') {
      out.name = String(fd.get('name') || '').trim();
      out.role = String(fd.get('role') || '').trim();
      out.bio = String(fd.get('bio') || '').trim();
    }
    return out;
  }

  function validateFormItem(sectionKey, item) {
    if (sectionKey === 'courses') {
      if (!item.title) return 'Course title is required.';
      if (!/^[a-z0-9-]+$/.test(item.id)) return 'Slug ID must use lowercase letters, numbers, and hyphens only.';
      if (!item.shortDesc) return 'Short summary is required.';
    } else if (sectionKey === 'services' || sectionKey === 'programs') {
      if (!item.title) return 'Title is required.';
      if (!/^[a-z0-9-]+$/.test(item.id)) return 'Slug ID must use lowercase letters, numbers, and hyphens only.';
    } else if (sectionKey === 'faqs' || sectionKey === 'contactFAQs') {
      if (!item.q || !item.a) return 'Both Question and Answer are required.';
    } else if (sectionKey === 'testimonials') {
      if (!item.author || !item.text) return 'Author and Quote text are required.';
    } else if (sectionKey === 'teamMembers') {
      if (!item.name || !item.role) return 'Name and Role are required.';
    }
    return null;
  }

  // =========================================================================
  // 6. MEDIA LIBRARY VIEW (Upload, Preview, Copy URL, Delete)
  // =========================================================================
  function renderMediaView(sub) {
    sub.innerHTML = `
      <div style="display: flex; flex-direction: column; gap: 18px;">
        <div class="card" style="padding: 20px;">
          <h3 style="margin: 0 0 10px;">Upload Media Asset</h3>
          <form id="mediaUploadForm" style="display: flex; flex-wrap: wrap; gap: 12px; align-items: end;">
            <div>
              <label class="form-label" style="display:block; font-weight:600; margin-bottom:4px;">Select File (PNG/JPG/WebP/SVG/PDF, max 2MB)</label>
              <input type="file" id="mediaFileInput" accept=".png,.jpg,.jpeg,.webp,.svg,.gif,.pdf" required class="form-input">
            </div>
            <div style="flex: 1; min-width: 180px;">
              <label class="form-label" style="display:block; font-weight:600; margin-bottom:4px;">Title</label>
              <input type="text" id="mediaTitleInput" class="form-input" placeholder="e.g. Campus Workshop Photo" style="width:100%;">
            </div>
            <div style="flex: 1; min-width: 180px;">
              <label class="form-label" style="display:block; font-weight:600; margin-bottom:4px;">Alt Text</label>
              <input type="text" id="mediaAltInput" class="form-input" placeholder="Accessible description" style="width:100%;">
            </div>
            <button type="submit" class="btn btn-primary btn-sm btn-pill">Upload File</button>
          </form>
        </div>

        ${!mediaData.length ? `
          <div class="card" style="padding: 40px; text-align: center;">
            <h3>Media Library is Empty</h3>
            <p style="color: var(--color-muted);">Uploaded flyers, course banners, or PDF syllabi will appear here cleanly.</p>
          </div>
        ` : `
          <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 16px;">
            ${mediaData.map(m => `
              <div class="card" style="padding: 14px; display: flex; flex-direction: column; justify-content: space-between; gap: 10px;">
                <div style="height: 110px; border-radius: 8px; background: var(--color-paper); display: flex; align-items: center; justify-content: center; overflow: hidden; border: 1px solid var(--color-line);">
                  ${m.mime_type.startsWith('image/')
                    ? `<img src="${escapeHTML(m.url)}" alt="${escapeHTML(m.alt_text || m.title)}" style="max-width:100%; max-height:100%; object-fit:contain;">`
                    : `<span style="font-weight:700; color:var(--primary);">${escapeHTML(m.mime_type)}</span>`}
                </div>
                <div>
                  <strong style="display: block; font-size: 0.9375rem;">${escapeHTML(m.title)}</strong>
                  <div style="font-size: 0.75rem; color: var(--color-muted);">${Math.round(m.size_bytes / 1024)} KB &bull; ${escapeHTML(m.filename)}</div>
                </div>
                <div style="display: flex; gap: 6px;">
                  <button type="button" class="btn btn-secondary btn-sm media-copy-btn" data-url="${escapeHTML(m.url)}" style="flex:1;">Copy URL</button>
                  <button type="button" class="btn btn-sm admin-btn-danger media-del-btn" data-id="${escapeHTML(m.id)}" data-title="${escapeHTML(m.title)}">Delete</button>
                </div>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    `;

    const upForm = document.getElementById('mediaUploadForm');
    if (upForm) {
      upForm.onsubmit = (e) => {
        e.preventDefault();
        const fileIn = document.getElementById('mediaFileInput');
        const file = fileIn?.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async () => {
          try {
            await api.uploadMedia({
              filename: file.name,
              title: document.getElementById('mediaTitleInput').value.trim() || file.name,
              altText: document.getElementById('mediaAltInput').value.trim(),
              contentBase64: reader.result
            });
            showNotice('Media uploaded.', 'success');
            await refreshData();
          } catch (err) {
            showNotice(err.message, 'error');
          }
        };
        reader.readAsDataURL(file);
      };
    }

    sub.querySelectorAll('.media-copy-btn').forEach(b => {
      b.onclick = () => {
        navigator.clipboard?.writeText(window.location.origin + b.dataset.url);
        showNotice(`Copied URL: ${b.dataset.url}`, 'success');
      };
    });

    sub.querySelectorAll('.media-del-btn').forEach(b => {
      b.onclick = () => openConfirmDialog(
        `Delete media file "${b.dataset.title}"?`,
        'This file will be permanently removed from the uploads directory.',
        async () => {
          await api.deleteMedia(b.dataset.id);
          showNotice('Media deleted.', 'success');
          await refreshData();
        }
      );
    });
  }

  // =========================================================================
  // 7. USERS & ROLES VIEW (Admin Only + Password Strength & Eye Toggle)
  // =========================================================================
  function renderUsersView(sub) {
    sub.innerHTML = `
      <div style="display: flex; flex-direction: column; gap: 18px;">
        <div class="card" style="padding: 22px;">
          <h3 style="margin: 0 0 12px;">Create New Staff Account</h3>
          <form id="createUserForm" style="display: grid; gap: 14px;">
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px;">
              <div>
                <label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Username <span style="color:#dc2626;">*</span></label>
                <input type="text" id="newUsrUsername" class="form-input" required placeholder="e.g. counselor1" autocomplete="username" style="width:100%;">
              </div>
              <div>
                <label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Display Name <span style="color:#dc2626;">*</span></label>
                <input type="text" id="newUsrName" class="form-input" required placeholder="e.g. Priya Advisor" style="width:100%;">
              </div>
              <div>
                <label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Role</label>
                <select id="newUsrRole" class="form-input" style="width:100%;">
                  <option value="counselor">Counselor (Inbox &amp; Export)</option>
                  <option value="editor">Editor (Courses, Services &amp; Content)</option>
                  <option value="admin">Admin (Full Access)</option>
                </select>
              </div>
            </div>

            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px;">
              <div>
                <label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Password (12+ chars) <span style="color:#dc2626;">*</span></label>
                <input type="password" id="newUsrPassword" class="form-input" required autocomplete="new-password" placeholder="At least 12 characters" style="width:100%;">
              </div>
              <div>
                <label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Confirm Password <span style="color:#dc2626;">*</span></label>
                <input type="password" id="newUsrConfirm" class="form-input" required autocomplete="new-password" placeholder="Re-enter password" style="width:100%;">
              </div>
            </div>

            <button type="submit" class="btn btn-primary btn-sm btn-pill" style="justify-self: start;">Create Staff User</button>
          </form>
        </div>

        <div style="display: flex; flex-direction: column; gap: 10px;">
          ${usersData.map(u => `
            <div class="card" style="padding: 16px 20px; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px;">
              <div>
                <strong>${escapeHTML(u.name)}</strong>
                <span style="font-family: monospace; font-size: 0.8125rem; color: var(--color-muted); margin-left: 6px;">@${escapeHTML(u.username)}</span>
                <span class="admin-badge admin-badge-published" style="margin-left: 8px; text-transform: capitalize;">${escapeHTML(u.role)}</span>
                ${!u.active ? `<span class="admin-badge admin-badge-draft" style="margin-left: 4px;">Inactive</span>` : ''}
              </div>
              <div style="display: flex; gap: 8px;">
                ${!u.isSystem && u.id !== 'super-admin' ? `
                  <button type="button" class="btn btn-secondary btn-sm usr-reset-pw-btn" data-id="${escapeHTML(u.id)}" data-name="${escapeHTML(u.username)}">Reset Password</button>
                  ${u.id !== user.id ? `<button type="button" class="btn btn-sm admin-btn-danger usr-del-btn" data-id="${escapeHTML(u.id)}" data-name="${escapeHTML(u.username)}">Delete</button>` : ''}
                ` : `<span style="font-size: 0.8125rem; color: var(--color-muted);">Environment Admin</span>`}
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    const pwEl = document.getElementById('newUsrPassword');
    const cfEl = document.getElementById('newUsrConfirm');
    const pwCtrl = enhancePasswordField(pwEl, { showStrength: true, confirmInput: cfEl });

    const form = document.getElementById('createUserForm');
    if (form) {
      form.onsubmit = async (e) => {
        e.preventDefault();
        if (pwCtrl) pwCtrl.hideNow();
        if (pwEl.value !== cfEl.value) {
          showNotice('Passwords do not match.', 'error');
          return;
        }
        try {
          await api.createUser({
            username: document.getElementById('newUsrUsername').value.trim(),
            name: document.getElementById('newUsrName').value.trim(),
            role: document.getElementById('newUsrRole').value,
            password: pwEl.value
          });
          showNotice('Staff user created.', 'success');
          await refreshData();
        } catch (err) {
          showNotice(err.message, 'error');
        }
      };
    }

    sub.querySelectorAll('.usr-reset-pw-btn').forEach(btn => {
      btn.onclick = () => openResetPasswordModal(btn.dataset.id, btn.dataset.name);
    });

    sub.querySelectorAll('.usr-del-btn').forEach(btn => {
      btn.onclick = () => openConfirmDialog(
        `Delete staff user "@${btn.dataset.name}"?`,
        'Active sessions for this user will end immediately.',
        async () => {
          await api.deleteUser(btn.dataset.id);
          showNotice('Staff account removed.', 'success');
          await refreshData();
        }
      );
    });
  }

  function openResetPasswordModal(uid, uname) {
    const bd = document.createElement('div');
    bd.className = 'admin-modal-backdrop';
    bd.innerHTML = `
      <div class="admin-modal-box">
        <h3 style="margin: 0 0 10px;">Reset Password for @${escapeHTML(uname)}</h3>
        <form id="resetPwForm" style="display: grid; gap: 14px;">
          <div>
            <label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">New Password (12+ chars)</label>
            <input type="password" id="resetNewPw" class="form-input" required autocomplete="new-password" style="width:100%;">
          </div>
          <div>
            <label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Confirm Password</label>
            <input type="password" id="resetConfirmPw" class="form-input" required autocomplete="new-password" style="width:100%;">
          </div>
          <div style="display:flex; justify-content:flex-end; gap:10px;">
            <button type="button" id="cancelResetBtn" class="btn btn-secondary btn-pill">Cancel</button>
            <button type="submit" class="btn btn-primary btn-pill">Save New Password</button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(bd);
    const p1 = bd.querySelector('#resetNewPw');
    const p2 = bd.querySelector('#resetConfirmPw');
    const ctrl = enhancePasswordField(p1, { showStrength: true, confirmInput: p2 });
    bd.querySelector('#cancelResetBtn').onclick = () => bd.remove();
    bd.querySelector('#resetPwForm').onsubmit = async (e) => {
      e.preventDefault();
      if (ctrl) ctrl.hideNow();
      if (p1.value !== p2.value) {
        showNotice('Passwords do not match.', 'error');
        return;
      }
      try {
        await api.updateUser({ id: uid, password: p1.value });
        bd.remove();
        showNotice(`Password reset for @${uname}.`, 'success');
      } catch (err) {
        showNotice(err.message, 'error');
      }
    };
  }

  // =========================================================================
  // 8. CHANGE OWN PASSWORD VIEW (FIX 5 Full Spec)
  // =========================================================================
  function renderChangePasswordView(sub) {
    sub.innerHTML = `
      <div class="card" style="padding: 28px; max-width: 560px;">
        <h3 style="margin: 0 0 8px;">Update Account Password</h3>
        <p style="font-size: 0.9375rem; color: var(--color-muted); margin-bottom: 20px;">Choose a strong password of at least 12 characters.</p>
        <form id="changeOwnPwForm" style="display: grid; gap: 16px;">
          <div>
            <label class="form-label" for="curPwIn" style="font-weight:600; display:block; margin-bottom:6px;">Current Password</label>
            <input type="password" id="curPwIn" class="form-input" required autocomplete="current-password" style="width:100%;">
          </div>
          <div>
            <label class="form-label" for="newPwIn" style="font-weight:600; display:block; margin-bottom:6px;">New Password</label>
            <input type="password" id="newPwIn" class="form-input" required autocomplete="new-password" style="width:100%;">
          </div>
          <div>
            <label class="form-label" for="cfmPwIn" style="font-weight:600; display:block; margin-bottom:6px;">Confirm New Password</label>
            <input type="password" id="cfmPwIn" class="form-input" required autocomplete="new-password" style="width:100%;">
          </div>
          <button type="submit" class="btn btn-primary btn-pill" style="justify-self:start;">Update Password</button>
        </form>
      </div>
    `;

    const curEl = document.getElementById('curPwIn');
    const newEl = document.getElementById('newPwIn');
    const cfmEl = document.getElementById('cfmPwIn');
    const c1 = enhancePasswordField(curEl);
    const c2 = enhancePasswordField(newEl, { showStrength: true, confirmInput: cfmEl });

    document.getElementById('changeOwnPwForm').onsubmit = async (e) => {
      e.preventDefault();
      if (c1) c1.hideNow();
      if (c2) c2.hideNow();
      if (newEl.value !== cfmEl.value) {
        showNotice('New password confirmation does not match.', 'error');
        return;
      }
      try {
        await api.changePassword(curEl.value, newEl.value);
        showNotice('Your password has been updated.', 'success');
        e.target.reset();
      } catch (err) {
        showNotice(err.message, 'error');
      }
    };
  }

  // =========================================================================
  // 9. SITE SETTINGS & BACKUP VIEW (Admin Only)
  // =========================================================================
  function renderSettingsAndBackupView(sub) {
    const site = contentData.site || {};
    const ann = contentData.announcement || { enabled: false, text: '', link: '' };

    sub.innerHTML = `
      <div style="display: grid; gap: 20px;">
        <div class="card" style="padding: 24px;">
          <h3 style="margin: 0 0 14px;">Institute Contact &amp; Site Settings</h3>
          <form id="siteSettingsForm" style="display: grid; gap: 14px;">
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px;">
              <div><label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Academy Name</label><input type="text" id="setSiteName" class="form-input" value="${escapeHTML(site.name || '')}" style="width:100%;"></div>
              <div><label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Phone</label><input type="text" id="setSitePhone" class="form-input" value="${escapeHTML(site.phone || '')}" style="width:100%;"></div>
              <div><label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Admissions Email</label><input type="email" id="setSiteEmail" class="form-input" value="${escapeHTML(site.email || '')}" style="width:100%;"></div>
              <div><label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Working Hours</label><input type="text" id="setSiteHours" class="form-input" value="${escapeHTML(site.hours || '')}" style="width:100%;"></div>
            </div>
            <div><label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Tagline</label><input type="text" id="setSiteTagline" class="form-input" value="${escapeHTML(site.tagline || '')}" style="width:100%;"></div>
            <div><label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Sub-Tagline</label><textarea id="setSiteSubtagline" class="form-input" rows="2" style="width:100%;">${escapeHTML(site.subtagline || '')}</textarea></div>
            <div><label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Campus Address</label><input type="text" id="setSiteAddress" class="form-input" value="${escapeHTML(site.address || '')}" style="width:100%;"></div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
              <div><label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Official Website URL</label><input type="url" id="setSiteWeb" class="form-input" value="${escapeHTML(site.officialWebsite || '')}" style="width:100%;"></div>
              <div><label class="form-label" style="font-weight:600; display:block; margin-bottom:4px;">Campus Map URL</label><input type="url" id="setSiteMap" class="form-input" value="${escapeHTML(site.mapUrl || '')}" style="width:100%;"></div>
            </div>
            <button type="submit" class="btn btn-primary btn-sm btn-pill" style="justify-self:start;">Publish Site Settings</button>
          </form>
        </div>

        <div class="card" style="padding: 24px;">
          <h3 style="margin: 0 0 8px;">Backup &amp; Data Export</h3>
          <p style="font-size: 0.9375rem; color: var(--color-muted); margin-bottom: 16px;">
            Download a complete snapshot of the SQLite database file or structured JSON content + enquiries. Persistent local/cPanel storage reads from <code>INSTITUTE_DB</code> and <code>INSTITUTE_UPLOADS</code> inside <code>data/</code>.
          </p>
          <div style="display: flex; gap: 12px; flex-wrap: wrap;">
            <a href="/api/admin/backup/db" class="btn btn-primary btn-sm btn-pill" download>Download SQLite Database (.sqlite3)</a>
            <a href="/api/admin/backup/json" class="btn btn-secondary btn-sm btn-pill" download>Download Full JSON Export (.json)</a>
          </div>
        </div>
      </div>
    `;

    document.getElementById('siteSettingsForm').onsubmit = async (e) => {
      e.preventDefault();
      const updated = {
        ...site,
        name: document.getElementById('setSiteName').value.trim(),
        phone: document.getElementById('setSitePhone').value.trim(),
        email: document.getElementById('setSiteEmail').value.trim(),
        hours: document.getElementById('setSiteHours').value.trim(),
        tagline: document.getElementById('setSiteTagline').value.trim(),
        subtagline: document.getElementById('setSiteSubtagline').value.trim(),
        address: document.getElementById('setSiteAddress').value.trim(),
        officialWebsite: document.getElementById('setSiteWeb').value.trim(),
        mapUrl: document.getElementById('setSiteMap').value.trim()
      };
      try {
        const res = await api.saveContentSection('site', updated, contentVersion);
        contentData.site = updated;
        contentVersion = res.version;
        showNotice('Site settings published cleanly.', 'success');
      } catch (err) {
        showNotice(err.message, 'error');
      }
    };
  }

  // =========================================================================
  // 10. ACTIVITY LOG & HELP / QUICK TOUR
  // =========================================================================
  function renderActivityView(sub) {
    sub.innerHTML = `
      <div class="card" style="padding: 20px;">
        <h3 style="margin: 0 0 14px;">Recent Activity Log</h3>
        ${!activityData.length ? '<p style="color: var(--color-muted);">No activity recorded yet.</p>' : `
          <div style="overflow-x: auto;">
            <table style="width: 100%; border-collapse: collapse; font-size: 0.875rem;">
              <thead>
                <tr style="border-bottom: 2px solid var(--color-line); text-align: left;">
                  <th style="padding: 8px;">Time (UTC)</th>
                  <th style="padding: 8px;">Staff</th>
                  <th style="padding: 8px;">Action</th>
                  <th style="padding: 8px;">Target</th>
                  <th style="padding: 8px;">Detail</th>
                </tr>
              </thead>
              <tbody>
                ${activityData.map(a => `
                  <tr style="border-bottom: 1px solid var(--color-line);">
                    <td style="padding: 8px; color: var(--color-muted);">${escapeHTML((a.timestamp || '').slice(0, 19).replace('T', ' '))}</td>
                    <td style="padding: 8px; font-weight: 600;">${escapeHTML(a.actor)} (${escapeHTML(a.role)})</td>
                    <td style="padding: 8px;"><span class="admin-badge admin-badge-published">${escapeHTML(a.action)}</span></td>
                    <td style="padding: 8px;">${escapeHTML(a.entity_type)}</td>
                    <td style="padding: 8px;">${escapeHTML(a.detail)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `}
      </div>
    `;
  }

  function renderHelpView(sub) {
    sub.innerHTML = `
      <div style="display: grid; gap: 20px;">
        <div class="card" style="padding: 24px;">
          <h3 style="margin: 0 0 8px;">First-Time Quick Tour</h3>
          <p style="color: var(--color-muted); margin-bottom: 16px;">Need a quick walkthrough of the Staff Portal sidebar, CRUD editors, and Admissions Inbox?</p>
          <button type="button" id="relaunchTourBtn" class="btn btn-primary btn-sm btn-pill">Start Guided Tour</button>
        </div>
        <div class="card" style="padding: 24px;">
          <h3 style="margin: 0 0 12px;">Section Reference</h3>
          <ul style="margin: 0; padding-left: 20px; line-height: 1.8; color: var(--color-muted);">
            <li><strong>Admissions Inbox:</strong> Filter student leads, update status, log staff notes, and export CSV.</li>
            <li><strong>Courses &amp; Services:</strong> Add, duplicate, reorder, toggle Draft/Published, or soft-delete with 8-second Undo.</li>
            <li><strong>Media Library:</strong> Upload PNG/JPG/SVG/PDF assets into <code>INSTITUTE_UPLOADS</code> and copy URLs.</li>
            <li><strong>Staff Users &amp; Backup (Admin only):</strong> Manage Counselor/Editor/Admin credentials and download DB backups.</li>
          </ul>
        </div>
        <div class="card" style="padding: 24px;">
          <h3 style="margin: 0 0 12px;">Keyboard Shortcuts</h3>
          <ul style="margin: 0; padding-left: 20px; line-height: 1.8; color: var(--color-muted);">
            <li><code>Ctrl + K</code> or <code>/</code> - Open Global Site Search (on public pages)</li>
            <li><code>Esc</code> - Close active dropdown, modal, or drawer</li>
            <li><code>Tab</code> / <code>Arrow Keys</code> - Navigate topbar links, dropdown menus, and accordions</li>
          </ul>
        </div>
      </div>
    `;
    document.getElementById('relaunchTourBtn').onclick = () => launchQuickTour(true);
  }

  function launchQuickTour(force = false) {
    const key = 'ist_admin_tour_done_v1';
    if (!force && localStorage.getItem(key)) return;
    localStorage.setItem(key, '1');

    const steps = [
      { title: '1. Grouped Sidebar Navigation', body: 'Switch between Overview, Admissions Inbox, Content sections (Courses, Services, FAQs, Media), Staff Users, and Site Backup.' },
      { title: '2. Admissions Inbox & CSV Export', body: 'Review student enquiries, update lead stages (New -> Contacted -> Closed), log internal notes, and export CSVs.' },
      { title: '3. Search, Filter & "+ Add New"', body: 'Every content list includes instant search, category filters, display reordering, Duplicate, and "+ Add New" forms.' },
      { title: '4. Soft Delete with 8s Undo', body: 'Deleting any content item or enquiry confirms first, moves to trash, and gives you an 8-second Undo bar.' },
      { title: '5. Settings, Backup & Help', body: 'Admins can download full SQLite or JSON backups anytime under Site & Backup, and re-open this tour from Help.' }
    ];
    let stepIdx = 0;

    const modal = document.createElement('div');
    modal.className = 'admin-modal-backdrop';
    function paint() {
      const s = steps[stepIdx];
      modal.innerHTML = `
        <div class="admin-modal-box">
          <div style="font-size: 0.75rem; font-weight: 700; color: var(--primary); text-transform: uppercase;">Quick Tour &bull; Step ${stepIdx + 1} of ${steps.length}</div>
          <h3 style="margin: 8px 0 10px;">${escapeHTML(s.title)}</h3>
          <p style="color: var(--color-muted); line-height: 1.6; margin-bottom: 20px;">${escapeHTML(s.body)}</p>
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <button type="button" id="tourSkipBtn" class="btn btn-ghost btn-sm">Skip Tour</button>
            <div style="display: flex; gap: 8px;">
              ${stepIdx > 0 ? '<button type="button" id="tourPrevBtn" class="btn btn-secondary btn-sm">Back</button>' : ''}
              <button type="button" id="tourNextBtn" class="btn btn-primary btn-sm btn-pill">${stepIdx < steps.length - 1 ? 'Next &rarr;' : 'Finish'}</button>
            </div>
          </div>
        </div>
      `;
      modal.querySelector('#tourSkipBtn').onclick = () => modal.remove();
      const prev = modal.querySelector('#tourPrevBtn');
      if (prev) prev.onclick = () => { stepIdx--; paint(); };
      modal.querySelector('#tourNextBtn').onclick = () => {
        if (stepIdx < steps.length - 1) { stepIdx++; paint(); }
        else modal.remove();
      };
    }
    document.body.appendChild(modal);
    paint();
  }

  // Shared Modal / Drawer helpers
  function createDrawerBackdrop(innerHtml) {
    const bd = document.createElement('div');
    bd.className = 'admin-drawer-backdrop';
    bd.innerHTML = `<div class="admin-drawer-panel">${innerHtml}</div>`;
    document.body.appendChild(bd);
    return bd;
  }

  function openConfirmDialog(title, message, onConfirm) {
    const bd = document.createElement('div');
    bd.className = 'admin-modal-backdrop';
    bd.innerHTML = `
      <div class="admin-modal-box">
        <h3 style="margin: 0 0 10px;">${escapeHTML(title)}</h3>
        <p style="color: var(--color-muted); margin-bottom: 22px; line-height: 1.55;">${escapeHTML(message)}</p>
        <div style="display: flex; justify-content: flex-end; gap: 10px;">
          <button type="button" id="confirmCancelBtn" class="btn btn-secondary btn-pill">Cancel</button>
          <button type="button" id="confirmOkBtn" class="btn admin-btn-danger btn-pill">Confirm Delete</button>
        </div>
      </div>
    `;
    document.body.appendChild(bd);
    bd.querySelector('#confirmCancelBtn').onclick = () => bd.remove();
    bd.querySelector('#confirmOkBtn').onclick = async () => {
      const ok = bd.querySelector('#confirmOkBtn');
      ok.disabled = true;
      ok.textContent = 'Deleting...';
      try {
        await onConfirm();
        bd.remove();
      } catch (err) {
        bd.remove();
        showNotice(err.message || 'Delete failed.', 'error');
      }
    };
  }

  // Load workspace data and optionally launch first-login quick tour
  refreshData().then(() => {
    launchQuickTour(false);
  });
}
