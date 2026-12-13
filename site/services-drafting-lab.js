(() => {
  const section = document.querySelector('#services.services-workbench');
  if (!section) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  let inView = false;

  /* ==========================================================================
     0. Seamless Single-Path SVG Pixel-Stepped Seams (Zero Internal Lines)
        Draws ONE continuous #8E8577 bevel path, ONE #BEB5A6 slab path, and
        ONE 1.5px #DED6C8 top contour stroke — zero per-block hairlines!
     ========================================================================== */
  const seamTopSvg = section.querySelector('[data-seam-svg="top"]');
  const seamBotSvg = section.querySelector('[data-seam-svg="bottom"]');
  const TOP_STEPS = [24, 0, 48, 24, 0, 24, 48, 0];
  const BOT_STEPS = [24, 48, 0, 24, 0, 48, 24, 0];

  const buildSeamSvg = (svg, isTop) => {
    if (!svg) return;
    const w = Math.max(320, Math.ceil(section.clientWidth || window.innerWidth));
    const h = 54;
    const colW = 24;
    const cols = Math.ceil(w / colW);
    const profile = isTop ? TOP_STEPS : BOT_STEPS;
    const baseLineY = isTop ? 48 : 6;

    const ys = new Array(cols);
    for (let i = 0; i < cols; i++) {
      const p = profile[i % profile.length];
      ys[i] = isTop ? baseLineY - p : baseLineY + p;
    }

    // Build single continuous contour path along the stepped edge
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

    // Single-source-of-truth flat #BEB5A6 slab + subtle 1px #D6CEC0 top rim highlight only
    const slabD = closeSlab(buildContour(0));
    const rimD = buildContour(0.5);

    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.innerHTML = isTop
      ? `<path d="${slabD}" fill="#BEB5A6" /><path d="${rimD}" fill="none" stroke="#D6CEC0" stroke-width="1" />`
      : `<path d="${slabD}" fill="#BEB5A6" />`;
  };

  const renderAllSeams = () => {
    buildSeamSvg(seamTopSvg, true);
    buildSeamSvg(seamBotSvg, false);
  };

  /* ==========================================================================
     0B. Crisp 16px Pixel Cursor & Active 130px Micro-Dot Proximity Glow
         (Zero idle CPU; cursor always renders on top at z-index 10025)
     ========================================================================== */
  const svcCursor = section.querySelector('[data-services-cursor]');
  const dotsCanvas = section.querySelector('[data-peg-dots-canvas]');
  const dotsCtx = dotsCanvas?.getContext('2d');
  let dotsW = 0, dotsH = 0, dotsDpr = 1;
  let dotsRaf = 0;
  let dotsLastMoveAt = 0;
  let dotsPointerIn = false;
  let dotsTargetX = -999, dotsTargetY = -999;
  let dotsCurX = -999, dotsCurY = -999;
  let dotsStrength = 0;
  let dotsRect = null;
  const DOT_SPACING = 32;
  const DOT_RADIUS = 130;

  const drawActivePegDots = () => {
    if (!dotsCtx || !dotsW || !dotsH) return;
    dotsCtx.clearRect(0, 0, dotsW, dotsH);
    if (dotsStrength <= 0.01 || reduced.matches) return;

    const minCol = Math.max(0, Math.floor((dotsCurX - DOT_RADIUS - 16) / DOT_SPACING));
    const maxCol = Math.min(Math.ceil(dotsW / DOT_SPACING), Math.ceil((dotsCurX + DOT_RADIUS - 16) / DOT_SPACING));
    const minRow = Math.max(0, Math.floor((dotsCurY - DOT_RADIUS - 16) / DOT_SPACING));
    const maxRow = Math.min(Math.ceil(dotsH / DOT_SPACING), Math.ceil((dotsCurY + DOT_RADIUS - 16) / DOT_SPACING));

    for (let r = minRow; r <= maxRow; r++) {
      const cy = 16 + r * DOT_SPACING;
      const dy = cy - dotsCurY;
      for (let c = minCol; c <= maxCol; c++) {
        const cx = 16 + c * DOT_SPACING;
        const dx = cx - dotsCurX;
        const dist = Math.hypot(dx, dy);
        if (dist >= DOT_RADIUS) continue;

        const t = (1 - dist / DOT_RADIUS) * dotsStrength;
        const smooth = t * t * (3 - 2 * t);
        const rad = 1.25 + smooth * 1.75;
        const cr = Math.round(24 + (200 - 24) * smooth);
        const cg = Math.round(22 + (109 - 22) * smooth);
        const cb = Math.round(20 + (31 - 20) * smooth);
        const alpha = 0.16 + smooth * 0.72;

        dotsCtx.beginPath();
        dotsCtx.arc(cx, cy, rad, 0, Math.PI * 2);
        dotsCtx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${alpha.toFixed(3)})`;
        dotsCtx.fill();
      }
    }
  };

  const stepDots = (now) => {
    dotsRaf = 0;
    if (!inView || reduced.matches || document.hidden) return;
    const targetStrength = dotsPointerIn ? 1 : 0;
    const dx = dotsTargetX - dotsCurX;
    const dy = dotsTargetY - dotsCurY;
    dotsCurX += dx * 0.18;
    dotsCurY += dy * 0.18;
    dotsStrength += (targetStrength - dotsStrength) * 0.16;
    drawActivePegDots();
    const settled = Math.abs(dx) < 0.2 && Math.abs(dy) < 0.2 && Math.abs(targetStrength - dotsStrength) < 0.01;
    if (!(now - dotsLastMoveAt > 500 && settled)) {
      dotsRaf = requestAnimationFrame(stepDots);
    }
  };

  const wakeDots = () => {
    dotsLastMoveAt = performance.now();
    if (!dotsRaf && inView && !reduced.matches) {
      dotsRaf = requestAnimationFrame(stepDots);
    }
  };

  const resizeDots = () => {
    if (!dotsCanvas || !dotsCtx) return;
    dotsDpr = Math.min(window.devicePixelRatio || 1, 2);
    dotsW = Math.max(1, Math.round(section.clientWidth));
    dotsH = Math.max(1, Math.round(section.clientHeight));
    dotsCanvas.width = Math.round(dotsW * dotsDpr);
    dotsCanvas.height = Math.round(dotsH * dotsDpr);
    dotsCtx.setTransform(dotsDpr, 0, 0, dotsDpr, 0, 0);
    drawActivePegDots();
  };

  if (finePointer.matches && !reduced.matches) {
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || window.innerWidth < 1024) {
        document.body.classList.remove('is-services-cursor');
        svcCursor?.classList.remove('is-visible');
        return;
      }
      const r = dotsRect || section.getBoundingClientRect();
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      document.body.classList.toggle('is-services-cursor', inside);
      svcCursor?.classList.toggle('is-visible', inside);
      if (inside) {
        if (svcCursor) svcCursor.style.transform = `translate3d(${e.clientX.toFixed(1)}px, ${e.clientY.toFixed(1)}px, 0)`;
        dotsPointerIn = true;
        dotsTargetX = e.clientX - r.left;
        dotsTargetY = e.clientY - r.top;
        if (dotsCurX < -500) { dotsCurX = dotsTargetX; dotsCurY = dotsTargetY; }
        wakeDots();
      } else if (dotsPointerIn) {
        dotsPointerIn = false;
        wakeDots();
      }
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
      document.body.classList.remove('is-services-cursor');
      svcCursor?.classList.remove('is-visible');
      dotsPointerIn = false;
    });
  }

  /* ==========================================================================
     1. Adaptive Left Scroll Ruler Detection
     ========================================================================== */
  const syncLightChrome = () => {
    dotsRect = null;
    const r = section.getBoundingClientRect();
    const midY = (window.innerHeight || 900) * 0.48;
    document.body.classList.toggle('is-services-light', r.top <= midY && r.bottom >= midY);
  };

  window.addEventListener('scroll', syncLightChrome, { passive: true });
  syncLightChrome();

  /* ==========================================================================
     2. Subtle Headline-Only Blueprint X-Ray Lens (Cached Rect on Enter)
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
     3. Active Service Selector <-> Prototype Stage + Deliverable Spec Sync
     ========================================================================== */
  const tabs = [...section.querySelectorAll('[data-service-tab]')];
  const panels = [...section.querySelectorAll('[data-proto-panel]')];
  const protoTag = section.querySelector('[data-proto-tag]');
  const watermark = section.querySelector('[data-proto-watermark]');
  const specTagsEl = section.querySelector('[data-spec-tags]');

  const serviceMeta = [
    {
      tag: '01 // RESPONSIVE RIG',
      num: '01',
      specs: ['STACK: NEXT.JS / REACT', 'TARGET: <1.2S LCP', 'RESPONSIVE 320PX–4K'],
    },
    {
      tag: '02 // 3D SCREEN STACK',
      num: '02',
      specs: ['STACK: FLUTTER / REACT NATIVE', '60FPS GESTURES', 'OFFLINE-FIRST SYNC'],
    },
    {
      tag: '03 // NODE PIPELINE',
      num: '03',
      specs: ['STACK: NODE / POSTGRES', 'REALTIME TELEMETRY', 'ROLE-BASED OPS'],
    },
    {
      tag: '04 // MOTION STUDIO',
      num: '04',
      specs: ['STACK: CSS / CANVAS / MOTION', 'WCAG AA ACCESSIBLE', 'SPRING MICRO-PHYSICS'],
    },
  ];
  let activeIndex = 0;

  const setActiveService = (idx) => {
    const next = Math.max(0, Math.min(tabs.length - 1, Number(idx) || 0));
    if (next === activeIndex && tabs[next]?.classList.contains('is-active')) return;
    activeIndex = next;
    tabs.forEach((tab, i) => {
      const on = i === activeIndex;
      tab.classList.toggle('is-active', on);
      tab.setAttribute('aria-selected', String(on));
    });
    panels.forEach((panel, i) => {
      panel.classList.toggle('is-active', i === activeIndex);
    });
    const meta = serviceMeta[activeIndex];
    if (protoTag) protoTag.textContent = meta.tag;
    if (watermark) watermark.textContent = meta.num;
    if (specTagsEl) {
      specTagsEl.innerHTML = meta.specs.map((s) => `<span>${s}</span>`).join('');
    }
  };

  tabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => setActiveService(idx));
    tab.addEventListener('pointerenter', () => {
      if (finePointer.matches) setActiveService(idx);
    });
  });

  /* ==========================================================================
     4. Elastic String Dividers + GPU-Only Magnetic CTA & 3D Stage Tilt
     ========================================================================== */
  const selectorEl = section.querySelector('.services-selector');
  const dividerEls = [...section.querySelectorAll('[data-elastic-divider]')];
  const strings = dividerEls.map((canvas) => ({
    canvas,
    ctx: canvas.getContext('2d'),
    w: 1,
    h: 28,
    offsetMidY: 0,
    cx: 0.5,
    y: 0,
    vy: 0,
    flash: 0,
  }));

  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let stringRaf = 0;

  const drawString = (s) => {
    if (!s.ctx || !s.w) return;
    s.ctx.clearRect(0, 0, s.w, s.h);
    const midY = s.h * 0.5;
    s.ctx.beginPath();
    s.ctx.moveTo(0, midY);
    s.ctx.quadraticCurveTo(s.cx * s.w, midY + s.y * 1.8, s.w, midY);
    if (s.flash > 0.04) {
      s.ctx.strokeStyle = `rgba(200, 109, 31, ${(0.28 + s.flash * 0.72).toFixed(3)})`;
      s.ctx.lineWidth = 1.1 + s.flash * 0.8;
    } else {
      s.ctx.strokeStyle = 'rgba(24, 22, 20, 0.16)';
      s.ctx.lineWidth = 1;
    }
    s.ctx.stroke();
  };

  const resizeStrings = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    strings.forEach((s) => {
      s.w = Math.max(1, Math.round(s.canvas.clientWidth || 320));
      s.h = Math.max(20, Math.round(s.canvas.clientHeight || 28));
      s.offsetMidY = s.canvas.offsetTop + s.h * 0.5;
      s.canvas.width = Math.round(s.w * dpr);
      s.canvas.height = Math.round(s.h * dpr);
      s.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawString(s);
    });
  };

  const stepStrings = () => {
    stringRaf = 0;
    if (!inView || document.hidden) return;
    let active = false;
    for (let i = 0; i < strings.length; i++) {
      const s = strings[i];
      if (Math.abs(s.y) > 0.06 || Math.abs(s.vy) > 0.06 || s.flash > 0.02) {
        s.vy = (s.vy - s.y * 0.18) * 0.84;
        s.y += s.vy;
        s.flash *= 0.92;
        active = true;
      } else {
        s.y = 0; s.vy = 0; s.flash = 0;
      }
      drawString(s);
    }
    if (active) stringRaf = requestAnimationFrame(stepStrings);
  };

  if (selectorEl && !reduced.matches) {
    let selRect = null;
    let lastLocalY = null;
    selectorEl.addEventListener('pointerenter', () => {
      selRect = selectorEl.getBoundingClientRect();
      lastLocalY = null;
      strings.forEach((s) => { s.offsetMidY = s.canvas.offsetTop + s.h * 0.5; });
    }, { passive: true });
    selectorEl.addEventListener('pointermove', (e) => {
      if (!selRect) selRect = selectorEl.getBoundingClientRect();
      const localY = e.clientY - selRect.top;
      const dy = lastLocalY === null ? 0 : localY - lastLocalY;
      lastLocalY = localY;
      if (Math.abs(dy) < 0.5) return;
      const normX = Math.max(0.08, Math.min(0.92, (e.clientX - selRect.left) / Math.max(1, selRect.width)));
      const prevY = localY - dy;
      for (let i = 0; i < strings.length; i++) {
        const s = strings[i];
        const midY = s.offsetMidY;
        if ((prevY <= midY && localY >= midY) || (prevY >= midY && localY <= midY)) {
          s.cx = normX;
          s.vy += Math.max(-11, Math.min(11, dy * 0.5));
          s.flash = 1;
          if (!stringRaf && inView) stringRaf = requestAnimationFrame(stepStrings);
        }
      }
    }, { passive: true });
    selectorEl.addEventListener('pointerleave', () => { selRect = null; lastLocalY = null; });
  }

  const inquiryTag = section.querySelector('.inquiry-hw-tag');
  if (inquiryTag && finePointer.matches && !reduced.matches) {
    let tagRect = null;
    inquiryTag.addEventListener('pointerenter', () => {
      tagRect = inquiryTag.getBoundingClientRect();
    }, { passive: true });

    inquiryTag.addEventListener('pointermove', (e) => {
      if (!tagRect) tagRect = inquiryTag.getBoundingClientRect();
      const nx = Math.max(-1, Math.min(1, (e.clientX - (tagRect.left + tagRect.width * 0.5)) / (tagRect.width * 0.5)));
      const ny = Math.max(-1, Math.min(1, (e.clientY - (tagRect.top + tagRect.height * 0.5)) / (tagRect.height * 0.5)));
      inquiryTag.style.transform = `translate3d(${(nx * 6).toFixed(1)}px, ${(ny * 6).toFixed(1)}px, 0)`;
    }, { passive: true });

    inquiryTag.addEventListener('pointerleave', () => {
      tagRect = null;
      inquiryTag.style.transform = '';
    });
  }

  const protoStage = section.querySelector('[data-proto-stage]');
  if (protoStage && finePointer.matches && !reduced.matches) {
    let stageRect = null;
    protoStage.addEventListener('pointerenter', () => {
      stageRect = protoStage.getBoundingClientRect();
    }, { passive: true });

    protoStage.addEventListener('pointermove', (e) => {
      if (!stageRect) stageRect = protoStage.getBoundingClientRect();
      const nx = Math.max(-1, Math.min(1, (e.clientX - (stageRect.left + stageRect.width * 0.5)) / (stageRect.width * 0.5)));
      const ny = Math.max(-1, Math.min(1, (e.clientY - (stageRect.top + stageRect.height * 0.5)) / (stageRect.height * 0.5)));
      protoStage.style.setProperty('--stage-ry', `${(nx * 3).toFixed(2)}deg`);
      protoStage.style.setProperty('--stage-rx', `${(-ny * 3).toFixed(2)}deg`);
    }, { passive: true });

    protoStage.addEventListener('pointerleave', () => {
      stageRect = null;
      protoStage.style.setProperty('--stage-ry', '0deg');
      protoStage.style.setProperty('--stage-rx', '0deg');
    });
  }

  /* ==========================================================================
     5. AUTO-DEMO Hardware Switch
     ========================================================================== */
  const autoDemoBtn = section.querySelector('[data-auto-demo]');
  let autoDemo = false;

  const setAutoDemo = (on) => {
    autoDemo = Boolean(on) && !reduced.matches;
    autoDemoBtn?.setAttribute('aria-pressed', String(autoDemo));
    if (autoDemo && inView && !labRaf) {
      labRaf = requestAnimationFrame(stepLab);
    }
  };

  autoDemoBtn?.addEventListener('click', () => {
    setAutoDemo(!autoDemo);
  });

  /* ==========================================================================
     6. Prototype 01: Interactive Responsive Rig (Cached Stage Width)
     ========================================================================== */
  const vpStage = section.querySelector('[data-vp-stage]');
  const vpFrame = section.querySelector('[data-vp-frame]');
  const vpHandle = section.querySelector('[data-vp-handle]');
  const vpReadout = section.querySelector('[data-vp-readout]');
  const rigTelemetry = section.querySelector('[data-rig-telemetry]');

  let vpMaxW = 540;
  const vpMinW = 176;

  const applyVpWidth = (px) => {
    if (!vpFrame) return;
    const w = Math.max(vpMinW, Math.min(vpMaxW, Math.round(px)));
    vpFrame.style.width = `${w}px`;
    const ratio = (w - vpMinW) / Math.max(1, vpMaxW - vpMinW);
    const simulatedPx = Math.round(375 + ratio * (1440 - 375));
    const isMobile = simulatedPx < 640;
    const isTablet = simulatedPx >= 640 && simulatedPx < 1024;
    vpFrame.classList.toggle('is-mobile', isMobile);
    vpFrame.classList.toggle('is-tablet', isTablet);
    const label = isMobile ? 'MOBILE' : (isTablet ? 'TABLET' : 'DESKTOP');
    const aspect = isMobile ? '9:19' : (isTablet ? '4:3' : '16:9');
    if (vpReadout) vpReadout.textContent = `${label} · ${simulatedPx}px`;
    if (rigTelemetry) rigTelemetry.textContent = `W: ${simulatedPx}PX // RATIO ${aspect} // ${label}`;
  };

  if (vpStage && vpFrame && vpHandle) {
    let draggingVp = false;
    let stageLeft = 0;

    vpHandle.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (autoDemo) setAutoDemo(false);
      const r = vpStage.getBoundingClientRect();
      stageLeft = r.left;
      vpMaxW = Math.max(240, Math.round(r.width - 32));
      draggingVp = true;
      vpHandle.classList.add('is-dragging');
      vpHandle.setPointerCapture?.(e.pointerId);
    });

    window.addEventListener('pointermove', (e) => {
      if (!draggingVp) return;
      applyVpWidth(e.clientX - stageLeft - 16);
    }, { passive: true });

    const endVp = () => {
      if (!draggingVp) return;
      draggingVp = false;
      vpHandle.classList.remove('is-dragging');
    };
    window.addEventListener('pointerup', endVp);
    window.addEventListener('pointercancel', endVp);
  }

  /* ==========================================================================
     7. Prototype 02: 3D Kinetic Mobile Screen Stack
     ========================================================================== */
  const mobStack = section.querySelector('[data-mob-stack]');
  const mobToggles = [...section.querySelectorAll('[data-mob-toggle]')];
  const mobSegs = [...section.querySelectorAll('[data-mob-seg]')];
  const mobTelemetry = section.querySelector('[data-mob-telemetry]');
  let activeOS = 'IOS';

  const updateMobTelemetry = (ry, rx) => {
    if (mobTelemetry) {
      mobTelemetry.textContent = `TILT: ${ry >= 0 ? '+' : ''}${ry.toFixed(1)}° / ${rx >= 0 ? '+' : ''}${rx.toFixed(1)}° // OS: ${activeOS}`;
    }
  };

  if (mobStack && !reduced.matches) {
    let mobRect = null;
    mobStack.addEventListener('pointerenter', () => {
      mobRect = mobStack.getBoundingClientRect();
      mobStack.style.setProperty('--mob-fan', '1');
    }, { passive: true });

    mobStack.addEventListener('pointermove', (e) => {
      if (!mobRect) mobRect = mobStack.getBoundingClientRect();
      const nx = Math.max(-1, Math.min(1, (e.clientX - (mobRect.left + mobRect.width * 0.5)) / 220));
      const ny = Math.max(-1, Math.min(1, (e.clientY - (mobRect.top + mobRect.height * 0.5)) / 160));
      const ry = nx * 16;
      const rx = -ny * 12;
      mobStack.style.setProperty('--mob-ry', `${ry.toFixed(1)}deg`);
      mobStack.style.setProperty('--mob-rx', `${rx.toFixed(1)}deg`);
      updateMobTelemetry(ry, rx);
    }, { passive: true });

    mobStack.addEventListener('pointerleave', () => {
      mobRect = null;
      mobStack.style.setProperty('--mob-ry', '-8deg');
      mobStack.style.setProperty('--mob-rx', '4deg');
      mobStack.style.setProperty('--mob-fan', '0');
      updateMobTelemetry(-8, 4);
    });
  }

  mobToggles.forEach((btn) => {
    btn.addEventListener('click', () => {
      btn.setAttribute('aria-pressed', String(btn.getAttribute('aria-pressed') !== 'true'));
    });
  });

  mobSegs.forEach((btn) => {
    btn.addEventListener('click', () => {
      mobSegs.forEach((b) => b.classList.toggle('is-on', b === btn));
      activeOS = (btn.dataset.mobSeg || 'iOS').toUpperCase();
      updateMobTelemetry(-8, 4);
    });
  });

  /* ==========================================================================
     8. Prototype 03: Live Node Pipeline
     ========================================================================== */
  const pipeSvg = section.querySelector('[data-pipe-svg]');
  const pipePaths = pipeSvg ? [...pipeSvg.querySelectorAll('[data-pipe-path]')] : [];
  const pipeNodes = pipeSvg ? [...pipeSvg.querySelectorAll('[data-pipe-node]')] : [];
  const pipePackets = pipeSvg ? [...pipeSvg.querySelectorAll('[data-pipe-packet]')] : [];
  const routeLabel = section.querySelector('[data-pipe-route-label]');
  const rpsLabel = section.querySelector('[data-pipe-rps]');
  const latLabel = section.querySelector('[data-pipe-lat]');

  const routeKeys = ['upper', 'lower', 'mid'];
  const routeMeta = {
    upper: { label: 'DB → API → UI', rps: '1,420 req/s', lat: '18 ms' },
    lower: { label: 'DB → WORKER → UI', rps: '2,890 msg/s', lat: '34 ms' },
    mid: { label: 'DB → DIRECT → UI', rps: '4,150 req/s', lat: '6 ms' },
  };
  let activeRoute = 'upper';

  const setRoute = (route) => {
    activeRoute = routeMeta[route] ? route : 'upper';
    pipePaths.forEach((p) => p.classList.toggle('is-active', p.dataset.pipePath === activeRoute));
    pipeNodes.forEach((n) => {
      const on = n.dataset.pipeNode === activeRoute && !n.classList.contains('pipe-node--end');
      n.classList.toggle('is-active', on);
    });
    const m = routeMeta[activeRoute];
    if (routeLabel) routeLabel.textContent = m.label;
    if (rpsLabel) rpsLabel.textContent = m.rps;
    if (latLabel) latLabel.textContent = m.lat;
  };

  if (pipeSvg) {
    setRoute('upper');
    pipeNodes.forEach((node) => {
      const targetRoute = node.dataset.pipeNode || 'upper';
      node.addEventListener('click', () => setRoute(targetRoute));
      node.addEventListener('pointerenter', () => setRoute(targetRoute));
    });
  }

  /* ==========================================================================
     9. Prototype 04: Playable Bezier & Spring Studio
     ========================================================================== */
  const bezSvg = section.querySelector('[data-bez-svg]');
  const bezCurve = section.querySelector('[data-bez-curve]');
  const bezTether1 = section.querySelector('[data-bez-tether="1"]');
  const bezTether2 = section.querySelector('[data-bez-tether="2"]');
  const bezHandle1 = section.querySelector('[data-bez-handle="1"]');
  const bezHandle2 = section.querySelector('[data-bez-handle="2"]');
  const bezRunner = section.querySelector('[data-bez-runner]');
  const bezToken = section.querySelector('[data-bez-token]');
  const bezReadout = section.querySelector('[data-bez-readout]');

  const p0 = { x: 36, y: 176 };
  const p3 = { x: 404, y: 28 };
  const p1 = { x: 148, y: 34 };
  const p2 = { x: 292, y: 170 };

  const evalCubic = (t, a, b, c, d) => {
    const mt = 1 - t;
    return mt * mt * mt * a + 3 * mt * mt * t * b + 3 * mt * t * t * c + t * t * t * d;
  };

  const syncBezier = () => {
    if (!bezCurve) return;
    bezCurve.setAttribute('d', `M ${p0.x} ${p0.y} C ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}, ${p3.x} ${p3.y}`);
    bezTether1?.setAttribute('x2', p1.x.toFixed(1));
    bezTether1?.setAttribute('y2', p1.y.toFixed(1));
    bezTether2?.setAttribute('x2', p2.x.toFixed(1));
    bezTether2?.setAttribute('y2', p2.y.toFixed(1));
    bezHandle1?.setAttribute('transform', `translate(${p1.x.toFixed(1)}, ${p1.y.toFixed(1)})`);
    bezHandle2?.setAttribute('transform', `translate(${p2.x.toFixed(1)}, ${p2.y.toFixed(1)})`);

    if (bezReadout) {
      const x1 = ((p1.x - p0.x) / (p3.x - p0.x)).toFixed(2);
      const y1 = ((p0.y - p1.y) / (p0.y - p3.y)).toFixed(2);
      const x2 = ((p2.x - p0.x) / (p3.x - p0.x)).toFixed(2);
      const y2 = ((p0.y - p2.y) / (p0.y - p3.y)).toFixed(2);
      bezReadout.textContent = `cubic-bezier(${x1}, ${y1}, ${x2}, ${y2})`;
    }
  };

  if (bezSvg && bezHandle1 && bezHandle2) {
    let activeHandle = null;
    let bezRect = null;

    const startBezDrag = (which, e) => {
      e.preventDefault();
      e.stopPropagation();
      if (autoDemo) setAutoDemo(false);
      bezRect = bezSvg.getBoundingClientRect();
      activeHandle = which;
      (which === 1 ? bezHandle1 : bezHandle2).classList.add('is-dragging');
    };

    bezHandle1.addEventListener('pointerdown', (e) => startBezDrag(1, e));
    bezHandle2.addEventListener('pointerdown', (e) => startBezDrag(2, e));

    window.addEventListener('pointermove', (e) => {
      if (!activeHandle || !bezRect) return;
      const sx = ((e.clientX - bezRect.left) / Math.max(1, bezRect.width)) * 440;
      const sy = ((e.clientY - bezRect.top) / Math.max(1, bezRect.height)) * 210;
      const cx = Math.max(36, Math.min(404, sx));
      const cy = Math.max(14, Math.min(194, sy));
      if (activeHandle === 1) { p1.x = cx; p1.y = cy; }
      else { p2.x = cx; p2.y = cy; }
      syncBezier();
    }, { passive: true });

    const endBez = () => {
      if (!activeHandle) return;
      bezHandle1.classList.remove('is-dragging');
      bezHandle2.classList.remove('is-dragging');
      activeHandle = null;
      bezRect = null;
    };
    window.addEventListener('pointerup', endBez);
    window.addEventListener('pointercancel', endBez);
    syncBezier();
  }

  /* ==========================================================================
     Unified 60fps Loop (Paused Automatically Off-Screen via IntersectionObserver)
     ========================================================================== */
  let labRaf = 0;
  let lastAutoRouteSwitch = 0;

  const stepLab = (now) => {
    labRaf = 0;
    if (!inView || reduced.matches || document.hidden) return;

    // AUTO-DEMO animated playback for active schematic
    if (autoDemo) {
      if (activeIndex === 0) {
        const wave = Math.sin(now * 0.0018) * 0.5 + 0.5;
        applyVpWidth(vpMinW + wave * (vpMaxW - vpMinW));
      } else if (activeIndex === 1 && mobStack) {
        const ry = Math.sin(now * 0.002) * 14;
        const rx = Math.cos(now * 0.0016) * 8;
        mobStack.style.setProperty('--mob-ry', `${ry.toFixed(1)}deg`);
        mobStack.style.setProperty('--mob-rx', `${rx.toFixed(1)}deg`);
        mobStack.style.setProperty('--mob-fan', '1');
        updateMobTelemetry(ry, rx);
      } else if (activeIndex === 2 && now - lastAutoRouteSwitch > 1600) {
        lastAutoRouteSwitch = now;
        const nextIdx = (routeKeys.indexOf(activeRoute) + 1) % routeKeys.length;
        setRoute(routeKeys[nextIdx]);
      } else if (activeIndex === 3) {
        p1.x = 148 + Math.sin(now * 0.0018) * 65;
        p1.y = 58 + Math.cos(now * 0.0022) * 36;
        syncBezier();
      }
    }

    if (activeIndex === 2) {
      const activePath = pipePaths.find((p) => p.dataset.pipePath === activeRoute);
      if (activePath && pipePackets.length) {
        const len = activePath.getTotalLength();
        pipePackets.forEach((pkt, idx) => {
          const prog = ((now * 0.00055) + idx * 0.33) % 1;
          const pt = activePath.getPointAtLength(prog * len);
          pkt.setAttribute('cx', pt.x.toFixed(1));
          pkt.setAttribute('cy', pt.y.toFixed(1));
        });
      }
    }

    if (activeIndex === 3 && bezRunner) {
      const cycle = (now % 2200) / 2200;
      const t = cycle < 0.78 ? cycle / 0.78 : 1;
      const rx = evalCubic(t, p0.x, p1.x, p2.x, p3.x);
      const ry = evalCubic(t, p0.y, p1.y, p2.y, p3.y);
      bezRunner.setAttribute('cx', rx.toFixed(1));
      bezRunner.setAttribute('cy', ry.toFixed(1));

      if (bezToken) {
        const maxTravel = Math.max(0, (bezToken.parentElement?.clientWidth || 300) - 36);
        const easedProgress = Math.max(0, Math.min(1, (p0.y - ry) / (p0.y - p3.y)));
        bezToken.style.transform = `translate3d(${(easedProgress * maxTravel).toFixed(1)}px, 0, 0)`;
      }
    }

    if (autoDemo || activeIndex === 2 || activeIndex === 3) {
      labRaf = requestAnimationFrame(stepLab);
    }
  };

  // Start loop cleanly when switching to animated panels (2 or 3)
  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      if (inView && !labRaf && (autoDemo || activeIndex === 2 || activeIndex === 3)) {
        labRaf = requestAnimationFrame(stepLab);
      }
    });
    tab.addEventListener('pointerenter', () => {
      if (finePointer.matches && inView && !labRaf && (autoDemo || activeIndex === 2 || activeIndex === 3)) {
        labRaf = requestAnimationFrame(stepLab);
      }
    });
  });

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      inView = entries.some((entry) => entry.isIntersecting);
      if (inView && !labRaf && !reduced.matches && (autoDemo || activeIndex === 2 || activeIndex === 3)) {
        labRaf = requestAnimationFrame(stepLab);
      }
    }, { rootMargin: '100px 0px' });
    io.observe(section);
  } else {
    inView = true;
  }

  const measureLayout = () => {
    renderAllSeams();
    resizeDots();
    resizeStrings();
    if (vpStage) vpMaxW = Math.max(240, Math.round(vpStage.clientWidth - 32));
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
