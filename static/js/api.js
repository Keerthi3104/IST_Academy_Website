/**
 * Inovate Institute of Technology - API Client Module
 */

export const api = {
  _cache: null,
  _csrf: '',

  _headers(extra = {}) {
    const h = { 'Accept': 'application/json', ...extra };
    if (this._csrf) h['X-CSRF-Token'] = this._csrf;
    return h;
  },

  async _jsonReq(url, method = 'GET', payload = null) {
    const opts = { method, headers: this._headers(payload !== null ? { 'Content-Type': 'application/json' } : {}) };
    if (payload !== null) opts.body = JSON.stringify(payload);
    const res = await fetch(url, opts);
    let data = {};
    try {
      data = await res.json();
    } catch (_) {}
    if (!res.ok) {
      const err = new Error(data.error || `Request failed (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return data;
  },

  async getContent(force = false) {
    if (this._cache && !force) {
      return this._cache;
    }
    const res = await fetch('/api/content', {
      headers: { 'Accept': 'application/json' }
    });
    if (!res.ok) {
      throw new Error(`Failed to load content (${res.status})`);
    }
    const data = await res.json();
    this._cache = data;
    return data;
  },

  async submitEnquiry(payload) {
    const res = await fetch('/api/enquiries', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: jsonSafe(payload)
    });
    const result = await res.json();
    if (!res.ok) {
      throw new Error(result.error || 'Failed to submit enquiry');
    }
    return result;
  },

  async getAdminSession() {
    const res = await fetch('/api/admin/session', {
      headers: { 'Accept': 'application/json' }
    });
    if (!res.ok) {
      const err = new Error(res.status === 401 ? 'Unauthorized' : 'Failed to verify session');
      err.status = res.status;
      throw err;
    }
    const data = await res.json();
    if (data.csrfToken) this._csrf = data.csrfToken;
    return data;
  },

  async login(password, username = '') {
    const payload = username ? { username, password } : { password };
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(payload)
    });
    const result = await res.json();
    if (!res.ok) {
      const err = new Error(result.error || 'Login failed');
      err.status = res.status;
      throw err;
    }
    if (result.csrfToken) this._csrf = result.csrfToken;
    return result;
  },

  async logout() {
    const res = await fetch('/api/logout', {
      method: 'POST',
      headers: this._headers({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({})
    });
    this._csrf = '';
    return res.ok;
  },

  async getInbox() {
    return await this._jsonReq('/api/inbox', 'GET');
  },

  async updateStatus(id, status) {
    return await this._jsonReq('/api/status', 'PUT', { id, status });
  },

  async updateEnquiryNote(id, notes) {
    return await this._jsonReq('/api/enquiries/note', 'POST', { id, notes });
  },

  async deleteEnquiry(id) {
    return await this._jsonReq('/api/enquiries', 'DELETE', { id });
  },

  async bulkDeleteEnquiries(ids) {
    return await this._jsonReq('/api/admin/enquiries/bulk-delete', 'POST', { ids });
  },

  async saveContentSection(section, value, version) {
    const result = await this._jsonReq('/api/content', 'PUT', { section, value, version });
    this._cache = null;
    return result;
  },

  async createContentItem(section, item, version) {
    const res = await this._jsonReq('/api/admin/content/item', 'POST', { section, item, version });
    this._cache = null;
    return res;
  },

  async updateContentItem(section, item, version, matchId = null, index = null) {
    const payload = { section, item, version };
    if (matchId !== null) payload.matchId = matchId;
    if (index !== null) payload.index = index;
    const res = await this._jsonReq('/api/admin/content/item', 'PUT', payload);
    this._cache = null;
    return res;
  },

  async deleteContentItem(section, version, id = null, index = null) {
    const payload = { section, version };
    if (id !== null) payload.id = id;
    if (index !== null) payload.index = index;
    const res = await this._jsonReq('/api/admin/content/item', 'DELETE', payload);
    this._cache = null;
    return res;
  },

  async bulkDeleteContent(section, indices, version) {
    const res = await this._jsonReq('/api/admin/content/bulk-delete', 'POST', { section, indices, version });
    this._cache = null;
    return res;
  },

  async getTrash() {
    return await this._jsonReq('/api/admin/trash', 'GET');
  },

  async restoreTrash(trashId) {
    const res = await this._jsonReq('/api/admin/restore', 'POST', { trashId });
    this._cache = null;
    return res;
  },

  async getActivity() {
    return await this._jsonReq('/api/admin/activity', 'GET');
  },

  async getUsers() {
    return await this._jsonReq('/api/admin/users', 'GET');
  },

  async createUser(userPayload) {
    return await this._jsonReq('/api/admin/users', 'POST', userPayload);
  },

  async updateUser(userPayload) {
    return await this._jsonReq('/api/admin/users', 'PUT', userPayload);
  },

  async deleteUser(id) {
    return await this._jsonReq('/api/admin/users', 'DELETE', { id });
  },

  async changePassword(currentPassword, newPassword) {
    return await this._jsonReq('/api/admin/change-password', 'POST', { currentPassword, newPassword });
  },

  async getMedia() {
    return await this._jsonReq('/api/admin/media', 'GET');
  },

  async uploadMedia(payload) {
    return await this._jsonReq('/api/admin/media', 'POST', payload);
  },

  async deleteMedia(id) {
    return await this._jsonReq('/api/admin/media', 'DELETE', { id });
  }
};

function jsonSafe(obj) {
  return JSON.stringify(obj);
}
