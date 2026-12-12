(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const progress = document.querySelector('.scroll-progress span');
  const cursor = document.querySelector('.cursor-dot');
  const heroStage = document.querySelector('.hero-stage');
  const menuButton = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.main-nav');

  // Scroll progress + gentle hero parallax.
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.width = `${max > 0 ? (window.scrollY / max) * 100 : 0}%`;
      if (!reduceMotion && heroStage && window.innerWidth > 760) {
        const rect = heroStage.getBoundingClientRect();
        const offset = Math.max(-45, Math.min(45, (window.innerHeight * .55 - rect.top) * .045));
        heroStage.style.setProperty('--stage-scroll', `${offset}px`);
        heroStage.querySelectorAll('.float-one,.float-two,.float-three').forEach((el, i) => {
          el.style.marginTop = `${offset * (i === 1 ? -.25 : .18)}px`;
        });
      }
      ticking = false;
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Reveal elements as they enter the viewport, with a subtle stagger for grids.
  const revealItems = document.querySelectorAll('.reveal, .reveal-project');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const siblings = [...entry.target.parentElement.children].filter(el => el.matches('.reveal, .reveal-project'));
          const index = Math.max(0, siblings.indexOf(entry.target));
          entry.target.style.transitionDelay = `${Math.min(index * 85, 340)}ms`;
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: .12, rootMargin: '0px 0px -45px 0px' });
    revealItems.forEach(el => observer.observe(el));
  } else revealItems.forEach(el => el.classList.add('is-visible'));

  // Interactive cursor on fine pointers only.
  if (window.matchMedia('(pointer:fine)').matches && cursor) {
    window.addEventListener('mousemove', e => {
      cursor.style.opacity = '1';
      cursor.style.left = `${e.clientX}px`;
      cursor.style.top = `${e.clientY}px`;
    });
    document.querySelectorAll('a, button, .project-visual').forEach(el => {
      el.addEventListener('mouseenter', () => { cursor.style.width = '18px'; cursor.style.height = '18px'; });
      el.addEventListener('mouseleave', () => { cursor.style.width = '9px'; cursor.style.height = '9px'; });
    });
    document.addEventListener('mouseleave', () => cursor.style.opacity = '0');
  }

  // A small magnetic response for the hero's circular work link.
  const magnetic = document.querySelector('.magnetic');
  if (magnetic && window.matchMedia('(pointer:fine)').matches && !reduceMotion) {
    magnetic.addEventListener('mousemove', e => {
      const r = magnetic.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width / 2) * .16;
      const y = (e.clientY - r.top - r.height / 2) * .16;
      magnetic.style.transform = `translate(${x}px, ${y}px)`;
    });
    magnetic.addEventListener('mouseleave', () => magnetic.style.transform = 'translate(0,0)');
  }

  // Mobile navigation.
  menuButton?.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    document.body.classList.toggle('menu-open', open);
    menuButton.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  nav?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
    nav.classList.remove('open');
    document.body.classList.remove('menu-open');
    menuButton?.setAttribute('aria-label', 'Open menu');
  }));

  // Project visuals tilt very slightly with pointer movement, without hijacking scroll.
  if (window.matchMedia('(pointer:fine)').matches && !reduceMotion) {
    document.querySelectorAll('.project-visual').forEach(card => {
      card.addEventListener('mousemove', e => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5;
        const y = (e.clientY - r.top) / r.height - .5;
        card.style.setProperty('--tilt-x', `${-y * 1.5}deg`);
        card.style.setProperty('--tilt-y', `${x * 1.5}deg`);
      });
      card.addEventListener('mouseleave', () => {
        card.style.setProperty('--tilt-x', '0deg');
        card.style.setProperty('--tilt-y', '0deg');
      });
    });
  }
})();
