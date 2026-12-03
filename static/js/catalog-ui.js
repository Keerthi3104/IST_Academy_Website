/**
 * Inovate Institute of Technology - Catalogue UI, Track Illustrations, Tool Marks & Detail Views
 */

export function escapeHTML(str) {
  if (str === null || str === undefined) return '';
  return String(str).replace(/[&<>'"]/g, tag => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;'
  }[tag] || tag));
}

export function renderBreadcrumb(items) {
  if (!items || !items.length) return '';
  return `
    <nav class="site-breadcrumb" aria-label="Breadcrumb">
      ${items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        if (isLast || !item.href) {
          return `<span class="site-breadcrumb-current" aria-current="page">${escapeHTML(item.label)}</span>`;
        }
        return `<a href="${escapeHTML(item.href)}" data-link>${escapeHTML(item.label)}</a><span class="site-breadcrumb-sep" aria-hidden="true">/</span>`;
      }).join('')}
    </nav>
  `;
}

export function getTrackTheme(item) {
  const cat = (item.category || '').toLowerCase();
  const id = (item.id || '').toLowerCase();
  const title = (item.title || '').toLowerCase();
  const iconHint = (item.icon || '').toLowerCase();

  // Dedicated Mobile App illustration when Flutter / Mobile course
  if (id.includes('mobile') || id.includes('flutter') || title.includes('mobile') || iconHint === 'smartphone') {
    return {
      key: 'mobile',
      accent: '#1571ba',
      softBg: '#eef6fc',
      borderTint: '#bfdbfe',
      dotColor: 'rgba(21, 113, 186, 0.16)',
      pattern: 'pattern-dots',
      svg: `
        <svg viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <rect x="34" y="6" width="52" height="64" rx="10" fill="#ffffff" stroke="#1571ba" stroke-width="2.2"/>
          <rect x="40" y="13" width="40" height="44" rx="4" fill="#eff6ff" stroke="#93c5fd" stroke-width="1.2"/>
          <circle cx="60" cy="63" r="2.2" fill="#1571ba"/>
          <rect x="45" y="18" width="30" height="10" rx="3" fill="#1571ba" opacity="0.18"/>
          <rect x="45" y="32" width="13" height="18" rx="3" fill="#1571ba" opacity="0.85"/>
          <rect x="62" y="32" width="13" height="8" rx="2.5" fill="#0ea5e9" opacity="0.65"/>
          <rect x="62" y="42" width="13" height="8" rx="2.5" fill="#0ea5e9" opacity="0.35"/>
          <path d="M18 30 L26 38 L18 46" stroke="#1571ba" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M102 30 L94 38 L102 46" stroke="#1571ba" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      `
    };
  }

  if (cat.includes('data') || cat.includes('ai')) {
    return {
      key: 'data-ai',
      accent: '#0f766e',
      softBg: '#ecfdf5',
      borderTint: '#99f6e4',
      dotColor: 'rgba(15, 118, 110, 0.16)',
      pattern: 'pattern-dots',
      svg: `
        <svg viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <line x1="22" y1="54" x2="46" y2="26" stroke="#0d9488" stroke-width="2"/>
          <line x1="46" y1="26" x2="72" y2="44" stroke="#0d9488" stroke-width="2"/>
          <line x1="72" y1="44" x2="98" y2="18" stroke="#0d9488" stroke-width="2"/>
          <line x1="22" y1="24" x2="46" y2="26" stroke="#5eead4" stroke-width="1.5" stroke-dasharray="3 3"/>
          <line x1="46" y1="52" x2="72" y2="44" stroke="#5eead4" stroke-width="1.5" stroke-dasharray="3 3"/>
          <rect x="14" y="60" width="92" height="2" rx="1" fill="#99f6e4"/>
          <rect x="20" y="48" width="8" height="12" rx="2" fill="#0d9488" opacity="0.25"/>
          <rect x="34" y="40" width="8" height="20" rx="2" fill="#0d9488" opacity="0.4"/>
          <rect x="48" y="34" width="8" height="26" rx="2" fill="#0d9488" opacity="0.55"/>
          <circle cx="22" cy="54" r="5" fill="#ffffff" stroke="#0f766e" stroke-width="2"/>
          <circle cx="46" cy="26" r="6" fill="#0f766e"/>
          <circle cx="72" cy="44" r="5" fill="#ffffff" stroke="#0f766e" stroke-width="2"/>
          <circle cx="98" cy="18" r="6" fill="#14b8a6" stroke="#ffffff" stroke-width="2"/>
        </svg>
      `
    };
  }

  if (cat.includes('ui') || cat.includes('ux') || cat.includes('design')) {
    return {
      key: 'ui-ux',
      accent: '#4f46e5',
      softBg: '#eef2ff',
      borderTint: '#c7d2fe',
      dotColor: 'rgba(79, 70, 229, 0.14)',
      pattern: 'pattern-grid',
      svg: `
        <svg viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <rect x="18" y="10" width="76" height="54" rx="6" fill="#ffffff" stroke="#4f46e5" stroke-width="2"/>
          <line x1="18" y1="22" x2="94" y2="22" stroke="#c7d2fe" stroke-width="1.5"/>
          <rect x="26" y="29" width="24" height="26" rx="4" fill="#eef2ff" stroke="#818cf8" stroke-width="1.5"/>
          <rect x="56" y="29" width="28" height="10" rx="3" fill="#4f46e5" opacity="0.2"/>
          <rect x="56" y="44" width="20" height="10" rx="3" fill="#6366f1" opacity="0.75"/>
          <path d="M90 12 L106 28 L86 48 L74 52 L78 40 Z" fill="#ffffff" stroke="#4f46e5" stroke-width="2" stroke-linejoin="round"/>
          <circle cx="88" cy="30" r="2" fill="#4f46e5"/>
        </svg>
      `
    };
  }

  if (cat.includes('cloud') || cat.includes('devops')) {
    return {
      key: 'cloud-devops',
      accent: '#0369a1',
      softBg: '#f0f9ff',
      borderTint: '#bae6fd',
      dotColor: 'rgba(2, 132, 199, 0.14)',
      pattern: 'pattern-dots',
      svg: `
        <svg viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <path d="M34 46 H86 C94 46 100 40 100 33 C100 26 95 21 88 20 C85 11 76 6 66 8 C58 9 52 14 49 21 C41 20 34 25 32 32 C26 33 22 37 22 41 C22 44 27 46 34 46 Z" fill="#ffffff" stroke="#0284c7" stroke-width="2.2" stroke-linejoin="round"/>
          <path d="M44 58 C44 52 54 52 60 58 C66 64 76 64 76 58 C76 52 66 52 60 58 C54 64 44 64 44 58 Z" stroke="#0369a1" stroke-width="2" fill="#e0f2fe"/>
          <circle cx="52" cy="28" r="3" fill="#0284c7"/>
          <circle cx="64" cy="28" r="3" fill="#0ea5e9"/>
          <circle cx="76" cy="28" r="3" fill="#0284c7"/>
        </svg>
      `
    };
  }

  if (cat.includes('cyber') || cat.includes('security')) {
    return {
      key: 'cybersecurity',
      accent: '#0f766e',
      softBg: '#f0fdfa',
      borderTint: '#99f6e4',
      dotColor: 'rgba(15, 118, 110, 0.13)',
      pattern: 'pattern-grid',
      svg: `
        <svg viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <path d="M60 8 L90 18 V36 C90 52 76 63 60 68 C44 63 30 52 30 36 V18 L60 8 Z" fill="#ffffff" stroke="#0f766e" stroke-width="2.2" stroke-linejoin="round"/>
          <rect x="49" y="34" width="22" height="18" rx="4" fill="#ccfbf1" stroke="#0f766e" stroke-width="1.8"/>
          <path d="M53 34 V28 C53 24 56 21 60 21 C64 21 67 24 67 28 V34" stroke="#0f766e" stroke-width="2" stroke-linecap="round"/>
          <circle cx="60" cy="43" r="2.5" fill="#0f766e"/>
        </svg>
      `
    };
  }

  if (cat.includes('program') || cat.includes('basic') || cat.includes('python')) {
    return {
      key: 'programming',
      accent: '#6d28d9',
      softBg: '#f5f3ff',
      borderTint: '#ddd6fe',
      dotColor: 'rgba(109, 40, 217, 0.14)',
      pattern: 'pattern-dots',
      svg: `
        <svg viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <rect x="18" y="10" width="84" height="56" rx="8" fill="#ffffff" stroke="#6d28d9" stroke-width="2.2"/>
          <rect x="18" y="10" width="84" height="14" rx="8" fill="#ede9fe"/>
          <circle cx="28" cy="17" r="2.2" fill="#8b5cf6"/>
          <circle cx="36" cy="17" r="2.2" fill="#a78bfa"/>
          <circle cx="44" cy="17" r="2.2" fill="#c4b5fd"/>
          <path d="M30 35 L40 42 L30 49" stroke="#6d28d9" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
          <line x1="46" y1="49" x2="66" y2="49" stroke="#6d28d9" stroke-width="2.4" stroke-linecap="round"/>
          <line x1="30" y1="57" x2="80" y2="57" stroke="#ddd6fe" stroke-width="2.2" stroke-linecap="round"/>
        </svg>
      `
    };
  }

  // Default / Full Stack: browser window + code brackets
  return {
    key: 'full-stack',
    accent: '#1571ba',
    softBg: '#eef6fc',
    borderTint: '#bfdbfe',
    dotColor: 'rgba(21, 113, 186, 0.14)',
    pattern: 'pattern-grid',
    svg: `
      <svg viewBox="0 0 120 76" fill="none" aria-hidden="true">
        <rect x="16" y="10" width="88" height="56" rx="8" fill="#ffffff" stroke="#1571ba" stroke-width="2.2"/>
        <line x1="16" y1="24" x2="104" y2="24" stroke="#bfdbfe" stroke-width="1.5"/>
        <circle cx="26" cy="17" r="2.2" fill="#ef4444" opacity="0.7"/>
        <circle cx="34" cy="17" r="2.2" fill="#f59e0b" opacity="0.7"/>
        <circle cx="42" cy="17" r="2.2" fill="#10b981" opacity="0.7"/>
        <path d="M44 37 L34 45 L44 53" stroke="#1571ba" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M76 37 L86 45 L76 53" stroke="#1571ba" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
        <line x1="65" y1="34" x2="55" y2="56" stroke="#0071bc" stroke-width="2.2" stroke-linecap="round"/>
      </svg>
    `
  };
}

// Simple-Icons-inspired CC0 inline SVG marks for known engineering tools
const TOOL_ICONS = {
  'python': { color: '#3776AB', svg: '<path fill="#3776AB" d="M11.9 2C7.4 2 7.7 4 7.7 4l.01 2.08h4.27v.62H6.02S2 6.24 2 10.72c0 4.48 3.51 4.32 3.51 4.32h2.1v-2.08s-.11-3.51 3.45-3.51h4.18s2.34.04 2.34-2.27V4.35S17.93 2 11.9 2Zm-1.83 1.38a.76.76 0 1 1 0 1.52.76.76 0 0 1 0-1.52Zm2.03 18.62c4.5 0 4.2-2 4.2-2l-.01-2.08h-4.27v-.62h5.96S22 17.76 22 13.28c0-4.48-3.51-4.32-3.51-4.32h-2.1v2.08s.11 3.51-3.45 3.51H8.76s-2.34-.04-2.34 2.27v2.83S6.07 22 12.1 22Zm1.83-1.38a.76.76 0 1 1 0-1.52.76.76 0 0 1 0 1.52Z"/>' },
  'react': { color: '#0284c7', svg: '<circle cx="12" cy="12" r="2.1" fill="#0284c7"/><ellipse cx="12" cy="12" rx="9" ry="3.6" stroke="#0284c7" stroke-width="1.5" fill="none"/><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(60 12 12)" stroke="#0284c7" stroke-width="1.5" fill="none"/><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(120 12 12)" stroke="#0284c7" stroke-width="1.5" fill="none"/>' },
  'react query': { color: '#e11d48', svg: '<circle cx="12" cy="12" r="2.2" fill="#e11d48"/><ellipse cx="12" cy="12" rx="8.5" ry="3.5" stroke="#e11d48" stroke-width="1.5" fill="none"/><ellipse cx="12" cy="12" rx="8.5" ry="3.5" transform="rotate(90 12 12)" stroke="#e11d48" stroke-width="1.5" fill="none"/>' },
  'redux toolkit': { color: '#764ABC', svg: '<circle cx="12" cy="12" r="8.5" stroke="#764ABC" stroke-width="1.6" fill="none"/><circle cx="9.5" cy="14" r="1.5" fill="#764ABC"/><circle cx="14.5" cy="14" r="1.5" fill="#764ABC"/><circle cx="12" cy="8.8" r="1.5" fill="#764ABC"/>' },
  'javascript': { color: '#b45309', svg: '<rect x="3" y="3" width="18" height="18" rx="3" fill="#facc15"/><path d="M11 10v5.2c0 1.3-.7 1.8-1.7 1.8-.6 0-1.1-.2-1.5-.6M17.2 11.4c-.3-.6-.9-.9-1.6-.9-.9 0-1.5.5-1.5 1.2 0 .8.6 1.1 1.6 1.5l.5.2c1 .4 1.5.9 1.5 1.9 0 1.1-.9 1.8-2.2 1.8-1.2 0-2-.5-2.4-1.3" stroke="#111827" stroke-width="1.5" fill="none" stroke-linecap="round"/>' },
  'typescript': { color: '#3178C6', svg: '<rect x="3" y="3" width="18" height="18" rx="3" fill="#3178C6"/><path d="M6.5 11h5m-2.5 0v6M17 11.5c-.4-.4-.9-.6-1.5-.6-.8 0-1.4.4-1.4 1.1 0 .7.5 1 1.4 1.3.9.4 1.6.8 1.6 1.8s-.8 1.6-1.9 1.6c-.9 0-1.6-.3-2-.9" stroke="#ffffff" stroke-width="1.5" fill="none" stroke-linecap="round"/>' },
  'html/css': { color: '#ea580c', svg: '<path fill="#ea580c" d="M4 3h16l-1.5 15.2L12 21l-6.5-2.8L4 3Zm3.6 5.2l.3 3h7l-.3 3.2-2.6.8-2.6-.8-.2-1.8H7.2l.3 3.4 4.5 1.4 4.5-1.4.6-6.8H7.6Z"/>' },
  'node.js': { color: '#15803d', svg: '<path fill="#15803d" d="M12 2L3.5 6.9v10.2L12 22l8.5-4.9V6.9L12 2Zm0 2.3l6.5 3.8v7.8L12 19.7 5.5 15.9V8.1L12 4.3Z"/>' },
  'express': { color: '#334155', svg: '<path stroke="#334155" stroke-width="1.8" stroke-linecap="round" fill="none" d="M4 12h7M4 8h7M4 16h7M14 8l6 8M20 8l-6 8"/>' },
  'mongodb': { color: '#16a34a', svg: '<path fill="#16a34a" d="M12 2c2.8 4.2 4.5 7.4 4.5 10.9 0 3.3-1.8 5.8-4.5 7.6-2.7-1.8-4.5-4.3-4.5-7.6C7.5 9.4 9.2 6.2 12 2Zm0 19.2V22"/>' },
  'sql': { color: '#0369a1', svg: '<ellipse cx="12" cy="6" rx="7" ry="2.8" fill="none" stroke="#0369a1" stroke-width="1.8"/><path d="M5 6v12c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8V6M5 12c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8" fill="none" stroke="#0369a1" stroke-width="1.8"/>' },
  'postgresql': { color: '#336791', svg: '<ellipse cx="12" cy="6.5" rx="6.5" ry="2.5" fill="none" stroke="#336791" stroke-width="1.8"/><path d="M5.5 6.5v11c0 1.4 2.9 2.5 6.5 2.5s6.5-1.1 6.5-2.5v-11" fill="none" stroke="#336791" stroke-width="1.8"/>' },
  'mysql': { color: '#0284c7', svg: '<ellipse cx="12" cy="6.5" rx="6.5" ry="2.5" fill="none" stroke="#0284c7" stroke-width="1.8"/><path d="M5.5 6.5v11c0 1.4 2.9 2.5 6.5 2.5s6.5-1.1 6.5-2.5v-11" fill="none" stroke="#0284c7" stroke-width="1.8"/>' },
  'git': { color: '#F05032', svg: '<path fill="#F05032" d="M21.6 11.2L12.8 2.4a1.2 1.2 0 0 0-1.6 0L9.4 4.2l2.2 2.2a1.4 1.4 0 0 1 1.8 1.8l2.1 2.1a1.4 1.4 0 1 1-.8.8l-2-2v5.3a1.4 1.4 0 1 1-1.2 0V8.8a1.4 1.4 0 0 1-.8-1.8L8.5 4.8 2.4 10.9a1.2 1.2 0 0 0 0 1.6l8.8 8.8a1.2 1.2 0 0 0 1.6 0l8.8-8.8a1.2 1.2 0 0 0 0-1.3Z"/>' },
  'docker': { color: '#0284c7', svg: '<path fill="#0284c7" d="M13 6h2.5v2.5H13V6Zm-3.2 0h2.5v2.5H9.8V6Zm0 3.2h2.5v2.5H9.8V9.2Zm-3.2 0h2.5v2.5H6.6V9.2Zm6.4 0h2.5v2.5H13V9.2Zm3.2 0h2.5v2.5h-2.5V9.2ZM3 12.8h16.6c.8-.5 1.8-.5 2.4.1-.4 1.6-1.4 2.9-2.8 3.6-2.5 2.4-6.1 3.5-9.8 3.1C5.3 19.2 3 16.5 3 12.8Z"/>' },
  'kubernetes': { color: '#326CE5', svg: '<polygon points="12,2 20,6.5 20,17.5 12,22 4,17.5 4,6.5" fill="none" stroke="#326CE5" stroke-width="1.8"/><circle cx="12" cy="12" r="2.8" fill="none" stroke="#326CE5" stroke-width="1.6"/>' },
  'aws': { color: '#d97706', svg: '<path d="M5 14.5c3.8 2.6 10.2 2.6 14 0" fill="none" stroke="#d97706" stroke-width="1.8" stroke-linecap="round"/><path d="M16.5 13l2.8 1.3-1.2 2.7" fill="none" stroke="#d97706" stroke-width="1.6" stroke-linecap="round"/><path d="M7 11l1.8-5L10.6 11M7.6 9.5h2.4M12 6l1 5 1.2-3.5L15.4 11 16.4 6" fill="none" stroke="#1e293b" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>' },
  'flutter': { color: '#02569B', svg: '<path fill="#45D1FD" d="M13.8 2L4 11.8l3 3L19.8 2h-6Z"/><path fill="#02569B" d="M13.8 11.1L8.5 16.4l5.3 5.6h6l-5.3-5.6 5.3-5.3h-6Z"/>' },
  'dart': { color: '#0175C2', svg: '<path fill="#0175C2" d="M6 5l9 0 5 5v9H11L6 14V5Z"/><path fill="#40C4FF" d="M6 5l9 9V5H6Z"/>' },
  'firebase': { color: '#ea580c', svg: '<path fill="#f59e0b" d="M5.5 17.5L8.2 3.5l4.2 7.8 2.6-4.5 3.5 10.7L12 21l-6.5-3.5Z"/>' },
  'figma': { color: '#4f46e5', svg: '<circle cx="14" cy="12" r="2.5" fill="#1abcfe"/><rect x="7.5" y="4.5" width="4.5" height="5" rx="2.2" fill="#f24e1e"/><rect x="12" y="4.5" width="4.5" height="5" rx="2.2" fill="#ff7262"/><rect x="7.5" y="9.5" width="4.5" height="5" rx="2.2" fill="#a259ff"/><path d="M7.5 17a2.5 2.5 0 0 1 2.5-2.5H12v2.5a2.5 2.5 0 0 1-4.5 0Z" fill="#0acf83"/>' },
  'linux': { color: '#1e293b', svg: '<circle cx="12" cy="8" r="4" fill="none" stroke="#1e293b" stroke-width="1.8"/><path d="M7 19c0-3 2.2-5.5 5-5.5s5 2.5 5 5.5" fill="none" stroke="#1e293b" stroke-width="1.8" stroke-linecap="round"/>' },
  'fastapi': { color: '#059669', svg: '<circle cx="12" cy="12" r="9" fill="#059669"/><path d="M13 6l-5 7h4l-1 5 5-7h-4l1-5Z" fill="#ffffff"/>' },
  'tensorflow': { color: '#ea580c', svg: '<path fill="#ea580c" d="M12 2L4 6.5v3.2l5-2.8V21l3 1.5V6.9l5 2.8V6.5L12 2Z"/>' },
  'vite': { color: '#646CFF', svg: '<path fill="#646CFF" d="M21 4L12.4 20.4a.5.5 0 0 1-.8 0L3 4h18Z"/><path fill="#FFD62E" d="M15.8 3.5l-4.5 9h3.2l-2.3 5.5 5.6-7.8h-3.2l1.2-6.7Z"/>' }
};

export function getToolBadgeHTML(toolName) {
  const key = String(toolName || '').trim().toLowerCase();
  const iconObj = TOOL_ICONS[key];
  if (iconObj) {
    return `
      <span class="tool-logo-chip">
        <svg viewBox="0 0 24 24" aria-hidden="true">${iconObj.svg}</svg>
        <span>${escapeHTML(toolName)}</span>
      </span>
    `;
  }
  const letters = String(toolName || 'IT')
    .replace(/[^a-zA-Z0-9 ]/g, '')
    .split(/\s+/)
    .filter(Boolean)
    .map(w => w[0].toUpperCase())
    .join('')
    .slice(0, 2) || 'IT';
  return `
    <span class="tool-logo-chip">
      <span class="tool-monogram" aria-hidden="true">${escapeHTML(letters)}</span>
      <span>${escapeHTML(toolName)}</span>
    </span>
  `;
}

function buildFallbackDesc(course) {
  if (course.shortDesc && course.shortDesc.trim()) return course.shortDesc.trim();
  if (course.shortDescription && course.shortDescription.trim()) return course.shortDescription.trim();
  const topics = (course.syllabus || []).slice(0, 3).map(s => s.topic).filter(Boolean);
  if (topics.length) {
    return `Practical ${course.category || 'engineering'} course covering ${topics.join(', ')}.`;
  }
  return `Hands-on engineering training in ${course.title} with project reviews.`;
}

export function renderCourseCard(course, idx = 0) {
  const theme = getTrackTheme(course);
  const tools = course.tools || [];
  const visibleTools = tools.slice(0, 4);
  const extraCount = Math.max(0, tools.length - 4);
  const desc = buildFallbackDesc(course);
  const delay = Math.min((idx % 3) * 100, 300);

  return `
    <article class="rich-card" data-reveal data-delay="${delay}" data-card-href="/courses/${escapeHTML(course.id)}">
      <div class="rich-card-visual ${theme.pattern}" style="background-color: ${theme.softBg}; --track-dot: ${theme.dotColor}; --track-accent: ${theme.accent}; --track-border: ${theme.borderTint};">
        <div class="rich-card-visual-meta">
          <span class="rich-card-track-pill">${escapeHTML(course.category || 'Engineering')}</span>
          <span class="rich-card-level-pill">${escapeHTML(course.level || 'Modular')}</span>
        </div>
        <div class="rich-card-art">
          ${theme.svg}
        </div>
      </div>

      <div class="rich-card-body">
        <h3 class="rich-card-title">${escapeHTML(course.title)}</h3>
        <p class="rich-card-desc">${escapeHTML(desc)}</p>

        ${tools.length ? `
          <div class="tool-logo-strip" aria-label="Primary tools">
            ${visibleTools.map(t => getToolBadgeHTML(t)).join('')}
            ${extraCount > 0 ? `<span class="tool-plus-chip">+${extraCount} more</span>` : ''}
          </div>
        ` : ''}

        <div class="rich-card-meta-row">
          <span class="rich-card-meta-item" title="Course duration">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            ${escapeHTML(course.duration || 'Flexible')}
          </span>
          <span class="rich-card-meta-item" title="Experience level">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 20V10M12 20V4M6 20v-6"/></svg>
            ${escapeHTML(course.level || 'Beginner')}
          </span>
          <span class="rich-card-meta-item" title="Learning mode">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
            ${escapeHTML(course.mode || 'Hybrid')}
          </span>
        </div>
      </div>

      <div class="rich-card-footer">
        <a href="/courses/${escapeHTML(course.id)}" class="btn btn-secondary btn-sm btn-pill" data-link>
          View syllabus &rarr;
        </a>
        <a href="/contact?course=${encodeURIComponent(course.id)}" class="btn btn-ghost btn-sm" data-link>
          Enquire
        </a>
      </div>
    </article>
  `;
}

export function renderProgramCard(prog, idx = 0) {
  const theme = getTrackTheme({ category: prog.label || prog.title, id: prog.id, title: prog.title });
  const roadmap = prog.roadmap || [];
  const allTools = Array.from(new Set(roadmap.flatMap(m => m.tools || []))).slice(0, 4);
  const extraCount = Math.max(0, new Set(roadmap.flatMap(m => m.tools || [])).size - 4);
  const desc = prog.description || prog.subtitle || `Structured ${prog.duration || 'multi-month'} career roadmap.`;

  return `
    <article class="rich-card" data-reveal data-delay="${Math.min((idx % 2) * 100, 200)}" data-card-href="/programs/${escapeHTML(prog.id)}">
      <div class="rich-card-visual ${theme.pattern}" style="background-color: ${theme.softBg}; --track-dot: ${theme.dotColor}; --track-accent: ${theme.accent}; --track-border: ${theme.borderTint};">
        <div class="rich-card-visual-meta">
          <span class="rich-card-track-pill">Career Roadmap</span>
          <span class="rich-card-level-pill">${escapeHTML(prog.duration || 'Multi-Month')}</span>
        </div>
        <div class="rich-card-art">
          ${theme.svg}
        </div>
      </div>

      <div class="rich-card-body">
        <h3 class="rich-card-title">${escapeHTML(prog.title)}</h3>
        <p class="rich-card-desc">${escapeHTML(desc)}</p>

        ${allTools.length ? `
          <div class="tool-logo-strip">
            ${allTools.map(t => getToolBadgeHTML(t)).join('')}
            ${extraCount > 0 ? `<span class="tool-plus-chip">+${extraCount}</span>` : ''}
          </div>
        ` : ''}

        <div class="rich-card-meta-row">
          <span class="rich-card-meta-item">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            ${roadmap.length} monthly milestones
          </span>
          <span class="rich-card-meta-item">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
            ${escapeHTML((prog.modes || ['Hybrid']).join(' / '))}
          </span>
        </div>
      </div>

      <div class="rich-card-footer">
        <a href="/programs/${escapeHTML(prog.id)}" class="btn btn-secondary btn-sm btn-pill" data-link>
          View roadmap &rarr;
        </a>
        <a href="/contact?program=${encodeURIComponent(prog.id)}" class="btn btn-ghost btn-sm" data-link>
          Enquire
        </a>
      </div>
    </article>
  `;
}

export function renderServiceCard(service, idx = 0) {
  const cat = (service.category || 'Education').toLowerCase();
  let themeHint = { category: 'Full Stack', id: service.id, title: service.title };
  if (cat.includes('college')) themeHint = { category: 'Data & AI', id: service.id, title: service.title };
  else if (cat.includes('career') || cat.includes('placement')) themeHint = { category: 'Cloud & DevOps', id: service.id, title: service.title };
  else if (cat.includes('faculty')) themeHint = { category: 'UI/UX', id: service.id, title: service.title };
  const theme = getTrackTheme(themeHint);

  return `
    <article class="rich-card" data-reveal data-delay="${Math.min((idx % 3) * 100, 300)}" data-card-href="/services/${escapeHTML(service.id)}">
      <div class="rich-card-visual ${theme.pattern}" style="background-color: ${theme.softBg}; --track-dot: ${theme.dotColor}; --track-accent: ${theme.accent}; --track-border: ${theme.borderTint};">
        <div class="rich-card-visual-meta">
          <span class="rich-card-track-pill">${escapeHTML(service.category || 'Education')}</span>
          <span class="rich-card-level-pill">IST Madurai</span>
        </div>
        <div class="rich-card-art">
          ${theme.svg}
        </div>
      </div>

      <div class="rich-card-body">
        <h3 class="rich-card-title">${escapeHTML(service.title)}</h3>
        <p class="rich-card-desc">${escapeHTML(service.shortDesc || 'Practical engineering engagement delivered by practising engineers.')}</p>
        <div class="rich-card-meta-row">
          <span class="rich-card-meta-item">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
            ${Array.isArray(service.syllabus) && service.syllabus.length ? `${service.syllabus.length} Delivery Stages` : 'Practising engineer mentors'}
          </span>
        </div>
      </div>

      <div class="rich-card-footer">
        <a href="/services/${escapeHTML(service.id)}" class="btn btn-secondary btn-sm btn-pill" data-link>
          View details &rarr;
        </a>
        <a href="/contact?service=${encodeURIComponent(service.id)}" class="btn btn-ghost btn-sm" data-link>
          Enquire
        </a>
      </div>
    </article>
  `;
}

export function attachClickableCards(scopeEl) {
  if (!scopeEl) return;
  scopeEl.querySelectorAll('.rich-card[data-card-href]').forEach(card => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('a, button, input, select')) return;
      const href = card.getAttribute('data-card-href');
      if (!href) return;
      const primaryLink = card.querySelector('.rich-card-footer a[data-link]');
      if (primaryLink) primaryLink.click();
    });
  });
}

export function renderCoursesPageContent(container, appState, initRevealsCb) {
  const courses = (appState.content.courses || []).filter(c => c.published !== false);
  const programs = (appState.content.programs || []).filter(p => p.published !== false);
  const copy = appState.content.pageCopy || {};

  const categories = Array.from(new Set(courses.map(c => c.category).filter(Boolean)));
  const levels = Array.from(new Set(courses.map(c => c.level).filter(Boolean)));
  const modes = Array.from(new Set(courses.map(c => c.mode).filter(Boolean)));

  let state = {
    query: '',
    track: 'all',
    level: 'all',
    mode: 'all',
    sort: 'recommended',
    view: 'grid'
  };

  container.innerHTML = `
    <section class="page-top-section">
      <div class="container">
        ${renderBreadcrumb([{ label: 'Home', href: '/' }, { label: 'Courses & Tracks' }])}
        <div class="eyebrow">Curriculum Overview</div>
        <h1 style="margin: 12px 0 12px;">${escapeHTML(copy.coursesTitle || 'Technical Curriculum & Specializations')}</h1>
        <p style="font-size: 1.0625rem; max-width: 720px; color: var(--color-muted); line-height: 1.65;">
          ${escapeHTML(copy.coursesIntro || 'Evaluate our modular engineering tracks, core technology stacks, and week-by-week competency milestones.')}
        </p>

        <div class="catalog-quick-facts">
          <span class="catalog-fact-pill">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
            ${courses.length} Modular Courses
          </span>
          <span class="catalog-fact-pill">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>
            ${categories.length} Specialised Tracks
          </span>
          <span class="catalog-fact-pill">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
            ${escapeHTML(modes.join(' / ') || 'Hybrid & Online')}
          </span>
        </div>

        <!-- Sticky Filter Bar -->
        <div class="catalog-filter-bar" style="margin-top: 28px;">
          <div class="catalog-filter-top">
            <div class="catalog-search-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
              <input type="search" id="courseSearchInput" class="catalog-search-input" placeholder="Search courses, tools (React, Python, Docker)..." aria-label="Search courses">
            </div>

            <button type="button" id="mobileFilterOpenBtn" class="catalog-mobile-filter-btn">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>
              Filters
            </button>

            <div class="catalog-selects-group">
              <select id="courseLevelFilter" class="catalog-select" aria-label="Filter by level">
                <option value="all">All Levels</option>
                ${levels.map(lv => `<option value="${escapeHTML(lv)}">${escapeHTML(lv)}</option>`).join('')}
              </select>

              <select id="courseModeFilter" class="catalog-select" aria-label="Filter by delivery mode">
                <option value="all">All Modes</option>
                ${modes.map(m => `<option value="${escapeHTML(m)}">${escapeHTML(m)}</option>`).join('')}
              </select>

              <select id="courseSortSelect" class="catalog-select" aria-label="Sort courses">
                <option value="recommended">Sort: Recommended</option>
                <option value="shortest">Duration: Shortest first</option>
                <option value="longest">Duration: Longest first</option>
                <option value="alpha">Title: A-Z</option>
              </select>

              <div class="catalog-view-toggle" role="group" aria-label="View layout">
                <button type="button" class="catalog-view-btn is-active" data-view="grid" aria-label="Grid view" title="Grid view">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
                </button>
                <button type="button" class="catalog-view-btn" data-view="list" aria-label="List view" title="List view">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>
                </button>
              </div>
            </div>
          </div>

          <div class="catalog-track-chips" id="courseTrackChips">
            <button type="button" class="catalog-chip is-active" data-track="all">
              All Tracks <span class="catalog-chip-count">(${courses.length})</span>
            </button>
            ${categories.map(cat => {
              const count = courses.filter(c => c.category === cat).length;
              return `
                <button type="button" class="catalog-chip" data-track="${escapeHTML(cat)}">
                  ${escapeHTML(cat)} <span class="catalog-chip-count">(${count})</span>
                </button>
              `;
            }).join('')}
          </div>
        </div>

        <div class="catalog-results-meta">
          <div id="catalogResultCount">Showing <strong>${courses.length}</strong> of ${courses.length} modular courses</div>
          <button type="button" id="catalogResetQuickBtn" class="btn btn-ghost btn-sm" style="display: none;">Clear active filters</button>
        </div>

        <div id="coursesCatalogGrid" class="catalog-grid"></div>

        <!-- Multi-Month Career Roadmaps -->
        <div id="programs" style="margin-top: 72px; scroll-margin-top: var(--sticky-top, 84px);">
          <div class="eyebrow">Structured Tracks</div>
          <h2 style="margin: 12px 0 12px;">${escapeHTML(copy.programsTitle || 'Structured Career & Placement Tracks')}</h2>
          <p style="font-size: 1rem; max-width: 680px; color: var(--color-muted); margin-bottom: 28px;">
            ${escapeHTML(copy.programsIntro || 'End-to-end engineering roadmaps combining architectural foundations, production capstone delivery, and technical interview readiness.')}
          </p>
          <div id="programsCatalogGrid" class="catalog-grid">
            ${programs.map((p, idx) => renderProgramCard(p, idx)).join('')}
          </div>
        </div>
      </div>
    </section>

    <!-- Mobile Bottom-Sheet Filter Drawer -->
    <div id="mobileFilterSheet" class="filter-sheet-backdrop" aria-hidden="true">
      <div class="filter-sheet-panel" role="dialog" aria-label="Filter courses">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
          <h3 style="margin: 0; font-size: 1.125rem;">Filter Courses</h3>
          <button type="button" id="mobileFilterCloseBtn" class="btn btn-ghost btn-sm">&times; Close</button>
        </div>
        <div style="display: flex; flex-direction: column; gap: 14px;">
          <div>
            <label class="form-label" style="display: block; font-weight: 600; margin-bottom: 6px;">Track</label>
            <select id="sheetTrackFilter" class="form-input" style="width: 100%;">
              <option value="all">All Tracks</option>
              ${categories.map(cat => `<option value="${escapeHTML(cat)}">${escapeHTML(cat)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="form-label" style="display: block; font-weight: 600; margin-bottom: 6px;">Level</label>
            <select id="sheetLevelFilter" class="form-input" style="width: 100%;">
              <option value="all">All Levels</option>
              ${levels.map(lv => `<option value="${escapeHTML(lv)}">${escapeHTML(lv)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="form-label" style="display: block; font-weight: 600; margin-bottom: 6px;">Delivery Mode</label>
            <select id="sheetModeFilter" class="form-input" style="width: 100%;">
              <option value="all">All Modes</option>
              ${modes.map(m => `<option value="${escapeHTML(m)}">${escapeHTML(m)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="form-label" style="display: block; font-weight: 600; margin-bottom: 6px;">Sort</label>
            <select id="sheetSortFilter" class="form-input" style="width: 100%;">
              <option value="recommended">Recommended</option>
              <option value="shortest">Duration: Shortest first</option>
              <option value="longest">Duration: Longest first</option>
              <option value="alpha">Title: A-Z</option>
            </select>
          </div>
          <div style="display: flex; gap: 10px; margin-top: 8px;">
            <button type="button" id="sheetClearBtn" class="btn btn-secondary btn-pill" style="flex: 1;">Clear</button>
            <button type="button" id="sheetApplyBtn" class="btn btn-primary btn-pill" style="flex: 1;">Apply Filters</button>
          </div>
        </div>
      </div>
    </div>
  `;

  const grid = document.getElementById('coursesCatalogGrid');
  const countEl = document.getElementById('catalogResultCount');
  const resetQuickBtn = document.getElementById('catalogResetQuickBtn');
  const searchInput = document.getElementById('courseSearchInput');
  const levelSel = document.getElementById('courseLevelFilter');
  const modeSel = document.getElementById('courseModeFilter');
  const sortSel = document.getElementById('courseSortSelect');

  function applyFilters() {
    const q = state.query.trim().toLowerCase();
    let list = courses.filter(c => {
      if (state.track !== 'all' && c.category !== state.track) return false;
      if (state.level !== 'all' && c.level !== state.level) return false;
      if (state.mode !== 'all' && c.mode !== state.mode) return false;
      if (q) {
        const haystack = [
          c.title, c.category, c.shortDesc, c.level, c.mode,
          ...(c.tools || []),
          ...((c.syllabus || []).map(s => `${s.topic} ${(s.items || []).join(' ')}`))
        ].join(' ').toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    if (state.sort === 'shortest') {
      list.sort((a, b) => (a.durationWeeks || 99) - (b.durationWeeks || 99));
    } else if (state.sort === 'longest') {
      list.sort((a, b) => (b.durationWeeks || 0) - (a.durationWeeks || 0));
    } else if (state.sort === 'alpha') {
      list.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
    }

    grid.className = state.view === 'list' ? 'catalog-grid is-list' : 'catalog-grid';
    const hasFilter = q || state.track !== 'all' || state.level !== 'all' || state.mode !== 'all' || state.sort !== 'recommended';
    resetQuickBtn.style.display = hasFilter ? 'inline-flex' : 'none';
    countEl.innerHTML = `Showing <strong>${list.length}</strong> of ${courses.length} modular courses`;

    if (!list.length) {
      grid.innerHTML = `
        <div class="card" style="grid-column: 1 / -1; text-align: center; padding: 48px 24px;">
          <h3 style="margin-bottom: 8px;">No courses match those filters</h3>
          <p style="color: var(--color-muted); margin-bottom: 20px;">Try clearing your search or choosing another learning track or mode.</p>
          <button type="button" id="emptyClearFiltersBtn" class="btn btn-primary btn-pill">Clear filters</button>
        </div>
      `;
      const emptyBtn = document.getElementById('emptyClearFiltersBtn');
      if (emptyBtn) emptyBtn.onclick = resetAllFilters;
    } else {
      grid.innerHTML = list.map((c, idx) => renderCourseCard(c, idx)).join('');
      attachClickableCards(grid);
      grid.querySelectorAll('[data-reveal]').forEach(el => el.classList.add('is-revealed'));
    }
  }

  function resetAllFilters() {
    state = { query: '', track: 'all', level: 'all', mode: 'all', sort: 'recommended', view: state.view };
    if (searchInput) searchInput.value = '';
    if (levelSel) levelSel.value = 'all';
    if (modeSel) modeSel.value = 'all';
    if (sortSel) sortSel.value = 'recommended';
    document.querySelectorAll('#courseTrackChips .catalog-chip').forEach(ch => ch.classList.toggle('is-active', ch.dataset.track === 'all'));
    applyFilters();
  }

  if (searchInput) searchInput.addEventListener('input', () => { state.query = searchInput.value; applyFilters(); });
  if (levelSel) levelSel.addEventListener('change', () => { state.level = levelSel.value; applyFilters(); });
  if (modeSel) modeSel.addEventListener('change', () => { state.mode = modeSel.value; applyFilters(); });
  if (sortSel) sortSel.addEventListener('change', () => { state.sort = sortSel.value; applyFilters(); });
  if (resetQuickBtn) resetQuickBtn.addEventListener('click', resetAllFilters);

  document.querySelectorAll('#courseTrackChips .catalog-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      state.track = chip.dataset.track;
      document.querySelectorAll('#courseTrackChips .catalog-chip').forEach(c => c.classList.toggle('is-active', c === chip));
      applyFilters();
    });
  });

  document.querySelectorAll('.catalog-view-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.view = btn.dataset.view;
      document.querySelectorAll('.catalog-view-btn').forEach(b => b.classList.toggle('is-active', b === btn));
      applyFilters();
    });
  });

  // Mobile Bottom Sheet Filter Events
  const sheet = document.getElementById('mobileFilterSheet');
  const openSheetBtn = document.getElementById('mobileFilterOpenBtn');
  const closeSheetBtn = document.getElementById('mobileFilterCloseBtn');
  const applySheetBtn = document.getElementById('sheetApplyBtn');
  const clearSheetBtn = document.getElementById('sheetClearBtn');

  if (openSheetBtn && sheet) {
    openSheetBtn.onclick = () => {
      document.getElementById('sheetTrackFilter').value = state.track;
      document.getElementById('sheetLevelFilter').value = state.level;
      document.getElementById('sheetModeFilter').value = state.mode;
      document.getElementById('sheetSortFilter').value = state.sort;
      sheet.classList.add('is-open');
      sheet.setAttribute('aria-hidden', 'false');
    };
    const closeSheet = () => {
      sheet.classList.remove('is-open');
      sheet.setAttribute('aria-hidden', 'true');
    };
    closeSheetBtn.onclick = closeSheet;
    sheet.addEventListener('click', (e) => { if (e.target === sheet) closeSheet(); });
    applySheetBtn.onclick = () => {
      state.track = document.getElementById('sheetTrackFilter').value;
      state.level = document.getElementById('sheetLevelFilter').value;
      state.mode = document.getElementById('sheetModeFilter').value;
      state.sort = document.getElementById('sheetSortFilter').value;
      if (levelSel) levelSel.value = state.level;
      if (modeSel) modeSel.value = state.mode;
      if (sortSel) sortSel.value = state.sort;
      document.querySelectorAll('#courseTrackChips .catalog-chip').forEach(c => c.classList.toggle('is-active', c.dataset.track === state.track));
      applyFilters();
      closeSheet();
    };
    clearSheetBtn.onclick = () => {
      resetAllFilters();
      closeSheet();
    };
  }

  applyFilters();
  attachClickableCards(document.getElementById('programsCatalogGrid'));
  if (initRevealsCb) initRevealsCb();
}

export function renderCourseDetailPage(container, appState, slug, initRevealsCb) {
  const allCourses = (appState.content.courses || []).filter(c => c.published !== false);
  const aliasMap = { 'python-programming': 'python-basics', 'cybersecurity-basics': 'cybersecurity' };
  const resolvedSlug = aliasMap[slug] || slug;
  const course = allCourses.find(c => c.id === resolvedSlug);

  if (!course) return false;

  const theme = getTrackTheme(course);
  const syllabus = course.syllabus || [];
  const tools = course.tools || [];
  const outcomes = course.outcomes || [];
  const desc = buildFallbackDesc(course);
  const projects = course.projects && course.projects.length
    ? course.projects
    : syllabus.flatMap(s => (s.items || []).filter(i => /project|capstone|portfolio|dashboard|app|api|deploy|build/i.test(i)));

  const prerequisites = course.prerequisites || (
    course.level === 'Beginner'
      ? `No prior ${course.category || 'coding'} experience required. Comfortable working with a laptop and ready for hands-on weekly exercises.`
      : `Foundational programming familiarity and comfort with basic developer workflows before working with ${(tools.slice(0, 3).join(', ') || 'core track tools')}.`
  );

  const whoFor = course.whoFor || (
    course.level === 'Beginner'
      ? 'College students, recent graduates, and career starters looking for structured mentor-led practical builds.'
      : 'Students and working developers aiming to deepen production architecture, testing, and project delivery skills.'
  );

  const related = allCourses
    .filter(c => c.id !== course.id)
    .sort((a, b) => (a.category === course.category ? -1 : 1) - (b.category === course.category ? -1 : 1))
    .slice(0, 3);

  const courseFaqs = (course.courseFaqs && course.courseFaqs.length)
    ? course.courseFaqs
    : [
        { q: `What delivery mode is available for ${course.title}?`, a: `This course is offered in ${course.mode || 'Hybrid'} mode over ${course.duration || 'flexible pacing'}, combining guided sessions with code reviews.` },
        { q: `What will I build during the ${course.duration || ''} track?`, a: `You progress through ${syllabus.length || 'structured'} curriculum modules covering ${syllabus.map(s => s.topic).join(', ')}, finishing with an end-to-end reviewed build.` },
        { q: 'Are sessions practical or theory-heavy?', a: 'Sessions prioritize writing real code, architectural walkthroughs, and line-by-line feedback from practising IST engineers.' }
      ];

  const sampleDay = [
    { step: '01', title: 'Concept & Architecture Brief', desc: `Mentor walkthrough of ${syllabus[0]?.topic || 'core concepts'} using real project patterns.` },
    { step: '02', title: 'Guided Hands-On Lab', desc: `Implement features step by step using ${(tools.slice(0, 3).join(', ') || 'track tools')} in a working repository.` },
    { step: '03', title: 'Code Review & Next Sprint', desc: 'Line-by-line feedback on readability, edge cases, and practical deliverables.' }
  ];

  const waText = encodeURIComponent(`Hello IST Admissions, I would like syllabus and batch details for ${course.title}.`);

  container.innerHTML = `
    <section class="page-top-section">
      <div class="container">
        ${renderBreadcrumb([
          { label: 'Home', href: '/' },
          { label: 'Courses', href: '/courses' },
          { label: course.title }
        ])}

        <a href="/courses" class="btn btn-ghost btn-sm" style="margin-bottom: 16px;" data-link>&larr; Back to all courses</a>

        <!-- Banner -->
        <div class="detail-hero-banner ${theme.pattern}" style="background-color: ${theme.softBg}; border-color: ${theme.borderTint}; --track-dot: ${theme.dotColor};">
          <div class="detail-banner-grid">
            <div>
              <span class="rich-card-track-pill" style="--track-accent: ${theme.accent}; --track-border: ${theme.borderTint};">${escapeHTML(course.category || 'Engineering Track')}</span>
              <h1 style="margin: 14px 0 12px;">${escapeHTML(course.title)}</h1>
              <p style="font-size: 1.0625rem; color: var(--color-ink); opacity: 0.85; line-height: 1.65; max-width: 720px; margin: 0;">
                ${escapeHTML(desc)}
              </p>
            </div>
            <div class="detail-banner-art">
              ${theme.svg}
            </div>
          </div>

          <div class="detail-facts-bar">
            <div class="detail-fact-cell">
              <div class="detail-fact-label">Level</div>
              <div class="detail-fact-value">${escapeHTML(course.level || 'Beginner')}</div>
            </div>
            <div class="detail-fact-cell">
              <div class="detail-fact-label">Duration</div>
              <div class="detail-fact-value">${escapeHTML(course.duration || 'Flexible')}</div>
            </div>
            <div class="detail-fact-cell">
              <div class="detail-fact-label">Mode</div>
              <div class="detail-fact-value">${escapeHTML(course.mode || 'Hybrid')}</div>
            </div>
            <div class="detail-fact-cell">
              <div class="detail-fact-label">Syllabus Units</div>
              <div class="detail-fact-value">${syllabus.length} Modules</div>
            </div>
            <div class="detail-fact-cell">
              <div class="detail-fact-label">Tools Covered</div>
              <div class="detail-fact-value">${tools.length} Tools</div>
            </div>
          </div>
        </div>

        <!-- Two-Column Detail Body -->
        <div class="detail-two-col">
          <!-- Left Column -->
          <div style="display: flex; flex-direction: column; gap: 32px;">
            <!-- Overview & Who It Is For -->
            <div class="card" style="padding: 28px;">
              <h2 style="font-size: 1.375rem; margin-bottom: 12px;">Overview &amp; Who It Is For</h2>
              <p style="color: var(--color-muted); line-height: 1.7; margin-bottom: 18px;">
                ${escapeHTML(desc)} Built around structured sprints in Madurai and online so every week reinforces practical engineering habits.
              </p>
              <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px;">
                <div style="padding: 16px; border-radius: var(--radius-sm); background: var(--color-paper); border: 1px solid var(--color-line);">
                  <strong style="display: block; margin-bottom: 6px; color: var(--color-ink);">Who should join</strong>
                  <span style="font-size: 0.9375rem; color: var(--color-muted); line-height: 1.5;">${escapeHTML(whoFor)}</span>
                </div>
                <div style="padding: 16px; border-radius: var(--radius-sm); background: var(--color-paper); border: 1px solid var(--color-line);">
                  <strong style="display: block; margin-bottom: 6px; color: var(--color-ink);">Prerequisites</strong>
                  <span style="font-size: 0.9375rem; color: var(--color-muted); line-height: 1.5;">${escapeHTML(prerequisites)}</span>
                </div>
              </div>
            </div>

            <!-- Week-by-Week Syllabus Accordion -->
            <div class="card" style="padding: 28px;">
              <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 18px;">
                <div>
                  <h2 style="font-size: 1.375rem; margin: 0;">5-Stage &amp; Week-by-Week Syllabus</h2>
                  <p style="font-size: 0.875rem; color: var(--color-muted); margin: 4px 0 0;">Click any stage to expand week-by-week topics covered</p>
                </div>
                <button type="button" id="toggleAllSyllabusBtn" class="btn btn-secondary btn-sm">Expand all</button>
              </div>
              <div id="courseSyllabusAccordion" style="display: flex; flex-direction: column; gap: 10px;">
                ${syllabus.map((mod, idx) => `
                  <div class="accordion-item ${idx === 0 ? 'is-open' : ''}">
                    <button type="button" class="accordion-trigger" aria-expanded="${idx === 0 ? 'true' : 'false'}">
                      <span style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px; text-align: left;">
                        ${mod.stage ? `
                          <span style="display: inline-block; font-size: 0.75rem; font-weight: 700; color: var(--color-ink); background: #e2e8f0; padding: 2px 9px; border-radius: 999px;">
                            ${escapeHTML(mod.stage)}
                          </span>
                        ` : ''}
                        <span style="display: inline-block; font-size: 0.75rem; font-weight: 700; color: var(--primary); background: var(--primary-soft); padding: 2px 8px; border-radius: 4px;">
                          ${escapeHTML(mod.week || `Module ${idx + 1}`)}
                        </span>
                        <span>${escapeHTML(mod.topic)}</span>
                      </span>
                      <svg class="accordion-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>
                    </button>
                    <div class="accordion-body">
                      ${Array.isArray(mod.weeks) && mod.weeks.length ? `
                        <div style="display: grid; gap: 12px; margin-top: 14px;">
                          ${mod.weeks.map(wk => `
                            <div style="padding: 10px 14px; background: var(--color-paper); border: 1px solid var(--color-line); border-radius: var(--radius-sm);">
                              <div style="font-size: 0.875rem; font-weight: 700; color: var(--color-ink); margin-bottom: 6px;">
                                ${escapeHTML(wk.week || '')}: ${escapeHTML(wk.topic || '')}
                              </div>
                              <ul style="margin: 0; padding-left: 18px; color: var(--color-muted); line-height: 1.7;">
                                ${(wk.items || []).map(it => `<li>${escapeHTML(it)}</li>`).join('')}
                              </ul>
                            </div>
                          `).join('')}
                        </div>
                      ` : `
                        <ul style="margin: 14px 0 0; padding-left: 20px; color: var(--color-muted); line-height: 1.8;">
                          ${(mod.items || []).map(it => `<li>${escapeHTML(it)}</li>`).join('')}
                        </ul>
                      `}
                      ${mod.note ? `<p style="margin: 10px 0 0; font-size: 0.8125rem; color: var(--color-muted); font-style: italic;">${escapeHTML(mod.note)}</p>` : ''}
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>

            <!-- Tools & Technologies -->
            <div class="card" style="padding: 28px;">
              <h2 style="font-size: 1.375rem; margin-bottom: 14px;">Tools &amp; Technologies</h2>
              <div class="tool-logo-strip" style="gap: 10px;">
                ${tools.map(t => getToolBadgeHTML(t)).join('')}
              </div>
            </div>

            <!-- Projects & Learning Outcomes -->
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 24px;">
              <div class="card" style="padding: 24px;">
                <h3 style="font-size: 1.1875rem; margin-bottom: 14px;">Projects &amp; Deliverables</h3>
                <ul style="margin: 0; padding-left: 18px; color: var(--color-muted); line-height: 1.75;">
                  ${(projects.length ? projects : ['Guided sprint builds across each syllabus module', 'Capstone project with mentor code review']).map(p => `<li>${escapeHTML(p)}</li>`).join('')}
                </ul>
              </div>
              <div class="card" style="padding: 24px;">
                <h3 style="font-size: 1.1875rem; margin-bottom: 14px;">Learning Outcomes</h3>
                <ul style="margin: 0; padding-left: 18px; color: var(--color-muted); line-height: 1.75;">
                  ${outcomes.map(o => `<li>${escapeHTML(o)}</li>`).join('')}
                </ul>
              </div>
            </div>

            <!-- Sample Learning Day -->
            <div class="card" style="padding: 28px;">
              <h2 style="font-size: 1.375rem; margin-bottom: 16px;">How a Typical Session Works</h2>
              <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 16px;">
                ${sampleDay.map(s => `
                  <div style="padding: 16px; border: 1px solid var(--color-line); border-radius: var(--radius-md); background: var(--color-paper);">
                    <div style="font-size: 0.75rem; font-weight: 700; color: var(--primary); margin-bottom: 6px;">STEP ${s.step}</div>
                    <div style="font-weight: 700; color: var(--color-ink); margin-bottom: 6px;">${escapeHTML(s.title)}</div>
                    <p style="font-size: 0.875rem; color: var(--color-muted); margin: 0; line-height: 1.5;">${escapeHTML(s.desc)}</p>
                  </div>
                `).join('')}
              </div>
            </div>

            <!-- Course FAQs -->
            <div class="card" style="padding: 28px;">
              <h2 style="font-size: 1.375rem; margin-bottom: 16px;">Course Questions &amp; Answers</h2>
              <div style="display: flex; flex-direction: column; gap: 10px;">
                ${courseFaqs.map((f, idx) => `
                  <div class="accordion-item ${idx === 0 ? 'is-open' : ''}">
                    <button type="button" class="accordion-trigger" aria-expanded="${idx === 0 ? 'true' : 'false'}">
                      <span>${escapeHTML(f.q)}</span>
                      <svg class="accordion-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>
                    </button>
                    <div class="accordion-body">
                      <p style="margin: 14px 0 0; color: var(--color-muted); line-height: 1.65;">${escapeHTML(f.a)}</p>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>

          <!-- Right Sticky Sidebar -->
          <aside class="detail-sticky-aside">
            <div class="card" style="padding: 24px; border-color: var(--primary-border);">
              <div style="font-size: 0.75rem; font-weight: 700; color: var(--primary); text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 8px;">Admissions Summary</div>
              <h3 style="margin: 0 0 16px;">${escapeHTML(course.title)}</h3>
              <dl style="display: grid; grid-template-columns: auto 1fr; gap: 10px 16px; font-size: 0.9375rem; margin: 0 0 20px; padding-bottom: 18px; border-bottom: 1px solid var(--color-line);">
                <dt style="color: var(--color-muted);">Duration:</dt><dd style="margin: 0; font-weight: 600; text-align: right;">${escapeHTML(course.duration || 'Flexible')}</dd>
                <dt style="color: var(--color-muted);">Level:</dt><dd style="margin: 0; font-weight: 600; text-align: right;">${escapeHTML(course.level || 'Beginner')}</dd>
                <dt style="color: var(--color-muted);">Mode:</dt><dd style="margin: 0; font-weight: 600; text-align: right;">${escapeHTML(course.mode || 'Hybrid')}</dd>
                <dt style="color: var(--color-muted);">Campus:</dt><dd style="margin: 0; font-weight: 600; text-align: right;">K.Pudur, Madurai / Online</dd>
              </dl>

              <div style="display: flex; flex-direction: column; gap: 10px;">
                <a href="/contact?course=${encodeURIComponent(course.id)}" class="btn btn-primary btn-pill" style="justify-content: center;" data-link>
                  Enquire about this course &rarr;
                </a>
                <a href="https://wa.me/917708697677?text=${waText}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-pill" style="justify-content: center;">
                  Ask via WhatsApp
                </a>
                <button type="button" id="openCourseCompareBtn" class="btn btn-ghost" style="justify-content: center; border: 1px solid var(--color-line);">
                  Compare with another course
                </button>
              </div>
            </div>
          </aside>
        </div>

        <!-- Related Courses Row -->
        ${related.length ? `
          <div style="margin-top: 64px;">
            <h2 style="margin-bottom: 20px;">Related Modular Courses</h2>
            <div id="relatedCoursesGrid" class="catalog-grid">
              ${related.map((rc, idx) => renderCourseCard(rc, idx)).join('')}
            </div>
          </div>
        ` : ''}

        <!-- Final CTA Band -->
        <div class="card" style="margin-top: 56px; padding: 36px; text-align: center; background: var(--primary-soft-2); border-color: var(--primary-border);">
          <h2 style="margin-bottom: 10px;">Want advice before enrolling?</h2>
          <p style="color: var(--color-muted); max-width: 600px; margin: 0 auto 22px;">
            Talk directly with our technical mentors about syllabus pace, prerequisites, or switching to a multi-month career track.
          </p>
          <a href="/contact?course=${encodeURIComponent(course.id)}" class="btn btn-primary btn-pill btn-lg" data-link>
            Schedule an Advisor Call &rarr;
          </a>
        </div>
      </div>
    </section>
  `;

  // Wire Syllabus & FAQ Accordions
  container.querySelectorAll('.accordion-trigger').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.accordion-item');
      const isOpen = item.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', String(isOpen));
    });
  });

  const toggleAllBtn = document.getElementById('toggleAllSyllabusBtn');
  if (toggleAllBtn) {
    let allExpanded = false;
    toggleAllBtn.onclick = () => {
      allExpanded = !allExpanded;
      toggleAllBtn.textContent = allExpanded ? 'Collapse all' : 'Expand all';
      document.querySelectorAll('#courseSyllabusAccordion .accordion-item').forEach(it => {
        it.classList.toggle('is-open', allExpanded);
        const trig = it.querySelector('.accordion-trigger');
        if (trig) trig.setAttribute('aria-expanded', String(allExpanded));
      });
    };
  }

  // Interactive Course Comparison Modal
  const compareBtn = document.getElementById('openCourseCompareBtn');
  if (compareBtn) {
    compareBtn.onclick = () => openCompareModal(course, allCourses);
  }

  attachClickableCards(document.getElementById('relatedCoursesGrid'));
  if (initRevealsCb) initRevealsCb();
  return true;
}

function openCompareModal(baseCourse, allCourses) {
  const existing = document.getElementById('courseCompareModal');
  if (existing) existing.remove();

  const others = allCourses.filter(c => c.id !== baseCourse.id);
  let compareId = others[0]?.id || baseCourse.id;

  const backdrop = document.createElement('div');
  backdrop.id = 'courseCompareModal';
  backdrop.className = 'compare-modal-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', 'Compare courses');

  function renderTable() {
    const other = allCourses.find(c => c.id === compareId) || others[0] || baseCourse;
    backdrop.innerHTML = `
      <div class="compare-modal-card">
        <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 20px;">
          <h3 style="margin: 0;">Compare Courses</h3>
          <button type="button" id="closeCompareModalBtn" class="btn btn-ghost btn-sm">&times; Close</button>
        </div>
        <div style="margin-bottom: 18px;">
          <label for="compareTargetSelect" style="font-size: 0.875rem; font-weight: 600; display: block; margin-bottom: 6px;">Compare <strong>${escapeHTML(baseCourse.title)}</strong> with:</label>
          <select id="compareTargetSelect" class="form-input" style="max-width: 420px;">
            ${others.map(o => `<option value="${escapeHTML(o.id)}" ${o.id === other.id ? 'selected' : ''}>${escapeHTML(o.title)} (${escapeHTML(o.duration || '')})</option>`).join('')}
          </select>
        </div>
        <div style="overflow-x: auto;">
          <table style="width: 100%; border-collapse: collapse; font-size: 0.9375rem;">
            <thead>
              <tr style="border-bottom: 2px solid var(--color-line); text-align: left;">
                <th style="padding: 10px 12px; color: var(--color-muted);">Attribute</th>
                <th style="padding: 10px 12px; color: var(--primary);">${escapeHTML(baseCourse.title)}</th>
                <th style="padding: 10px 12px; color: var(--color-ink);">${escapeHTML(other.title)}</th>
              </tr>
            </thead>
            <tbody>
              <tr style="border-bottom: 1px solid var(--color-line);"><td style="padding: 10px 12px; font-weight: 600;">Track</td><td style="padding: 10px 12px;">${escapeHTML(baseCourse.category)}</td><td style="padding: 10px 12px;">${escapeHTML(other.category)}</td></tr>
              <tr style="border-bottom: 1px solid var(--color-line);"><td style="padding: 10px 12px; font-weight: 600;">Level</td><td style="padding: 10px 12px;">${escapeHTML(baseCourse.level)}</td><td style="padding: 10px 12px;">${escapeHTML(other.level)}</td></tr>
              <tr style="border-bottom: 1px solid var(--color-line);"><td style="padding: 10px 12px; font-weight: 600;">Duration</td><td style="padding: 10px 12px;">${escapeHTML(baseCourse.duration)}</td><td style="padding: 10px 12px;">${escapeHTML(other.duration)}</td></tr>
              <tr style="border-bottom: 1px solid var(--color-line);"><td style="padding: 10px 12px; font-weight: 600;">Mode</td><td style="padding: 10px 12px;">${escapeHTML(baseCourse.mode)}</td><td style="padding: 10px 12px;">${escapeHTML(other.mode)}</td></tr>
              <tr style="border-bottom: 1px solid var(--color-line);"><td style="padding: 10px 12px; font-weight: 600;">Modules</td><td style="padding: 10px 12px;">${(baseCourse.syllabus || []).length} units</td><td style="padding: 10px 12px;">${(other.syllabus || []).length} units</td></tr>
              <tr><td style="padding: 10px 12px; font-weight: 600;">Tools</td><td style="padding: 10px 12px;">${escapeHTML((baseCourse.tools || []).join(', '))}</td><td style="padding: 10px 12px;">${escapeHTML((other.tools || []).join(', '))}</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    `;
    backdrop.querySelector('#closeCompareModalBtn').onclick = () => backdrop.remove();
    backdrop.querySelector('#compareTargetSelect').onchange = (e) => {
      compareId = e.target.value;
      renderTable();
    };
  }

  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) backdrop.remove(); });
  document.body.appendChild(backdrop);
  renderTable();
}

export function renderFiveStageSyllabusHTML(syllabus = [], headingText = '5-Stage Delivery Progression', subtitleText = 'Click any stage to expand execution milestones', accordionId = 'serviceSyllabusAccordion') {
  return `
    <div class="card" style="padding: 28px;">
      <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 18px;">
        <div>
          <h2 style="font-size: 1.375rem; margin: 0;">${escapeHTML(headingText)}</h2>
          <p style="font-size: 0.875rem; color: var(--color-muted); margin: 4px 0 0;">${escapeHTML(subtitleText)}</p>
        </div>
        <button type="button" id="toggleAllServiceSyllabusBtn" class="btn btn-secondary btn-sm">Expand all</button>
      </div>
      <div id="${escapeHTML(accordionId)}" style="display: flex; flex-direction: column; gap: 10px;">
        ${syllabus.map((mod, idx) => `
          <div class="accordion-item ${idx === 0 ? 'is-open' : ''}">
            <button type="button" class="accordion-trigger" aria-expanded="${idx === 0 ? 'true' : 'false'}">
              <span style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px; text-align: left;">
                ${mod.stage ? `
                  <span style="display: inline-block; font-size: 0.75rem; font-weight: 700; color: var(--color-ink); background: #e2e8f0; padding: 2px 9px; border-radius: 999px;">
                    ${escapeHTML(mod.stage)}
                  </span>
                ` : ''}
                <span style="display: inline-block; font-size: 0.75rem; font-weight: 700; color: var(--primary); background: var(--primary-soft); padding: 2px 8px; border-radius: 4px;">
                  ${escapeHTML(mod.week || `Stage ${idx + 1}`)}
                </span>
                <span>${escapeHTML(mod.topic || '')}</span>
              </span>
              <svg class="accordion-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>
            </button>
            <div class="accordion-body">
              <ul style="margin: 14px 0 0; padding-left: 20px; color: var(--color-muted); line-height: 1.8;">
                ${(mod.items || []).map(it => `<li>${escapeHTML(it)}</li>`).join('')}
              </ul>
              ${mod.note ? `<p style="margin: 10px 0 0; font-size: 0.8125rem; color: var(--color-muted); font-style: italic;">${escapeHTML(mod.note)}</p>` : ''}
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}
