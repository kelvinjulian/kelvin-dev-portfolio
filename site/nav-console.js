(() => {
  const header = document.querySelector('#site-nav.nav-console');
  if (!header) return;

  const navLinks = [...header.querySelectorAll('.main-nav a.nav-item')];
  const clockEl = header.querySelector('[data-nav-clock]');
  const topBrand = header.querySelector('[data-nav-top]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');

  /* 1. Adaptive Floating Console Morph (scrollY >= 40px) */
  let isFloating = false;
  const syncFloatState = () => {
    const shouldFloat = window.scrollY >= 40;
    if (shouldFloat !== isFloating) {
      isFloating = shouldFloat;
      header.classList.toggle('is-console-floating', isFloating);
    }
  };
  window.addEventListener('scroll', syncFloatState, { passive: true });
  syncFloatState();

  /* 2. Reset-to-Top Click on Brand Keycap */
  if (topBrand) {
    topBrand.addEventListener('click', (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: reduced.matches ? 'instant' : 'smooth' });
    });
  }

  /* 3. Scroll-Spy Active LED & Section Zone Accent (Amber vs Emerald) */
  const sectionZones = [
    { id: 'hero', el: document.querySelector('#top .hero') || document.querySelector('.hero'), nav: null, zone: 'amber' },
    { id: 'services', el: document.querySelector('#services'), nav: 'services', zone: 'amber' },
    { id: 'work', el: document.querySelector('#work'), nav: 'work', zone: 'emerald' },
    { id: 'about', el: document.querySelector('#about'), nav: 'about', zone: 'emerald' },
    { id: 'tools', el: document.querySelector('.tech-stack'), nav: 'about', zone: 'emerald' },
    { id: 'contact', el: document.querySelector('#contact'), nav: 'contact', zone: 'amber' },
  ].filter((s) => s.el);

  const setActiveNav = (navKey, zone) => {
    header.setAttribute('data-zone', zone || 'amber');
    navLinks.forEach((link) => {
      link.classList.toggle('is-active', Boolean(navKey) && link.dataset.navSection === navKey);
    });
  };

  if ('IntersectionObserver' in window && sectionZones.length) {
    const visibleRatios = new Map();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        visibleRatios.set(entry.target, entry.isIntersecting ? entry.intersectionRatio : 0);
      });
      if (window.scrollY < 100) {
        setActiveNav(null, 'amber');
        return;
      }
      let best = null;
      let bestScore = -1;
      for (const s of sectionZones) {
        const ratio = visibleRatios.get(s.el) || 0;
        if (ratio > bestScore) {
          bestScore = ratio;
          best = s;
        }
      }
      if (best && bestScore > 0) {
        setActiveNav(best.nav, best.zone);
      }
    }, {
      rootMargin: '-18% 0px -42% 0px',
      threshold: [0, 0.12, 0.25, 0.45, 0.7],
    });
    sectionZones.forEach((s) => io.observe(s.el));
  }

  /* 4. Subtle Magnetic Pull (max 3px) on Center Nav Links */
  if (finePointer.matches && !reduced.matches) {
    navLinks.forEach((link) => {
      let rect = null;
      link.addEventListener('pointerenter', () => {
        rect = link.getBoundingClientRect();
      }, { passive: true });
      link.addEventListener('pointermove', (e) => {
        if (!rect) rect = link.getBoundingClientRect();
        const nx = Math.max(-1, Math.min(1, (e.clientX - (rect.left + rect.width * 0.5)) / (rect.width * 0.5)));
        const ny = Math.max(-1, Math.min(1, (e.clientY - (rect.top + rect.height * 0.5)) / (rect.height * 0.5)));
        link.style.setProperty('--mag-x', `${(nx * 3).toFixed(2)}px`);
        link.style.setProperty('--mag-y', `${(ny * 2.5).toFixed(2)}px`);
      }, { passive: true });
      link.addEventListener('pointerleave', () => {
        rect = null;
        link.style.setProperty('--mag-x', '0px');
        link.style.setProperty('--mag-y', '0px');
      });
    });
  }

  /* 5. Live Bandung Local Time (BDG • HH:MM WIB — Updated Once Per Minute) */
  if (clockEl) {
    const fmt = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    const updateClock = () => {
      clockEl.textContent = `BDG • ${fmt.format(new Date())} WIB`;
    };
    updateClock();
    const msToNextMin = (60 - new Date().getSeconds()) * 1000 + 80;
    setTimeout(() => {
      updateClock();
      setInterval(updateClock, 60000);
    }, msToNextMin);
  }
})();
