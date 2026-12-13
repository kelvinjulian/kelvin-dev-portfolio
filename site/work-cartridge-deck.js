(() => {
  const section = document.querySelector('#work.work-cartridge-deck');
  if (!section) return;

  const stage = section.querySelector('[data-deck-stage]');
  const arc = section.querySelector('[data-deck-arc]');
  const cards = [...section.querySelectorAll('.deck-cartridge')];
  const watermark = section.querySelector('[data-deck-watermark]');
  const ambientGlow = section.querySelector('[data-deck-glow]');
  const inspectCursor = section.querySelector('[data-deck-cursor]');
  const dots = [...section.querySelectorAll('[data-deck-dot]')];

  const SPOTLIGHT_COLORS = [
    '#2E6F40', // 01 // Arga Tani Mandiri — Organic Emerald
    '#0E7490', // 02 // Aquatic Meet — Aquatic Cyan
    '#B45309', // 03 // Luarsekolah LMS — Warm Amber
    '#7E22CE', // 04 // MyFinance — Muted Coral-Violet
  ];

  const specIdx = section.querySelector('[data-spec-idx]');
  const specCat = section.querySelector('[data-spec-cat]');
  const specTitle = section.querySelector('[data-spec-title]');
  const specSummary = section.querySelector('[data-spec-summary]');
  const specTags = section.querySelector('[data-spec-tags]');

  if (!stage || !arc || !cards.length) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const N = cards.length;
  let activeIndex = 0;
  let inView = false;

  // Read metadata from each cartridge's sr-only .project-info (re-runs on CMS hydration)
  const readProjectData = () => {
    const currentCards = [...section.querySelectorAll('.deck-cartridge')];
    return currentCards.map((card, i) => {
      const info = card.querySelector('.project-info');
      return {
        idx: info?.querySelector('.project-meta span:first-child')?.textContent?.trim() || `0${i + 1} / 0${currentCards.length}`,
        cat: info?.querySelector('.project-meta span:last-child')?.textContent?.trim() || '',
        title: info?.querySelector('.project-title-row h3')?.textContent?.trim() || `Project ${i + 1}`,
        summary: info?.querySelector('p')?.textContent?.trim() || '',
        tags: [...(info?.querySelectorAll('.tag-list span') || [])].map((s) => s.textContent.trim()),
      };
    });
  };
  let projectData = readProjectData();

  // Per-card spring state (stiffness: 180, damping: 22)
  const springs = cards.map(() => ({
    tx: 0, vtx: 0,
    ty: 0, vty: 0,
    tz: 0, vtz: 0,
    ry: 0, vry: 0,
    sc: 1, vsc: 0,
    op: 1, vop: 0,
  }));

  const getTargets = (cardIdx) => {
    const mobile = window.innerWidth < 1024;
    if (mobile) return null;
    const fanX = Math.min(390, Math.max(290, section.clientWidth * 0.24));

    // Signed shortest offset around the 4-item deck (-1, 0, +1, or ±2 balanced)
    let rel = cardIdx - activeIndex;
    if (rel > 2) rel -= N;
    if (rel < -2) rel += N;
    if (rel === 2 && activeIndex >= 2) rel = -2;

    if (rel === 0) {
      return { tx: 0, ty: -6, tz: 80, ry: 0, sc: 1.05, op: 1, z: 12 };
    }
    if (rel === -1) {
      return { tx: -fanX, ty: 14, tz: -60, ry: 18, sc: 0.88, op: 0.86, z: 7 };
    }
    if (rel === 1) {
      return { tx: fanX, ty: 14, tz: -60, ry: -18, sc: 0.88, op: 0.86, z: 7 };
    }
    const dir = rel < 0 ? -1 : 1;
    return { tx: dir * fanX * 1.62, ty: 28, tz: -150, ry: -dir * 26, sc: 0.76, op: 0.56, z: 3 };
  };

  let springRaf = 0;
  let lastFrame = 0;

  const applyCardTransform = (card, s, z) => {
    card.style.zIndex = String(z);
    card.style.setProperty('--op', s.op.toFixed(3));
    card.style.setProperty('--tx', `${s.tx.toFixed(1)}px`);
    card.style.setProperty('--ty', `${s.ty.toFixed(1)}px`);
    card.style.setProperty('--tz', `${s.tz.toFixed(1)}px`);
    card.style.setProperty('--ry', `${s.ry.toFixed(2)}deg`);
    card.style.setProperty('--sc', s.sc.toFixed(4));
  };

  const snapDeckImmediate = () => {
    if (window.innerWidth < 1024) {
      cards.forEach((c) => {
        c.style.removeProperty('--tx');
        c.style.removeProperty('--ty');
        c.style.removeProperty('--tz');
        c.style.removeProperty('--ry');
        c.style.removeProperty('--sc');
        c.style.removeProperty('--op');
        c.style.zIndex = '';
      });
      return;
    }
    cards.forEach((card, i) => {
      const t = getTargets(i);
      const s = springs[i];
      s.tx = t.tx; s.ty = t.ty; s.tz = t.tz; s.ry = t.ry; s.sc = t.sc; s.op = t.op;
      s.vtx = s.vty = s.vtz = s.vry = s.vsc = s.vop = 0;
      applyCardTransform(card, s, t.z);
    });
  };

  const stepDeckSprings = (now) => {
    springRaf = 0;
    if (window.innerWidth < 1024) return;
    const dt = Math.min(0.032, Math.max(0.004, (now - (lastFrame || now)) / 1000));
    lastFrame = now;

    const k = 180;
    const d = 22;
    let moving = false;

    const stepProp = (val, vel, tgt) => {
      const acc = (tgt - val) * k - vel * d;
      const nVel = vel + acc * dt;
      const nVal = val + nVel * dt;
      if (Math.abs(tgt - nVal) > 0.08 || Math.abs(nVel) > 0.08) moving = true;
      return [nVal, nVel];
    };

    for (let i = 0; i < N; i++) {
      const t = getTargets(i);
      const s = springs[i];
      [s.tx, s.vtx] = stepProp(s.tx, s.vtx, t.tx);
      [s.ty, s.vty] = stepProp(s.ty, s.vty, t.ty);
      [s.tz, s.vtz] = stepProp(s.tz, s.vtz, t.tz);
      [s.ry, s.vry] = stepProp(s.ry, s.vry, t.ry);
      [s.sc, s.vsc] = stepProp(s.sc, s.vsc, t.sc);
      [s.op, s.vop] = stepProp(s.op, s.vop, t.op);
      applyCardTransform(cards[i], s, t.z);
    }

    if (moving && !reduced.matches) {
      springRaf = requestAnimationFrame(stepDeckSprings);
    } else {
      snapDeckImmediate();
    }
  };

  let wmTimer = 0;
  const syncSpecUI = () => {
    const data = projectData[activeIndex] || projectData[0];
    if (!data) return;
    cards.forEach((c, i) => {
      c.classList.toggle('is-center', i === activeIndex);
      let rel = i - activeIndex;
      if (rel > 2) rel -= N;
      if (rel < -2) rel += N;
      if (rel === 2 && activeIndex >= 2) rel = -2;
      if (rel < 0) c.setAttribute('data-flank', 'prev');
      else if (rel > 0) c.setAttribute('data-flank', 'next');
      else c.removeAttribute('data-flank');
    });
    dots.forEach((d, i) => d.classList.toggle('is-active', i === activeIndex));
    if (ambientGlow) {
      ambientGlow.style.backgroundColor = SPOTLIGHT_COLORS[activeIndex] || SPOTLIGHT_COLORS[0];
    }
    document.dispatchEvent(new CustomEvent('portfolio:work-active', {
      detail: { index: activeIndex, total: N, title: data.title },
    }));

    if (specIdx) specIdx.textContent = data.idx;
    if (specCat) specCat.textContent = data.cat;
    if (specTitle) specTitle.textContent = data.title;
    if (specSummary) specSummary.textContent = data.summary;
    if (specTags) {
      specTags.innerHTML = data.tags.map((t) => `<span>${t}</span>`).join('');
    }
    if (watermark) {
      const nextText = data.title.toUpperCase();
      if (watermark.textContent !== nextText) {
        watermark.classList.add('is-shifting');
        clearTimeout(wmTimer);
        wmTimer = setTimeout(() => {
          watermark.textContent = nextText;
          watermark.classList.remove('is-shifting');
        }, 160);
      }
    }
  };

  const setActive = (idx, scrollCarousel = false) => {
    const next = ((idx % N) + N) % N;
    activeIndex = next;
    syncSpecUI();
    if (window.innerWidth < 1024) {
      if (scrollCarousel) {
        cards[activeIndex]?.scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth', inline: 'center', block: 'nearest' });
      }
      return;
    }
    if (reduced.matches) {
      snapDeckImmediate();
    } else {
      lastFrame = performance.now();
      if (!springRaf) springRaf = requestAnimationFrame(stepDeckSprings);
    }
  };

  // Capture-phase click: flanking cartridge focuses to center; active center cartridge opens case modal!
  cards.forEach((card, i) => {
    card.addEventListener('click', (e) => {
      if (i !== activeIndex) {
        e.preventDefault();
        e.stopImmediatePropagation();
        setActive(i, true);
      }
    }, true);
  });

  // Bottom index dots
  dots.forEach((dot, i) => {
    dot.addEventListener('click', () => setActive(i, true));
  });

  // Keyboard arrow navigation when stage or section has focus
  stage.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setActive(activeIndex + 1, true);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setActive(activeIndex - 1, true);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      cards[activeIndex]?.click();
    }
  });

  // Horizontal trackpad/wheel swipe cycling on desktop
  let wheelLock = 0;
  stage.addEventListener('wheel', (e) => {
    if (window.innerWidth < 1024) return;
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 22) {
      e.preventDefault();
      const now = performance.now();
      if (now - wheelLock < 340) return;
      wheelLock = now;
      setActive(activeIndex + (e.deltaX > 0 ? 1 : -1));
    }
  }, { passive: false });

  // Cursor yaw parallax (±6deg) + [ INSPECT CASE ↗ ] pill over center cartridge
  if (finePointer.matches && !reduced.matches) {
    let stageRect = null;
    stage.addEventListener('pointerenter', () => {
      stageRect = stage.getBoundingClientRect();
    }, { passive: true });

    stage.addEventListener('pointermove', (e) => {
      if (window.innerWidth < 1024) return;
      if (!stageRect) stageRect = stage.getBoundingClientRect();
      const nx = Math.max(-1, Math.min(1, (e.clientX - (stageRect.left + stageRect.width * 0.5)) / (stageRect.width * 0.5)));
      arc.style.setProperty('--deck-yaw', `${(nx * 6).toFixed(2)}deg`);

      const overCenter = e.target instanceof Element && Boolean(e.target.closest('.deck-cartridge.is-center'));
      document.body.classList.toggle('is-deck-inspect', overCenter);
      if (inspectCursor) {
        inspectCursor.classList.toggle('is-visible', overCenter);
        if (overCenter) {
          inspectCursor.style.transform = `translate3d(${(e.clientX - 66).toFixed(1)}px, ${(e.clientY - 18).toFixed(1)}px, 0) scale(1)`;
        }
      }
    }, { passive: true });

    stage.addEventListener('pointerleave', () => {
      stageRect = null;
      arc.style.setProperty('--deck-yaw', '0deg');
      document.body.classList.remove('is-deck-inspect');
      inspectCursor?.classList.remove('is-visible');
    });
  }

  // Mobile horizontal carousel scroll-snap active sync
  let scrollSnapTimer = 0;
  arc.addEventListener('scroll', () => {
    if (window.innerWidth >= 1024) return;
    clearTimeout(scrollSnapTimer);
    scrollSnapTimer = setTimeout(() => {
      const mid = arc.scrollLeft + arc.clientWidth * 0.5;
      let best = activeIndex;
      let bestDist = Infinity;
      cards.forEach((c, i) => {
        const cx = c.offsetLeft + c.offsetWidth * 0.5;
        const d = Math.abs(cx - mid);
        if (d < bestDist) { bestDist = d; best = i; }
      });
      if (best !== activeIndex) {
        activeIndex = best;
        syncSpecUI();
      }
    }, 90);
  }, { passive: true });

  // IntersectionObserver for off-screen awareness
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      inView = entries.some((e) => e.isIntersecting);
    }, { rootMargin: '120px 0px' });
    io.observe(section);
  } else {
    inView = true;
  }

  syncSpecUI();
  snapDeckImmediate();

  document.addEventListener('portfolio:projects-rendered', () => {
    projectData = readProjectData();
    if (activeIndex >= projectData.length) activeIndex = 0;
    syncSpecUI();
  });

  // Listen for Navbar Telemetry Pill project controls
  document.addEventListener('portfolio:work-step', (e) => {
    const delta = Number(e.detail?.delta) || 0;
    if (delta) setActive(activeIndex + delta, true);
  });
  document.addEventListener('portfolio:work-inspect', () => {
    cards[activeIndex]?.click();
  });

  // Re-sync after public-cms.js finishes updating project data
  document.addEventListener('portfolio:projects-rendered', () => {
    cards.forEach((card, i) => {
      const info = card.querySelector('.project-info');
      if (info && projectData[i]) {
        projectData[i].title = info.querySelector('.project-title-row h3')?.textContent?.trim() || projectData[i].title;
        projectData[i].summary = info.querySelector('p')?.textContent?.trim() || projectData[i].summary;
      }
    });
    syncSpecUI();
    snapDeckImmediate();
  });

  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      snapDeckImmediate();
    }, 120);
  }, { passive: true });
})();
