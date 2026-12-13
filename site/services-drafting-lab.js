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

    // 2-Tone unified paths: 12px #26211C warm-bronze bridge + #181512 Smoked Espresso slab + 1px #3A3127 catchlight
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
     0B. Crisp 16px Pixel Cursor Inside Section 02 (Pure Static CSS Micro-Dots)
         (Zero background canvas overhead; cursor stays on top at z-index 10025)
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
      const r = sectionRectCache || section.getBoundingClientRect();
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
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

  /* ==========================================================================
     1. Adaptive Left Scroll Ruler Detection
     ========================================================================== */
  const syncLightChrome = () => {
    sectionRectCache = null;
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
    strings.forEach((s) => drawString(s));
  };

  tabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => setActiveService(idx));
    tab.addEventListener('pointerenter', () => {
      if (finePointer.matches) setActiveService(idx);
    });
  });

  /* ==========================================================================
     4. Dock Switch Top Elastic Strings + GPU-Only Magnetic CTA & 3D Stage Tilt
        Repels away from cursor within 72px (max ±10px), damped spring release
        (stiffness 0.18, damping 0.78), auto-sleeping when settled (vel < 0.05)
     ========================================================================== */
  const dockEl = section.querySelector('.services-dock');
  const dividerEls = [...section.querySelectorAll('[data-elastic-divider]')];
  const strings = dividerEls.map((canvas, idx) => ({
    canvas,
    tab: canvas.closest('[data-service-tab]'),
    idx,
    ctx: canvas.getContext('2d'),
    w: 1,
    h: 24,
    cx: 0.5,
    targetCx: 0.5,
    y: 0,
    targetY: 0,
    vy: 0,
    flash: 0,
  }));

  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let stringRaf = 0;
  const STRING_PROXIMITY = 72;
  const STRING_MAX_DEFLECT = 10;
  const STRING_STIFFNESS = 0.18;
  const STRING_DAMPING = 0.78;

  const drawString = (s) => {
    if (!s.ctx || !s.w) return;
    s.ctx.clearRect(0, 0, s.w, s.h);
    const midY = s.h * 0.5;
    const clampedY = Math.max(-STRING_MAX_DEFLECT, Math.min(STRING_MAX_DEFLECT, s.y));
    const isAct = s.idx === activeIndex;
    s.ctx.beginPath();
    s.ctx.moveTo(0, midY);
    s.ctx.quadraticCurveTo(s.cx * s.w, midY + clampedY * 2, s.w, midY);
    if (s.flash > 0.03) {
      const a = 0.45 + s.flash * 0.55;
      s.ctx.strokeStyle = `rgba(229, 152, 56, ${a.toFixed(3)})`;
      s.ctx.lineWidth = 1.4 + s.flash * 0.9;
    } else if (isAct) {
      s.ctx.strokeStyle = 'rgba(229, 152, 56, 0.88)';
      s.ctx.lineWidth = 1.8;
    } else {
      s.ctx.strokeStyle = '#332C24';
      s.ctx.lineWidth = 1;
    }
    s.ctx.stroke();
  };

  const resizeStrings = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    strings.forEach((s) => {
      s.w = Math.max(1, Math.round(s.canvas.clientWidth || 240));
      s.h = Math.max(24, Math.round(s.canvas.clientHeight || 24));
      s.canvas.width = Math.round(s.w * dpr);
      s.canvas.height = Math.round(s.h * dpr);
      s.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawString(s);
    });
  };

  const wakeStrings = () => {
    if (!stringRaf && inView && !reduced.matches) {
      stringRaf = requestAnimationFrame(stepStrings);
    }
  };

  const stepStrings = () => {
    stringRaf = 0;
    if (!inView || document.hidden) return;
    let active = false;
    for (let i = 0; i < strings.length; i++) {
      const s = strings[i];
      const disp = s.targetY - s.y;
      const dx = s.targetCx - s.cx;
      if (Math.abs(disp) > 0.05 || Math.abs(s.vy) > 0.05 || Math.abs(dx) > 0.005 || s.flash > 0.02) {
        s.cx += dx * 0.22;
        s.vy = (s.vy + disp * STRING_STIFFNESS) * STRING_DAMPING;
        s.y += s.vy;
        const energy = Math.min(1, (Math.abs(s.y) / STRING_MAX_DEFLECT) * 0.9 + Math.abs(s.vy) * 0.12);
        s.flash = Math.max(s.flash * 0.9, energy);
        active = true;
      } else {
        s.y = s.targetY;
        s.vy = 0;
        s.cx = s.targetCx;
        if (Math.abs(s.y) < 0.05) s.flash = 0;
      }
      drawString(s);
    }
    if (active) stringRaf = requestAnimationFrame(stepStrings);
  };

  if (dockEl && !reduced.matches) {
    let tabRects = null;
    let lastClientY = null;

    const releaseAllStrings = () => {
      tabRects = null;
      lastClientY = null;
      let needsWake = false;
      for (let i = 0; i < strings.length; i++) {
        if (strings[i].targetY !== 0) {
          strings[i].targetY = 0;
          needsWake = true;
        }
      }
      if (needsWake) wakeStrings();
    };

    dockEl.addEventListener('pointerenter', () => {
      tabRects = strings.map((s) => (s.tab || s.canvas).getBoundingClientRect());
      lastClientY = null;
    }, { passive: true });

    dockEl.addEventListener('pointermove', (e) => {
      if (!tabRects) tabRects = strings.map((s) => (s.tab || s.canvas).getBoundingClientRect());
      const dy = lastClientY === null ? 0 : e.clientY - lastClientY;
      const prevY = lastClientY === null ? e.clientY : lastClientY;
      lastClientY = e.clientY;
      let needsWake = false;

      for (let i = 0; i < strings.length; i++) {
        const s = strings[i];
        const r = tabRects[i];
        if (!r) continue;
        const inX = e.clientX >= r.left - 12 && e.clientX <= r.right + 12;
        const lineY = r.top;
        const diffY = lineY - e.clientY;
        const absDist = Math.abs(diffY);

        if (inX && absDist < STRING_PROXIMITY) {
          const strength = 1 - absDist / STRING_PROXIMITY;
          s.targetCx = Math.max(0.08, Math.min(0.92, (e.clientX - r.left) / Math.max(1, r.width)));
          s.targetY = (diffY === 0 ? 1 : Math.sign(diffY)) * strength * STRING_MAX_DEFLECT;
          if ((prevY <= lineY && e.clientY >= lineY) || (prevY >= lineY && e.clientY <= lineY)) {
            s.vy += Math.max(-8, Math.min(8, dy * 0.4));
            s.flash = 1;
          }
          needsWake = true;
        } else if (s.targetY !== 0) {
          s.targetY = 0;
          needsWake = true;
        }
      }
      if (needsWake) wakeStrings();
    }, { passive: true });

    dockEl.addEventListener('pointerleave', releaseAllStrings);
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
