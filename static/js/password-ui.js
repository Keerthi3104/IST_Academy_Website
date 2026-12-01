/**
 * Inovate Institute of Technology - Password Field UX Enhancements (FIX 5)
 * Accessible Show/Hide Eye Toggle, 15s & blur auto-hide, Caps Lock detection,
 * live confirmation matching, and strength/rules checklist.
 */

const EYE_SVG = `
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
    <circle cx="12" cy="12" r="3"/>
  </svg>
`;

const EYE_OFF_SVG = `
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
    <line x1="1" y1="1" x2="23" y2="23"/>
  </svg>
`;

export function enhancePasswordField(inputEl, options = {}) {
  if (!inputEl || inputEl.dataset.pwEnhanced === '1') return null;
  inputEl.dataset.pwEnhanced = '1';

  const parent = inputEl.parentNode;
  const wrap = document.createElement('div');
  wrap.className = 'pw-field-wrap';
  parent.insertBefore(wrap, inputEl);
  wrap.appendChild(inputEl);

  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.className = 'pw-toggle-btn';
  toggleBtn.setAttribute('aria-label', 'Show password');
  toggleBtn.setAttribute('aria-pressed', 'false');
  toggleBtn.title = 'Show password';
  toggleBtn.innerHTML = EYE_SVG;
  wrap.appendChild(toggleBtn);

  // Caps Lock indicator right after wrapper
  const capsNotice = document.createElement('div');
  capsNotice.className = 'pw-caps-warning';
  capsNotice.setAttribute('role', 'status');
  capsNotice.setAttribute('aria-live', 'polite');
  capsNotice.innerHTML = `
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
    <span>Caps Lock is on</span>
  `;
  wrap.insertAdjacentElement('afterend', capsNotice);

  let autoHideTimer = null;
  let blurHideTimer = null;

  function setVisible(show) {
    clearTimeout(autoHideTimer);
    clearTimeout(blurHideTimer);
    if (show) {
      inputEl.type = 'text';
      toggleBtn.innerHTML = EYE_OFF_SVG;
      toggleBtn.setAttribute('aria-label', 'Hide password');
      toggleBtn.setAttribute('aria-pressed', 'true');
      toggleBtn.title = 'Hide password';
      // Auto-hide after 15 seconds
      autoHideTimer = setTimeout(() => setVisible(false), 15000);
    } else {
      inputEl.type = 'password';
      toggleBtn.innerHTML = EYE_SVG;
      toggleBtn.setAttribute('aria-label', 'Show password');
      toggleBtn.setAttribute('aria-pressed', 'false');
      toggleBtn.title = 'Show password';
    }
  }

  toggleBtn.addEventListener('click', () => {
    const currentlyHidden = inputEl.type === 'password';
    setVisible(currentlyHidden);
    inputEl.focus();
  });

  // Auto-hide shortly after field + toggle lose focus
  wrap.addEventListener('focusout', (e) => {
    const next = e.relatedTarget;
    if (!wrap.contains(next) && inputEl.type === 'text') {
      clearTimeout(blurHideTimer);
      blurHideTimer = setTimeout(() => setVisible(false), 3000);
    }
  });

  wrap.addEventListener('focusin', () => {
    clearTimeout(blurHideTimer);
  });

  // Always mask before submitting form
  const form = inputEl.closest('form');
  if (form) {
    form.addEventListener('submit', () => {
      if (inputEl.type === 'text') setVisible(false);
    }, true);
  }

  function updateCapsLock(e) {
    if (typeof e.getModifierState === 'function') {
      const caps = e.getModifierState('CapsLock');
      capsNotice.classList.toggle('is-visible', Boolean(caps));
    }
  }

  inputEl.addEventListener('keydown', updateCapsLock);
  inputEl.addEventListener('keyup', updateCapsLock);
  inputEl.addEventListener('blur', () => {
    capsNotice.classList.remove('is-visible');
  });

  // Optional strength & confirmation linking for create/change/reset password forms
  let strengthBox = null;
  if (options.showStrength) {
    strengthBox = document.createElement('div');
    strengthBox.className = 'pw-strength-box';
    strengthBox.innerHTML = `
      <div style="display: flex; justify-content: space-between; font-size: 0.8125rem;">
        <span style="color: var(--color-muted); font-weight: 600;">Password strength:</span>
        <strong class="pw-strength-label" style="color: var(--color-muted);">Enter 12+ characters</strong>
      </div>
      <div class="pw-strength-bar-track"><div class="pw-strength-bar-fill"></div></div>
      <ul class="pw-rules-list">
        <li class="pw-rule-item" data-rule="len"><span>&#9675;</span> 12+ characters (required)</li>
        <li class="pw-rule-item" data-rule="upper"><span>&#9675;</span> Uppercase &amp; lowercase</li>
        <li class="pw-rule-item" data-rule="num"><span>&#9675;</span> At least one number</li>
        <li class="pw-rule-item" data-rule="sym"><span>&#9675;</span> Symbol (!@#$-_)</li>
      </ul>
    `;
    capsNotice.insertAdjacentElement('afterend', strengthBox);

    const labelEl = strengthBox.querySelector('.pw-strength-label');
    const barFill = strengthBox.querySelector('.pw-strength-bar-fill');

    const updateStrength = () => {
      const val = inputEl.value || '';
      const rules = {
        len: val.length >= 12,
        upper: /[A-Z]/.test(val) && /[a-z]/.test(val),
        num: /[0-9]/.test(val),
        sym: /[^A-Za-z0-9]/.test(val)
      };

      Object.entries(rules).forEach(([k, met]) => {
        const li = strengthBox.querySelector(`[data-rule="${k}"]`);
        if (li) {
          li.classList.toggle('is-met', met);
          const glyph = li.querySelector('span');
          if (glyph) glyph.innerHTML = met ? '&#10003;' : '&#9675;';
        }
      });

      const score = (rules.len ? 2 : (val.length >= 6 ? 1 : 0)) + (rules.upper ? 1 : 0) + (rules.num ? 1 : 0) + (rules.sym ? 1 : 0);
      if (!val) {
        barFill.style.width = '0%';
        labelEl.textContent = 'Enter 12+ characters';
        labelEl.style.color = 'var(--color-muted)';
      } else if (!rules.len) {
        barFill.style.width = '30%';
        barFill.style.background = '#dc2626';
        labelEl.textContent = 'Too short (min 12 chars)';
        labelEl.style.color = '#dc2626';
      } else if (score <= 3) {
        barFill.style.width = '60%';
        barFill.style.background = '#d97706';
        labelEl.textContent = 'Fair';
        labelEl.style.color = '#d97706';
      } else if (score === 4) {
        barFill.style.width = '82%';
        barFill.style.background = '#0284c7';
        labelEl.textContent = 'Good';
        labelEl.style.color = '#0284c7';
      } else {
        barFill.style.width = '100%';
        barFill.style.background = '#059669';
        labelEl.textContent = 'Strong';
        labelEl.style.color = '#059669';
      }
    };

    inputEl.addEventListener('input', updateStrength);
  }

  if (options.confirmInput) {
    enhancePasswordField(options.confirmInput);
    const confirmWrap = options.confirmInput.closest('.pw-field-wrap');
    const confirmCaps = confirmWrap?.nextElementSibling;
    const matchEl = document.createElement('div');
    matchEl.className = 'pw-match-status';
    matchEl.setAttribute('aria-live', 'polite');
    (confirmCaps || confirmWrap || options.confirmInput).insertAdjacentElement('afterend', matchEl);

    const updateMatch = () => {
      const a = inputEl.value;
      const b = options.confirmInput.value;
      if (!b) {
        matchEl.textContent = '';
        return;
      }
      if (a === b) {
        matchEl.textContent = 'Passwords match';
        matchEl.style.color = '#059669';
      } else {
        matchEl.textContent = 'Passwords do not match';
        matchEl.style.color = '#dc2626';
      }
    };

    inputEl.addEventListener('input', updateMatch);
    options.confirmInput.addEventListener('input', updateMatch);
  }

  return { hideNow: () => setVisible(false) };
}
