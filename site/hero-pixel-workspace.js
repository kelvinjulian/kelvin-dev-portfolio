(() => {
  const hero = document.querySelector('.hero--pixel-workspace');
  if (!hero) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');

  // Vibrant arcade LED spectrum
  const SPECTRUM = [
    { hex: '#E5A93C', r: 229, g: 169, b: 60 },   // Amber
    { hex: '#4ADE80', r: 74, g: 222, b: 128 },   // Emerald
    { hex: '#00E5FF', r: 0, g: 229, b: 255 },    // Cyan
    { hex: '#FF5E5B', r: 255, g: 94, b: 91 },    // Coral
    { hex: '#9D4EDD', r: 157, g: 78, b: 221 },   // Violet
    { hex: '#B8FF3B', r: 184, g: 255, b: 59 },   // Lime
  ];

  let audioCtx = null;
  let lastTickAt = 0;
  const playTick = (pitch = 520, minGap = 45) => {
    const now = performance.now();
    if (now - lastTickAt < minGap) return;
    lastTickAt = now;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(pitch, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(140, audioCtx.currentTime + 0.03);
      gain.gain.setValueAtTime(0.025, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.034);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.036);
    } catch (_) {
      // Optional audio feedback
    }
  };

  /* ==========================================================================
     1. Subtle 24px Chromatic Background Grid (Zero Idle CPU)
     ========================================================================== */
  const gridCanvas = hero.querySelector('[data-pixel-grid]');
  const gridCtx = gridCanvas?.getContext('2d');
  let gridW = 0, gridH = 0, cellSize = 24, dpr = 1;
  const activeCells = new Map();
  const bgShockwaves = [];
  const confetti = [];
  let gridRaf = 0;
  let lastGridFrame = 0;
  let trailHueCursor = 0;

  const drawBaseGrid = () => {
    if (!gridCtx || !gridW || !gridH) return;
    gridCtx.clearRect(0, 0, gridW, gridH);
    gridCtx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
    gridCtx.lineWidth = 1;
    gridCtx.beginPath();
    for (let x = 0; x <= gridW; x += cellSize) {
      gridCtx.moveTo(x + 0.5, 0);
      gridCtx.lineTo(x + 0.5, gridH);
    }
    for (let y = 0; y <= gridH; y += cellSize) {
      gridCtx.moveTo(0, y + 0.5);
      gridCtx.lineTo(gridW, y + 0.5);
    }
    gridCtx.stroke();
  };

  const resizeGrid = () => {
    if (!gridCanvas || !gridCtx) return;
    const rect = hero.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    gridW = Math.max(1, Math.round(rect.width));
    gridH = Math.max(1, Math.round(rect.height));
    cellSize = window.innerWidth < 1024 ? 32 : 24;
    gridCanvas.width = Math.round(gridW * dpr);
    gridCanvas.height = Math.round(gridH * dpr);
    gridCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawBaseGrid();
  };

  const renderGridFrame = (now) => {
    gridRaf = 0;
    const dt = Math.min(48, now - (lastGridFrame || now)) / 1000;
    lastGridFrame = now;

    drawBaseGrid();

    for (const [key, cell] of activeCells) {
      cell.alpha -= dt * 0.44;
      if (cell.alpha <= 0.005) {
        activeCells.delete(key);
        continue;
      }
      gridCtx.fillStyle = `rgba(${cell.r}, ${cell.g}, ${cell.b}, ${cell.alpha.toFixed(3)})`;
      gridCtx.fillRect(cell.col * cellSize + 1, cell.row * cellSize + 1, cellSize - 1, cellSize - 1);
    }

    for (let i = bgShockwaves.length - 1; i >= 0; i--) {
      const sw = bgShockwaves[i];
      const p = (now - sw.start) / 620;
      if (p >= 1) {
        bgShockwaves.splice(i, 1);
        continue;
      }
      const r = Math.round(p * 13);
      const alpha = (1 - p) * 0.26;
      const swatch = SPECTRUM[(sw.seed + r) % SPECTRUM.length];
      gridCtx.fillStyle = `rgba(${swatch.r}, ${swatch.g}, ${swatch.b}, ${alpha.toFixed(3)})`;
      for (let dc = -r; dc <= r; dc++) {
        const rem = r - Math.abs(dc);
        const c = sw.col + dc;
        if (c < 0 || c * cellSize > gridW) continue;
        const r1 = sw.row - rem;
        const r2 = sw.row + rem;
        if (r1 >= 0 && r1 * cellSize <= gridH) {
          gridCtx.fillRect(c * cellSize + 1, r1 * cellSize + 1, cellSize - 1, cellSize - 1);
        }
        if (rem !== 0 && r2 >= 0 && r2 * cellSize <= gridH) {
          gridCtx.fillRect(c * cellSize + 1, r2 * cellSize + 1, cellSize - 1, cellSize - 1);
        }
      }
    }

    for (let i = confetti.length - 1; i >= 0; i--) {
      const c = confetti[i];
      c.vy += 420 * dt;
      c.vx *= 0.985;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.alpha -= dt * 1.15;
      if (c.alpha <= 0.02 || c.y > gridH + 20) {
        confetti.splice(i, 1);
        continue;
      }
      gridCtx.fillStyle = `rgba(${c.r}, ${c.g}, ${c.b}, ${c.alpha.toFixed(3)})`;
      gridCtx.fillRect(Math.round(c.x), Math.round(c.y), c.size, c.size);
    }

    if (activeCells.size > 0 || bgShockwaves.length > 0 || confetti.length > 0) {
      gridRaf = requestAnimationFrame(renderGridFrame);
    }
  };

  const scheduleGrid = () => {
    if (!gridRaf && !reduced.matches) {
      lastGridFrame = performance.now();
      gridRaf = requestAnimationFrame(renderGridFrame);
    }
  };

  const illuminateGridAround = (localX, localY, speed) => {
    if (reduced.matches) return;
    const radius = 110;
    const minCol = Math.max(0, Math.floor((localX - radius) / cellSize));
    const maxCol = Math.min(Math.ceil(gridW / cellSize), Math.ceil((localX + radius) / cellSize));
    const minRow = Math.max(0, Math.floor((localY - radius) / cellSize));
    const maxRow = Math.min(Math.ceil(gridH / cellSize), Math.ceil((localY + radius) / cellSize));

    trailHueCursor = (trailHueCursor + Math.min(0.4, speed * 0.01 + 0.04)) % SPECTRUM.length;
    const baseIdx = Math.floor(trailHueCursor);

    for (let c = minCol; c <= maxCol; c++) {
      for (let r = minRow; r <= maxRow; r++) {
        const cx = (c + 0.5) * cellSize;
        const cy = (r + 0.5) * cellSize;
        const dist = Math.hypot(cx - localX, cy - localY);
        if (dist <= radius) {
          const strength = (1 - dist / radius) * 0.2;
          const key = `${c},${r}`;
          const prev = activeCells.get(key);
          if (!prev || strength > prev.alpha) {
            const s = SPECTRUM[(baseIdx + ((c + r) & 1)) % SPECTRUM.length];
            activeCells.set(key, { col: c, row: r, alpha: strength, r: s.r, g: s.g, b: s.b });
          }
        }
      }
    }
    scheduleGrid();
  };

  const emitBgShockwave = (localX, localY) => {
    if (reduced.matches) return;
    bgShockwaves.push({
      col: Math.floor(localX / cellSize),
      row: Math.floor(localY / cellSize),
      start: performance.now(),
      seed: Math.floor(Math.random() * SPECTRUM.length),
    });
    for (let i = 0; i < 7; i++) {
      const ang = (Math.PI * 2 * i) / 7 + (Math.random() - 0.5) * 0.4;
      const spd = 70 + Math.random() * 100;
      const s = SPECTRUM[i % SPECTRUM.length];
      confetti.push({
        x: localX,
        y: localY,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 90,
        size: 4,
        alpha: 0.9,
        r: s.r,
        g: s.g,
        b: s.b,
      });
    }
    scheduleGrid();
  };

  /* ==========================================================================
     2. Always-On Living Kinetic Pixel Art Canvas (28 x 22 LED Matrix)
     ========================================================================== */
  const kStage = hero.querySelector('[data-kinetic-stage]');
  const kCanvas = hero.querySelector('[data-kinetic-canvas]');
  const kCtx = kCanvas?.getContext('2d');
  const sceneBtns = [...hero.querySelectorAll('.kinetic-scene-btn')];
  const exploreCta = hero.querySelector('[data-explore-work]');

  let kCols = 28, kRows = 22;
  let kW = 0, kH = 0, pxSize = 14, pxGap = 4, kOrigX = 0, kOrigY = 0;
  let pixels = [];
  const SCENE_COUNT = 4;
  const PRESET_KEY_TO_SCENE = { identity: 0, craft: 1, code: 2, pulse: 3 };
  const DEFAULT_SCENE_NAMES = ['IDENTITY', 'CRAFT', 'CODE', 'PULSE'];
  let sceneOrder = [0, 1, 2, 3];
  let activeScene = 0; // 0 = IDENTITY (KJ), 1 = CRAFT, 2 = CODE, 3 = PULSE
  let userSelectedScene = false;
  let kRaf = 0;
  let isHeroVisible = true;
  let kPointer = { x: -999, y: -999, nx: 0.5, ny: 0.5, active: false, vx: 0, vy: 0, lastCol: -99, lastRow: -99, lastWakeAt: 0 };
  const ripplesRef = [];
  let rippleColorCursor = 0;
  let identityActivatedAt = performance.now() * 0.001;

  // Vibrant high-saturation 6-stop spectrum for Mode 01 // IDENTITY & water-drop ripples
  const IDENTITY_PALETTE = [
    { r: 0, g: 229, b: 255 },   // Electric Cyan #00E5FF
    { r: 255, g: 46, b: 151 },  // Magenta #FF2E97
    { r: 229, g: 152, b: 56 },  // Warm Amber #E59838
    { r: 74, g: 222, b: 128 },  // Emerald #4ADE80
    { r: 167, g: 139, b: 250 }, // Violet #A78BFA
    { r: 251, g: 113, b: 133 }, // Coral #FB7185
  ];

  // Balanced 15x16 KJ monogram mask (uniform 4px K chevron, solid 4x4 rounded dot flush over 4px j stem)
  // Dot (cols 11..14) and j stem (cols 11..14) share the exact same centerline (12.5) and 4px width
  const KJ_DESKTOP_MASK = [
    '......KKKK..OO.',
    '.....KKKK..OOOO',
    '....KKKK...OOOO',
    '...KKKK.....OO.',
    '..KKKK.........',
    '.KKKK......JJJJ',
    'KKKK.......JJJJ',
    '.KKKK......JJJJ',
    '..KKKK.....JJJJ',
    '...KKKK....JJJJ',
    '....KKKK...JJJJ',
    '.....KKKK..JJJJ',
    '......KKKK.JJJJ',
    '..........JJJJJ',
    '........JJJJJJ.',
    '.........JJJJ..',
  ];

  // Balanced 12x11 KJ monogram mask for mobile 20x13 grid (solid rounded dot flush over 3px j stem)
  const KJ_MOBILE_MASK = [
    '....KKK..OO.',
    '...KKK..OOOO',
    '..KKK....OO.',
    '.KKK........',
    'KKK......JJJ',
    '.KKK.....JJJ',
    '..KKK....JJJ',
    '...KKK...JJJ',
    '....KKK..JJJ',
    '.......JJJJJ',
    '........JJJ.',
  ];

  const spawnRipple = (col, row, opts = {}) => {
    if (reduced.matches) return;
    if (ripplesRef.length >= 14) ripplesRef.shift();
    rippleColorCursor = (rippleColorCursor + 1) % IDENTITY_PALETTE.length;
    ripplesRef.push({
      col,
      row,
      start: performance.now() * 0.001,
      speed: opts.speed ?? 18,
      maxRadius: opts.maxRadius ?? 28,
      bandWidth: opts.bandWidth ?? 2.2,
      strength: opts.strength ?? 1.0,
      colorIdx: opts.colorIdx ?? rippleColorCursor,
      isAmbient: Boolean(opts.isAmbient),
    });
  };

  const sampleIdentityColor = (phase) => {
    const n = IDENTITY_PALETTE.length;
    const wrapped = ((phase % n) + n) % n;
    const i0 = Math.floor(wrapped);
    const i1 = (i0 + 1) % n;
    const f = wrapped - i0;
    const c0 = IDENTITY_PALETTE[i0];
    const c1 = IDENTITY_PALETTE[i1];
    return {
      r: Math.round(c0.r + (c1.r - c0.r) * f),
      g: Math.round(c0.g + (c1.g - c0.g) * f),
      b: Math.round(c0.b + (c1.b - c0.b) * f),
    };
  };

  // Rain column seeds for Scene 1 (CODE)
  const rainSeeds = Array.from({ length: 32 }, (_, i) => ({
    speed: 3.4 + ((i * 19) % 11) * 0.35,
    offset: (i * 7.3) % 24,
    colorIdx: i % SPECTRUM.length,
  }));

  // Floating sparkle offsets for Scene 0 (CRAFT)
  const craftSparkles = [
    { angle: 0.3, rx: 10.2, ry: 7.4, speed: 0.55, color: SPECTRUM[2] },
    { angle: 1.5, rx: 11.4, ry: 6.2, speed: -0.48, color: SPECTRUM[1] },
    { angle: 2.7, rx: 9.8, ry: 8.1, speed: 0.62, color: SPECTRUM[3] },
    { angle: 3.9, rx: 11.0, ry: 7.0, speed: -0.52, color: SPECTRUM[0] },
    { angle: 5.1, rx: 10.5, ry: 8.4, speed: 0.44, color: SPECTRUM[4] },
    { angle: 0.9, rx: 8.6, ry: 8.8, speed: 0.7, color: SPECTRUM[5] },
  ];

  // Segment distance helper for crisp pixel-art < / > brackets
  const distToSegment = (px, py, x1, y1, x2, y2) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  };

  // Evaluate target RGB + intensity (0..1) for cell (c, r) in the active scene
  const sampleSceneTarget = (sceneIdx, c, r, t) => {
    const nx = (c + 0.5) / kCols;
    const ny = (r + 0.5) / kRows;

    if (sceneIdx === 0) {
      // 01 // IDENTITY: Optically Centered, Proportionally Balanced Colorful "KJ" Monogram
      const mask = kRows < 18 ? KJ_MOBILE_MASK : KJ_DESKTOP_MASK;
      const maskH = mask.length;
      const maskW = mask[0].length;
      // Optical centering: shift 1 col left on desktop to counter the open left '<' wedge vs solid 'j' stem
      const ox = Math.max(1, ((kCols - maskW) >> 1) - (kRows < 18 ? 0 : 1));
      const oy = (kRows - maskH) >> 1;
      const mc = c - ox;
      const mr = r - oy;

      if (mc >= 0 && mc < maskW && mr >= 0 && mr < maskH) {
        const ch = mask[mr][mc];
        if (ch !== '.') {
          // 3x faster prismatic color flow across Cyan, Magenta, Amber, Emerald, Violet, Coral
          const diag = mc * 0.16 + mr * 0.18;
          const partOffset = ch === 'O' ? 1.5 : ch === 'J' ? 0.65 : 0;
          const col = sampleIdentityColor(diag + partOffset - t * 3.15);
          const shimmer = Math.sin(diag * 1.9 - t * 6.4) * 0.5 + 0.5;
          // Lightweight micro-sparkle luminance twinkles across active KJ tiles
          const twinkleWave = Math.sin(t * 9.5 + mc * 12.9898 + mr * 78.233);
          const sparkle = twinkleWave > 0.93 ? (twinkleWave - 0.93) * 14.2 : 0;

          // Cascade drop-in entrance with spring overshoot on load & Mode 01 activation
          let introAlpha = 1;
          let introFlash = 0;
          let cascadeY = 0;
          let cascadeScale = 1;
          if (!reduced.matches && t > 0) {
            const elapsed = Math.max(0, t - identityActivatedAt);
            const cellDelay = mr * 0.032 + mc * 0.012;
            const localT = elapsed - cellDelay;
            if (localT <= 0) {
              introAlpha = 0;
              cascadeY = -16;
              cascadeScale = 0.45;
            } else if (localT < 0.48) {
              const p = localT / 0.48;
              // Crisp spring overshoot curve (peaks ~1.18 before settling at 1.0)
              const spring = 1 - Math.exp(-7.5 * p) * Math.cos(p * Math.PI * 2.15);
              introAlpha = Math.min(1, p * 2.4);
              cascadeY = (1 - spring) * -14;
              cascadeScale = 0.55 + spring * 0.45;
              introFlash = Math.sin(Math.min(1, p * 1.4) * Math.PI) * 0.42;
            }
          }

          const boost = shimmer * 26 + sparkle * 72 + introFlash * 55;
          return {
            r: Math.min(255, Math.round(col.r + boost)),
            g: Math.min(255, Math.round(col.g + boost * 0.88)),
            b: Math.min(255, Math.round(col.b + boost * 0.92)),
            a: Math.min(1, (0.88 + shimmer * 0.12 + sparkle * 0.12) * introAlpha),
            cy: cascadeY,
            cs: cascadeScale,
          };
        }
      }

      // Lively multi-color cascading background drops behind KJ (matching CODE mode energy)
      const seed = rainSeeds[c % rainSeeds.length];
      const head = (t * seed.speed + seed.offset) % (kRows + 8);
      const trail = head - r;
      if (trail >= 0 && trail < 6.5) {
        const s = IDENTITY_PALETTE[seed.colorIdx % IDENTITY_PALETTE.length];
        const fade = (1 - trail / 6.5) * 0.44;
        return { r: s.r, g: s.g, b: s.b, a: fade };
      }

      // Symmetrical corner bracket accents centered on the full LED canvas
      const bLeft = kRows < 18 ? 1 : 2;
      const bRight = kCols - 1 - bLeft;
      const bTop = kRows < 18 ? 0 : 1;
      const bBot = kRows - 1 - bTop;
      const isCornerBracket =
        ((r === bTop || r === bBot) && (c === bLeft || c === bLeft + 1 || c === bRight || c === bRight - 1)) ||
        ((c === bLeft || c === bRight) && (r === bTop + 1 || r === bBot - 1));
      if (isCornerBracket) {
        const col = sampleIdentityColor((c + r) * 0.14 - t * 2.1);
        const pulse = 0.34 + (Math.sin(t * 3.4) * 0.5 + 0.5) * 0.18;
        return { r: col.r, g: col.g, b: col.b, a: pulse };
      }

      return { r: 22, g: 26, b: 24, a: 0 };
    }

    if (sceneIdx === 1) {
      // 02 // CRAFT: 3D-Shaded Isometric Glowing Cube + Orbiting Sparkles + Ambient Wave
      const cx = kCols * 0.5;
      const cy = kRows * 0.5 + Math.sin(t * 1.5) * 0.55;
      const scale = Math.min(kCols / 28, kRows / 22);
      const dx = (c + 0.5 - cx) / scale;
      const dy = (r + 0.5 - cy) / scale;

      const cubeW = 7.4;
      const topSlope = 0.52;
      const sideH = 6.2;

      // Top diamond face: |dx| <= cubeW, y between -(cubeW - |dx|)*topSlope - 3.2 and +(cubeW - |dx|)*topSlope - 3.2
      const topCenterY = -3.1;
      const topHalfY = (cubeW - Math.abs(dx)) * topSlope;
      if (Math.abs(dx) <= cubeW && dy >= topCenterY - topHalfY && dy <= topCenterY + topHalfY) {
        const sheen = Math.sin(dx * 0.45 - dy * 0.45 - t * 2.1) * 0.5 + 0.5;
        const edge = Math.abs(Math.abs(dy - topCenterY) - topHalfY) < 0.75;
        return {
          r: Math.min(255, Math.round(229 + sheen * 24 + (edge ? 16 : 0))),
          g: Math.min(255, Math.round(166 + sheen * 34 + (edge ? 18 : 0))),
          b: Math.min(255, Math.round(52 + sheen * 44)),
          a: 0.96,
        };
      }

      // Left face (Emerald -> Cyan)
      if (dx <= 0 && dx >= -cubeW) {
        const upperY = topCenterY + (cubeW + dx) * topSlope;
        const lowerY = upperY + sideH;
        if (dy > upperY && dy <= lowerY) {
          const v = (dy - upperY) / sideH;
          const u = -dx / cubeW;
          const ridge = dx > -0.95;
          return {
            r: Math.round((ridge ? 150 : 42) + (1 - v) * 32),
            g: Math.round(218 - v * 12 + (ridge ? 25 : 0)),
            b: Math.round(135 + v * 110 + u * 20),
            a: 0.93,
          };
        }
      }

      // Right face (Violet -> Coral)
      if (dx > 0 && dx <= cubeW) {
        const upperY = topCenterY + (cubeW - dx) * topSlope;
        const lowerY = upperY + sideH;
        if (dy > upperY && dy <= lowerY) {
          const v = (dy - upperY) / sideH;
          const u = dx / cubeW;
          return {
            r: Math.round(158 + v * 92 + u * 18),
            g: Math.round(78 + v * 28),
            b: Math.round(224 - v * 115),
            a: 0.92,
          };
        }
      }

      // Orbiting pixel sparkles around the cube
      for (let i = 0; i < craftSparkles.length; i++) {
        const sp = craftSparkles[i];
        const a = sp.angle + t * sp.speed;
        const sx = cx + Math.cos(a) * sp.rx * scale;
        const sy = kRows * 0.5 + Math.sin(a) * sp.ry * scale;
        const d = Math.hypot(c + 0.5 - sx, r + 0.5 - sy);
        if (d < 1.15) {
          const pulse = 0.7 + Math.sin(t * 4 + i) * 0.3;
          return { r: sp.color.r, g: sp.color.g, b: sp.color.b, a: pulse };
        }
      }

      // Soft pulsing ambient diamond wave in outer matrix
      const manhattan = Math.abs(dx) + Math.abs(dy) * 1.15;
      const ring = Math.sin(manhattan * 0.55 - t * 2.2);
      if (ring > 0.72 && manhattan > 8.5 && manhattan < 16.5) {
        const s = SPECTRUM[Math.floor(manhattan * 0.5 + t * 0.6) % SPECTRUM.length];
        return { r: s.r, g: s.g, b: s.b, a: (ring - 0.72) * 0.95 };
      }

      return { r: 22, g: 26, b: 24, a: 0 };
    }

    if (sceneIdx === 2) {
      // 03 // CODE: Bold Glowing < / > Brackets + Cascading Matrix Rain
      const thick = 0.056;
      const dLeft = Math.min(
        distToSegment(nx, ny, 0.16, 0.5, 0.33, 0.25),
        distToSegment(nx, ny, 0.16, 0.5, 0.33, 0.75)
      );
      if (dLeft < thick) {
        const glow = Math.sin(t * 2.6 + ny * 4) * 0.12 + 0.88;
        return { r: 0, g: 229, b: 255, a: glow };
      }

      const dSlash = distToSegment(nx, ny, 0.56, 0.21, 0.44, 0.79);
      if (dSlash < thick * 0.92) {
        const pulse = Math.sin(t * 3.2) * 0.12 + 0.88;
        return { r: 229, g: 169, b: 60, a: pulse };
      }

      const dRight = Math.min(
        distToSegment(nx, ny, 0.84, 0.5, 0.67, 0.25),
        distToSegment(nx, ny, 0.84, 0.5, 0.67, 0.75)
      );
      if (dRight < thick) {
        const glow = Math.sin(t * 2.6 - ny * 4) * 0.12 + 0.88;
        return { r: 74, g: 222, b: 128, a: glow };
      }

      // Subtle cascading multi-color matrix rain behind brackets
      const seed = rainSeeds[c % rainSeeds.length];
      const head = (t * seed.speed + seed.offset) % (kRows + 8);
      const trail = head - r;
      if (trail >= 0 && trail < 6.5) {
        const s = SPECTRUM[seed.colorIdx];
        const fade = (1 - trail / 6.5) * 0.42;
        return { r: s.r, g: s.g, b: s.b, a: fade };
      }

      return { r: 22, g: 26, b: 24, a: 0 };
    }

    // 04 // PULSE: Interactive Colorful Audio Equalizer Bars jumping toward cursor height
    const numBars = kCols >= 24 ? 12 : 9;
    const barBand = kCols / numBars;
    const barIdx = Math.floor(c / barBand);
    const localCol = c - barIdx * barBand;
    // Leave a 1-cell crisp gap between bars
    if (localCol >= barBand - 0.85 && barBand > 1.8) {
      return { r: 22, g: 26, b: 24, a: 0 };
    }

    const barNormX = (barIdx + 0.5) / numBars;
    const wave1 = Math.sin(t * 3.1 + barIdx * 0.65) * 0.5 + 0.5;
    const wave2 = Math.cos(t * 2.0 - barIdx * 1.1) * 0.5 + 0.5;
    let barHeight = 0.22 + wave1 * 0.36 + wave2 * 0.22;

    // Jump toward cursor height when hovering over the stage
    if (kPointer.active) {
      const distX = Math.abs(barNormX - kPointer.nx);
      if (distX < 0.28) {
        const influence = 1 - distX / 0.28;
        const targetH = Math.max(0.18, Math.min(0.95, 1.05 - kPointer.ny));
        barHeight = barHeight * (1 - influence * 0.78) + targetH * (influence * 0.78);
      }
    }

    const fromBottom = (kRows - 1 - r) / Math.max(1, kRows - 1);
    const barRows = barHeight;
    const peakRow = Math.min(0.96, barRows + 0.08);

    // Floating bright peak LED cap
    if (Math.abs(fromBottom - peakRow) < 0.055) {
      return { r: 255, g: 244, b: 214, a: 0.95 };
    }

    if (fromBottom <= barRows) {
      // Smooth rainbow spectrum across bars + warm energy at top
      const swatch = SPECTRUM[barIdx % SPECTRUM.length];
      const topBoost = fromBottom / Math.max(0.1, barRows);
      return {
        r: Math.min(255, Math.round(swatch.r + topBoost * 24)),
        g: Math.min(255, Math.round(swatch.g + topBoost * 20)),
        b: Math.min(255, Math.round(swatch.b + topBoost * 18)),
        a: 0.62 + topBoost * 0.36,
      };
    }

    return { r: 22, g: 26, b: 24, a: 0 };
  };

  const setActiveScene = (idx, emitWaveAt = null) => {
    activeScene = ((idx % SCENE_COUNT) + SCENE_COUNT) % SCENE_COUNT;
    if (activeScene === 0) {
      identityActivatedAt = performance.now() * 0.001;
    }
    sceneBtns.forEach((btn) => {
      const btnScene = Number(btn.dataset.scene || 0);
      const active = btnScene === activeScene;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    const step = pxSize + pxGap || 18;
    const rippleCol = emitWaveAt
      ? Math.max(0, Math.min(kCols - 1, (emitWaveAt.x - kOrigX) / step))
      : kCols * 0.5;
    const rippleRow = emitWaveAt
      ? Math.max(0, Math.min(kRows - 1, (emitWaveAt.y - kOrigY) / step))
      : kRows * 0.5;
    spawnRipple(rippleCol, rippleRow, {
      speed: 18,
      maxRadius: Math.hypot(kCols, kRows) * 0.95,
      bandWidth: 2.35,
      strength: 1.0,
      colorIdx: activeScene % IDENTITY_PALETTE.length,
    });
    if (reduced.matches) {
      drawKineticStaticReduced();
    }
  };

  const buildKineticMatrix = () => {
    if (!kStage || !kCanvas || !kCtx) return;
    const rect = kCanvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    kW = Math.max(1, Math.round(rect.width));
    kH = Math.max(1, Math.round(rect.height));
    kCanvas.width = Math.round(kW * dpr);
    kCanvas.height = Math.round(kH * dpr);
    kCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const mobile = window.innerWidth < 1024;
    kCols = mobile ? 20 : 28;
    kRows = mobile ? 13 : 22;
    pxGap = mobile ? 3 : 4;

    const maxW = (kW - pxGap * (kCols - 1)) / kCols;
    const maxH = (kH - pxGap * (kRows - 1)) / kRows;
    pxSize = Math.max(8, Math.min(16, Math.floor(Math.min(maxW, maxH))));

    const totalW = kCols * pxSize + (kCols - 1) * pxGap;
    const totalH = kRows * pxSize + (kRows - 1) * pxGap;
    kOrigX = Math.floor((kW - totalW) * 0.5);
    kOrigY = Math.floor((kH - totalH) * 0.5);

    const step = pxSize + pxGap;
    const t0 = performance.now() * 0.001;
    pixels = [];
    for (let r = 0; r < kRows; r++) {
      for (let c = 0; c < kCols; c++) {
        const bx = kOrigX + c * step + pxSize * 0.5;
        const by = kOrigY + r * step + pxSize * 0.5;
        // Initialize immediately at Scene 0's colors so frame 0 is NEVER empty!
        const init = sampleSceneTarget(activeScene, c, r, t0);
        pixels.push({
          c,
          r,
          bx,
          by,
          ox: 0,
          oy: 0,
          vx: 0,
          vy: 0,
          cr: init.r,
          cg: init.g,
          cb: init.b,
          ca: init.a,
          chroma: 0,
          chromaIdx: (c + r) % SPECTRUM.length,
        });
      }
    }

    if (reduced.matches) {
      drawKineticStaticReduced();
    } else if (!kRaf) {
      kRaf = requestAnimationFrame(renderKineticFrame);
    }
  };

  const drawLedCell = (ctx, x, y, size, r, g, b, alpha) => {
    const half = size * 0.5;
    const rad = Math.max(2, size * 0.24);
    if (alpha > 0.06) {
      // Soft radial arcade LED bloom halo
      if (alpha > 0.42) {
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${(alpha * 0.16).toFixed(3)})`;
        ctx.beginPath();
        ctx.roundRect(x - half - 2.5, y - half - 2.5, size + 5, size + 5, rad + 2);
        ctx.fill();
      }
      // Illuminated LED body
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${Math.min(1, alpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.roundRect(x - half, y - half, size, size, rad);
      ctx.fill();

      // Subtle inner top glass highlight
      if (alpha > 0.55 && size >= 10) {
        ctx.fillStyle = `rgba(255, 255, 255, ${(alpha * 0.28).toFixed(3)})`;
        ctx.fillRect(x - half + 2, y - half + 1.5, size - 4, 1.5);
      }
    } else {
      // Dark unlit matte LED housing
      ctx.fillStyle = '#131715';
      ctx.beginPath();
      ctx.roundRect(x - half, y - half, size, size, rad);
      ctx.fill();
    }
  };

  const drawKineticStaticReduced = () => {
    if (!kCtx) return;
    kCtx.clearRect(0, 0, kW, kH);
    for (let i = 0; i < pixels.length; i++) {
      const p = pixels[i];
      const tgt = sampleSceneTarget(activeScene, p.c, p.r, 0);
      drawLedCell(kCtx, p.bx, p.by, pxSize, tgt.r, tgt.g, tgt.b, tgt.a);
    }
  };

  const renderKineticFrame = (now) => {
    kRaf = 0;
    if (!kCtx || !kW || !kH) return;
    const t = now * 0.001;
    kCtx.clearRect(0, 0, kW, kH);

    // Expire completed water-drop ripples
    for (let w = ripplesRef.length - 1; w >= 0; w--) {
      const rp = ripplesRef[w];
      if ((t - rp.start) * rp.speed > rp.maxRadius + rp.bandWidth) {
        ripplesRef.splice(w, 1);
      }
    }

    const repelRadius = 96;
    const morphLerp = 0.16;

    for (let i = 0; i < pixels.length; i++) {
      const p = pixels[i];
      const tgt = sampleSceneTarget(activeScene, p.c, p.r, t);

      // Smooth pixel-by-pixel morph between scenes
      p.cr += (tgt.r - p.cr) * morphLerp;
      p.cg += (tgt.g - p.cg) * morphLerp;
      p.cb += (tgt.b - p.cb) * morphLerp;
      p.ca += (tgt.a - p.ca) * morphLerp;

      // Cursor repel & chromatic ripple physics
      if (kPointer.active) {
        const dx = p.bx + p.ox - kPointer.x;
        const dy = p.by + p.oy - kPointer.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.01 && dist < repelRadius) {
          const force = (1 - dist / repelRadius) * 3.4;
          p.vx += (dx / dist) * force;
          p.vy += (dy / dist) * force;
          p.chroma = Math.min(1, p.chroma + (1 - dist / repelRadius) * 0.45);
          p.chromaIdx = (p.c + p.r + Math.floor(t * 5)) % SPECTRUM.length;
        }
      }

      // Water-drop concentric ripple wave evaluation (click shockwaves, wake trail, ambient droplets)
      let rippleScaleBoost = 0;
      let rippleLumaBoost = 0;
      let rippleHueMix = 0;
      let rippleHueR = 0, rippleHueG = 0, rippleHueB = 0;

      for (let w = 0; w < ripplesRef.length; w++) {
        const rp = ripplesRef[w];
        const age = t - rp.start;
        if (age < 0) continue;
        const waveR = age * rp.speed;
        const dx = p.c - rp.col;
        const dy = p.r - rp.row;
        const cellDist = Math.hypot(dx, dy);
        const delta = Math.abs(cellDist - waveR);
        if (delta < rp.bandWidth) {
          const decay = Math.max(0, 1 - waveR / rp.maxRadius);
          const ringProfile = Math.cos((delta / rp.bandWidth) * Math.PI * 0.5);
          const energy = ringProfile * ringProfile * decay * rp.strength;
          if (energy > 0.01) {
            rippleScaleBoost = Math.max(rippleScaleBoost, energy * 0.22);
            rippleLumaBoost = Math.max(rippleLumaBoost, energy * 0.45);
            const col = sampleIdentityColor(rp.colorIdx + cellDist * 0.14 - age * 1.4);
            if (energy > rippleHueMix) {
              rippleHueMix = energy;
              rippleHueR = col.r;
              rippleHueG = col.g;
              rippleHueB = col.b;
            }
            if (cellDist > 0.05) {
              const push = energy * (rp.isAmbient ? 1.05 : 2.1);
              p.vx += (dx / cellDist) * push;
              p.vy += (dy / cellDist) * push;
            }
          }
        }
      }

      // Hooke's law spring return to exact pixel artwork position
      p.vx = (p.vx - p.ox * 0.14) * 0.78;
      p.vy = (p.vy - p.oy * 0.14) * 0.78;
      p.ox += p.vx;
      p.oy += p.vy;
      p.chroma *= 0.92;

      let drawR = p.cr, drawG = p.cg, drawB = p.cb, drawA = p.ca;
      if (p.chroma > 0.05) {
        const s = SPECTRUM[p.chromaIdx];
        const mix = Math.min(1, p.chroma);
        drawR = drawR * (1 - mix) + s.r * mix;
        drawG = drawG * (1 - mix) + s.g * mix;
        drawB = drawB * (1 - mix) + s.b * mix;
        drawA = Math.max(drawA, mix * 0.85);
      }

      // Apply vibrant full-spectrum water-drop hue shift, crest luminance, and background glow
      if (rippleHueMix > 0.02) {
        const isForeground = drawA > 0.48;
        const hueAmt = isForeground ? Math.min(0.62, rippleHueMix * 0.68) : 1;
        drawR = drawR * (1 - hueAmt) + rippleHueR * hueAmt;
        drawG = drawG * (1 - hueAmt) + rippleHueG * hueAmt;
        drawB = drawB * (1 - hueAmt) + rippleHueB * hueAmt;
        // White-hot luminance boost at wave crest
        const whiteBoost = rippleLumaBoost * (isForeground ? 120 : 85);
        drawR = Math.min(255, drawR + whiteBoost);
        drawG = Math.min(255, drawG + whiteBoost);
        drawB = Math.min(255, drawB + whiteBoost);
        drawA = Math.max(drawA, Math.min(0.92, rippleHueMix * 0.85));
      }

      const cascadeY = tgt.cy || 0;
      const cascadeScale = tgt.cs || 1;
      const cellDrawSize = pxSize * cascadeScale * (1 + rippleScaleBoost);

      drawLedCell(
        kCtx,
        p.bx + p.ox,
        p.by + p.oy + cascadeY,
        cellDrawSize,
        Math.round(drawR),
        Math.round(drawG),
        Math.round(drawB),
        drawA
      );
    }

    if (isHeroVisible && !reduced.matches && !document.hidden) {
      kRaf = requestAnimationFrame(renderKineticFrame);
    }
  };

  // Stage pointer interaction: repel/ripple on move, shockwave + morph to next scene on click
  if (kStage && kCanvas) {
    const updatePointer = (clientX, clientY) => {
      const r = kCanvas.getBoundingClientRect();
      const nx = (clientX - r.left) / Math.max(1, r.width);
      const ny = (clientY - r.top) / Math.max(1, r.height);
      kPointer.x = clientX - r.left;
      kPointer.y = clientY - r.top;
      kPointer.nx = Math.max(0, Math.min(1, nx));
      kPointer.ny = Math.max(0, Math.min(1, ny));
      kPointer.active = true;
    };

    kStage.addEventListener('pointermove', (e) => {
      updatePointer(e.clientX, e.clientY);
      const step = pxSize + pxGap || 18;
      const col = (kPointer.x - kOrigX) / step;
      const row = (kPointer.y - kOrigY) / step;
      const nowMs = performance.now();
      const moved = Math.hypot(col - kPointer.lastCol, row - kPointer.lastRow);
      if (moved >= 1.6 && nowMs - kPointer.lastWakeAt >= 95) {
        kPointer.lastCol = col;
        kPointer.lastRow = row;
        kPointer.lastWakeAt = nowMs;
        spawnRipple(col, row, {
          speed: 13,
          maxRadius: 6.5,
          bandWidth: 1.65,
          strength: 0.45,
          isAmbient: true,
        });
      }
    }, { passive: true });

    kStage.addEventListener('pointerleave', () => {
      kPointer.active = false;
    });

    kStage.addEventListener('click', (e) => {
      const r = kCanvas.getBoundingClientRect();
      userSelectedScene = true;
      const pos = Math.max(0, sceneOrder.indexOf(activeScene));
      const nextScene = sceneOrder[(pos + 1) % SCENE_COUNT];
      playTick(580 + nextScene * 70, 20);
      setActiveScene(nextScene, { x: e.clientX - r.left, y: e.clientY - r.top });
    });
  }

  sceneBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      userSelectedScene = true;
      const idx = Number(btn.dataset.scene || 0);
      playTick(500 + idx * 80, 20);
      setActiveScene(idx);
    });
  });

  const applyDefaultPresetConfig = (presetKey, modeLabels = null) => {
    const normalized = String(presetKey || 'identity').trim().toLowerCase();
    const defaultIdx = Object.prototype.hasOwnProperty.call(PRESET_KEY_TO_SCENE, normalized)
      ? PRESET_KEY_TO_SCENE[normalized]
      : 0;
    sceneOrder = [defaultIdx, ...[0, 1, 2, 3].filter((id) => id !== defaultIdx)];

    const customNames = Array.isArray(modeLabels)
      ? modeLabels.map((lbl, i) => {
          const parts = String(lbl || '').split('//');
          return (parts.length > 1 ? parts.slice(1).join('//') : parts[0]).trim() || DEFAULT_SCENE_NAMES[i];
        })
      : DEFAULT_SCENE_NAMES;

    sceneBtns.forEach((btn, slotIdx) => {
      const sceneId = sceneOrder[slotIdx] ?? slotIdx;
      btn.dataset.scene = String(sceneId);
      const labelSpan = btn.querySelector('span:last-child');
      const name = customNames[sceneId] || DEFAULT_SCENE_NAMES[sceneId];
      if (labelSpan) labelSpan.textContent = `0${slotIdx + 1} // ${name}`;
    });

    if (!userSelectedScene) {
      activeScene = defaultIdx;
      if (activeScene === 0) identityActivatedAt = performance.now() * 0.001;
      sceneBtns.forEach((btn) => {
        const active = Number(btn.dataset.scene || 0) === activeScene;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', String(active));
      });
      if (pixels.length) {
        const t0 = performance.now() * 0.001;
        for (let i = 0; i < pixels.length; i++) {
          const p = pixels[i];
          const init = sampleSceneTarget(activeScene, p.c, p.r, t0);
          p.cr = init.r; p.cg = init.g; p.cb = init.b; p.ca = init.a;
        }
        if (reduced.matches) drawKineticStaticReduced();
      }
    }
  };

  applyDefaultPresetConfig(window.__HERO_DEFAULT_PRESET || 'identity', window.__HERO_MODE_LABELS || null);
  document.addEventListener('portfolio:hero-preset-config', (e) => {
    applyDefaultPresetConfig(e.detail?.preset, e.detail?.labels);
  });

  exploreCta?.addEventListener('click', (e) => {
    const target = document.querySelector('#work');
    if (target) {
      e.preventDefault();
      playTick(540, 20);
      target.scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth', block: 'start' });
    }
  });

  // Subtle magnetic pull on EXPLORE WORK CTA
  if (exploreCta && finePointer.matches && !reduced.matches) {
    exploreCta.addEventListener('pointermove', (e) => {
      const r = exploreCta.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width * 0.5)) * 0.2;
      const dy = (e.clientY - (r.top + r.height * 0.5)) * 0.26;
      exploreCta.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    }, { passive: true });
    exploreCta.addEventListener('pointerleave', () => {
      exploreCta.style.transform = '';
    });
  }

  /* ==========================================================================
     3. Chromatic Pixel Scatter Typography ("use.")
     ========================================================================== */
  const heroTitle = hero.querySelector('#hero-title');
  let wordCanvas = null, wordCtx = null;
  let wordParticles = [];
  let wordRaf = 0;
  const padX = 56, padY = 48;

  const buildPixelWord = () => {
    if (reduced.matches || !heroTitle) return;
    const host = heroTitle.querySelector('.orb-heading-solid .pixel-word-host') || heroTitle.querySelector('.pixel-word-host');
    if (!host) return;
    const fallback = host.querySelector('.pixel-word-fallback');
    if (!fallback) return;

    const hostRect = host.getBoundingClientRect();
    const titleRect = heroTitle.getBoundingClientRect();
    if (hostRect.width < 10 || hostRect.height < 10) return;

    const cs = getComputedStyle(fallback);
    const fontSize = parseFloat(cs.fontSize) || 72;
    const fontFamily = cs.fontFamily || 'Georgia, serif';

    const w = Math.ceil(hostRect.width) + padX * 2;
    const h = Math.ceil(hostRect.height) + padY * 2 + 16;

    if (!wordCanvas) {
      wordCanvas = document.createElement('canvas');
      wordCanvas.className = 'pixel-word-canvas';
      wordCanvas.setAttribute('aria-hidden', 'true');
      heroTitle.style.position = 'relative';
      heroTitle.appendChild(wordCanvas);
      wordCtx = wordCanvas.getContext('2d');
    }

    const offsetLeft = hostRect.left - titleRect.left - padX;
    const offsetTop = hostRect.top - titleRect.top - padY;
    wordCanvas.style.left = `${offsetLeft.toFixed(1)}px`;
    wordCanvas.style.top = `${offsetTop.toFixed(1)}px`;
    wordCanvas.style.width = `${w}px`;
    wordCanvas.style.height = `${h}px`;
    wordCanvas.width = Math.round(w * dpr);
    wordCanvas.height = Math.round(h * dpr);
    wordCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const octx = off.getContext('2d');
    octx.clearRect(0, 0, w, h);
    octx.fillStyle = '#E5A93C';
    octx.font = `italic 600 ${fontSize}px ${fontFamily}`;
    octx.textBaseline = 'top';
    octx.fillText('use.', padX, padY);

    const uy = padY + hostRect.height * 0.94;
    octx.strokeStyle = '#E5A93C';
    octx.lineWidth = Math.max(3, fontSize * 0.055);
    octx.lineCap = 'round';
    octx.beginPath();
    octx.moveTo(padX + 2, uy + 4);
    octx.quadraticCurveTo(padX + hostRect.width * 0.48, uy - 3, padX + hostRect.width - 6, uy + 3);
    octx.stroke();

    const img = octx.getImageData(0, 0, w, h).data;
    const step = 3;
    wordParticles = [];
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        const a = img[(y * w + x) * 4 + 3];
        if (a > 90) {
          wordParticles.push({
            ox: x,
            oy: y,
            x,
            y,
            vx: 0,
            vy: 0,
            rot: 0,
            vrot: 0,
            colorHex: SPECTRUM[((x + y) >> 2) % SPECTRUM.length].hex,
          });
        }
      }
    }

    hero.classList.add('has-pixel-word');
    drawPixelWordStatic();
  };

  const drawPixelWordStatic = () => {
    if (!wordCtx || !wordCanvas) return;
    const w = wordCanvas.width / dpr;
    const h = wordCanvas.height / dpr;
    wordCtx.clearRect(0, 0, w, h);
    wordCtx.fillStyle = '#E5A93C';
    for (let i = 0; i < wordParticles.length; i++) {
      const p = wordParticles[i];
      wordCtx.fillRect(p.ox, p.oy, 2.75, 2.75);
    }
  };

  const stepPixelWord = () => {
    wordRaf = 0;
    if (!wordCtx || !wordCanvas) return;
    const w = wordCanvas.width / dpr;
    const h = wordCanvas.height / dpr;
    wordCtx.clearRect(0, 0, w, h);

    let moving = false;
    const stiffness = 0.08;
    const damping = 0.82;

    for (let i = 0; i < wordParticles.length; i++) {
      const p = wordParticles[i];
      const dx = p.ox - p.x;
      const dy = p.oy - p.y;
      p.vx = (p.vx + dx * stiffness) * damping;
      p.vy = (p.vy + dy * stiffness) * damping;
      p.vrot = (p.vrot - p.rot * stiffness) * damping;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vrot;

      const disp = Math.hypot(dx, dy);
      if (disp > 0.15 || Math.abs(p.vx) > 0.08 || Math.abs(p.vy) > 0.08) {
        moving = true;
      } else {
        p.x = p.ox;
        p.y = p.oy;
        p.rot = 0;
      }

      const fill = disp > 2.2 ? p.colorHex : '#E5A93C';
      if (Math.abs(p.rot) > 0.02) {
        wordCtx.save();
        wordCtx.translate(p.x + 1.5, p.y + 1.5);
        wordCtx.rotate(p.rot);
        wordCtx.fillStyle = fill;
        wordCtx.fillRect(-1.4, -1.4, 2.8, 2.8);
        wordCtx.restore();
      } else {
        wordCtx.fillStyle = fill;
        wordCtx.fillRect(p.x, p.y, 2.75, 2.75);
      }
    }

    if (moving) {
      wordRaf = requestAnimationFrame(stepPixelWord);
    }
  };

  const disturbPixelWord = (clientX, clientY, speed) => {
    if (reduced.matches || !wordCanvas || !wordParticles.length) return;
    const r = wordCanvas.getBoundingClientRect();
    const mx = clientX - r.left;
    const my = clientY - r.top;
    if (mx < -80 || my < -80 || mx > r.width + 80 || my > r.height + 80) return;

    const radius = 80;
    const boost = Math.min(18, Math.max(4.5, speed * 0.45));
    let hit = false;
    for (let i = 0; i < wordParticles.length; i++) {
      const p = wordParticles[i];
      const dx = p.x - mx;
      const dy = p.y - my;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.01 && dist < radius) {
        const force = (1 - dist / radius) * boost;
        p.vx += (dx / dist) * force;
        p.vy += (dy / dist) * force;
        p.vrot += ((dx - dy) / radius) * 0.18;
        hit = true;
      }
    }
    if (hit && !wordRaf) {
      wordRaf = requestAnimationFrame(stepPixelWord);
    }
  };

  /* ==========================================================================
     4. Context-Aware Pixel Cursor (Desktop >= 1024px inside Hero)
     ========================================================================== */
  const pxCursor = hero.querySelector('[data-pixel-cursor]');
  const pxTag = hero.querySelector('[data-pixel-cursor-tag]');
  let lastMouseX = 0, lastMouseY = 0;

  const updateHeroCursor = (clientX, clientY, targetEl) => {
    if (!pxCursor || !finePointer.matches || window.innerWidth < 1024 || reduced.matches) {
      document.body.classList.remove('is-hero-pixel-cursor');
      pxCursor?.classList.remove('is-visible');
      return;
    }

    const el = targetEl instanceof Element ? targetEl : null;
    const overHeader = Boolean(el?.closest('#site-nav, #full-menu'));
    const hr = hero.getBoundingClientRect();
    const inHero = !overHeader && clientX >= hr.left && clientX <= hr.right && clientY >= hr.top && clientY <= hr.bottom;
    document.body.classList.toggle('is-hero-pixel-cursor', inHero);
    pxCursor.classList.toggle('is-visible', inHero);
    if (!inHero) return;

    let drawX = clientX;
    let drawY = clientY;
    let mode = 'arrow';
    let tagText = `${String(Math.max(0, Math.round(clientX - hr.left))).padStart(3, '0')},${String(Math.max(0, Math.round(clientY - hr.top))).padStart(3, '0')}`;

    const isWordHover = wordCanvas && (() => {
      const wr = wordCanvas.getBoundingClientRect();
      return clientX >= wr.left + padX - 12 && clientX <= wr.right - padX + 12 && clientY >= wr.top + padY - 8 && clientY <= wr.bottom - padY + 8;
    })();

    const actionTarget = el?.closest('a[href], .kinetic-scene-btn, .kinetic-explore-cta');
    const overStage = el?.closest('[data-kinetic-stage]');

    if (isWordHover) {
      mode = 'cross';
      tagText = 'SCATTER';
    } else if (actionTarget) {
      mode = 'click';
      tagText = actionTarget.matches('.kinetic-explore-cta') ? 'EXPLORE' : 'MORPH';
      const lr = actionTarget.getBoundingClientRect();
      const lcx = lr.left + lr.width * 0.5;
      const lcy = lr.top + lr.height * 0.5;
      if (Math.hypot(clientX - lcx, clientY - lcy) < Math.max(24, lr.width * 0.55)) {
        drawX += (lcx - clientX) * 0.2;
        drawY += (lcy - clientY) * 0.2;
      }
    } else if (overStage) {
      mode = 'brush';
      tagText = 'RIPPLE // CLICK';
    }

    pxCursor.dataset.mode = mode;
    if (pxTag) pxTag.textContent = tagText;
    pxCursor.style.transform = `translate3d(${drawX.toFixed(1)}px, ${drawY.toFixed(1)}px, 0)`;
  };

  /* ==========================================================================
     Global Window Pointer & Click Listeners
     ========================================================================== */
  window.addEventListener('pointermove', (e) => {
    if (!isHeroVisible || e.pointerType !== 'mouse') return;
    const speed = Math.hypot(e.clientX - lastMouseX, e.clientY - lastMouseY);
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;

    const hr = hero.getBoundingClientRect();
    const inHero = e.clientX >= hr.left && e.clientX <= hr.right && e.clientY >= hr.top && e.clientY <= hr.bottom;

    updateHeroCursor(e.clientX, e.clientY, e.target);
    if (!inHero) return;

    const lx = e.clientX - hr.left;
    const ly = e.clientY - hr.top;
    illuminateGridAround(lx, ly, speed);
    disturbPixelWord(e.clientX, e.clientY, speed);
  }, { passive: true });

  hero.addEventListener('click', (e) => {
    const el = e.target instanceof Element ? e.target : null;
    if (el?.closest('a, button, [data-kinetic-stage]')) return;
    const hr = hero.getBoundingClientRect();
    emitBgShockwave(e.clientX - hr.left, e.clientY - hr.top);
  });

  document.addEventListener('mouseleave', () => {
    document.body.classList.remove('is-hero-pixel-cursor');
    pxCursor?.classList.remove('is-visible');
  });

  /* ==========================================================================
     Initialization & Resize
     ========================================================================== */
  const initAll = () => {
    resizeGrid();
    buildKineticMatrix();
    buildPixelWord();
  };

  initAll();
  document.fonts?.ready?.then(() => {
    buildPixelWord();
  });

  // Pause Hero rAF loops completely when scrolled off-screen or tab is hidden
  const syncHeroLoopState = () => {
    if (isHeroVisible && !reduced.matches && !document.hidden) {
      if (!kRaf && pixels.length) kRaf = requestAnimationFrame(renderKineticFrame);
    } else {
      if (kRaf) { cancelAnimationFrame(kRaf); kRaf = 0; }
      if (gridRaf) { cancelAnimationFrame(gridRaf); gridRaf = 0; }
      if (wordRaf) { cancelAnimationFrame(wordRaf); wordRaf = 0; }
      if (!isHeroVisible) {
        document.body.classList.remove('is-hero-pixel-cursor');
        pxCursor?.classList.remove('is-visible');
      }
    }
  };

  if ('IntersectionObserver' in window) {
    const heroVisObserver = new IntersectionObserver((entries) => {
      isHeroVisible = entries.some((entry) => entry.isIntersecting);
      syncHeroLoopState();
    }, { rootMargin: '80px 0px' });
    heroVisObserver.observe(hero);
  }
  document.addEventListener('visibilitychange', syncHeroLoopState);

  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      resizeGrid();
      buildKineticMatrix();
      buildPixelWord();
    }, 120);
  }, { passive: true });
})();
