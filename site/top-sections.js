(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(pointer: fine)');

  // 1. Hero: click any mockup card to bring it to front + magnetic CTA pull.
  const hero = document.querySelector('.hero');
  if (hero) {
    const screens = [...hero.querySelectorAll('[data-hero-project]')];
    const links = [...hero.querySelectorAll('[data-hero-link]')];
    const bringToFront = slug => {
      screens.forEach(el => el.classList.toggle('is-front', el.dataset.heroProject === slug));
    };
    screens.forEach(screen => {
      screen.addEventListener('click', () => bringToFront(screen.dataset.heroProject));
    });
    links.forEach(link => {
      link.addEventListener('click', event => {
        const slug = link.dataset.heroLink;
        const targetScreen = screens.find(el => el.dataset.heroProject === slug);
        if (targetScreen && !targetScreen.classList.contains('is-front')) {
          event.preventDefault();
          event.stopImmediatePropagation();
          bringToFront(slug);
        }
      }, true);
    });

    const mag = hero.querySelector('.round-link.magnetic');
    if (mag && fine.matches && !reduced.matches) {
      mag.addEventListener('pointermove', event => {
        const rect = mag.getBoundingClientRect();
        const dx = ((event.clientX - rect.left) / rect.width - 0.5) * 16;
        const dy = ((event.clientY - rect.top) / rect.height - 0.5) * 16;
        mag.style.setProperty('--mag-x', `${dx.toFixed(1)}px`);
        mag.style.setProperty('--mag-y', `${dy.toFixed(1)}px`);
      }, { passive: true });
      mag.addEventListener('pointerleave', () => {
        mag.style.removeProperty('--mag-x');
        mag.style.removeProperty('--mag-y');
      });
    }
  }

  // 2. Selected Work: elevated 3D preview stage synced with project rows.
  const work = document.querySelector('#work');
  if (work) {
    const rows = [...work.querySelectorAll('.project-list > .project')];
    const stage = work.querySelector('[data-work-stage]');
    const viewport = work.querySelector('[data-work-stage-viewport]');
    const stageIndex = work.querySelector('[data-work-stage-index]');
    const stageType = work.querySelector('[data-work-stage-type]');
    const stageTitle = work.querySelector('[data-work-stage-title]');
    const stageOpen = work.querySelector('[data-work-stage-open]');
    let activeRow = rows[0] || null;

    const syncStage = row => {
      if (!row || !viewport) return;
      activeRow = row;
      rows.forEach(item => item.classList.toggle('is-active', item === row));
      const visual = row.querySelector('.project-visual');
      if (visual) {
        const clone = visual.cloneNode(true);
        clone.removeAttribute('href');
        clone.setAttribute('aria-hidden', 'true');
        viewport.replaceChildren(clone);
      }
      if (stageIndex) stageIndex.textContent = row.querySelector('.project-meta span')?.textContent || '';
      if (stageType) stageType.textContent = row.querySelector('.project-type')?.textContent || '';
      if (stageTitle) stageTitle.textContent = row.querySelector('.project-title-row h3')?.textContent || '';
    };

    if (activeRow) syncStage(activeRow);
    rows.forEach(row => {
      row.addEventListener('pointerenter', () => syncStage(row));
      row.addEventListener('focusin', () => syncStage(row));
    });
    stageOpen?.addEventListener('click', () => {
      const trigger = activeRow?.querySelector('[data-case-open]') || activeRow?.querySelector('.project-visit');
      trigger?.click();
    });

    if (stage && fine.matches && !reduced.matches) {
      stage.addEventListener('pointermove', event => {
        const rect = stage.getBoundingClientRect();
        const rx = ((event.clientY - rect.top) / rect.height - 0.5) * -5;
        const ry = ((event.clientX - rect.left) / rect.width - 0.5) * 6;
        stage.style.setProperty('--stage-rx', `${rx.toFixed(2)}deg`);
        stage.style.setProperty('--stage-ry', `${ry.toFixed(2)}deg`);
      }, { passive: true });
      stage.addEventListener('pointerleave', () => {
        stage.style.removeProperty('--stage-rx');
        stage.style.removeProperty('--stage-ry');
      });
    }
  }

  // 3. Process: connected 4-stage pipeline + technical artifact readout.
  const pipeline = document.querySelector('[data-process-pipeline]');
  if (pipeline) {
    const stages = [...pipeline.querySelectorAll('.pipeline-stage')];
    const signal = pipeline.querySelector('[data-pipeline-signal]');
    const numEl = pipeline.querySelector('[data-readout-num]');
    const titleEl = pipeline.querySelector('[data-readout-title]');
    const summaryEl = pipeline.querySelector('[data-readout-summary]');
    const deliverableEl = pipeline.querySelector('[data-readout-deliverable]');
    const focusEl = pipeline.querySelector('[data-readout-focus]');

    const activateStage = btn => {
      const idx = Number(btn.dataset.stage || 0);
      stages.forEach(s => {
        const active = s === btn;
        s.classList.toggle('is-active', active);
        s.setAttribute('aria-selected', String(active));
      });
      signal?.style.setProperty('--signal-step', String(idx));
      if (numEl) numEl.textContent = btn.dataset.stageNum || '';
      if (titleEl) titleEl.textContent = btn.dataset.stageTitle || '';
      if (summaryEl) summaryEl.textContent = btn.dataset.stageSummary || '';
      if (deliverableEl) deliverableEl.textContent = btn.dataset.stageDeliverable || '';
      if (focusEl) focusEl.textContent = btn.dataset.stageFocus || '';
    };

    stages.forEach(btn => {
      btn.addEventListener('click', () => activateStage(btn));
      btn.addEventListener('pointerenter', () => activateStage(btn));
      btn.addEventListener('focus', () => activateStage(btn));
    });
  }
})();


(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  // 4. Ensure About headline completes to full solid white once scrolled into view.
  const aboutHeading = document.querySelector('.about-heading.poster-title');
  if (aboutHeading) {
    const fillAboutHeading = () => {
      const rect = aboutHeading.getBoundingClientRect();
      if (reduced.matches || rect.top <= window.innerHeight * 0.82) {
        aboutHeading.style.setProperty('--poster-progress', '1');
        aboutHeading.classList.add('is-poster-filled');
      }
    };
    const aboutObs = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) fillAboutHeading();
    }, { threshold: 0.15 });
    aboutObs.observe(aboutHeading);
    window.addEventListener('scroll', () => requestAnimationFrame(fillAboutHeading), { passive: true });
    fillAboutHeading();
  }

  // 5. Vertical Architectural Track + Electric Conduit Pulse + Hollow-to-Solid Title Fill (Desktop >= 900px).
  const railLayer = document.querySelector('[data-orb-rail]');
  const orb = railLayer?.querySelector('[data-traveling-orb]');
  const fillBar = railLayer?.querySelector('[data-orb-fill]');
  const cpHost = railLayer?.querySelector('[data-orb-checkpoints]');
  const beamHost = railLayer?.querySelector('[data-orb-beams]');
  if (!railLayer || !orb || !cpHost || !beamHost) return;

  const anchors = [
    { section: document.querySelector('#top .hero') || document.querySelector('.hero'), eyebrow: document.querySelector('.hero .eyebrow'), heading: document.querySelector('.hero .hero-title') },
    { section: document.querySelector('#services'), eyebrow: document.querySelector('#services .section-kicker'), heading: document.querySelector('#services .manifesto-title') },
    { section: document.querySelector('#work'), eyebrow: document.querySelector('#work .section-kicker'), heading: document.querySelector('#work .work-title') },
    { section: document.querySelector('#about'), eyebrow: document.querySelector('#about .section-kicker'), heading: document.querySelector('#about .about-heading') },
    { section: document.querySelector('.tech-stack'), eyebrow: document.querySelector('.tech-stack .orbital-eyebrow'), heading: document.querySelector('.tech-stack .tech-stack-title') },
    { section: document.querySelector('#contact'), eyebrow: document.querySelector('#contact .contact-top'), heading: document.querySelector('#contact .footer-headline') },
  ].filter(a => a.section && a.heading);

  const items = anchors.map((a, idx) => {
    if (a.eyebrow) a.eyebrow.setAttribute('data-orb-eyebrow', '');
    const h = a.heading;
    h.setAttribute('data-orb-heading', '');
    if (!h.classList.contains('is-orb-mask-ready')) {
      const origHTML = h.innerHTML;
      const outline = document.createElement('span');
      outline.className = 'orb-heading-outline';
      outline.setAttribute('aria-hidden', 'true');
      outline.innerHTML = origHTML;
      const solid = document.createElement('span');
      solid.className = 'orb-heading-solid';
      solid.innerHTML = origHTML;
      h.replaceChildren(outline, solid);
      h.classList.add('is-orb-mask-ready');
    }

    const cp = document.createElement('div');
    cp.className = 'orb-checkpoint';
    cp.innerHTML = '<span class="orb-checkpoint-spark"></span>';
    cpHost.appendChild(cp);

    const beam = document.createElement('div');
    beam.className = 'orb-pulse-beam';
    beamHost.appendChild(beam);

    if (reduced.matches || window.innerWidth < 900) {
      h.classList.add('is-title-filled');
      cp.classList.add('is-ignited');
    }

    return { ...a, idx, cp, beam, y: 0, beamW: 80, ignited: reduced.matches || window.innerWidth < 900 };
  });

  const measureCheckpoints = () => {
    items.forEach(item => {
      const rect = item.heading.getBoundingClientRect();
      item.y = rect.top + window.scrollY + rect.height * 0.5;
      item.beamW = Math.max(24, rect.left - 29 - 12);
      item.cp.style.transform = `translate3d(0, ${item.y.toFixed(1)}px, 0)`;
      item.beam.style.transform = '';
      item.beam.style.top = `${item.y.toFixed(1)}px`;
      item.beam.style.width = `${item.beamW.toFixed(1)}px`;
    });
  };
  measureCheckpoints();

  const igniteSection = item => {
    if (item.ignited) return;
    item.ignited = true;
    item.cp.classList.add('is-ignited', 'is-sparking');
    if (item.eyebrow) item.eyebrow.classList.add('is-orb-illuminated');

    if (reduced.matches || window.innerWidth < 900) {
      item.heading.classList.add('is-title-filled');
      return;
    }

    item.beam.classList.remove('is-firing');
    void item.beam.offsetWidth;
    item.beam.classList.add('is-firing');

    setTimeout(() => {
      item.heading.classList.add('is-title-filled');
    }, 320);
  };

  let orbY = items[0]?.y || 180;
  let targetY = orbY;
  let rafId = 0;

  const smoothstep = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);

  const computeTargetY = () => {
    const vh = window.innerHeight;
    const docH = document.documentElement.scrollHeight;
    const maxScroll = Math.max(1, docH - vh);
    const sy = window.scrollY;
    const centerDocY = sy + vh * 0.5;
    const startY = items[0]?.y || 180;
    const endY = items[items.length - 1]?.y || Math.max(startY + 200, docH - 180);

    // Smoothly ease from Hero checkpoint at scroll=0 to viewport center, and over bottom ~25% to Contact checkpoint
    const topBlend = smoothstep(Math.min(1, sy / 220));
    const tailStart = maxScroll * 0.75;
    const botBlend = smoothstep(Math.min(1, Math.max(0, (sy - tailStart) / Math.max(1, maxScroll - tailStart))));
    let y = startY + (centerDocY - startY) * topBlend;
    y = y + (endY - y) * botBlend;
    return y;
  };

  const tick = () => {
    rafId = 0;
    if (window.innerWidth < 900 || reduced.matches) {
      items.forEach(item => item.heading.classList.add('is-title-filled'));
      return;
    }

    targetY = computeTargetY();
    orbY += (targetY - orbY) * 0.14;
    orb.style.transform = `translate3d(0, ${orbY.toFixed(2)}px, 0)`;

    const docH = Math.max(1, document.documentElement.scrollHeight);
    if (fillBar) fillBar.style.setProperty('--orb-fill', Math.min(1, orbY / docH).toFixed(4));

    items.forEach((item, idx) => {
      if (idx === 0 || item.ignited) return;
      if (orbY >= item.y - 4) {
        igniteSection(item);
      }
    });

    if (Math.abs(targetY - orbY) > 0.3) {
      rafId = requestAnimationFrame(tick);
    }
  };

  const scheduleLoop = () => {
    if (!rafId && !document.hidden && window.innerWidth >= 900) {
      rafId = requestAnimationFrame(tick);
    }
  };

  window.addEventListener('scroll', scheduleLoop, { passive: true });
  window.addEventListener('resize', () => {
    measureCheckpoints();
    scheduleLoop();
  }, { passive: true });

  // Initial Hero checkpoint spark + electric conduit pulse + smooth white fill (~350ms after load)
  orb.style.transform = `translate3d(0, ${orbY.toFixed(2)}px, 0)`;
  if (fillBar) fillBar.style.setProperty('--orb-fill', Math.min(1, orbY / Math.max(1, document.documentElement.scrollHeight)).toFixed(4));
  if (!reduced.matches && window.innerWidth >= 900 && items[0]) {
    setTimeout(() => igniteSection(items[0]), 350);
  }
})();
