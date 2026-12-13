(() => {
  const header = document.querySelector('#site-nav.nav-arch-bar');
  if (!header) return;

  const navLinks = [...header.querySelectorAll('.nav-flap-link')];
  const notch = header.querySelector('[data-nav-notch]');
  const brandLink = header.querySelector('[data-nav-top]');
  const brandLed = header.querySelector('[data-brand-led]');
  const statusPill = header.querySelector('[data-magnetic-pill]');
  const clockEl = header.querySelector('[data-nav-clock]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');

  /* --------------------------------------------------------------------------
     1. Transparent-to-Obsidian Header State (scrollY >= 24px)
     -------------------------------------------------------------------------- */
  const syncScrolledState = () => {
    header.classList.toggle('is-nav-scrolled', window.scrollY >= 24);
  };
  syncScrolledState();

  /* --------------------------------------------------------------------------
     2. Scroll-Spy + Manual Navigation Lock (manualTargetRef)
        Prevents stepped-pixel notch from bouncing across intermediate sections
        during programmatic smooth-scrolling.
     -------------------------------------------------------------------------- */
  const sectionZones = [
    { id: 'hero', el: document.querySelector('#hero') || document.querySelector('.hero'), nav: null, zone: 'amber' },
    { id: 'services', el: document.querySelector('#services'), nav: 'services', zone: 'amber' },
    { id: 'work', el: document.querySelector('#work'), nav: 'work', zone: 'emerald' },
    { id: 'about', el: document.querySelector('#about'), nav: 'about', zone: 'emerald' },
    { id: 'tools', el: document.querySelector('.tech-stack'), nav: 'about', zone: 'emerald' },
    { id: 'contact', el: document.querySelector('#contact'), nav: 'contact', zone: 'amber' },
  ].filter((s) => s.el);

  const manualTargetRef = { current: null, el: null, timer: 0 };
  let activeNavKey = null;

  const positionNotch = (navKey) => {
    if (!notch) return;
    const targetLink = navKey ? navLinks.find((link) => link.dataset.navSection === navKey) : null;
    if (!targetLink || targetLink.offsetWidth === 0) {
      notch.classList.remove('is-visible');
      return;
    }
    const centerX = targetLink.offsetLeft + targetLink.offsetWidth / 2;
    notch.style.setProperty('--notch-center', `${centerX.toFixed(2)}px`);
    notch.classList.add('is-visible');
  };

  const applyZone = (s) => {
    const zone = s?.zone || 'amber';
    const navKey = s?.nav || null;
    header.setAttribute('data-zone', zone);
    activeNavKey = navKey;

    navLinks.forEach((link) => {
      const isActive = Boolean(navKey) && link.dataset.navSection === navKey;
      link.classList.toggle('is-nav-active', isActive);
      if (isActive) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });

    positionNotch(navKey);
  };

  const clearManualLock = () => {
    if (manualTargetRef.timer) {
      clearTimeout(manualTargetRef.timer);
      manualTargetRef.timer = 0;
    }
    manualTargetRef.current = null;
    manualTargetRef.el = null;
  };

  const lockToTarget = (targetId, targetEl) => {
    clearManualLock();
    const matched = sectionZones.find((s) => s.id === targetId || s.nav === targetId);
    if (matched) applyZone(matched);
    manualTargetRef.current = targetId;
    manualTargetRef.el = targetEl || matched?.el || null;
    manualTargetRef.timer = setTimeout(() => {
      clearManualLock();
    }, 850);
  };

  // Immediately resume normal scroll-spy if user manually scrolls
  const handleUserScrollInterrupt = () => {
    if (manualTargetRef.current) clearManualLock();
  };
  window.addEventListener('wheel', handleUserScrollInterrupt, { passive: true });
  window.addEventListener('touchmove', handleUserScrollInterrupt, { passive: true });

  // Unified passive rAF-throttled scroll handler (replaces 3 separate scroll listeners)
  let scrollRaf = 0;
  window.addEventListener('scroll', () => {
    if (scrollRaf) return;
    scrollRaf = requestAnimationFrame(() => {
      scrollRaf = 0;
      syncScrolledState();
      if (manualTargetRef.current) {
        if (manualTargetRef.current === 'hero') {
          if (window.scrollY < 40) clearManualLock();
          return;
        }
        const targetEl = manualTargetRef.el;
        if (targetEl) {
          const dist = Math.abs(targetEl.getBoundingClientRect().top);
          const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 24;
          if (dist < 80 || (manualTargetRef.current === 'contact' && atBottom)) {
            clearManualLock();
          }
        }
        return;
      }
      if (window.scrollY < 100 && sectionZones.length) {
        applyZone(sectionZones[0]);
      }
    });
  }, { passive: true });

  /* --------------------------------------------------------------------------
     3. Zone A: Brand Stamp Pixel-Flash Pulse + Smooth Scroll to #hero
     -------------------------------------------------------------------------- */
  let flashTimer = 0;
  if (brandLink) {
    brandLink.addEventListener('click', (e) => {
      e.preventDefault();
      if (brandLed && !reduced.matches) {
        brandLed.classList.remove('is-flashing');
        void brandLed.offsetWidth;
        brandLed.classList.add('is-flashing');
        clearTimeout(flashTimer);
        flashTimer = setTimeout(() => brandLed.classList.remove('is-flashing'), 380);
      }
      lockToTarget('hero', sectionZones[0]?.el || null);
      window.scrollTo({ top: 0, behavior: reduced.matches ? 'instant' : 'smooth' });
    });
  }

  /* --------------------------------------------------------------------------
     4. Zone B: Direct Single-Glide Nav Link Clicks + IntersectionObserver
     -------------------------------------------------------------------------- */
  navLinks.forEach((link) => {
    link.addEventListener('click', (e) => {
      const navKey = link.dataset.navSection;
      const targetEl = document.querySelector(link.getAttribute('href'));
      if (!targetEl) return;
      e.preventDefault();
      lockToTarget(navKey, targetEl);
      targetEl.scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth', block: 'start' });
      if (history.replaceState) history.replaceState(null, '', `#${navKey}`);
    });
  });

  if ('IntersectionObserver' in window && sectionZones.length) {
    const visibleRatios = new Map();
    const resolveActive = () => {
      if (manualTargetRef.current) return;
      if (window.scrollY < 100) {
        applyZone(sectionZones[0]);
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
      if (best && bestScore > 0) applyZone(best);
    };

    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        visibleRatios.set(entry.target, entry.isIntersecting ? entry.intersectionRatio : 0);
      });
      if (!manualTargetRef.current) resolveActive();
    }, {
      rootMargin: '-18% 0px -42% 0px',
      threshold: [0, 0.12, 0.25, 0.45, 0.7],
    });

    sectionZones.forEach((s) => io.observe(s.el));
  }

  // Keep stepped-pixel notch centered on resize and after webfont load
  window.addEventListener('resize', () => positionNotch(activeNavKey), { passive: true });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => positionNotch(activeNavKey));
  }

  /* --------------------------------------------------------------------------
     5. Zone C: Magnetic Pull (max 4px) + Smooth Scroll to #contact
     -------------------------------------------------------------------------- */
  if (statusPill) {
    const MAX_PULL = 4;

    statusPill.addEventListener('mousemove', (e) => {
      if (reduced.matches || !finePointer.matches) return;
      const rect = statusPill.getBoundingClientRect();
      const relX = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
      const relY = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
      const mx = Math.max(-MAX_PULL, Math.min(MAX_PULL, relX * MAX_PULL));
      const my = Math.max(-MAX_PULL, Math.min(MAX_PULL, relY * MAX_PULL));
      statusPill.style.setProperty('--mag-x', `${mx.toFixed(2)}px`);
      statusPill.style.setProperty('--mag-y', `${my.toFixed(2)}px`);
    }, { passive: true });

    statusPill.addEventListener('mouseleave', () => {
      statusPill.style.setProperty('--mag-x', '0px');
      statusPill.style.setProperty('--mag-y', '0px');
    });

    statusPill.addEventListener('click', (e) => {
      const contact = document.querySelector('#contact');
      if (!contact) return;
      e.preventDefault();
      lockToTarget('contact', contact);
      contact.scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth', block: 'start' });
    });
  }

  /* --------------------------------------------------------------------------
     6. Live Bandung Local Time (BDG • HH:MM WIB — Updated Once Per Minute)
     -------------------------------------------------------------------------- */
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
