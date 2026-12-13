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
    { section: document.querySelector('#services'), eyebrow: document.querySelector('#services .section-kicker'), heading: document.querySelector('#services .manifesto-title'), isOverheadPcb: true, pcbKey: 'services' },
    { section: document.querySelector('#work'), eyebrow: document.querySelector('#work .section-kicker'), heading: document.querySelector('#work .work-title'), isOverheadPcb: true, pcbKey: 'work' },
    { section: document.querySelector('#about'), eyebrow: document.querySelector('#about .section-kicker'), heading: document.querySelector('#about .about-heading') },
    { section: document.querySelector('.tech-stack'), eyebrow: document.querySelector('.tech-stack .orbital-eyebrow'), heading: document.querySelector('.tech-stack .tech-stack-title'), isToolsTerminus: true },
    { section: document.querySelector('#contact'), eyebrow: document.querySelector('#contact .contact-top'), heading: document.querySelector('#contact .footer-headline'), noRailCheckpoint: true },
  ].filter(a => a.section && a.heading);

  const trackEl = railLayer.querySelector('.orb-track');
  const toolsSection = document.querySelector('.tech-stack');
  const ceilingRail = toolsSection?.querySelector('.arcade-ceiling-rail');
  const pendantLamp = toolsSection?.querySelector('.pendant-lamp');

  // Create architectural dark-steel SVG power conduit connecting left rail elbow -> ceiling -> lamp collar
  const svgNS = 'http://www.w3.org/2000/svg';
  const conduitSvg = document.createElementNS(svgNS, 'svg');
  conduitSvg.setAttribute('class', 'orb-lamp-conduit');
  conduitSvg.setAttribute('aria-hidden', 'true');
  const conduitOuterRim = document.createElementNS(svgNS, 'path');
  conduitOuterRim.setAttribute('class', 'conduit-outer-rim');
  const conduitHousing = document.createElementNS(svgNS, 'path');
  conduitHousing.setAttribute('class', 'conduit-housing');
  const conduitChannel = document.createElementNS(svgNS, 'path');
  conduitChannel.setAttribute('class', 'conduit-channel');
  const conduitTrace = document.createElementNS(svgNS, 'path');
  conduitTrace.setAttribute('class', 'conduit-trace');
  const conduitCurrentPulse = document.createElementNS(svgNS, 'path');
  conduitCurrentPulse.setAttribute('class', 'conduit-current-pulse');
  const conduitClamps = document.createElementNS(svgNS, 'g');
  conduitClamps.setAttribute('class', 'conduit-clamps');
  const seamClamp = document.createElementNS(svgNS, 'rect');
  seamClamp.setAttribute('class', 'conduit-clamp');
  seamClamp.setAttribute('width', '13');
  seamClamp.setAttribute('height', '4');
  seamClamp.setAttribute('rx', '1');
  const dropJunction = document.createElementNS(svgNS, 'rect');
  dropJunction.setAttribute('class', 'conduit-drop-mount');
  dropJunction.setAttribute('width', '14');
  dropJunction.setAttribute('height', '14');
  dropJunction.setAttribute('rx', '3');
  conduitSvg.append(conduitOuterRim, conduitHousing, conduitChannel, conduitTrace, conduitCurrentPulse, conduitClamps, seamClamp, dropJunction);
  railLayer.appendChild(conduitSvg);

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

    let cp = null;
    let beam = null;
    let pcb = null;
    if (!a.noRailCheckpoint && !a.isToolsTerminus) {
      cp = document.createElement('div');
      cp.className = 'orb-checkpoint';
      cp.innerHTML = '<span class="orb-checkpoint-spark"></span>';
      cpHost.appendChild(cp);

      if (a.isOverheadPcb) {
        h.classList.add('is-radial-fill');
        const svg = document.createElementNS(svgNS, 'svg');
        svg.setAttribute('class', 'orb-pcb-trace');
        if (a.pcbKey) svg.setAttribute('data-pcb-key', a.pcbKey);
        svg.setAttribute('aria-hidden', 'true');
        const track = document.createElementNS(svgNS, 'path');
        track.setAttribute('class', 'pcb-track');
        const surge = document.createElementNS(svgNS, 'path');
        surge.setAttribute('class', 'pcb-surge');
        const via = document.createElementNS(svgNS, 'circle');
        via.setAttribute('class', 'pcb-via');
        via.setAttribute('r', '2');
        const dropNode = document.createElementNS(svgNS, 'circle');
        dropNode.setAttribute('class', 'pcb-drop-node');
        dropNode.setAttribute('r', '2');
        svg.append(track, surge, via, dropNode);
        beamHost.appendChild(svg);
        pcb = { svg, track, surge, via, dropNode, len: 300 };
      } else {
        beam = document.createElement('div');
        beam.className = 'orb-pulse-beam';
        beamHost.appendChild(beam);
      }
    }

    if (reduced.matches || window.innerWidth < 900) {
      h.classList.add('is-title-filled');
      cp?.classList.add('is-ignited');
      pcb?.svg.classList.add('is-energized');
    }

    return { ...a, idx, cp, beam, pcb, y: 0, beamW: 80, fillTimer: 0, ignited: reduced.matches || window.innerWidth < 900 };
  });

  if ((reduced.matches || window.innerWidth < 900) && toolsSection) {
    toolsSection.classList.add('is-lit');
  }

  let railEndY = 2000;
  let curveStartY = 1980;
  let railX = 29;
  let conduitLen = 400;
  let conduitState = 'rail'; // 'rail' | 'traveling' | 'lit'
  let conduitStartTime = 0;
  let conduitRaf = 0;

  const measureCheckpoints = () => {
    if (trackEl) {
      const tr = trackEl.getBoundingClientRect();
      if (tr.width > 0) railX = tr.left + tr.width * 0.5;
    }
    if (ceilingRail) {
      const cr = ceilingRail.getBoundingClientRect();
      railEndY = cr.top + window.scrollY + cr.height * 0.5;
    } else if (toolsSection) {
      railEndY = toolsSection.getBoundingClientRect().top + window.scrollY - 28;
    }
    const r = 20;
    curveStartY = Math.max(200, railEndY - r);
    if (trackEl) {
      trackEl.style.bottom = 'auto';
      trackEl.style.height = `${curveStartY.toFixed(1)}px`;
    }

    if (pendantLamp && ceilingRail) {
      const lr = pendantLamp.getBoundingClientRect();
      const collar = pendantLamp.querySelector('.lamp-collar');
      const lampX = lr.left + lr.width * 0.5;
      const cordDropY = collar ? (collar.getBoundingClientRect().top + window.scrollY) : (railEndY + 46);
      const d = `M ${railX.toFixed(1)} ${curveStartY.toFixed(1)} Q ${railX.toFixed(1)} ${railEndY.toFixed(1)} ${(railX + r).toFixed(1)} ${railEndY.toFixed(1)} L ${lampX.toFixed(1)} ${railEndY.toFixed(1)} L ${lampX.toFixed(1)} ${cordDropY.toFixed(1)}`;
      conduitSvg.setAttribute('width', String(Math.ceil(lampX + 24)));
      conduitSvg.setAttribute('height', String(Math.ceil(cordDropY + 24)));
      conduitOuterRim.setAttribute('d', d);
      conduitHousing.setAttribute('d', d);
      conduitChannel.setAttribute('d', d);
      conduitTrace.setAttribute('d', d);
      conduitCurrentPulse.setAttribute('d', d);
      seamClamp.setAttribute('x', (railX - 6.5).toFixed(1));
      seamClamp.setAttribute('y', (curveStartY - 2).toFixed(1));
      dropJunction.setAttribute('x', (lampX - 7).toFixed(1));
      dropJunction.setAttribute('y', (railEndY - 7).toFixed(1));

      // Space horizontal pipe-clamp brackets evenly every 72px matching the vertical rail
      conduitClamps.replaceChildren();
      for (let cx = railX + r + 48; cx < lampX - 32; cx += 72) {
        const clamp = document.createElementNS(svgNS, 'rect');
        clamp.setAttribute('class', 'conduit-clamp');
        clamp.setAttribute('x', (cx - 2).toFixed(1));
        clamp.setAttribute('y', (railEndY - 6.5).toFixed(1));
        clamp.setAttribute('width', '4');
        clamp.setAttribute('height', '13');
        clamp.setAttribute('rx', '1');
        conduitClamps.appendChild(clamp);
      }

      conduitLen = conduitTrace.getTotalLength?.() || Math.max(100, lampX + 60);
      conduitTrace.style.strokeDasharray = `${conduitLen.toFixed(1)}`;
      if (conduitState === 'rail') {
        conduitTrace.style.strokeDashoffset = `${conduitLen.toFixed(1)}`;
      } else if (conduitState === 'lit') {
        conduitTrace.style.strokeDashoffset = '0';
      }
    }

    items.forEach(item => {
      if (item.noRailCheckpoint || item.isToolsTerminus) return;
      if (item.pcb) {
        const ebRect = (item.eyebrow || item.heading).getBoundingClientRect();
        const dropY = ebRect.top + window.scrollY - 10;
        const busY = dropY - 16;
        const centerX = ebRect.left + ebRect.width * 0.5;
        item.y = busY;
        item.cp.style.transform = `translate3d(0, ${busY.toFixed(1)}px, 0)`;

        const padTop = 8;
        const svgTop = busY - padTop;
        const svgH = 34;
        const localBusY = padTop;
        const localDropY = padTop + 16;
        const d = `M ${railX.toFixed(1)} ${localBusY.toFixed(1)} L ${centerX.toFixed(1)} ${localBusY.toFixed(1)} L ${centerX.toFixed(1)} ${localDropY.toFixed(1)}`;
        item.pcb.svg.style.top = `${svgTop.toFixed(1)}px`;
        item.pcb.svg.setAttribute('width', String(Math.ceil(centerX + 16)));
        item.pcb.svg.setAttribute('height', String(svgH));
        item.pcb.track.setAttribute('d', d);
        item.pcb.surge.setAttribute('d', d);
        item.pcb.via.setAttribute('cx', centerX.toFixed(1));
        item.pcb.via.setAttribute('cy', localBusY.toFixed(1));
        item.pcb.dropNode.setAttribute('cx', centerX.toFixed(1));
        item.pcb.dropNode.setAttribute('cy', localDropY.toFixed(1));

        const len = item.pcb.surge.getTotalLength?.() || Math.max(100, centerX - railX + 16);
        item.pcb.len = len;
        item.pcb.surge.style.strokeDasharray = `${len.toFixed(1)}`;
        item.pcb.surge.style.strokeDashoffset = item.ignited ? '0' : `${len.toFixed(1)}`;
        return;
      }

      const rect = item.heading.getBoundingClientRect();
      item.y = rect.top + window.scrollY + rect.height * 0.5;
      item.beamW = Math.max(24, rect.left - railX - 12);
      item.cp.style.transform = `translate3d(0, ${item.y.toFixed(1)}px, 0)`;
      item.beam.style.transform = '';
      item.beam.style.top = `${item.y.toFixed(1)}px`;
      item.beam.style.width = `${item.beamW.toFixed(1)}px`;
    });
  };
  measureCheckpoints();

  const easeInOutCubic = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  const resetConduitToRail = () => {
    if (conduitState === 'rail') return;
    if (conduitRaf) cancelAnimationFrame(conduitRaf);
    conduitRaf = 0;
    conduitState = 'rail';
    toolsSection?.classList.remove('is-lit');
    conduitSvg.classList.remove('is-powered');
    conduitTrace.style.strokeDashoffset = `${conduitLen.toFixed(1)}`;
    orb.style.opacity = '1';
    const toolsItem = items.find(i => i.isToolsTerminus);
    if (toolsItem && toolsItem.ignited) {
      toolsItem.ignited = false;
      toolsItem.eyebrow?.classList.remove('is-orb-illuminated');
      toolsItem.heading.classList.remove('is-title-filled');
    }
  };

  const stepConduitTravel = (now) => {
    conduitRaf = 0;
    if (conduitState !== 'traveling') return;
    const raw = Math.min(1, (now - conduitStartTime) / 2000);
    const eased = easeInOutCubic(raw);
    const pt = conduitTrace.getPointAtLength(conduitLen * eased);
    orb.style.transform = `translate3d(${(pt.x - 29).toFixed(2)}px, ${pt.y.toFixed(2)}px, 0)`;
    conduitTrace.style.strokeDashoffset = `${(conduitLen * (1 - eased)).toFixed(2)}`;

    if (raw < 1) {
      conduitRaf = requestAnimationFrame(stepConduitTravel);
    } else {
      conduitState = 'lit';
      orb.style.opacity = '0';
      conduitSvg.classList.add('is-powered');
      toolsSection?.classList.add('is-lit');
      const toolsItem = items.find(i => i.isToolsTerminus);
      if (toolsItem) {
        if (toolsItem.eyebrow) toolsItem.eyebrow.classList.add('is-orb-illuminated');
        toolsItem.heading.classList.add('is-title-filled');
        toolsItem.ignited = true;
      }
    }
  };

  const startConduitTravel = () => {
    if (conduitState !== 'rail') return;
    conduitState = 'traveling';
    conduitStartTime = performance.now();
    orbY = curveStartY;
    if (fillBar) fillBar.style.setProperty('--orb-fill', '1');
    conduitRaf = requestAnimationFrame(stepConduitTravel);
  };

  const deigniteSection = item => {
    if (!item.ignited) return;
    item.ignited = false;
    if (item.fillTimer) {
      clearTimeout(item.fillTimer);
      item.fillTimer = 0;
    }
    item.cp?.classList.remove('is-ignited', 'is-sparking');
    item.eyebrow?.classList.remove('is-orb-illuminated');
    item.heading.classList.remove('is-title-filled');
    if (item.beam) {
      item.beam.classList.remove('is-firing');
    }
    if (item.pcb) {
      item.pcb.svg.classList.remove('is-energized');
      item.pcb.surge.style.strokeDashoffset = `${item.pcb.len.toFixed(1)}`;
    }
  };

  const igniteSection = item => {
    if (item.ignited) return;
    if (item.pcb) measureCheckpoints();
    item.ignited = true;
    item.cp?.classList.add('is-ignited', 'is-sparking');
    if (item.eyebrow && !item.pcb) item.eyebrow.classList.add('is-orb-illuminated');

    if (reduced.matches || window.innerWidth < 900) {
      item.heading.classList.add('is-title-filled');
      if (item.isToolsTerminus) toolsSection?.classList.add('is-lit');
      return;
    }

    if (item.pcb) {
      void item.pcb.surge.getBoundingClientRect();
      item.pcb.svg.classList.add('is-energized');
      item.pcb.surge.style.strokeDashoffset = '0';
      if (item.fillTimer) clearTimeout(item.fillTimer);
      item.fillTimer = setTimeout(() => {
        if (!item.ignited) return;
        if (item.eyebrow) item.eyebrow.classList.add('is-orb-illuminated');
        item.heading.classList.add('is-title-filled');
      }, 380);
      return;
    }

    if (item.beam) {
      item.beam.classList.remove('is-firing');
      void item.beam.offsetWidth;
      item.beam.classList.add('is-firing');
    }

    if (item.fillTimer) clearTimeout(item.fillTimer);
    item.fillTimer = setTimeout(() => {
      if (!item.ignited) return;
      item.heading.classList.add('is-title-filled');
    }, 300);
  };

  // Bidirectional reveal for Contact headline via IntersectionObserver (re-triggers on re-entry)
  const contactItem = items.find(i => i.noRailCheckpoint);
  if (contactItem && 'IntersectionObserver' in window) {
    const contactObs = new IntersectionObserver(entries => {
      const entry = entries[0];
      if (!entry) return;
      if (entry.isIntersecting) {
        igniteSection(contactItem);
      } else if (entry.boundingClientRect.top > 0) {
        deigniteSection(contactItem);
      }
    }, { threshold: 0.15 });
    contactObs.observe(contactItem.section);
  }

  let orbY = items[0]?.y || 180;
  let targetY = orbY;
  let rafId = 0;

  const smoothstep = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);

  const computeTargetY = () => {
    const vh = window.innerHeight;
    const sy = window.scrollY;
    const centerDocY = sy + vh * 0.5;
    const startY = items[0]?.y || 180;
    const endY = railEndY;
    const toolsArrivalScroll = Math.max(1, endY - vh * 0.5);

    const topBlend = smoothstep(Math.min(1, sy / 220));
    const tailStart = toolsArrivalScroll * 0.72;
    const botBlend = smoothstep(Math.min(1, Math.max(0, (sy - tailStart) / Math.max(1, toolsArrivalScroll - tailStart))));
    let y = startY + (centerDocY - startY) * topBlend;
    y = y + (endY - y) * botBlend;
    return Math.min(endY, y);
  };

  const tick = () => {
    rafId = 0;
    if (window.innerWidth < 900 || reduced.matches) {
      items.forEach(item => item.heading.classList.add('is-title-filled'));
      toolsSection?.classList.add('is-lit');
      return;
    }

    targetY = computeTargetY();
    if (targetY < curveStartY - 45 && conduitState !== 'rail') {
      resetConduitToRail();
    }

    if (conduitState === 'rail') {
      orbY += (targetY - orbY) * 0.22;
      if (Math.abs(targetY - orbY) <= 0.6) orbY = targetY;
      orb.style.transform = `translate3d(0, ${orbY.toFixed(2)}px, 0)`;
      if (fillBar) fillBar.style.setProperty('--orb-fill', Math.min(1, orbY / Math.max(1, curveStartY)).toFixed(4));
      if (orbY >= curveStartY - 8) {
        startConduitTravel();
      }
    }

    items.forEach((item, idx) => {
      if (idx === 0 || item.noRailCheckpoint || item.isToolsTerminus) return;
      if (!item.ignited && orbY >= item.y - 4) {
        igniteSection(item);
      } else if (item.ignited && orbY < item.y - 18) {
        deigniteSection(item);
      }
    });

    if (conduitState === 'rail' && Math.abs(targetY - orbY) > 0.3) {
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
  if (fillBar) fillBar.style.setProperty('--orb-fill', Math.min(1, orbY / Math.max(1, railEndY)).toFixed(4));
  if (!reduced.matches && window.innerWidth >= 900 && items[0]) {
    setTimeout(() => igniteSection(items[0]), 350);
  }
})();
