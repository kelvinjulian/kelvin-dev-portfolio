(() => {
  const section = document.querySelector('#services.services-workbench');
  if (!section) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  let inView = false;

  /* ==========================================================================
     0. Seamless 2-Tone Single-Path SVG Pixel-Stepped Seams
        #26211C (12px bridge) + #181512 (Smoked Espresso slab) + #3A3127 (1px rim)
     ========================================================================== */
  const seamTopSvg = section.querySelector('[data-seam-svg="top"]');
  const seamBotSvg = section.querySelector('[data-seam-svg="bottom"]');
  const TOP_STEPS = [24, 0, 48, 24, 0, 24, 48, 0];
  const BOT_STEPS = [24, 48, 0, 24, 0, 48, 24, 0];

  const buildSeamSvg = (svg, isTop) => {
    if (!svg) return;
    const w = Math.max(320, Math.ceil(section.clientWidth || window.innerWidth));
    const h = 66;
    const colW = 24;
    const cols = Math.ceil(w / colW);
    const profile = isTop ? TOP_STEPS : BOT_STEPS;
    const baseLineY = isTop ? 60 : 6;
    const bridgeStep = 12;

    const ys = new Array(cols);
    for (let i = 0; i < cols; i++) {
      const p = profile[i % profile.length];
      ys[i] = isTop ? baseLineY - p : baseLineY + p;
    }

    const buildContour = (yShift) => {
      let d = `M 0 ${ys[0] + yShift}`;
      for (let i = 0; i < cols; i++) {
        const x0 = i * colW;
        const x1 = Math.min(w, x0 + colW);
        const y = ys[i] + yShift;
        if (i > 0) d += ` L ${x0} ${y}`;
        d += ` L ${x1} ${y}`;
      }
      return d;
    };

    const closeSlab = (contour) =>
      isTop ? `${contour} L ${w} ${h} L 0 ${h} Z` : `${contour} L ${w} 0 L 0 0 Z`;

    const bridgeD = closeSlab(buildContour(isTop ? -bridgeStep : bridgeStep));
    const slabD = closeSlab(buildContour(0));
    const rimD = buildContour(0.5);

    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.innerHTML = isTop
      ? `<path d="${bridgeD}" fill="#26211C" /><path d="${slabD}" fill="#181512" /><path d="${rimD}" fill="none" stroke="#3A3127" stroke-width="1" />`
      : `<path d="${bridgeD}" fill="#26211C" /><path d="${slabD}" fill="#181512" />`;
  };

  const renderAllSeams = () => {
    buildSeamSvg(seamTopSvg, true);
    buildSeamSvg(seamBotSvg, false);
  };

  /* ==========================================================================
     1. Crisp Top-Layer Pixel Cursor + Adaptive Scroll Ruler
     ========================================================================== */
  const svcCursor = section.querySelector('[data-services-cursor]');
  let sectionRectCache = null;

  if (finePointer.matches && !reduced.matches) {
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || window.innerWidth < 1024) {
        document.body.classList.remove('is-services-cursor');
        svcCursor?.classList.remove('is-visible');
        return;
      }
      const overHeader = e.target instanceof Element && Boolean(e.target.closest('#site-nav, #full-menu'));
      const r = sectionRectCache || section.getBoundingClientRect();
      const inside = !overHeader && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      document.body.classList.toggle('is-services-cursor', inside);
      svcCursor?.classList.toggle('is-visible', inside);
      if (inside && svcCursor) {
        svcCursor.style.transform = `translate3d(${e.clientX.toFixed(1)}px, ${e.clientY.toFixed(1)}px, 0)`;
      }
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
      document.body.classList.remove('is-services-cursor');
      svcCursor?.classList.remove('is-visible');
    });
  }

  const syncLightChrome = () => {
    sectionRectCache = null;
    const r = section.getBoundingClientRect();
    const midY = (window.innerHeight || 900) * 0.48;
    document.body.classList.toggle('is-services-light', r.top <= midY && r.bottom >= midY);
  };
  window.addEventListener('scroll', syncLightChrome, { passive: true });
  syncLightChrome();

  /* ==========================================================================
     2. Headline-Only Blueprint X-Ray Lens
     ========================================================================== */
  const xrayWrap = section.querySelector('[data-xray-wrap]');
  const xrayCoord = section.querySelector('[data-xray-coord]');
  if (xrayWrap && finePointer.matches && !reduced.matches) {
    let wrapRect = null;
    xrayWrap.addEventListener('pointerenter', () => {
      wrapRect = xrayWrap.getBoundingClientRect();
      xrayWrap.classList.add('is-xray-active');
    }, { passive: true });
    xrayWrap.addEventListener('pointermove', (e) => {
      if (!wrapRect) wrapRect = xrayWrap.getBoundingClientRect();
      const lx = Math.max(0, Math.min(wrapRect.width, e.clientX - wrapRect.left));
      const ly = Math.max(0, Math.min(wrapRect.height, e.clientY - wrapRect.top));
      xrayWrap.style.setProperty('--lx', `${lx.toFixed(1)}px`);
      xrayWrap.style.setProperty('--ly', `${ly.toFixed(1)}px`);
      if (xrayCoord) {
        xrayCoord.textContent = `X:${String(Math.round(lx)).padStart(3, '0')} Y:${String(Math.round(ly)).padStart(3, '0')}`;
      }
    }, { passive: true });
    xrayWrap.addEventListener('pointerleave', () => {
      wrapRect = null;
      xrayWrap.classList.remove('is-xray-active');
    });
  }

  /* ==========================================================================
     3. Frameless 4-Service Selector + Dynamic 1px PCB Circuit Branch
     ========================================================================== */
  const tabs = [...section.querySelectorAll('[data-service-tab]')];
  const panels = [...section.querySelectorAll('[data-proto-panel]')];
  const branchSvg = section.querySelector('[data-circuit-branch]');
  const branchRail = section.querySelector('[data-branch-rail]');
  const branchActive = section.querySelector('[data-branch-active]');
  const viaStart = section.querySelector('[data-branch-via="start"]');
  const viaBend1 = section.querySelector('[data-branch-via="bend1"]');
  const viaBend2 = section.querySelector('[data-branch-via="bend2"]');
  const viaEnd = section.querySelector('[data-branch-via="end"]');

  const THEMES = ['amber', 'emerald', 'cyan', 'coral'];
  const THEME_HEX = { amber: '#E59838', emerald: '#4ADE80', cyan: '#38BDF8', coral: '#FB7185' };
  let activeIndex = 0;

  const updateCircuitBranch = () => {
    if (!branchSvg || !branchActive || window.innerWidth < 640) return;
    const svgRect = branchSvg.getBoundingClientRect();
    const w = Math.max(100, svgRect.width);
    const h = 44;
    const activeTab = tabs[activeIndex];
    if (!activeTab) return;
    const tr = activeTab.getBoundingClientRect();
    const x1 = Math.max(8, Math.min(w - 8, (tr.left + tr.width * 0.5) - svgRect.left));
    const cx = w * 0.5;
    const midY = 22;

    branchSvg.setAttribute('viewBox', `0 0 ${w.toFixed(1)} ${h}`);
    branchRail?.setAttribute('d', `M 0 ${midY} L ${w.toFixed(1)} ${midY}`);
    const d = `M ${x1.toFixed(1)} 2 L ${x1.toFixed(1)} ${midY} L ${cx.toFixed(1)} ${midY} L ${cx.toFixed(1)} ${h - 2}`;
    branchActive.setAttribute('d', d);

    viaStart?.setAttribute('cx', x1.toFixed(1)); viaStart?.setAttribute('cy', '2');
    viaBend1?.setAttribute('cx', x1.toFixed(1)); viaBend1?.setAttribute('cy', String(midY));
    viaBend2?.setAttribute('cx', cx.toFixed(1)); viaBend2?.setAttribute('cy', String(midY));
    viaEnd?.setAttribute('cx', cx.toFixed(1)); viaEnd?.setAttribute('cy', String(h - 2));
  };

  let labRaf = 0;
  const wakeLab = () => {
    if (!labRaf && inView && !reduced.matches && !document.hidden) {
      labRaf = requestAnimationFrame(stepLab);
    }
  };

  const setActiveService = (idx) => {
    const next = Math.max(0, Math.min(tabs.length - 1, Number(idx) || 0));
    activeIndex = next;
    const themeKey = THEMES[activeIndex] || 'amber';
    section.setAttribute('data-service-theme', themeKey);
    const svcPcb = document.querySelector('.orb-pcb-trace[data-pcb-key="services"]');
    if (svcPcb) svcPcb.style.setProperty('--pcb-color', THEME_HEX[themeKey] || '#E59838');
    tabs.forEach((tab, i) => {
      const on = i === activeIndex;
      tab.classList.toggle('is-active', on);
      tab.setAttribute('aria-selected', String(on));
    });
    panels.forEach((panel, i) => {
      panel.classList.toggle('is-active', i === activeIndex);
    });
    updateCircuitBranch();
    if (activeIndex === 3) resizeWave();
    if (activeIndex === 2 || activeIndex === 3) wakeLab();
  };

  tabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => setActiveService(idx));
    tab.addEventListener('pointerenter', () => {
      if (finePointer.matches) setActiveService(idx);
    });
  });

  /* ==========================================================================
     4. Panel 0 (Amber): Cursor-Scrubbed Responsive Viewport Rig (No Handle Needed)
     ========================================================================== */
  const openStage = section.querySelector('[data-proto-stage]');
  const vpStage = section.querySelector('[data-vp-stage]');
  const vpFrame = section.querySelector('[data-vp-frame]');
  const vpReadout = section.querySelector('[data-vp-readout]');
  const rigTelemetry = section.querySelector('[data-rig-telemetry]');

  let vpTargetPct = 100;
  let vpCurPct = 100;

  const applyRigWidth = (pct) => {
    if (!vpFrame) return;
    const clamped = Math.max(30, Math.min(100, pct));
    vpFrame.style.width = `${clamped.toFixed(2)}%`;
    const simPx = Math.round(375 + ((clamped - 30) / 70) * (1440 - 375));
    const isMob = simPx < 560;
    const isTab = !isMob && simPx < 960;
    vpFrame.classList.toggle('is-mobile', isMob);
    vpFrame.classList.toggle('is-tablet', isTab);
    const mode = isMob ? 'MOBILE' : isTab ? 'TABLET' : 'DESKTOP';
    if (vpReadout) vpReadout.textContent = `${mode} · ${simPx}px`;
    if (rigTelemetry) rigTelemetry.textContent = `VIEWPORT: ${simPx}PX // ${mode} GRID`;
  };

  if (openStage && vpFrame && !reduced.matches) {
    let stageRect = null;
    openStage.addEventListener('pointerenter', () => {
      stageRect = openStage.getBoundingClientRect();
    }, { passive: true });
    openStage.addEventListener('pointermove', (e) => {
      if (!stageRect) stageRect = openStage.getBoundingClientRect();
      if (activeIndex === 0 && vpStage) {
        const nx = Math.max(0, Math.min(1, (e.clientX - stageRect.left) / Math.max(1, stageRect.width)));
        // Map left (375px mobile) -> right (1440px desktop) smoothly across the open stage
        vpTargetPct = 30 + nx * 70;
        wakeLab();
      }
    }, { passive: true });
    openStage.addEventListener('pointerleave', () => {
      stageRect = null;
      if (activeIndex === 0) {
        vpTargetPct = 100;
        wakeLab();
      }
    });
  }

  /* ==========================================================================
     5. Panel 1 (Emerald): Expanded 3D Layered Mobile Showcase
     ========================================================================== */
  const mobStack = section.querySelector('[data-mob-stack]');
  const mobTelemetry = section.querySelector('[data-mob-telemetry]');
  const mobToggles = [...section.querySelectorAll('[data-mob-toggle]')];
  const mobSegs = [...section.querySelectorAll('[data-mob-seg]')];
  let mobOS = 'IOS';

  const updateMobTelemetry = (ry, rx) => {
    if (!mobTelemetry) return;
    mobTelemetry.textContent = `TILT: ${ry >= 0 ? '+' : ''}${ry.toFixed(1)}° / ${rx >= 0 ? '+' : ''}${rx.toFixed(1)}° // OS: ${mobOS}`;
  };

  mobToggles.forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', String(next));
    });
  });

  mobSegs.forEach((btn) => {
    btn.addEventListener('click', () => {
      mobSegs.forEach((b) => b.classList.toggle('is-on', b === btn));
      mobOS = (btn.dataset.mobSeg || 'IOS').toUpperCase();
      updateMobTelemetry(-6, 3);
    });
  });

  if (openStage && mobStack && finePointer.matches && !reduced.matches) {
    let mRect = null;
    openStage.addEventListener('pointerenter', () => { mRect = openStage.getBoundingClientRect(); }, { passive: true });
    openStage.addEventListener('pointermove', (e) => {
      if (activeIndex !== 1) return;
      if (!mRect) mRect = openStage.getBoundingClientRect();
      const nx = Math.max(-1, Math.min(1, (e.clientX - (mRect.left + mRect.width * 0.5)) / (mRect.width * 0.5)));
      const ny = Math.max(-1, Math.min(1, (e.clientY - (mRect.top + mRect.height * 0.5)) / (mRect.height * 0.5)));
      const ry = nx * 16;
      const rx = -ny * 10;
      mobStack.style.setProperty('--mob-ry', `${ry.toFixed(1)}deg`);
      mobStack.style.setProperty('--mob-rx', `${rx.toFixed(1)}deg`);
      mobStack.style.setProperty('--mob-fan', Math.min(1, Math.hypot(nx, ny)).toFixed(2));
      updateMobTelemetry(ry, rx);
    }, { passive: true });
    openStage.addEventListener('pointerleave', () => {
      mRect = null;
      mobStack.style.setProperty('--mob-ry', '-6deg');
      mobStack.style.setProperty('--mob-rx', '3deg');
      mobStack.style.setProperty('--mob-fan', '0');
      updateMobTelemetry(-6, 3);
    });
  }

  /* ==========================================================================
     6. Panel 2 (Cyan): Full-Span 4-Node Live Data Pipeline
     ========================================================================== */
  const pipePaths = [...section.querySelectorAll('[data-pipe-path]')];
  const pipeNodes = [...section.querySelectorAll('[data-pipe-node]')];
  const pipePackets = [...section.querySelectorAll('[data-pipe-packet]')];
  const pipeLabel = section.querySelector('[data-pipe-route-label]');
  let activeRoute = 'main';

  const ROUTE_INFO = {
    main: 'ROUTE: CLIENT → EDGE API → WORKER QUEUE → DISTRIBUTED DB // 1,840 REQ/S',
    fast: 'ROUTE: CLIENT → EDGE API → DIRECT DISTRIBUTED DB // 3,120 REQ/S · 9MS',
    async: 'ROUTE: CLIENT → EDGE API → BATCH RELAY → DISTRIBUTED DB // 940 JOBS/S',
  };

  const setPipeRoute = (route) => {
    activeRoute = ROUTE_INFO[route] ? route : 'main';
    pipePaths.forEach((p) => p.classList.toggle('is-active', p.dataset.pipePath === activeRoute));
    pipeNodes.forEach((n) => {
      const k = n.dataset.pipeNode;
      n.classList.toggle('is-active', k === activeRoute || (activeRoute === 'main' && (k === 'main' || k === 'fast')));
    });
    if (pipeLabel) pipeLabel.textContent = ROUTE_INFO[activeRoute];
    wakeLab();
  };

  pipeNodes.forEach((node) => {
    node.addEventListener('click', () => setPipeRoute(node.dataset.pipeNode));
    node.addEventListener('pointerenter', () => {
      if (finePointer.matches) setPipeRoute(node.dataset.pipeNode);
    });
  });

  /* ==========================================================================
     7. Panel 3 (Coral): Velocity-Reactive Spring & Bezier Waveform Canvas
     ========================================================================== */
  const waveStage = section.querySelector('[data-wave-stage]');
  const waveCanvas = section.querySelector('[data-wave-canvas]');
  const waveCtx = waveCanvas?.getContext('2d');
  const waveTelemetry = section.querySelector('[data-wave-telemetry]');

  const WAVE_PTS = 36;
  const waveY = new Float32Array(WAVE_PTS);
  const waveV = new Float32Array(WAVE_PTS);
  let waveW = 600, waveH = 300, waveDpr = 1;
  let waveLastX = null, waveLastY = null, waveLastT = 0;

  const resizeWave = () => {
    if (!waveCanvas || !waveCtx || !waveStage) return;
    waveDpr = Math.min(window.devicePixelRatio || 1, 2);
    waveW = Math.max(240, Math.round(waveStage.clientWidth || 680));
    waveH = Math.max(200, Math.round(waveStage.clientHeight || 300));
    waveCanvas.width = Math.round(waveW * waveDpr);
    waveCanvas.height = Math.round(waveH * waveDpr);
    waveCtx.setTransform(waveDpr, 0, 0, waveDpr, 0, 0);
    drawWave(performance.now());
  };

  const drawWave = (now) => {
    if (!waveCtx || !waveW) return;
    waveCtx.clearRect(0, 0, waveW, waveH);
    const midY = waveH * 0.5;
    const stepX = waveW / (WAVE_PTS - 1);

    // Subtle baseline & ticks
    waveCtx.strokeStyle = 'rgba(243, 239, 230, 0.08)';
    waveCtx.lineWidth = 1;
    waveCtx.setLineDash([4, 6]);
    waveCtx.beginPath();
    waveCtx.moveTo(0, midY);
    waveCtx.lineTo(waveW, midY);
    waveCtx.stroke();
    waveCtx.setLineDash([]);

    // Draw 3 harmonic Bezier curves (Coral primary + 2 soft trailing harmonics)
    const layers = [
      { mult: 0.55, phase: 0.9, stroke: 'rgba(251, 113, 133, 0.24)', width: 1.4 },
      { mult: 0.78, phase: 0.45, stroke: 'rgba(243, 239, 230, 0.22)', width: 1.5 },
      { mult: 1.0, phase: 0, stroke: '#FB7185', width: 2.6 },
    ];

    const idleBreath = Math.sin(now * 0.0022) * 8;
    for (const layer of layers) {
      waveCtx.beginPath();
      for (let i = 0; i < WAVE_PTS; i++) {
        const x = i * stepX;
        const env = Math.sin((i / (WAVE_PTS - 1)) * Math.PI);
        const y = midY + (waveY[i] * layer.mult + Math.sin(i * 0.35 + now * 0.0028 + layer.phase) * idleBreath * env);
        if (i === 0) {
          waveCtx.moveTo(x, y);
        } else {
          const px = (i - 1) * stepX;
          const pEnv = Math.sin(((i - 1) / (WAVE_PTS - 1)) * Math.PI);
          const py = midY + (waveY[i - 1] * layer.mult + Math.sin((i - 1) * 0.35 + now * 0.0028 + layer.phase) * idleBreath * pEnv);
          waveCtx.quadraticCurveTo(px, py, (px + x) * 0.5, (py + y) * 0.5);
        }
      }
      waveCtx.strokeStyle = layer.stroke;
      waveCtx.lineWidth = layer.width;
      waveCtx.stroke();
    }

    // Control node dots along primary wave
    waveCtx.fillStyle = '#F3EFE6';
    for (let i = 4; i < WAVE_PTS - 3; i += 6) {
      const x = i * stepX;
      const env = Math.sin((i / (WAVE_PTS - 1)) * Math.PI);
      const y = midY + waveY[i] + Math.sin(i * 0.35 + now * 0.0028) * idleBreath * env;
      waveCtx.beginPath();
      waveCtx.arc(x, y, 3, 0, Math.PI * 2);
      waveCtx.fill();
    }
  };

  if (waveStage && waveCanvas && !reduced.matches) {
    let wRect = null;
    waveStage.addEventListener('pointerenter', () => {
      wRect = waveStage.getBoundingClientRect();
      waveLastX = null; waveLastY = null;
    }, { passive: true });
    waveStage.addEventListener('pointermove', (e) => {
      if (activeIndex !== 3) return;
      if (!wRect) wRect = waveStage.getBoundingClientRect();
      const now = performance.now();
      const lx = e.clientX - wRect.left;
      const ly = e.clientY - wRect.top;
      const dt = Math.max(8, now - (waveLastT || now));
      const vy = waveLastY === null ? 0 : (ly - waveLastY) / dt;
      const speed = waveLastX === null ? 0 : Math.hypot(lx - waveLastX, ly - waveLastY) / dt;
      waveLastX = lx; waveLastY = ly; waveLastT = now;

      const idxCenter = Math.round((lx / Math.max(1, wRect.width)) * (WAVE_PTS - 1));
      const impulse = Math.max(-28, Math.min(28, vy * 22 + (ly - wRect.height * 0.5) * 0.08));
      for (let i = Math.max(1, idxCenter - 4); i <= Math.min(WAVE_PTS - 2, idxCenter + 4); i++) {
        const falloff = 1 - Math.abs(i - idxCenter) / 5;
        waveV[i] += impulse * falloff * 0.45;
      }
      if (waveTelemetry) {
        waveTelemetry.textContent = `SPRING: STIFFNESS 180 // DAMPING 16 // VELOCITY ${speed.toFixed(1)} PX/MS`;
      }
      wakeLab();
    }, { passive: true });
    waveStage.addEventListener('pointerleave', () => { wRect = null; waveLastX = null; waveLastY = null; });
  }

  /* ==========================================================================
     8. Unified 60fps Loop (Runs Only When Visible & Active)
     ========================================================================== */
  const stepLab = (now) => {
    labRaf = 0;
    if (!inView || reduced.matches || document.hidden) return;
    let keepRunning = false;

    if (activeIndex === 0) {
      const diff = vpTargetPct - vpCurPct;
      if (Math.abs(diff) > 0.08) {
        vpCurPct += diff * 0.16;
        applyRigWidth(vpCurPct);
        keepRunning = true;
      } else {
        vpCurPct = vpTargetPct;
        applyRigWidth(vpCurPct);
      }
    }

    if (activeIndex === 2) {
      const activePath = pipePaths.find((p) => p.dataset.pipePath === activeRoute);
      if (activePath && pipePackets.length) {
        const len = activePath.getTotalLength();
        pipePackets.forEach((pkt, idx) => {
          const prog = ((now * 0.00042) + idx * 0.33) % 1;
          const pt = activePath.getPointAtLength(prog * len);
          pkt.setAttribute('cx', pt.x.toFixed(1));
          pkt.setAttribute('cy', pt.y.toFixed(1));
        });
        keepRunning = true;
      }
    }

    if (activeIndex === 3) {
      // Coupled spring wave physics
      for (let i = 1; i < WAVE_PTS - 1; i++) {
        const neighborPull = (waveY[i - 1] + waveY[i + 1] - 2 * waveY[i]) * 0.24;
        const restore = -waveY[i] * 0.12;
        waveV[i] = (waveV[i] + neighborPull + restore) * 0.88;
      }
      for (let i = 1; i < WAVE_PTS - 1; i++) {
        waveY[i] = Math.max(-95, Math.min(95, waveY[i] + waveV[i]));
      }
      drawWave(now);
      keepRunning = true;
    }

    if (keepRunning) {
      labRaf = requestAnimationFrame(stepLab);
    }
  };

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      inView = entries.some((entry) => entry.isIntersecting);
      if (inView && (activeIndex === 2 || activeIndex === 3)) wakeLab();
    }, { rootMargin: '100px 0px' });
    io.observe(section);
  } else {
    inView = true;
  }

  const measureLayout = () => {
    renderAllSeams();
    updateCircuitBranch();
    if (activeIndex === 3) resizeWave();
  };

  measureLayout();
  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      measureLayout();
      syncLightChrome();
    }, 120);
  }, { passive: true });
})();
