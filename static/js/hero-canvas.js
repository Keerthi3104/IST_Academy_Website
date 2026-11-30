/**
 * Inovate Institute of Technology - Hero Canvas 2D Engineering Grid & Code Tokens
 */

export function initHeroCanvas() {
  const canvas = document.getElementById('heroCanvas');
  if (!canvas) return;

  // Respect prefers-reduced-motion
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    canvas.style.display = 'none';
    return;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let animationId = null;
  let isRunning = false;
  let mouse = { x: -1000, y: -1000, radius: 120 };

  // Responsive node counts
  const isMobile = window.innerWidth < 768;
  const nodeCount = isMobile ? 18 : 38;
  const nodes = [];

  // Code tokens drifting in background
  const tokenList = ['</>', '{ }', '~/', '[ ]', '=>', 'git', 'fn()', 'SQL'];
  const tokens = [];
  const tokenCount = isMobile ? 6 : 14;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.parentElement.offsetWidth || window.innerWidth;
    height = canvas.parentElement.offsetHeight || window.innerHeight;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);
  }

  function initElements() {
    nodes.length = 0;
    for (let i = 0; i < nodeCount; i++) {
      nodes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.45,
        vy: (Math.random() - 0.5) * 0.45,
        baseRadius: Math.random() * 2 + 1.5,
        radius: Math.random() * 2 + 1.5
      });
    }

    tokens.length = 0;
    for (let i = 0; i < tokenCount; i++) {
      tokens.push({
        text: tokenList[Math.floor(Math.random() * tokenList.length)],
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.25,
        vy: -0.15 - Math.random() * 0.25, // Gentle upward drift
        size: Math.floor(Math.random() * 5 + 11),
        opacity: Math.random() * 0.28 + 0.12
      });
    }
  }

  function render() {
    if (!isRunning) return;

    ctx.clearRect(0, 0, width, height);

    // 1. Draw connecting engineering grid lines
    const maxDist = isMobile ? 85 : 125;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dist = Math.hypot(dx, dy);

        if (dist < maxDist) {
          const alpha = (1 - dist / maxDist) * 0.14;
          ctx.strokeStyle = `rgba(21, 113, 186, ${alpha})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }

    // 2. Draw drifting nodes with gentle mouse reaction
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];

      // Update position
      n.x += n.vx;
      n.y += n.vy;

      // Bounce at boundary
      if (n.x < 0 || n.x > width) n.vx *= -1;
      if (n.y < 0 || n.y > height) n.vy *= -1;

      // Mouse proximity interaction
      const mdx = n.x - mouse.x;
      const mdy = n.y - mouse.y;
      const mDist = Math.hypot(mdx, mdy);

      if (mDist < mouse.radius) {
        const force = (1 - mDist / mouse.radius) * 1.5;
        n.x += (mdx / mDist) * force;
        n.y += (mdy / mDist) * force;
        n.radius = n.baseRadius * 1.6;
      } else {
        n.radius = n.baseRadius;
      }

      ctx.fillStyle = 'rgba(21, 113, 186, 0.45)';
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Draw slowly floating code tokens
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 13px "JetBrains Mono", Consolas, Menlo, monospace';

    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      t.x += t.vx;
      t.y += t.vy;

      // Wrap around screen
      if (t.y < -30) {
        t.y = height + 20;
        t.x = Math.random() * width;
      }
      if (t.x < -30) t.x = width + 20;
      if (t.x > width + 30) t.x = -20;

      ctx.fillStyle = `rgba(112, 79, 231, ${t.opacity})`;
      ctx.font = `600 ${t.size}px "JetBrains Mono", Consolas, Menlo, monospace`;
      ctx.fillText(t.text, t.x, t.y);
    }

    animationId = requestAnimationFrame(render);
  }

  function start() {
    if (!isRunning) {
      isRunning = true;
      animationId = requestAnimationFrame(render);
    }
  }

  function stop() {
    isRunning = false;
    if (animationId) {
      cancelAnimationFrame(animationId);
      animationId = null;
    }
  }

  // Mouse move listener on hero section
  const heroSection = canvas.parentElement;
  if (heroSection) {
    heroSection.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
    }, { passive: true });

    heroSection.addEventListener('mouseleave', () => {
      mouse.x = -1000;
      mouse.y = -1000;
    });
  }

  // Handle window resizing
  let resizeTimeout;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
      resize();
      initElements();
    }, 150);
  });

  // Handle page visibility change (pause loop when tab is backgrounded)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stop();
    } else {
      start();
    }
  });

  // Pause when off-screen
  if (typeof IntersectionObserver !== 'undefined') {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          start();
        } else {
          stop();
        }
      });
    }, { threshold: 0.05 });
    observer.observe(canvas);
  }

  resize();
  initElements();
  start();
}
