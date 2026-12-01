/**
 * Inovate Institute of Technology - Staff Administration Workspace
 */

import { api } from '../api.js?v=12';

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

export function mountAdminWorkspace(container, user, initialView = 'dashboard', onSignOut = null) {
  let currentView = initialView || 'dashboard';
  let inboxData = [];
  let contentData = null;
  let contentVersion = 1;

  container.innerHTML = `
    <div class="admin-workspace-wrap" style="min-height: 80vh; padding: 24px 0 60px;">
      <div class="container">
        <!-- Top Admin Header -->
        <header class="admin-header-bar" style="display: flex; justify-content: space-between; align-items: center; background: #ffffff; border: 1px solid var(--color-line); border-radius: 16px; padding: 16px 24px; margin-bottom: 24px; box-shadow: var(--shadow-sm); flex-wrap: wrap; gap: 16px;">
          <div style="display: flex; align-items: center; gap: 14px;">
            <div style="width: 40px; height: 40px; border-radius: 10px; background: var(--gradient-brand); display: flex; align-items: center; justify-content: center; color: #ffffff; font-weight: 700; font-size: 1.125rem;">
              IST
            </div>
            <div>
              <div style="font-weight: 700; font-size: 1.0625rem; color: var(--color-ink);">Staff Administration Portal</div>
              <div style="font-size: 0.8125rem; color: var(--color-muted);">Inovate Solution Technology &bull; Education Wing</div>
            </div>
          </div>

          <div style="display: flex; align-items: center; gap: 12px; flex-wrap: wrap;">
            <div class="badge" style="background: var(--primary-soft); color: var(--primary); font-weight: 600; padding: 6px 12px; border-radius: var(--radius-pill); font-size: 0.8125rem;">
              👤 ${escapeHTML(user.name || 'Administrator')} (${escapeHTML(user.role || 'admin')})
            </div>
            <button type="button" id="adminSignOutBtn" class="btn btn-secondary btn-sm" style="border-radius: var(--radius-pill);">
              Sign Out
            </button>
          </div>
        </header>

        <!-- Navigation Tabs Bar -->
        <div class="admin-tabs-nav" style="display: flex; gap: 8px; border-bottom: 1px solid var(--color-line); margin-bottom: 24px; padding-bottom: 8px; overflow-x: auto;">
          <button type="button" class="btn btn-sm ${currentView === 'dashboard' ? 'btn-primary' : 'btn-ghost'}" id="tabDashboard" style="border-radius: var(--radius-pill); font-weight: 600;">
            📊 Dashboard
          </button>
          <button type="button" class="btn btn-sm ${currentView === 'enquiries' ? 'btn-primary' : 'btn-ghost'}" id="tabEnquiries" style="border-radius: var(--radius-pill); font-weight: 600;">
            📥 Admissions Inbox <span id="newLeadsPill" style="display: none; background: #ef4444; color: #fff; font-size: 0.6875rem; padding: 2px 6px; border-radius: 10px; margin-left: 4px;">0</span>
          </button>
          <button type="button" class="btn btn-sm ${currentView === 'content' ? 'btn-primary' : 'btn-ghost'}" id="tabContent" style="border-radius: var(--radius-pill); font-weight: 600;">
            📝 Website Content
          </button>
        </div>

        <!-- Notification Banner -->
        <div id="adminNoticeBox" style="display: none; margin-bottom: 20px; padding: 12px 18px; border-radius: 10px; font-size: 0.875rem;"></div>

        <!-- Main Workspace Subview Container -->
        <main id="adminSubviewContainer" aria-live="polite">
          <div style="text-align: center; padding: 40px; color: var(--color-muted);">Loading workspace data...</div>
        </main>
      </div>
    </div>
  `;

  // Bind Header & Tab Events
  const btnSignOut = container.querySelector('#adminSignOutBtn');
  btnSignOut.onclick = async () => {
    btnSignOut.disabled = true;
    try {
      await api.logout();
      showNotice('Signed out successfully.', 'success');
      if (typeof onSignOut === 'function') {
        onSignOut();
      } else {
        window.location.href = '/admin';
      }
    } catch (err) {
      showNotice('Error during sign out.', 'error');
      btnSignOut.disabled = false;
    }
  };

  const tabDashboard = container.querySelector('#tabDashboard');
  const tabEnquiries = container.querySelector('#tabEnquiries');
  const tabContent = container.querySelector('#tabContent');

  function switchView(newView) {
    currentView = newView;
    tabDashboard.className = `btn btn-sm ${currentView === 'dashboard' ? 'btn-primary' : 'btn-ghost'}`;
    tabEnquiries.className = `btn btn-sm ${currentView === 'enquiries' ? 'btn-primary' : 'btn-ghost'}`;
    tabContent.className = `btn btn-sm ${currentView === 'content' ? 'btn-primary' : 'btn-ghost'}`;
    
    // Update URL history without page reload
    const targetUrl = newView === 'dashboard' ? '/admin' : `/admin/${newView}`;
    if (window.location.pathname !== targetUrl) {
      window.history.pushState(null, '', targetUrl);
    }

    renderCurrentView();
  }

  tabDashboard.onclick = () => switchView('dashboard');
  tabEnquiries.onclick = () => switchView('enquiries');
  tabContent.onclick = () => switchView('content');

  function showNotice(msg, type = 'info') {
    const box = container.querySelector('#adminNoticeBox');
    if (!box) return;
    if (!msg) {
      box.style.display = 'none';
      return;
    }
    box.style.display = 'block';
    box.textContent = msg;
    if (type === 'error') {
      box.style.background = '#fef2f2';
      box.style.color = '#b91c1c';
      box.style.border = '1px solid #fecaca';
    } else if (type === 'success') {
      box.style.background = '#ecfdf5';
      box.style.color = '#047857';
      box.style.border = '1px solid #a7f3d0';
    } else {
      box.style.background = '#eff6ff';
      box.style.color = '#1d4ed8';
      box.style.border = '1px solid #bfdbfe';
    }
    setTimeout(() => {
      if (box) box.style.display = 'none';
    }, 5000);
  }

  async function loadData() {
    try {
      const [inboxRes, contentRes] = await Promise.all([
        api.getInbox(),
        api.getContent(true)
      ]);
      inboxData = inboxRes || [];
      contentData = contentRes.data || {};
      contentVersion = contentRes.version || 1;

      // Update badge count
      const newCount = inboxData.filter(x => x.status === 'New').length;
      const pill = container.querySelector('#newLeadsPill');
      if (pill) {
        if (newCount > 0) {
          pill.textContent = newCount;
          pill.style.display = 'inline-block';
        } else {
          pill.style.display = 'none';
        }
      }

      renderCurrentView();
    } catch (err) {
      if (err.status === 401 || err.message === 'Unauthorized') {
        if (typeof onSignOut === 'function') onSignOut();
        return;
      }
      showNotice(err.message || 'Failed to load admin data', 'error');
    }
  }

  function renderCurrentView() {
    const subContainer = container.querySelector('#adminSubviewContainer');
    if (!subContainer) return;

    if (currentView === 'dashboard') {
      renderDashboard(subContainer);
    } else if (currentView === 'enquiries') {
      renderEnquiries(subContainer);
    } else if (currentView === 'content') {
      renderContent(subContainer);
    }
  }

  // 1. DASHBOARD VIEW
  function renderDashboard(subContainer) {
    const total = inboxData.length;
    const newCount = inboxData.filter(x => x.status === 'New').length;
    const contactedCount = inboxData.filter(x => x.status === 'Contacted').length;
    const closedCount = inboxData.filter(x => x.status === 'Closed').length;

    subContainer.innerHTML = `
      <div style="display: flex; flex-direction: column; gap: 24px;">
        <!-- Welcome Card -->
        <div class="card" style="padding: 28px; background: linear-gradient(135deg, #1571ba 0%, #0071bc 100%); color: #ffffff;">
          <div style="font-size: 0.8125rem; text-transform: uppercase; letter-spacing: 0.08em; color: rgba(255, 255, 255, 0.85);">Staff Overview</div>
          <h2 style="color: #ffffff; margin: 8px 0 12px;">Welcome back, ${escapeHTML(user.name || 'Administrator')}</h2>
          <p style="color: #ffffff !important; opacity: 0.95; max-width: 680px; margin: 0; font-size: 0.9375rem; line-height: 1.6;">
            IST Academy management workspace. Review candidate admissions enquiries, update outreach status, record counselor notes, and publish live curriculum updates.
          </p>
        </div>

        <!-- Metrics Grid -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px;">
          <div class="card" style="padding: 20px; border-left: 4px solid var(--primary);">
            <div style="font-size: 0.8125rem; color: var(--color-muted); font-weight: 600;">Total Enquiries</div>
            <div style="font-size: 2rem; font-weight: 700; color: var(--color-ink); margin: 6px 0;">${total}</div>
            <div style="font-size: 0.75rem; color: var(--color-muted);">All admissions submissions</div>
          </div>
          <div class="card" style="padding: 20px; border-left: 4px solid #10b981;">
            <div style="font-size: 0.8125rem; color: #047857; font-weight: 600;">New Leads</div>
            <div style="font-size: 2rem; font-weight: 700; color: #047857; margin: 6px 0;">${newCount}</div>
            <div style="font-size: 0.75rem; color: var(--color-muted);">Pending advisor follow-up</div>
          </div>
          <div class="card" style="padding: 20px; border-left: 4px solid #f59e0b;">
            <div style="font-size: 0.8125rem; color: #b45309; font-weight: 600;">Contacted</div>
            <div style="font-size: 2rem; font-weight: 700; color: #b45309; margin: 6px 0;">${contactedCount}</div>
            <div style="font-size: 0.75rem; color: var(--color-muted);">In consultation &amp; review</div>
          </div>
          <div class="card" style="padding: 20px; border-left: 4px solid #6b7280;">
            <div style="font-size: 0.8125rem; color: var(--color-muted); font-weight: 600;">Closed</div>
            <div style="font-size: 2rem; font-weight: 700; color: var(--color-ink); margin: 6px 0;">${closedCount}</div>
            <div style="font-size: 0.75rem; color: var(--color-muted);">Enrolled or resolved</div>
          </div>
        </div>

        <!-- Quick Navigation Cards -->
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
          <div class="card" style="padding: 24px;">
            <h3 style="font-size: 1.125rem; margin-bottom: 8px;">📥 Admissions Enquiries</h3>
            <p style="font-size: 0.875rem; color: var(--color-muted); margin-bottom: 20px;">
              View student applications, filter by status, update candidate records, and write counselor notes.
            </p>
            <button type="button" class="btn btn-primary btn-sm btn-pill" id="dashGoInbox">
              Open Admissions Inbox &rarr;
            </button>
          </div>
          <div class="card" style="padding: 24px;">
            <h3 style="font-size: 1.125rem; margin-bottom: 8px;">📝 Curriculum &amp; Content</h3>
            <p style="font-size: 0.875rem; color: var(--color-muted); margin-bottom: 20px;">
              Live version: <strong>v${contentVersion}</strong>. Update syllabus modules, offerings, FAQs, and site details.
            </p>
            <button type="button" class="btn btn-secondary btn-sm btn-pill" id="dashGoContent">
              Edit Website Content &rarr;
            </button>
          </div>
        </div>

        <!-- Recent Leads Preview -->
        <div class="card" style="padding: 24px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
            <h3 style="font-size: 1.125rem; margin: 0;">Recent Submissions</h3>
            <span style="font-size: 0.8125rem; color: var(--color-muted);">Showing latest submissions</span>
          </div>
          ${inboxData.length === 0 ? `
            <div style="padding: 32px; text-align: center; color: var(--color-muted);">
              No enquiries received yet. Submit an enquiry on the Contact page to view records here.
            </div>
          ` : `
            <div style="overflow-x: auto;">
              <table style="width: 100%; border-collapse: collapse; font-size: 0.875rem; text-align: left;">
                <thead>
                  <tr style="border-bottom: 2px solid var(--color-line); color: var(--color-muted);">
                    <th style="padding: 10px 12px;">Reference</th>
                    <th style="padding: 10px 12px;">Candidate</th>
                    <th style="padding: 10px 12px;">Interest</th>
                    <th style="padding: 10px 12px;">Mode</th>
                    <th style="padding: 10px 12px;">Date</th>
                    <th style="padding: 10px 12px;">Status</th>
                  </tr>
                </thead>
                <tbody>
                  ${inboxData.slice(0, 5).map(r => `
                    <tr style="border-bottom: 1px solid var(--color-line);">
                      <td style="padding: 12px; font-weight: 700; font-family: monospace; color: var(--primary);">${escapeHTML(r.id)}</td>
                      <td style="padding: 12px;">
                        <div style="font-weight: 600;">${escapeHTML(r.name || 'Candidate')}</div>
                        <div style="font-size: 0.75rem; color: var(--color-muted);">${escapeHTML(r.phone || '')}</div>
                      </td>
                      <td style="padding: 12px;">${escapeHTML(r.interest || 'General')}</td>
                      <td style="padding: 12px;">${escapeHTML(r.mode || 'Classroom')}</td>
                      <td style="padding: 12px; font-size: 0.8125rem; color: var(--color-muted);">
                        ${new Date(r.created).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td style="padding: 12px;">
                        <span class="badge" style="background: ${r.status === 'New' ? '#dcfce7; color: #15803d;' : (r.status === 'Contacted' ? '#fef3c7; color: #b45309;' : '#f3f4f6; color: #374151;')} font-size: 0.75rem; padding: 4px 8px; border-radius: var(--radius-pill); font-weight: 600;">
                          ${escapeHTML(r.status)}
                        </span>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>
      </div>
    `;

    subContainer.querySelector('#dashGoInbox').onclick = () => switchView('enquiries');
    subContainer.querySelector('#dashGoContent').onclick = () => switchView('content');
  }

  // 2. ENQUIRIES INBOX VIEW
  function renderEnquiries(subContainer) {
    subContainer.innerHTML = `
      <div style="display: flex; flex-direction: column; gap: 20px;">
        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 14px;">
          <div>
            <h2 style="margin: 0 0 4px;">Admissions Inbox</h2>
            <div style="font-size: 0.875rem; color: var(--color-muted);">
              Manage student enquiries, change lead statuses, and log internal staff notes.
            </div>
          </div>
          <div style="display: flex; gap: 10px;">
            <button type="button" class="btn btn-secondary btn-sm" id="btnRefreshInbox">
              🔄 Refresh
            </button>
          </div>
        </div>

        <!-- Filter Controls -->
        <div class="card" style="padding: 16px 20px; display: flex; gap: 16px; align-items: center; flex-wrap: wrap;">
          <div style="flex: 1; min-width: 240px;">
            <input type="search" id="inboxSearchInput" class="form-input" placeholder="Search by name, phone, email, or course..." style="height: 40px; font-size: 0.875rem;">
          </div>
          <div style="display: flex; align-items: center; gap: 8px;">
            <label for="inboxStatusFilter" style="font-size: 0.875rem; font-weight: 600;">Status:</label>
            <select id="inboxStatusFilter" class="form-input" style="height: 40px; width: 140px; font-size: 0.875rem;">
              <option value="All">All Statuses</option>
              <option value="New">New</option>
              <option value="Contacted">Contacted</option>
              <option value="Closed">Closed</option>
            </select>
          </div>
        </div>

        <!-- Enquiries List -->
        <div id="enquiriesListContainer" style="display: flex; flex-direction: column; gap: 14px;"></div>
      </div>
    `;

    const searchInput = subContainer.querySelector('#inboxSearchInput');
    const statusFilter = subContainer.querySelector('#inboxStatusFilter');
    const btnRefresh = subContainer.querySelector('#btnRefreshInbox');
    const listContainer = subContainer.querySelector('#enquiriesListContainer');

    btnRefresh.onclick = async () => {
      btnRefresh.disabled = true;
      btnRefresh.textContent = 'Refreshing...';
      await loadData();
      btnRefresh.disabled = false;
      btnRefresh.textContent = '🔄 Refresh';
      showNotice('Admissions inbox refreshed.', 'info');
    };

    function drawList() {
      const q = searchInput.value.trim().toLowerCase();
      const s = statusFilter.value;

      const filtered = inboxData.filter(item => {
        const matchesStatus = (s === 'All' || item.status === s);
        const searchCorpus = [item.id, item.name, item.email, item.phone, item.interest, item.notes, item.mode].join(' ').toLowerCase();
        const matchesSearch = !q || searchCorpus.includes(q);
        return matchesStatus && matchesSearch;
      });

      if (filtered.length === 0) {
        listContainer.innerHTML = `
          <div class="card" style="padding: 40px; text-align: center; color: var(--color-muted);">
            No enquiries match the current filter.
          </div>
        `;
        return;
      }

      listContainer.innerHTML = filtered.map(item => `
        <div class="card" style="padding: 20px; border-left: 4px solid ${item.status === 'New' ? '#10b981' : (item.status === 'Contacted' ? '#f59e0b' : '#9ca3af')};">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 12px; margin-bottom: 12px;">
            <div>
              <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
                <span style="font-weight: 700; font-size: 1.125rem; color: var(--color-ink);">${escapeHTML(item.name || 'Anonymous Candidate')}</span>
                <span style="font-family: monospace; font-size: 0.8125rem; color: var(--primary); font-weight: 700; background: var(--primary-soft); padding: 2px 8px; border-radius: 4px;">
                  ${escapeHTML(item.id)}
                </span>
                <span class="badge" style="background: ${item.status === 'New' ? '#dcfce7; color: #15803d;' : (item.status === 'Contacted' ? '#fef3c7; color: #b45309;' : '#f3f4f6; color: #374151;')} font-size: 0.75rem; padding: 2px 8px; border-radius: var(--radius-pill); font-weight: 600;">
                  ${escapeHTML(item.status)}
                </span>
              </div>
              <div style="font-size: 0.875rem; color: var(--color-muted); margin-top: 4px;">
                Interest: <strong style="color: var(--color-ink);">${escapeHTML(item.interest || 'General')}</strong> &bull;
                Mode: <strong>${escapeHTML(item.mode || 'Classroom')}</strong> &bull;
                Received: ${new Date(item.created).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })} IST
              </div>
            </div>

            <!-- Inline Status Dropdown -->
            <div style="display: flex; align-items: center; gap: 8px;">
              <label for="statusSelect_${item.id}" style="font-size: 0.75rem; font-weight: 600; color: var(--color-muted); text-transform: uppercase;">Status:</label>
              <select class="form-input lead-status-select" id="statusSelect_${item.id}" data-id="${item.id}" style="height: 34px; padding: 4px 8px; font-size: 0.8125rem; width: 130px;">
                <option value="New" ${item.status === 'New' ? 'selected' : ''}>New</option>
                <option value="Contacted" ${item.status === 'Contacted' ? 'selected' : ''}>Contacted</option>
                <option value="Closed" ${item.status === 'Closed' ? 'selected' : ''}>Closed</option>
              </select>
            </div>
          </div>

          <!-- Contact Details Grid -->
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 10px; background: var(--color-paper); padding: 12px 16px; border-radius: 8px; font-size: 0.8125rem; margin-bottom: 14px;">
            <div><strong>📞 Phone:</strong> <a href="tel:${escapeHTML(item.phone)}">${escapeHTML(item.phone || 'N/A')}</a></div>
            <div><strong>✉️ Email:</strong> <a href="mailto:${escapeHTML(item.email)}">${escapeHTML(item.email || 'N/A')}</a></div>
            <div><strong>🎯 Intent:</strong> ${escapeHTML(item.intent || 'Skill upgrade')}</div>
            <div><strong>⏰ Batch:</strong> ${escapeHTML(item.batch || 'Any')}</div>
            <div><strong>📞 Callback:</strong> ${escapeHTML(item.callback || 'Anytime')}</div>
          </div>

          ${item.notes ? `
            <div style="font-size: 0.875rem; color: var(--color-ink); margin-bottom: 12px; background: #fff; border: 1px solid var(--color-line); padding: 10px 14px; border-radius: 6px;">
              <span style="font-weight: 600; color: var(--color-muted); font-size: 0.75rem; text-transform: uppercase;">Candidate Message:</span><br>
              ${escapeHTML(item.notes)}
            </div>
          ` : ''}

          <!-- Staff Internal Notes -->
          <div style="margin-top: 10px;">
            <div style="font-size: 0.75rem; font-weight: 700; text-transform: uppercase; color: var(--color-muted); margin-bottom: 4px;">Internal Staff Notes:</div>
            <div style="display: flex; gap: 8px;">
              <input type="text" id="noteInput_${item.id}" class="form-input" placeholder="Add follow-up notes (e.g. called on 30 Nov, interested in morning batch)..." value="${escapeHTML(item.staffNotes || '')}" style="height: 36px; font-size: 0.8125rem; flex: 1;">
              <button type="button" class="btn btn-secondary btn-sm save-note-btn" data-id="${item.id}" style="white-space: nowrap;">Save Note</button>
            </div>
          </div>
        </div>
      `).join('');

      // Bind status changes
      listContainer.querySelectorAll('.lead-status-select').forEach(sel => {
        sel.onchange = async () => {
          const id = sel.getAttribute('data-id');
          const newStatus = sel.value;
          sel.disabled = true;
          try {
            await api.updateStatus(id, newStatus);
            const target = inboxData.find(x => x.id === id);
            if (target) target.status = newStatus;
            showNotice(`Lead ${id} updated to ${newStatus}.`, 'success');
            drawList();
          } catch (err) {
            showNotice(err.message || 'Failed to update status', 'error');
            sel.disabled = false;
          }
        };
      });

      // Bind note saves
      listContainer.querySelectorAll('.save-note-btn').forEach(btn => {
        btn.onclick = async () => {
          const id = btn.getAttribute('data-id');
          const input = listContainer.querySelector(`#noteInput_${id}`);
          if (!input) return;
          const noteText = input.value.trim();
          btn.disabled = true;
          btn.textContent = 'Saving...';
          try {
            const res = await fetch('/api/enquiries/note', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ id, notes: noteText })
            });
            if (!res.ok) throw new Error('Failed to save staff note');
            const target = inboxData.find(x => x.id === id);
            if (target) target.staffNotes = noteText;
            showNotice(`Staff note saved for ${id}.`, 'success');
          } catch (err) {
            showNotice(err.message || 'Failed to save note', 'error');
          } finally {
            btn.disabled = false;
            btn.textContent = 'Save Note';
          }
        };
      });
    }

    searchInput.oninput = drawList;
    statusFilter.onchange = drawList;
    drawList();
  }

  // 3. CONTENT EDITOR VIEW
  function renderContent(subContainer) {
    const sections = [
      { key: 'courses', label: 'Modular Courses (12 Courses)' },
      { key: 'programs', label: 'Career Programs (4 Tracks)' },
      { key: 'services', label: 'Education Offerings (10 Services)' },
      { key: 'faq', label: 'Frequently Asked Questions' },
      { key: 'whyUsPoints', label: 'Why IST Highlights' },
      { key: 'site', label: 'Site Profile & Contact Settings' },
      { key: 'home', label: 'Home Page Copy' }
    ];

    let currentSectionKey = 'courses';
    let draftData = contentData ? JSON.parse(JSON.stringify(contentData[currentSectionKey])) : [];

    subContainer.innerHTML = `
      <div style="display: flex; flex-direction: column; gap: 20px;">
        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 14px;">
          <div>
            <h2 style="margin: 0 0 4px;">Website Content Editor</h2>
            <div style="font-size: 0.875rem; color: var(--color-muted);">
              Current content version: <strong>v${contentVersion}</strong>. Published changes immediately update the live public site.
            </div>
          </div>
          <div style="display: flex; gap: 10px;">
            <button type="button" class="btn btn-primary btn-sm" id="btnPublishContent">
              🚀 Publish Changes
            </button>
            <button type="button" class="btn btn-secondary btn-sm" id="btnDiscardContent">
              Discard Draft
            </button>
          </div>
        </div>

        <div class="card" style="padding: 16px 20px; display: flex; align-items: center; gap: 12px; flex-wrap: wrap;">
          <label for="contentSectionSelect" style="font-weight: 600; font-size: 0.875rem;">Select Content Section:</label>
          <select id="contentSectionSelect" class="form-input" style="height: 40px; width: 300px; font-size: 0.875rem;">
            ${sections.map(s => `<option value="${s.key}" ${s.key === currentSectionKey ? 'selected' : ''}>${escapeHTML(s.label)}</option>`).join('')}
          </select>
        </div>

        <div id="sectionEditorBox" class="card" style="padding: 24px;"></div>
      </div>
    `;

    const sectionSelect = subContainer.querySelector('#contentSectionSelect');
    const editorBox = subContainer.querySelector('#sectionEditorBox');
    const btnPublish = subContainer.querySelector('#btnPublishContent');
    const btnDiscard = subContainer.querySelector('#btnDiscardContent');

    function paintSection() {
      if (currentSectionKey === 'courses') {
        const courses = draftData || [];
        editorBox.innerHTML = `
          <h3 style="margin-bottom: 16px;">Editing Modular Courses (${courses.length} entries)</h3>
          <div style="display: flex; flex-direction: column; gap: 16px;">
            ${courses.map((c, i) => `
              <div style="background: var(--color-paper); border: 1px solid var(--color-line); border-radius: 8px; padding: 16px;">
                <div style="font-weight: 700; font-size: 1rem; color: var(--primary); margin-bottom: 8px;">
                  #${i + 1} &bull; ${escapeHTML(c.title)} (${escapeHTML(c.id)})
                </div>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; font-size: 0.8125rem;">
                  <div>
                    <label style="font-weight: 600;">Course Title:</label>
                    <input type="text" class="form-input course-title-input" data-index="${i}" value="${escapeHTML(c.title || '')}" style="height: 34px; font-size: 0.8125rem; margin-top: 4px;">
                  </div>
                  <div>
                    <label style="font-weight: 600;">Category Track:</label>
                    <input type="text" class="form-input course-track-input" data-index="${i}" value="${escapeHTML(c.category || '')}" style="height: 34px; font-size: 0.8125rem; margin-top: 4px;">
                  </div>
                </div>
                <div style="margin-top: 8px; font-size: 0.8125rem;">
                  <label style="font-weight: 600;">Short Subtitle:</label>
                  <input type="text" class="form-input course-sub-input" data-index="${i}" value="${escapeHTML(c.subtitle || '')}" style="height: 34px; font-size: 0.8125rem; margin-top: 4px;">
                </div>
              </div>
            `).join('')}
          </div>
        `;

        // Bind title updates
        editorBox.querySelectorAll('.course-title-input').forEach(inp => {
          inp.oninput = () => {
            const idx = parseInt(inp.getAttribute('data-index'), 10);
            courses[idx].title = inp.value;
          };
        });
        editorBox.querySelectorAll('.course-track-input').forEach(inp => {
          inp.oninput = () => {
            const idx = parseInt(inp.getAttribute('data-index'), 10);
            courses[idx].category = inp.value;
          };
        });
        editorBox.querySelectorAll('.course-sub-input').forEach(inp => {
          inp.oninput = () => {
            const idx = parseInt(inp.getAttribute('data-index'), 10);
            courses[idx].subtitle = inp.value;
          };
        });
      } else {
        editorBox.innerHTML = `
          <h3 style="margin-bottom: 12px;">Section: ${escapeHTML(currentSectionKey)}</h3>
          <p style="font-size: 0.875rem; color: var(--color-muted); margin-bottom: 16px;">
            Raw content schema editor. Modify the structured JSON values below to publish updates.
          </p>
          <textarea id="rawJsonEditor" class="form-input" style="font-family: monospace; font-size: 0.8125rem; height: 320px; line-height: 1.5;">${escapeHTML(JSON.stringify(draftData, null, 2))}</textarea>
        `;
        const rawArea = editorBox.querySelector('#rawJsonEditor');
        rawArea.oninput = () => {
          try {
            draftData = JSON.parse(rawArea.value);
          } catch (e) {
            // Wait for valid JSON
          }
        };
      }
    }

    sectionSelect.onchange = () => {
      currentSectionKey = sectionSelect.value;
      draftData = contentData ? JSON.parse(JSON.stringify(contentData[currentSectionKey])) : [];
      paintSection();
    };

    btnDiscard.onclick = () => {
      draftData = contentData ? JSON.parse(JSON.stringify(contentData[currentSectionKey])) : [];
      paintSection();
      showNotice('Draft changes discarded.', 'info');
    };

    btnPublish.onclick = async () => {
      btnPublish.disabled = true;
      btnPublish.textContent = 'Publishing...';
      try {
        const res = await api.saveContentSection(currentSectionKey, draftData, contentVersion);
        contentVersion = res.version;
        contentData[currentSectionKey] = draftData;
        showNotice(`Section '${currentSectionKey}' published successfully (v${contentVersion})!`, 'success');
      } catch (err) {
        showNotice(err.message || 'Failed to publish section.', 'error');
      } finally {
        btnPublish.disabled = false;
        btnPublish.textContent = '🚀 Publish Changes';
      }
    };

    paintSection();
  }

  // Initial Data Load
  loadData();
}
