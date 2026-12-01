/**
 * Inovate Institute of Technology - API Client Module
 */

export const api = {
  _cache: null,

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
    return await res.json();
  },

  async login(password) {
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({ password })
    });
    const result = await res.json();
    if (!res.ok) {
      throw new Error(result.error || 'Login failed');
    }
    return result;
  },

  async logout() {
    const res = await fetch('/api/logout', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({})
    });
    return res.ok;
  },

  async getInbox() {
    const res = await fetch('/api/inbox', {
      headers: { 'Accept': 'application/json' }
    });
    if (!res.ok) {
      throw new Error(res.status === 401 ? 'Unauthorized' : 'Failed to fetch enquiries');
    }
    return await res.json();
  },

  async updateStatus(id, status) {
    const res = await fetch('/api/status', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status })
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Failed to update status');
    return result;
  },

  async saveContentSection(section, value, version) {
    const res = await fetch('/api/content', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ section, value, version })
    });
    const result = await res.json();
    if (!res.ok) {
      if (res.status === 409) {
        throw new Error('Conflict: Another staff member published changes. Please reload.');
      }
      throw new Error(result.error || 'Failed to update content');
    }
    this._cache = null;
    return result;
  }
};

function jsonSafe(obj) {
  return JSON.stringify(obj);
}
