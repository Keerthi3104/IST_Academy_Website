/**
 * Inovate Institute of Technology - Hero Path Finder Card & 3D Tilt Logic
 */

export function initHeroPathFinder(courses = []) {
  const card = document.getElementById('pathFinderCard');
  const resultBox = document.getElementById('pathFinderResult');
  const rotatingWordEl = document.getElementById('heroRotatingWord');

  // 1. Rotating Word Animation in Hero Subtitle
  if (rotatingWordEl) {
    const words = ['Full Stack', 'Cloud & DevOps', 'Data & AI', 'Cybersecurity', 'UI/UX Design', 'Python & Go'];
    let wordIdx = 0;
    setInterval(() => {
      wordIdx = (wordIdx + 1) % words.length;
      rotatingWordEl.style.opacity = '0';
      rotatingWordEl.style.transform = 'translateY(8px)';
      setTimeout(() => {
        rotatingWordEl.textContent = words[wordIdx];
        rotatingWordEl.style.opacity = '1';
        rotatingWordEl.style.transform = 'translateY(0)';
      }, 250);
    }, 2800);
  }

  if (!card || !resultBox || !courses.length) return;

  // Selected State
  let selectedCategory = 'Full Stack';
  let selectedLevel = 'Beginner';

  // Category & Level Chips Event Delegation
  const chips = card.querySelectorAll('.pathfinder-chip');
  chips.forEach(chip => {
    chip.addEventListener('click', (e) => {
      const type = chip.dataset.filterType;
      const val = chip.dataset.filterVal;

      if (type === 'category') {
        selectedCategory = val;
        card.querySelectorAll('[data-filter-type="category"]').forEach(c => c.classList.remove('is-active'));
        chip.classList.add('is-active');
      } else if (type === 'level') {
        selectedLevel = val;
        card.querySelectorAll('[data-filter-type="level"]').forEach(c => c.classList.remove('is-active'));
        chip.classList.add('is-active');
      }

      updateMatchedCourse();
    });
  });

  function findMatch(category, level) {
    // 1. Exact match on both category and level
    let match = courses.find(c => 
      c.category && c.category.toLowerCase() === category.toLowerCase() &&
      c.level && c.level.toLowerCase() === level.toLowerCase()
    );

    // 2. Fallback: match category
    if (!match) {
      match = courses.find(c => c.category && c.category.toLowerCase() === category.toLowerCase());
    }

    // 3. Fallback: match level
    if (!match) {
      match = courses.find(c => c.level && c.level.toLowerCase() === level.toLowerCase());
    }

    // 4. Default to first course
    return match || courses[0];
  }

  function updateMatchedCourse() {
    const course = findMatch(selectedCategory, selectedLevel);
    if (!course) return;

    // Trigger slide + fade animation
    resultBox.classList.add('is-animating');

    setTimeout(() => {
      const levelEl = resultBox.querySelector('.pathfinder-level-tag');
      const durEl = resultBox.querySelector('.pathfinder-duration');
      const titleEl = resultBox.querySelector('.pathfinder-course-title');
      const toolsEl = resultBox.querySelector('.pathfinder-tools');
      const linkEl = resultBox.querySelector('.pathfinder-explore-btn');

      if (levelEl) levelEl.textContent = course.level || selectedLevel;
      if (durEl) durEl.textContent = course.duration || '8 Weeks';
      if (titleEl) titleEl.textContent = course.title || 'Course Details';

      if (toolsEl) {
        const tools = (course.tools || ['Git', 'VS Code']).slice(0, 4);
        toolsEl.innerHTML = tools.map(t => `<span class="pathfinder-tool-pill">${escapeHTML(t)}</span>`).join('');
      }

      if (linkEl) {
        linkEl.href = `/courses/${course.id}`;
        linkEl.setAttribute('data-link', '');
      }

      resultBox.classList.remove('is-animating');
    }, 200);
  }

  // 3D Mouse Tilt & Dynamic Highlight (Only on devices that support hover)
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const wrap = card.parentElement;
    const floatingBadges = wrap ? wrap.querySelectorAll('.floating-badge') : [];

    function handleMouseMove(e) {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const centerX = rect.width / 2;
      const centerY = rect.height / 2;

      // Soft tilt angle max 8 degrees
      const rotateX = ((y - centerY) / centerY) * -7;
      const rotateY = ((x - centerX) / centerX) * 7;

      card.style.transform = `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-2px)`;

      // Update radial highlight position
      const px = ((x / rect.width) * 100).toFixed(1);
      const py = ((y / rect.height) * 100).toFixed(1);
      card.style.setProperty('--mouse-x', `${px}%`);
      card.style.setProperty('--mouse-y', `${py}%`);

      // Parallax drifting badges
      floatingBadges.forEach((badge, idx) => {
        const depth = (idx + 1) * 3;
        const bX = ((x - centerX) / centerX) * depth;
        const bY = ((y - centerY) / centerY) * depth;
        badge.style.transform = `translate(${bX}px, ${bY}px)`;
      });
    }

    function handleMouseLeave() {
      card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0)';
      floatingBadges.forEach(badge => {
        badge.style.transform = '';
      });
    }

    card.addEventListener('mousemove', handleMouseMove, { passive: true });
    card.addEventListener('mouseleave', handleMouseLeave);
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
