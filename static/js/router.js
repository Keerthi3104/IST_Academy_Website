/**
 * Inovate Institute of Technology - Client-Side History API Router
 */

export class Router {
  constructor(routes, onNavigate) {
    this.routes = routes;
    this.onNavigate = onNavigate;
    this.init();
  }

  init() {
    // Intercept clicks on internal data-link anchors
    document.addEventListener('click', (e) => {
      const link = e.target.closest('a[data-link]');
      if (!link) return;

      const href = link.getAttribute('href');
      // If external or anchor-only, ignore
      if (!href || href.startsWith('http') || href.startsWith('mailto:') || href.startsWith('tel:')) {
        return;
      }

      e.preventDefault();
      this.navigate(href);
    });

    // Handle browser forward/back buttons
    window.addEventListener('popstate', () => {
      this.resolve(window.location.pathname);
    });

    // Initial route resolution
    this.resolve(window.location.pathname);
  }

  navigate(path) {
    const currentFull = window.location.pathname + window.location.search + window.location.hash;
    if (currentFull === path) return;
    window.history.pushState(null, '', path);
    this.resolve(path);
  }

  async resolve(rawPath) {
    const hashIndex = rawPath.indexOf('#');
    const hash = hashIndex >= 0 ? rawPath.slice(hashIndex) : (window.location.hash || '');
    const pathNoHash = hashIndex >= 0 ? rawPath.slice(0, hashIndex) : rawPath;
    const queryIndex = pathNoHash.indexOf('?');
    const path = (queryIndex >= 0 ? pathNoHash.slice(0, queryIndex) : pathNoHash) || '/';

    let handler = this.routes[path];
    let params = {};

    // Dynamic parameterized routes (e.g. /courses/:slug, /programs/:slug)
    if (!handler) {
      for (const routePattern of Object.keys(this.routes)) {
        if (routePattern.includes(':')) {
          const regex = new RegExp('^' + routePattern.replace(/:([^\/]+)/g, '(?<$1>[^/]+)') + '$');
          const match = path.match(regex);
          if (match) {
            handler = this.routes[routePattern];
            params = match.groups || {};
            break;
          }
        }
      }
    }

    if (!handler) {
      handler = this.routes['*'] || this.routes['/'];
    }

    const finalize = async () => {
      await handler(params);
      if (this.onNavigate) this.onNavigate(path);
      if (hash && hash.length > 1) {
        const target = document.getElementById(hash.slice(1));
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
      }
      window.scrollTo(0, 0);
    };

    // Use View Transitions API if supported
    if (document.startViewTransition) {
      document.startViewTransition(finalize);
    } else {
      await finalize();
    }
  }
}
