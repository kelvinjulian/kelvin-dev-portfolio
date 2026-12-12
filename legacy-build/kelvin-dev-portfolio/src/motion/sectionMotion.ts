import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export function initSectionMotion(reducedMotion: boolean): void {
  // 1. Navbar scroll state & dark-section polarity detection
  const nav = document.getElementById('site-nav');
  if (nav) {
    ScrollTrigger.create({
      start: 40,
      onUpdate: (self) => {
        nav.classList.toggle('is-scrolled', self.scroll() > 40);
      },
    });

    const darkSections = document.querySelectorAll<HTMLElement>('.sec-dark, .footer-sec');
    darkSections.forEach((sec) => {
      ScrollTrigger.create({
        trigger: sec,
        start: 'top 64px',
        end: 'bottom 64px',
        onEnter: () => nav.classList.add('is-dark'),
        onLeave: () => nav.classList.remove('is-dark'),
        onEnterBack: () => nav.classList.add('is-dark'),
        onLeaveBack: () => nav.classList.remove('is-dark'),
      });
    });
  }

  // 2. Active nav link + Hero rail progress sync
  const railNum = document.getElementById('rail-num');
  const railDots = document.querySelectorAll<HTMLElement>('#rail-dots i');
  const trackedSections = ['top', 'work', 'services', 'about', 'notes', 'contact'];
  trackedSections.forEach((id, idx) => {
    const el = document.getElementById(id);
    if (!el) return;
    ScrollTrigger.create({
      trigger: el,
      start: 'top 60%',
      end: 'bottom 60%',
      onToggle: (self) => {
        if (!self.isActive) return;
        const railIdx = Math.min(idx, 3);
        if (railNum) railNum.textContent = `0${railIdx + 1}`;
        railDots.forEach((dot, dIdx) => dot.classList.toggle('is-active', dIdx === railIdx));
        document.querySelectorAll<HTMLAnchorElement>('.nav-links a').forEach((a) => {
          a.classList.toggle('is-active', a.getAttribute('href') === `#${id}`);
        });
      },
    });
  });

  // 3. Copy email button interaction
  const copyBtn = document.getElementById('copy-email-btn');
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const email = copyBtn.dataset.email ?? '[kelvin@domain.com]';
      try {
        await navigator.clipboard.writeText(email);
        copyBtn.textContent = `Copied: ${email}`;
        window.setTimeout(() => {
          copyBtn.textContent = 'Copy Email Placeholder';
        }, 2200);
      } catch {
        copyBtn.textContent = email;
      }
    });
  }

  if (reducedMotion) {
    document.querySelectorAll<HTMLElement>('.scrub-word').forEach((word) => {
      word.style.opacity = '1';
    });
    return;
  }

  // Animation #1: Scrubbed Display Word-Fill (from source-scroll.mp4 1.5s-2.7s)
  document.querySelectorAll<HTMLElement>('[data-scrub-text]').forEach((container) => {
    const words = container.querySelectorAll<HTMLElement>('.scrub-word');
    if (words.length === 0) return;
    gsap.to(words, {
      opacity: 1,
      stagger: 0.08,
      ease: 'none',
      scrollTrigger: {
        trigger: container,
        start: 'top 82%',
        end: 'bottom 45%',
        scrub: 0.6,
      },
    });
  });

  // Animation #2: Center Focus Card Expand + Services Column Parallax (t04, t05)
  const focusCard = document.querySelector<HTMLElement>('[data-focus-card]');
  if (focusCard) {
    gsap.from(focusCard, {
      scale: 0.94,
      y: 28,
      opacity: 0,
      duration: 0.85,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: focusCard,
        start: 'top 88%',
        once: true,
      },
    });
  }

  const pillars = document.querySelectorAll<HTMLElement>('[data-pillar-parallax]');
  pillars.forEach((pillar, idx) => {
    const offset = idx === 1 ? -22 : 16;
    gsap.fromTo(
      pillar,
      { y: -offset },
      {
        y: offset,
        ease: 'none',
        scrollTrigger: {
          trigger: '.srv-pillars',
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
        },
      }
    );
  });

  // Animation #3: Staggered Project Card Rise + Inner Image Parallax & Tilt Resolve (t06, t10)
  const workCards = document.querySelectorAll<HTMLElement>('.work-card');
  if (workCards.length > 0) {
    gsap.from(workCards, {
      y: 44,
      opacity: 0,
      duration: 0.78,
      stagger: 0.12,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: '.work-grid',
        start: 'top 84%',
        once: true,
      },
    });
  }

  document.querySelectorAll<HTMLElement>('.work-thumb-inner, .note-thumb-inner').forEach((inner) => {
    gsap.fromTo(
      inner,
      { yPercent: -3 },
      {
        yPercent: 3,
        ease: 'none',
        scrollTrigger: {
          trigger: inner.parentElement,
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
        },
      }
    );
  });

  const serviceCards = document.querySelectorAll<HTMLElement>('.srv-card');
  serviceCards.forEach((card, idx) => {
    const startRotate = idx % 2 === 0 ? -1.4 : 1.4;
    gsap.from(card, {
      y: 48,
      rotate: startRotate,
      opacity: 0,
      duration: 0.85,
      delay: idx * 0.12,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: '.services-cards',
        start: 'top 84%',
        once: true,
      },
    });
  });

  // Animation #4: Dark Contrast Section + Matrix Tile Cascade (t07)
  const matrixTiles = document.querySelectorAll<HTMLElement>('.matrix-tile');
  if (matrixTiles.length > 0) {
    gsap.from(matrixTiles, {
      scale: 0.86,
      opacity: 0,
      duration: 0.55,
      stagger: { amount: 0.65, from: 'random' },
      ease: 'power2.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: '.matrix-grid',
        start: 'top 82%',
        once: true,
      },
    });
  }

  // Notes staggered cards
  const noteCards = document.querySelectorAll<HTMLElement>('.note-card');
  if (noteCards.length > 0) {
    gsap.from(noteCards, {
      y: 36,
      opacity: 0,
      duration: 0.72,
      stagger: 0.1,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: '.notes-grid',
        start: 'top 85%',
        once: true,
      },
    });
  }

  // Animation #5: Cursor-Reactive Orbital Stack Tags (t08) + Staggered Dark Footer (t12)
  const orbitalStage = document.querySelector<HTMLElement>('.orbital-stage');
  const orbTags = document.querySelectorAll<HTMLElement>('.orb-tag');
  if (orbitalStage && orbTags.length > 0 && window.matchMedia('(pointer: fine)').matches) {
    orbitalStage.addEventListener('mousemove', (e) => {
      const rect = orbitalStage.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      orbTags.forEach((tag, idx) => {
        const depth = ((idx % 3) + 1) * 7;
        gsap.to(tag, {
          x: nx * depth,
          y: ny * depth,
          duration: 0.4,
          ease: 'power2.out',
        });
      });
    });

    orbitalStage.addEventListener('mouseleave', () => {
      gsap.to(orbTags, {
        x: 0,
        y: 0,
        duration: 0.6,
        ease: 'power3.out',
      });
    });
  }

  const footerItems = document.querySelectorAll<HTMLElement>('.footer-col li, .footer-headline, .footer-cta-row');
  if (footerItems.length > 0) {
    gsap.from(footerItems, {
      y: 18,
      opacity: 0,
      duration: 0.55,
      stagger: 0.04,
      ease: 'power2.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: '.footer-sec',
        start: 'top 85%',
        once: true,
      },
    });
  }
}
