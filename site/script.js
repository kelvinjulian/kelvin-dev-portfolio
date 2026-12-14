(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!reduceMotion)document.body.classList.add('motion-ready');
  const progress = document.querySelector('.scroll-progress span');
  const cursor = document.querySelector('.cursor-dot');
  const heroStage = document.querySelector('.hero-stage');
  const heroSection = document.querySelector('.hero');
  const menuButton = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.main-nav');
  const header = document.querySelector('.site-header');
  const finePointer = window.matchMedia('(pointer:fine)').matches;
  const cellBoundaries = [...document.querySelectorAll('[data-boundary]')];
  const footerEcho=document.querySelector('[data-footer-echo]');
  const pageWipe=document.querySelector('[data-page-wipe]');
  if(pageWipe){for(let index=0;index<160;index++){const cell=document.createElement('i');cell.setAttribute('aria-hidden','true');cell.style.setProperty('--wipe-delay',`${((index%16)+Math.floor(index/16))%20*8}ms`);pageWipe.append(cell)}}
  const surfaceColors = { paper: '#F9F7F4', green: '#1F4D3A', ink: '#0F1412' };
  const boundaryRgb = hex => [parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16)];
  const boundaryCells = new Map();
  cellBoundaries.forEach(boundary => {
    const from = surfaceColors[boundary.dataset.from], to = surfaceColors[boundary.dataset.to];
    boundary.style.setProperty('--from-color',from); boundary.style.setProperty('--to-color',to);
    const cells = [];
    for(let index=0; index<96; index++){
      const cell=document.createElement('i'); cell.className='cell-boundary-tile'; cell.setAttribute('aria-hidden','true');
      cell.style.setProperty('--cell-order',String((index%32)*.011+(Math.floor(index/32))*.018));
      boundary.append(cell); cells.push(cell);
    }
    boundary.classList.add('is-ready');
    if(innerWidth<=760 || reduceMotion) boundary.classList.add('is-wipe');
    boundaryCells.set(boundary,{cells,from:boundaryRgb(from),to:boundaryRgb(to)});
  });
  const updateCellBoundaries = () => {
    if (reduceMotion) { cellBoundaries.forEach(boundary=>boundary.style.setProperty('--wipe-progress','100%')); return; }
    const mobile=innerWidth<=760, headerY=(header?.getBoundingClientRect().height||0)+40;
    cellBoundaries.forEach(boundary=>{
      const rect=boundary.getBoundingClientRect();
      if(rect.bottom < -100 || rect.top > innerHeight+100) return;
      const phase=Math.max(0,Math.min(1,(headerY+45-rect.top)/90));
      if(mobile){boundary.style.setProperty('--wipe-progress',`${phase*100}%`);return;}
      const entry=boundaryCells.get(boundary);
      entry.cells.forEach((cell,index)=>{
        const local=Math.max(0,Math.min(1,(phase-Number(cell.style.getPropertyValue('--cell-order')))/(1-Number(cell.style.getPropertyValue('--cell-order')))));
        cell.style.backgroundColor=`rgb(${entry.from.map((v,i)=>Math.round(v+(entry.to[i]-v)*local)).join(' ')})`;
        cell.style.transform=`perspective(90px) rotateX(${local*180}deg)`;
        cell.style.opacity=String(.25+Math.sin(local*Math.PI)*.75);
      });
    });
  };

  // Scroll progress + gentle hero parallax.
  let ticking = false;
  const scrollFrameTasks = new Set();
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.width = `${max > 0 ? (window.scrollY / max) * 100 : 0}%`;
      updateCellBoundaries();
      if(!reduceMotion&&footerEcho){const rect=footerEcho.getBoundingClientRect();footerEcho.style.setProperty('--footer-echo-y',`${Math.max(-36,Math.min(36,(innerHeight*.75-rect.top)*.035)).toFixed(2)}px`)}
      if (!reduceMotion && heroStage) {
        const rect = heroStage.getBoundingClientRect();
        const offset = Math.max(-45, Math.min(45, (window.innerHeight * .55 - rect.top) * .045));
        heroStage.style.setProperty('--stage-scroll', `${offset}px`);
        document.querySelector('.hero-backdrop')?.style.setProperty('--backdrop-scroll', `${offset * .35}px`);
      }
      scrollFrameTasks.forEach(task => task());
      window.dispatchEvent(new Event('portfolio:scroll-frame'));
      ticking = false;
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Lightweight frame-rate-independent wheel smooth scroll (preserves native scrollY, circuit animations & IntersectionObservers).
  if (finePointer && !reduceMotion) {
    let smoothCurrent = window.scrollY;
    let smoothTarget = window.scrollY;
    let smoothRaf = 0;
    let smoothLastTime = 0;
    let isProgrammaticScroll = false;

    const getMaxScroll = () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

    const stopSmoothScroll = () => {
      if (smoothRaf) {
        cancelAnimationFrame(smoothRaf);
        smoothRaf = 0;
      }
      smoothCurrent = smoothTarget = window.scrollY;
    };

    const hasScrollableAncestor = (node, deltaY) => {
      let el = node instanceof Element ? node : null;
      while (el && el !== document.body && el !== document.documentElement) {
        const style = window.getComputedStyle(el);
        const overflowY = style.overflowY;
        if ((overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') && el.scrollHeight > el.clientHeight + 1) {
          const atTop = el.scrollTop <= 0;
          const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
          if ((deltaY < 0 && !atTop) || (deltaY > 0 && !atBottom)) return true;
        }
        el = el.parentElement;
      }
      return false;
    };

    const stepSmoothScroll = (now) => {
      smoothRaf = 0;
      const dtSec = Math.min(0.05, Math.max(0.004, (now - (smoothLastTime || now)) / 1000));
      smoothLastTime = now;

      const maxScroll = getMaxScroll();
      smoothTarget = Math.max(0, Math.min(maxScroll, smoothTarget));

      const alpha = 1 - Math.exp(-11 * dtSec);
      smoothCurrent += (smoothTarget - smoothCurrent) * alpha;

      if (Math.abs(smoothTarget - smoothCurrent) < 0.45) {
        smoothCurrent = smoothTarget;
      }

      isProgrammaticScroll = true;
      window.scrollTo({ top: smoothCurrent, left: window.scrollX, behavior: 'instant' });
      isProgrammaticScroll = false;

      if (Math.abs(smoothTarget - smoothCurrent) >= 0.45) {
        smoothRaf = requestAnimationFrame(stepSmoothScroll);
      }
    };

    window.addEventListener('wheel', (event) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey) return;
      if (document.body.classList.contains('is-case-open') || document.body.classList.contains('menu-open')) return;
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;

      let deltaY = event.deltaY;
      if (event.deltaMode === 1) deltaY *= 24;
      else if (event.deltaMode === 2) deltaY *= window.innerHeight;
      if (!deltaY) return;

      if (hasScrollableAncestor(event.target, deltaY)) return;

      event.preventDefault();
      if (!smoothRaf) {
        smoothCurrent = window.scrollY;
        smoothTarget = window.scrollY;
        smoothLastTime = performance.now();
      }
      smoothTarget = Math.max(0, Math.min(getMaxScroll(), smoothTarget + deltaY));
      if (!smoothRaf) smoothRaf = requestAnimationFrame(stepSmoothScroll);
    }, { passive: false });

    window.addEventListener('scroll', () => {
      if (!isProgrammaticScroll) {
        if (!smoothRaf || Math.abs(window.scrollY - smoothCurrent) > 2) {
          stopSmoothScroll();
        }
      }
    }, { passive: true });

    window.addEventListener('pointerdown', stopSmoothScroll, { passive: true });
    window.addEventListener('touchstart', stopSmoothScroll, { passive: true });
    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) {
        stopSmoothScroll();
      }
    }, { passive: true });
    window.addEventListener('resize', () => {
      smoothTarget = Math.max(0, Math.min(getMaxScroll(), smoothTarget));
    }, { passive: true });
  }
  document.addEventListener('visibilitychange',()=>document.body.classList.toggle('is-hidden',document.hidden));
  if(heroSection){
    const heroMotionObserver=new IntersectionObserver(entries=>entries.forEach(entry=>heroSection.classList.toggle('is-on',entry.isIntersecting&&!document.hidden)),{rootMargin:'80px'});
    heroMotionObserver.observe(heroSection);
  }

  // Reveal elements as they enter the viewport, with a subtle stagger for grids.
  let revealObserver = null;
  if ('IntersectionObserver' in window && !reduceMotion) {
    revealObserver = new IntersectionObserver((entries, obs) => {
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
  }
  const observePortfolioContent = (root = document) => {
    const revealItems = root.querySelectorAll('.reveal, .reveal-project, .site-footer');
    if (revealObserver) revealItems.forEach(el => revealObserver.observe(el));
    else revealItems.forEach(el => el.classList.add('is-visible'));
  };
  window.observePortfolioContent = observePortfolioContent;
  observePortfolioContent();

  // Theme-aware sticky navigation and active section underline.
  const themed = [...document.querySelectorAll('[data-theme]')];
  const navLinks = [...(nav?.querySelectorAll('a') || [])];
  const applySectionTheme = () => {
    if (!header) return;
    const bounds = header.getBoundingClientRect();
    const y = bounds.top + bounds.height / 2;
    const section = themed.find(item => { const rect=item.getBoundingClientRect(); return rect.top <= y && rect.bottom > y; });
    header.classList.toggle('is-dark', section?.dataset.theme === 'dark');
    const activeId = section?.id;
    navLinks.forEach(link => {
      const active=Boolean(activeId && link.getAttribute('href')===`#${activeId}`);
      link.classList.toggle('is-active',active);
      if(active)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');
    });
  };
  scrollFrameTasks.add(applySectionTheme);
  applySectionTheme();
  addEventListener('resize', applySectionTheme, { passive: true });
  const rail = document.querySelector('.section-rail');
  const railSections = ['.hero', '#services', '#work', '.approach', '#about', '#contact'].map(selector => document.querySelector(selector));
  const updateRail = () => {
    if (!rail) return;
    const y = innerHeight * .5;
    let index = 0;
    railSections.forEach((section, i) => { if (section && section.getBoundingClientRect().top <= y) index = i; });
    rail.querySelector('[data-rail-current]').textContent = String(index + 1).padStart(2, '0');
    rail.querySelectorAll('.rail-dots i').forEach((dot, i) => dot.classList.toggle('is-active', i === index));
    const marquee = document.querySelector('.marquee-band')?.getBoundingClientRect();
    const railBounds = rail.getBoundingClientRect();
    rail.classList.toggle('is-crossing-marquee', Boolean(marquee && railBounds.bottom > marquee.top && railBounds.top < marquee.bottom));
    rail.classList.toggle('is-dark', Boolean(marquee && railBounds.top >= marquee.bottom));
  };
  scrollFrameTasks.add(updateRail);
  updateRail();
  addEventListener('resize', updateRail, { passive: true });
  const darkStart = document.querySelector('#about');
  const updateDarkSurface = () => {
    if (darkStart) document.body.style.setProperty('--dark-surface-top', `${darkStart.getBoundingClientRect().top + scrollY}px`);
  };
  if (darkStart) {
    new ResizeObserver(updateDarkSurface).observe(document.body);
    addEventListener('resize', updateDarkSurface, { passive: true });
    document.fonts?.ready.then(updateDarkSurface);
    updateDarkSurface();
  }

  // Illustrative, deterministic contribution pattern. Replace this source with site/data/contributions.json when real activity data is available.
  const heatGrid = document.querySelector('[data-contribution-grid]');
  const heatContext = heatGrid?.getContext('2d');
  const heatMonths = document.querySelector('[data-contribution-months]');
  const heatTooltip = document.querySelector('[data-contribution-tooltip]');
  const heatWrap = document.querySelector('.contribution-wrap');
  const heatLevels = count => count === 0 ? 0 : count < 3 ? 1 : count < 6 ? 2 : count < 10 ? 3 : 4;
  const dateKey = date => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
  const prettyDate = date => new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(date);
  const illustrativeCount = (date, week) => {
    const day = Math.floor(date.getTime() / 86400000);
    let seed = Math.imul(day ^ 0x9e3779b9, 0x85ebca6b) >>> 0;
    seed ^= seed >>> 13;
    const random = (seed >>> 0) / 4294967295;
    const weeklyRhythm = (Math.sin(week * .61) + 1) * .09;
    const activity = random + weeklyRhythm;
    if (activity < .56) return 0;
    if (activity < .72) return 1 + Math.floor(random * 2);
    if (activity < .86) return 3 + Math.floor(random * 3);
    if (activity < 1.03) return 6 + Math.floor(random * 4);
    return 11 + Math.floor(random * 7);
  };
  let heatWeekCount = 0;
  let heatCells = [];
  let heatSourceCounts = null;
  let heatInitialized = false;
  let heatPointer = null;
  let heatCellSize = 0, heatStepX = 0, heatStepY = 0, heatOffsetX = 0;
  const heatPalette = ['#161D19', '#17402F', '#1F6A47', '#2F9A68', '#5FD49A'];
  const paintHeatmap = () => {
    if (!heatContext || !heatGrid || !heatCells.length) return;
    const width = heatGrid.clientWidth, height = heatGrid.clientHeight;
    if (!width || !height) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (heatGrid.width !== Math.round(width * dpr) || heatGrid.height !== Math.round(height * dpr)) {
      heatGrid.width = Math.round(width * dpr); heatGrid.height = Math.round(height * dpr);
    }
    heatContext.setTransform(dpr, 0, 0, dpr, 0, 0);
    heatContext.clearRect(0, 0, width, height);
    const columns = heatWeekCount;
    const gap = 4;
    heatCellSize = Math.min(16, Math.max(1, (width - gap * (columns - 1)) / columns));
    heatStepX = heatStepY = heatCellSize + gap;
    heatOffsetX = 0;
    for (const cell of heatCells) {
      const x = cell.week * heatStepX + heatOffsetX, y = cell.day * heatStepY;
      let glow = 0;
      if (heatPointer) {
        const distance = Math.hypot(x + heatCellSize / 2 - heatPointer.x, y + heatCellSize / 2 - heatPointer.y);
        glow = Math.max(0, 1 - distance / 34) * .48;
      }
      heatContext.globalAlpha = 1;
      heatContext.fillStyle = heatPalette[cell.level];
      heatContext.beginPath(); heatContext.roundRect(x, y, heatCellSize, heatCellSize, Math.min(3, heatCellSize * .22)); heatContext.fill();
      if (glow) { heatContext.fillStyle = `rgba(95,212,154,${glow})`; heatContext.fill(); }
    }
  };
  const showHeatTooltip = (cell, x, y) => {
    if (!heatTooltip || !heatWrap || !cell) return;
    const date = new Date(`${cell.dataset.date}T12:00:00`);
    heatTooltip.textContent = `${cell.dataset.count} contributions on ${prettyDate(date)}`;
    const bounds = heatWrap.getBoundingClientRect();
    const cellBounds = cell.rect;
    const left = Math.min(Math.max(0, (x ?? cellBounds.left) - bounds.left + 12), Math.max(0, bounds.width - 220));
    const top = Math.max(0, (y ?? cellBounds.top) - bounds.top - 34);
    heatTooltip.style.left = `${left}px`;
    heatTooltip.style.top = `${top}px`;
    heatTooltip.hidden = false;
  };
  const renderHeatmap = (providedCounts = heatSourceCounts) => {
    if (!heatGrid || !heatMonths) return;
    if (providedCounts) heatSourceCounts = providedCounts;
    const weeks = Math.max(1, Math.floor((heatGrid.clientWidth + 4) / 20));
    heatWeekCount = weeks;
    heatGrid.style.setProperty('--heat-weeks', weeks);
    heatMonths.style.setProperty('--heat-weeks', weeks);
    heatMonths.replaceChildren();
    heatCells = [];
    const today = new Date();
    today.setHours(12, 0, 0, 0);
    const lastSunday = new Date(today);
    lastSunday.setDate(today.getDate() - today.getDay());
    const start = new Date(lastSunday);
    start.setDate(lastSunday.getDate() - (weeks - 1) * 7);
    let priorMonth = -1;
    for (let week = 0; week < weeks; week++) {
      const weekStart = new Date(start);
      weekStart.setDate(start.getDate() + week * 7);
      if (weekStart.getMonth() !== priorMonth) {
        const isPartialFirstMonth = week === 0 && weekStart.getDate() > 1;
        if (!isPartialFirstMonth) {
          const label = document.createElement('span');
          label.textContent = new Intl.DateTimeFormat('en', { month: 'short' }).format(weekStart);
          label.style.gridColumn = `${week + 1} / span 2`;
          heatMonths.append(label);
        }
        priorMonth = weekStart.getMonth();
      }
      for (let dayIndex = 0; dayIndex < 7; dayIndex++) {
        const date = new Date(weekStart);
        date.setDate(weekStart.getDate() + dayIndex);
        const iso = dateKey(date);
        const isFuture = date > today;
        const count = isFuture ? 0 : (providedCounts?.get(iso) ?? illustrativeCount(date, week));
        heatCells.push({ date: new Date(date), dateKey: iso, count, level: heatLevels(count), week, day: dayIndex });
      }
    }
    heatGrid.setAttribute('aria-label', `Illustrative contribution activity, ${heatCells.length} days, from ${prettyDate(heatCells[0].date)} to ${prettyDate(heatCells.at(-1).date)}. Use arrow keys to inspect days.`);
    paintHeatmap();
  };
  const initializeHeatmap = () => { if(!heatInitialized){heatInitialized=true;renderHeatmap(heatSourceCounts)} };
  if(heatGrid&&'IntersectionObserver'in window){
    const heatObserver=new IntersectionObserver(entries=>{
      if(entries.some(entry=>entry.isIntersecting)){initializeHeatmap();heatObserver.disconnect()}
    },{rootMargin:'0px'}); heatObserver.observe(heatWrap||heatGrid);
  } else initializeHeatmap();
  if (heatGrid) {
    heatGrid.tabIndex = 0;
    heatGrid.addEventListener('pointermove', event => {
      const rect = heatGrid.getBoundingClientRect(); heatPointer = { x: event.clientX - rect.left, y: event.clientY - rect.top };
      const col = Math.floor(heatPointer.x / heatStepX), row = Math.floor(heatPointer.y / heatStepY);
      const cell = heatCells.find(entry => entry.week === col && entry.day === row);
      if (cell) { const bounds = heatGrid.getBoundingClientRect(); const label=`${cell.count} contributions on ${prettyDate(cell.date)}`; heatGrid.setAttribute('aria-valuetext',label); showHeatTooltip({dataset:{date:cell.dateKey,count:String(cell.count)},rect:{left:bounds.left+col*heatStepX+heatOffsetX,top:bounds.top+row*heatStepY}} ,event.clientX,event.clientY); }
      paintHeatmap();
    }, {passive:true});
    heatGrid.addEventListener('pointerleave', () => { heatPointer = null; if (heatTooltip) heatTooltip.hidden = true; paintHeatmap(); });
    heatGrid.addEventListener('focus', () => { const cell=heatCells[0]; if(cell)showHeatTooltip({dataset:{date:cell.dateKey,count:String(cell.count)},rect:{left:heatGrid.getBoundingClientRect().left,top:heatGrid.getBoundingClientRect().top}}); });
    heatGrid.addEventListener('blur', () => { if(heatTooltip)heatTooltip.hidden=true; });
    heatGrid.addEventListener('keydown', event => {
      if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(event.key)) return;
      event.preventDefault();
      const current=heatCells.findIndex(cell=>`${cell.count} contributions on ${prettyDate(cell.date)}`===heatGrid.getAttribute('aria-valuetext'));
      const index=current<0?0:current, delta=event.key==='ArrowLeft'?-7:event.key==='ArrowRight'?7:event.key==='ArrowUp'?-1:event.key==='ArrowDown'?1:0, next=event.key==='Home'?0:event.key==='End'?heatCells.length-1:Math.max(0,Math.min(heatCells.length-1,index+delta));
      const cell=heatCells[next]; heatGrid.setAttribute('aria-valuetext',`${cell.count} contributions on ${prettyDate(cell.date)}`); showHeatTooltip({dataset:{date:cell.dateKey,count:String(cell.count)},rect:{left:heatGrid.getBoundingClientRect().left+cell.week*heatStepX+heatOffsetX,top:heatGrid.getBoundingClientRect().top+cell.day*heatStepY}});
    });
    // The heatmap is static until it needs a pointer or resize redraw; do not repaint
    // hundreds of cells on every page scroll frame.
  }
  // Data hook: add site/data/contributions.json with {"contributions":[{"date":"YYYY-MM-DD","count":N}]} to replace the illustrative pattern.
  const loadContributionData = async () => {
    try {
      const response = await fetch('data/contributions.json', { cache: 'no-store' });
      if (!response.ok) return null;
      const payload = await response.json();
      if (!Array.isArray(payload?.contributions)) return null;
      return new Map(payload.contributions.filter(item => /^\d{4}-\d{2}-\d{2}$/.test(item.date) && Number.isFinite(Number(item.count))).map(item => [item.date, Number(item.count)]));
    } catch { return null; }
  };
  loadContributionData().then(data => { if (data) { heatSourceCounts=data; if(heatInitialized)renderHeatmap(data); } });
  if (heatGrid && 'ResizeObserver' in window) {
    let previousWidth = heatGrid.clientWidth;
    new ResizeObserver(() => {
      if(!heatInitialized)return;
      if (Math.abs(heatGrid.clientWidth - previousWidth) < 3) return;
      previousWidth = heatGrid.clientWidth; renderHeatmap();
    }).observe(heatGrid);
  }

  // Footer email copy with a visible confirmation and graceful clipboard fallback.
  document.querySelector('[data-copy-email]')?.addEventListener('click', async event => {
    const button = event.currentTarget;
    const email = window.CONFIG?.email || '';
    if (!email) { button.textContent = 'Add email in CMS'; window.setTimeout(() => { button.textContent = 'Copy email'; }, 2200); return; }
    try {
      await navigator.clipboard.writeText(email);
      button.textContent = 'Copied';
      button.dispatchEvent(new CustomEvent('contact-feedback', { bubbles: true, detail: { state: 'COPIED ✓', button } }));
      window.setTimeout(() => { button.textContent = 'Copy email'; }, 1800);
    } catch {
      button.textContent = email;
      window.setTimeout(() => { button.textContent = 'Copy email'; }, 2200);
    }
  });

  // Unified fine-pointer marigold dot + smooth-lerped precision ring; touch and reduced-motion stay native.
  const cursorLayer = document.querySelector('.cursor-layer');
  const cursorRing = document.querySelector('.cursor-ring');
  const cursorTarget = node => node instanceof Element
    ? node.closest('[data-cursor],a[href],button,.work-row,.work-preview-stage,.project,.id-card,.capsule-lever,.capsule-card')
    : null;
  const labelFor = target => {
    const custom = target.getAttribute('data-cursor');
    if (custom === 'case' || custom === 'open' || target.matches('.work-row,.work-preview-stage,.project')) return 'VIEW CASE \u2197';
    if (custom === 'drag-flip' || target.matches('.id-card')) return 'DRAG / FLIP';
    if (custom === 'pull' || target.matches('[data-lever],[data-dispense]')) return 'PULL';
    if (custom === 'copy' || target.matches('[data-copy-email],[data-copy-email-row]')) return 'COPY';
    return '';
  };
  if (finePointer && !reduceMotion && cursor && cursorRing) {
    document.body.classList.add('has-custom-cursor');
    const trail = document.createElement('div');
    trail.className = 'cursor-trail';
    trail.setAttribute('aria-hidden', 'true');
    const trailParticles = Array.from({ length: 10 }, (_, idx) => {
      const dot = document.createElement('i');
      dot.style.opacity = (0.45 * (1 - idx / 10)).toFixed(3);
      trail.append(dot);
      return { el: dot, x: -100, y: -100 };
    });
    document.body.append(trail);

    let targetX = -100, targetY = -100, ringX = -100, ringY = -100, ringFrame = 0, ringActive = false, lastMoveAt = 0;
    const renderCursorFrame = (now) => {
      ringFrame = 0;
      ringX += (targetX - ringX) * 0.18;
      ringY += (targetY - ringY) * 0.18;
      cursorRing.style.transform = `translate3d(${ringX}px,${ringY}px,0) translate(-50%,-50%) scale(var(--cursor-scale,1))`;
      let px = targetX, py = targetY;
      trailParticles.forEach((pt, idx) => {
        pt.x += (px - pt.x) * 0.36;
        pt.y += (py - pt.y) * 0.36;
        pt.el.style.transform = `translate3d(${pt.x}px,${pt.y}px,0) translate(-50%,-50%) scale(${(1 - idx * 0.08).toFixed(2)})`;
        px = pt.x;
        py = pt.y;
      });
      const idle = now - lastMoveAt > 260;
      if (idle) trail.classList.remove('is-visible');
      const needsMore = ringActive && (!idle || Math.abs(targetX - ringX) > 0.15 || Math.abs(targetY - ringY) > 0.15);
      if (needsMore) ringFrame = requestAnimationFrame(renderCursorFrame);
    };
    window.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      targetX = e.clientX;
      targetY = e.clientY;
      lastMoveAt = performance.now();
      if (!ringActive) {
        ringX = targetX; ringY = targetY; ringActive = true;
        trailParticles.forEach(pt => { pt.x = targetX; pt.y = targetY; });
      }
      trail.classList.add('is-visible');
      cursor.style.opacity = '1';
      cursorRing.style.opacity = '1';
      cursor.style.left = `${e.clientX}px`;
      cursor.style.top = `${e.clientY}px`;
      if (!ringFrame) ringFrame = requestAnimationFrame(renderCursorFrame);
      const stage = heroStage?.getBoundingClientRect();
      if (stage && e.clientX >= stage.left && e.clientX <= stage.right && e.clientY >= stage.top && e.clientY <= stage.bottom) {
        const x = (e.clientX - stage.left) / stage.width - .5;
        const y = (e.clientY - stage.top) / stage.height - .5;
        document.querySelector('.hero-backdrop')?.style.setProperty('--cursor-shift', `${x * 10}px ${y * 8}px`);
      }
    }, { passive: true });
    let handDrag = null;
    const updateCursorContext = node => {
      const element = node instanceof Element ? node : null;
      const isTextInput = Boolean(element?.closest('input,textarea,[contenteditable="true"]'));
      cursorLayer?.classList.toggle('is-text-input', isTextInput);
      if (isTextInput) {
        cursorRing.classList.remove('is-hand', 'is-lever', 'is-grabbing', 'is-hovering', 'is-labeled', 'is-arrow');
        cursor.classList.remove('is-hovering');
        cursorRing.removeAttribute('data-label');
        return;
      }
      const inLever = Boolean(element?.closest('[data-lever],[data-dispense]'));
      const hand = !inLever && (handDrag === 'dome' || Boolean(element?.closest('[data-capsule-field]')) ? 'dome' : null);
      const target = hand ? null : cursorTarget(element);
      const label = target ? labelFor(target) : '';
      const isArrow = Boolean(target && !label);
      cursorRing.classList.toggle('is-hand', Boolean(hand));
      cursorRing.classList.remove('is-lever');
      cursorRing.classList.toggle('is-grabbing', handDrag === 'dome');
      cursorRing.classList.toggle('is-hovering', Boolean(target));
      cursorRing.classList.toggle('is-labeled', Boolean(label));
      cursorRing.classList.toggle('is-arrow', isArrow);
      cursor.classList.toggle('is-hovering', Boolean(target));
      if (label) cursorRing.dataset.label = label; else cursorRing.removeAttribute('data-label');
    };
    document.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') updateCursorContext(e.target); });
    document.addEventListener('pointerout', e => { if (e.pointerType === 'mouse') updateCursorContext(e.relatedTarget); });
    document.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0 || !(e.target instanceof Element)) return;
      cursorLayer?.classList.add('is-pressed');
      if (e.target.closest('[data-capsule-field]') && !e.target.closest('[data-dispense]')) handDrag = 'dome';
      if (handDrag) updateCursorContext(e.target);
    });
    const releaseHand = e => {
      if (e.pointerType !== 'mouse') return;
      cursorLayer?.classList.remove('is-pressed');
      if (!handDrag) return;
      handDrag = null;
      updateCursorContext(document.elementFromPoint(e.clientX, e.clientY));
    };
    document.addEventListener('pointerup', releaseHand);
    document.addEventListener('pointercancel', releaseHand);
    window.addEventListener('blur', () => { cursorLayer?.classList.remove('is-pressed'); handDrag = null; updateCursorContext(null); });
    document.addEventListener('mouseleave', () => {
      ringActive = false;
      if (ringFrame) cancelAnimationFrame(ringFrame);
      ringFrame = 0;
      trail.classList.remove('is-visible');
      cursor.style.opacity = '0';
      cursorRing.style.opacity = '0';
      cursorLayer?.classList.remove('is-pressed');
      handDrag = null;
      updateCursorContext(null);
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        ringActive = false;
        if (ringFrame) cancelAnimationFrame(ringFrame);
        ringFrame = 0;
        trail.classList.remove('is-visible');
      }
    });
    document.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const target = e.target instanceof Element ? e.target.closest('.round-link,.idea-send,.menu-toggle') : null;
      if (!target) return;
      const rect = target.getBoundingClientRect();
      target.style.setProperty('--magnetic-x', `${(e.clientX - rect.left - rect.width / 2) * .09}px`);
      target.style.setProperty('--magnetic-y', `${(e.clientY - rect.top - rect.height / 2) * .09}px`);
    }, { passive: true });
    document.addEventListener('pointerout', e => {
      const target = e.target instanceof Element ? e.target.closest('.round-link,.idea-send,.menu-toggle') : null;
      if (target && !target.contains(e.relatedTarget)) { target.style.removeProperty('--magnetic-x'); target.style.removeProperty('--magnetic-y'); }
    });
  }
  // Full-screen navigation shared by desktop and mobile.
  const menuOverlay=document.querySelector('.menu-overlay');
  const menuLinks=[...(menuOverlay?.querySelectorAll('a')||[])];
  let menuCloseTimer=0;
  const closeMenu=({restoreFocus=true}={})=>{
    if(!nav?.classList.contains('open'))return;
    nav.classList.remove('open'); document.body.classList.remove('menu-open');
    menuButton?.setAttribute('aria-expanded','false'); menuButton?.setAttribute('aria-label','Open menu');
    menuOverlay?.classList.remove('is-open'); menuOverlay?.setAttribute('aria-hidden','true'); if(menuOverlay)menuOverlay.inert=true;
    clearTimeout(menuCloseTimer);
    if(reduceMotion) { if(menuOverlay)menuOverlay.hidden=true; }
    else menuCloseTimer=setTimeout(()=>{if(menuOverlay)menuOverlay.hidden=true},360);
    if(restoreFocus)menuButton?.focus();
  };
  const openMenu=()=>{
    if(!nav||!menuOverlay||innerWidth>=900)return;
    clearTimeout(menuCloseTimer);menuOverlay.hidden=false;menuOverlay.inert=false;menuOverlay.setAttribute('aria-hidden','false');
    nav.classList.add('open');document.body.classList.add('menu-open');menuButton?.setAttribute('aria-expanded','true');menuButton?.setAttribute('aria-label','Close menu');
    menuLinks.forEach(link=>link.style.setProperty('--menu-delay',`${Number(link.dataset.menuIndex)*85}ms`));
    requestAnimationFrame(()=>menuOverlay.classList.add('is-open'));
    setTimeout(()=>{if(nav.classList.contains('open'))menuLinks[0]?.focus()},50);
  };
  menuButton?.addEventListener('click',()=>nav?.classList.contains('open')?closeMenu():openMenu());
  addEventListener('resize',()=>{if(innerWidth>=900)closeMenu({restoreFocus:false})},{passive:true});
  menuOverlay?.addEventListener('click',event=>{if(event.target===menuOverlay)closeMenu()});
  menuLinks.forEach(link=>link.addEventListener('click',()=>{
    const target=document.querySelector(link.getAttribute('href'));
    closeMenu({restoreFocus:false});
    if(target){if(!target.hasAttribute('tabindex'))target.setAttribute('tabindex','-1');setTimeout(()=>target.focus({preventScroll:true}),40)}
  }));
  menuOverlay?.addEventListener('keydown',event=>{
    if(event.key!=='Tab'||!menuLinks.length)return;
    const first=menuLinks[0],last=menuLinks[menuLinks.length-1];
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}
  });
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&nav?.classList.contains('open'))closeMenu()});
  document.querySelector('.footer-bottom>a:last-child')?.addEventListener('click',event=>{
    event.preventDefault();
    pageWipe?.classList.add('is-active');
    setTimeout(()=>window.scrollTo({top:0,behavior:reduceMotion?'auto':'smooth'}),reduceMotion?0:85);
    setTimeout(()=>pageWipe?.classList.remove('is-active'),reduceMotion?0:480);
  });
  // Data-driven selected-work coverflow. Mobile keeps native horizontal swiping.
  const projectList = document.querySelector('.project-list');
  const projectCards = () => [...(projectList?.querySelectorAll(':scope > .project') || [])];
  const workSection=document.querySelector('#work');
  const caseDialog=document.querySelector('[data-case-panel]');
  const caseBackdrop=document.querySelector('[data-case-backdrop]');
  if(projectList){
    projectList.classList.add('is-project-index');
    const closeButton=caseDialog?.querySelector('[data-case-close]');
    let caseIndex=0,previousFocus=null,previewFrame=0,previewTarget={x:innerWidth*.7,y:innerHeight*.55},previewPoint={x:previewTarget.x,y:previewTarget.y},previousPointer={x:0,y:0,t:0},previewVelocity={x:0,y:0};
    const projectAssetMap=window.CONFIG?.projectAssets||{};
    const projectAssetMapPromise=fetch('assets/projects/manifest.json',{cache:'force-cache'}).then(response=>response.ok?response.json():{}).then(manifest=>Object.assign(projectAssetMap,manifest&&typeof manifest==='object'?manifest:{})).catch(()=>projectAssetMap);
    const projectAssetObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{
      if(!entry.isIntersecting)return;projectAssetObserver.unobserve(entry.target);const slug=entry.target.dataset.slug;
      projectAssetMapPromise.then(()=>{const file=projectAssetMap[slug]?.cover;if(file&&!entry.target.querySelector('.local-project-cover'))probeProjectImage(slug,file,entry.target.querySelector('.project-visual'),'local-project-cover')});
    }),{rootMargin:'260px'});
    const probeProjectImage=(slug,file,holder,className)=>{
      if(!/^[a-z0-9-]+$/i.test(slug||'')||!/^[a-z0-9_.-]+$/i.test(file||'')||file.includes('..')||!holder?.isConnected)return;
      const path=`assets/projects/${slug}/${file}`;
      const image=new Image();image.className=className;image.width=1280;image.height=800;image.loading='lazy';image.decoding='async';image.alt=`${slug.replaceAll('-',' ')} project`;image.src=path;holder.append(image);
    };
    const attachCaseButton=card=>{
      const title=card.querySelector('.project-title-row h3');
      if(!title)return;
      if(!card.querySelector('.project-thumbnail')){
        const thumb=document.createElement('div');thumb.className='project-thumbnail';thumb.setAttribute('aria-hidden','true');
        const top=document.createElement('span');top.className='thumbnail-bar';
        const titleText=document.createElement('strong');titleText.textContent=title.textContent;
        const lines=document.createElement('span');lines.className='thumbnail-lines';
        thumb.append(top,titleText,lines);card.append(thumb);
        const cmsImage=card.querySelector('.cms-cover-image');
        if(cmsImage){const image=cmsImage.cloneNode();image.alt='';thumb.append(image)}
        projectAssetMapPromise.then(()=>{const file=projectAssetMap[card.dataset.slug]?.cover;if(file)probeProjectImage(card.dataset.slug,file,thumb,'thumbnail-cover')});
      }
      if(card.querySelector('[data-case-open]'))return;
      card.style.setProperty('--project-order',String(projectCards().indexOf(card)));
      const button=document.createElement('button');button.type='button';button.className='project-case-open';button.dataset.caseOpen='';button.setAttribute('aria-label',`Open ${title.textContent} project details`);button.textContent='↗';title.insertAdjacentElement('afterend',button);
      if(card.dataset.slug)projectAssetObserver.observe(card);
    };
    const makeCaseImage=card=>{
      const source=card.querySelector('.project-visual');if(!source)return null;
      const art=document.createElement('div');art.className='case-preview';
      const image=source.querySelector('.cms-cover-image,.local-project-cover');
      if(image){const copy=image.cloneNode();copy.loading='lazy';copy.width=1280;copy.height=800;art.append(copy)}
      else [...source.children].forEach(child=>art.append(child.cloneNode(true)));
      return art;
    };
    const openCase=index=>{
      const cards=projectCards();if(!caseDialog||!cards.length)return;
      caseIndex=(index+cards.length)%cards.length;const card=cards[caseIndex],info=card.querySelector('.project-info');if(!caseDialog.open)previousFocus=document.activeElement?.closest?.('.project')===card?document.activeElement:card.querySelector('[data-case-open]');
      caseDialog.querySelector('[data-case-art]')?.replaceChildren(makeCaseImage(card));
      const art=caseDialog.querySelector('[data-case-art]');
      const gallery=document.createElement('div');gallery.className='case-gallery';
      art.append(gallery);
      const existingArt=art.firstElementChild;
      projectAssetMapPromise.then(()=>{
        const assets=projectAssetMap[card.dataset.slug]||{},mainFile=innerWidth<=760?(assets.mobile||assets.cover):assets.cover;
        if(mainFile&&!existingArt?.querySelector('.cms-cover-image,.local-project-cover'))probeProjectImage(card.dataset.slug,mainFile,existingArt,'case-main-image');
        (Array.isArray(assets.gallery)?assets.gallery:[]).slice(0,8).forEach(file=>probeProjectImage(card.dataset.slug,file,gallery,'case-gallery-image'));
      });
      const title=info?.querySelector('.project-title-row h3')?.textContent||card.dataset.slug||'Project';
      caseDialog.querySelector('[data-case-title]').textContent=title;
      caseDialog.querySelector('[data-case-meta]').textContent=info?.querySelector('.project-meta span:last-child')?.textContent||'';
      caseDialog.querySelector('[data-case-description]').textContent=info?.querySelector('.project-info > p')?.textContent||'';
      const tags=caseDialog.querySelector('[data-case-tags]');tags.replaceChildren(...[...(info?.querySelectorAll('.tag-list span')||[])].map(tag=>{const item=document.createElement('span');item.textContent=tag.textContent;return item}));
      const links=caseDialog.querySelector('[data-case-links]');links.replaceChildren();
      [...(info?.querySelectorAll('.project-visit')||[])].forEach(sourceLink=>{if(!/^https:\/\//i.test(sourceLink.href))return;const link=document.createElement('a');link.href=sourceLink.href;link.target='_blank';link.rel='noreferrer';link.textContent=sourceLink.textContent.trim();links.append(link)});
      if(!links.childElementCount){const link=document.createElement('a');link.href='#contact';link.textContent='Discuss a similar project';links.append(link)}
      if(!caseDialog.open){
        document.body.classList.remove('is-deck-inspect');
        document.querySelector('[data-deck-cursor]')?.classList.remove('is-visible');
        if(caseBackdrop)caseBackdrop.hidden=false;
        document.body.classList.add('is-case-open');
        caseDialog.show();
        closeButton?.focus();
      }
    };
    const closeCase=()=>{
      if(!caseDialog?.open)return;
      caseDialog.close();
    };
    projectList.addEventListener('click',event=>{
      const card=event.target.closest('.project');if(!card)return;
      if(event.target.closest('.project-visit'))return;
      if(event.target.closest('.project-visual'))event.preventDefault();
      openCase(projectCards().indexOf(card));
    });
    projectList.addEventListener('pointerover',event=>{
      const card=event.target.closest('.project');if(!card)return;
      projectCards().forEach(item=>item.classList.toggle('is-previewing',item===card));
      const wash=['#7FB6D5','#B7C9B0','#E0674A','#E6D9A8'][projectCards().indexOf(card)%4];workSection?.style.setProperty('--project-wash',wash);
    });
    projectList.addEventListener('pointerout',event=>{if(!event.relatedTarget?.closest?.('.project')){projectCards().forEach(card=>card.classList.remove('is-previewing'));workSection?.style.removeProperty('--project-wash')}});
    projectList.addEventListener('pointermove',event=>{
      if(event.pointerType!=='mouse')return;previewTarget={x:event.clientX,y:event.clientY};const now=performance.now(),dt=Math.max(1,now-previousPointer.t);
      previewVelocity={x:(event.clientX-previousPointer.x)/dt,y:(event.clientY-previousPointer.y)/dt};previousPointer={x:event.clientX,y:event.clientY,t:now};
      if(!previewFrame){const follow=()=>{previewPoint.x+=(previewTarget.x-previewPoint.x)*.18;previewPoint.y+=(previewTarget.y-previewPoint.y)*.18;const card=projectList.querySelector('.project.is-previewing .project-visual');if(card){card.style.setProperty('--preview-x',`${previewPoint.x}px`);card.style.setProperty('--preview-y',`${previewPoint.y}px`);card.style.setProperty('--preview-rx',`${Math.max(-5,Math.min(5,previewVelocity.y*120))}deg`);card.style.setProperty('--preview-ry',`${Math.max(-7,Math.min(7,previewVelocity.x*150))}deg`)}if(Math.abs(previewTarget.x-previewPoint.x)+Math.abs(previewTarget.y-previewPoint.y)>1)previewFrame=requestAnimationFrame(follow);else previewFrame=0};previewFrame=requestAnimationFrame(follow)}
    },{passive:true});
    document.addEventListener('portfolio:projects-rendered',()=>projectCards().forEach(attachCaseButton));
    projectCards().forEach(attachCaseButton);
    caseDialog?.querySelector('[data-case-prev]')?.addEventListener('click',()=>openCase(caseIndex-1));
    caseDialog?.querySelector('[data-case-next]')?.addEventListener('click',()=>openCase(caseIndex+1));
    closeButton?.addEventListener('click',closeCase);
    caseBackdrop?.addEventListener('click',closeCase);
    caseDialog?.addEventListener('click',event=>{if(event.target===caseDialog)closeCase()});
    document.addEventListener('keydown',event=>{if(event.key==='Escape'&&caseDialog?.open){event.preventDefault();closeCase()}});
    caseDialog?.addEventListener('close',()=>{
      if(caseBackdrop)caseBackdrop.hidden=true;
      document.body.classList.remove('is-case-open');
      previousFocus?.focus?.();
    });
  }
  if (projectList && !projectList.classList.contains('is-project-index')) {
    const workSection = document.querySelector('#work');
    const controls = document.createElement('div'); controls.className = 'coverflow-controls';
    const previous = document.createElement('button'); previous.type='button'; previous.className='coverflow-arrow'; previous.dataset.step='-1'; previous.setAttribute('aria-label','Previous project'); previous.textContent='←';
    const dots = document.createElement('div'); dots.className='coverflow-dots'; dots.setAttribute('role','group'); dots.setAttribute('aria-label','Choose a project');
    const next = document.createElement('button'); next.type='button'; next.className='coverflow-arrow'; next.dataset.step='1'; next.setAttribute('aria-label','Next project'); next.textContent='→';
    controls.append(previous,dots,next); projectList.insertAdjacentElement('afterend',controls);
    projectList.setAttribute('role','region'); projectList.setAttribute('aria-roledescription','carousel'); projectList.setAttribute('aria-label','Selected projects'); projectList.tabIndex=0;
    let slides=[], current=0, mobile=false, drag=null, scrollFrame=false;
    const update = (scrollToCurrent = false) => {
      mobile=innerWidth<=760;
      projectList.classList.toggle('is-coverflow',!mobile && slides.length>1);
      projectList.classList.toggle('is-native-swipe',mobile && slides.length>1);
      controls.hidden=slides.length<2;
      slides.forEach((slide,index)=>{
        const offset=index-current;
        slide.classList.toggle('is-current',index===current);
        slide.setAttribute('role','group'); slide.setAttribute('aria-roledescription','slide'); slide.setAttribute('aria-label',`${index+1} of ${slides.length}${slide.querySelector('h3')?.textContent?`: ${slide.querySelector('h3').textContent}`:''}`);
        slide.setAttribute('aria-hidden',!mobile&&index!==current?'true':'false');
        slide.inert=!mobile&&index!==current;
        if(!mobile){
          const visible=Math.abs(offset)<=1;
          slide.style.zIndex=String(10-Math.abs(offset));
          slide.style.opacity=offset===0?'1':visible?'.42':'0';
          slide.style.pointerEvents=offset===0?'auto':'none';
          slide.style.transform=`translateX(calc(-50% + ${offset*61}%)) rotateY(${-offset*35}deg) scale(${offset===0?1:.82})`;
        }else{
          slide.style.removeProperty('transform'); slide.style.removeProperty('opacity'); slide.style.removeProperty('z-index'); slide.style.removeProperty('pointer-events');
        }
      });
      [...dots.children].forEach((dot,index)=>{dot.classList.toggle('is-current',index===current);dot.setAttribute('aria-current',index===current?'true':'false')});
      previous.disabled=current===0; next.disabled=current===slides.length-1;
      if(scrollToCurrent&&mobile&&slides[current]) slides[current].scrollIntoView({behavior:reduceMotion?'instant':'smooth',block:'nearest',inline:'center'});
    };
    const goTo = index => { current=Math.max(0,Math.min(slides.length-1,index)); update(true); };
    const refresh = () => {
      const selectedSlug=slides[current]?.dataset.slug;
      slides=[...projectList.querySelectorAll(':scope > .project')];
      const retained=slides.findIndex(slide=>slide.dataset.slug&&slide.dataset.slug===selectedSlug);
      current=retained>=0?retained:Math.min(current,Math.max(0,slides.length-1));
      dots.replaceChildren();
      slides.forEach((slide,index)=>{const dot=document.createElement('button');dot.type='button';dot.className='coverflow-dot';dot.setAttribute('aria-label',`Show project ${index+1}`);dot.addEventListener('click',()=>goTo(index));dots.append(dot)});
      update();
    };
    previous.addEventListener('click',()=>goTo(current-1)); next.addEventListener('click',()=>goTo(current+1));
    projectList.addEventListener('keydown',event=>{
      if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();goTo(current+(event.key==='ArrowRight'?1:-1))}
      if(event.key==='Enter'&&!event.target.closest('a,button')) slides[current]?.querySelector('.project-visual')?.click();
    });
    let suppressCardClick=false;
    projectList.addEventListener('click',event=>{
      if(event.target.closest('a,button')||suppressCardClick)return;
      const slide=event.target.closest('.project');if(slide!==slides[current])return;
      slide.querySelector('.project-visual')?.click();
    });
    projectList.addEventListener('pointerdown',event=>{
      if(mobile||event.button!==0||event.target.closest('a,button'))return;
      drag={id:event.pointerId,x:event.clientX,y:event.clientY,moved:false};projectList.setPointerCapture(event.pointerId);
    });
    projectList.addEventListener('pointermove',event=>{if(!drag||drag.id!==event.pointerId)return;if(Math.abs(event.clientX-drag.x)>12)drag.moved=true});
    const endDrag=event=>{if(!drag||drag.id!==event.pointerId)return;const dx=event.clientX-drag.x;if(drag.moved){suppressCardClick=true;setTimeout(()=>{suppressCardClick=false},100)}if(Math.abs(dx)>45)goTo(current+(dx<0?1:-1));drag=null};
    projectList.addEventListener('pointerup',endDrag);projectList.addEventListener('pointercancel',()=>{drag=null});
    projectList.addEventListener('scroll',()=>{
      if(!mobile||scrollFrame)return;scrollFrame=true;
      requestAnimationFrame(()=>{const center=projectList.getBoundingClientRect().left+projectList.clientWidth/2;let best=Infinity;
        slides.forEach((slide,index)=>{const rect=slide.getBoundingClientRect(),distance=Math.abs(rect.left+rect.width/2-center);if(distance<best){best=distance;current=index}});update(false);scrollFrame=false;
      });
    },{passive:true});
    addEventListener('resize',update,{passive:true});
    document.addEventListener('portfolio:projects-rendered',refresh);
    refresh();
  }
  // Project visuals tilt very slightly with pointer movement, without hijacking scroll.
  if (finePointer && !reduceMotion) {
    document.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const card = e.target instanceof Element ? e.target.closest('.project-visual') : null;
      if (!card) return;
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5;
      const y = (e.clientY - r.top) / r.height - .5;
      card.style.setProperty('--tilt-x', `${-y * 1.5}deg`);
      card.style.setProperty('--tilt-y', `${x * 1.5}deg`);
    });
    document.addEventListener('pointerout', e => {
      const card = e.target instanceof Element ? e.target.closest('.project-visual') : null;
      if (card && !card.contains(e.relatedTarget)) {
        card.style.setProperty('--tilt-x', '0deg');
        card.style.setProperty('--tilt-y', '0deg');
      }
    });
  }

  // The green ticker moves at a constant speed and pauses offscreen.
  const marqueeBand = document.querySelector('.marquee-band');
  if (marqueeBand) {
    const setMarqueeState=visible=>marqueeBand.classList.toggle('is-on',visible&&!document.hidden);
    const marqueeObserver = new IntersectionObserver(entries => entries.forEach(entry => setMarqueeState(entry.isIntersecting)), { threshold: .05 });
    marqueeObserver.observe(marqueeBand);
    document.addEventListener('visibilitychange',()=>{const rect=marqueeBand.getBoundingClientRect();setMarqueeState(rect.bottom>0&&rect.top<innerHeight)});
  }
  const sectionTitleObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{
    if(!entry.isIntersecting)return;
    const title=entry.target;title.classList.add('is-visible');sectionTitleObserver.unobserve(title);
    if(title.matches('[data-scramble-heading]')&&!reduceMotion){
      const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789{}<>/;';
      const charSpans=[];
      title.querySelectorAll('span[aria-hidden="true"]').forEach(line=>{
        const text=line.textContent;line.replaceChildren(...[...text].map((char,index)=>{const span=document.createElement('span');span.className='scramble-char';span.dataset.final=char;span.style.setProperty('--scramble-order',String(index));span.textContent=char===' '?' ':char;charSpans.push(span);return span}));
      });
      let frame=0,raf=0;
      const scramble=()=>{raf=0;if(document.hidden)return;frame++;charSpans.forEach((span,index)=>{const revealAt=Math.floor(index*.45)+5;span.textContent=frame>=revealAt?span.dataset.final:span.dataset.final===' '?' ':alphabet[Math.floor(Math.random()*alphabet.length)]});if(frame<22)raf=requestAnimationFrame(scramble);else{charSpans.forEach(span=>span.textContent=span.dataset.final===' '?' ':span.dataset.final);document.removeEventListener('visibilitychange',resume)}};
      const resume=()=>{if(!document.hidden&&!raf&&frame<22)raf=requestAnimationFrame(scramble)};document.addEventListener('visibilitychange',resume);requestAnimationFrame(scramble);
    }
  }),{threshold:.12,rootMargin:'0px 0px -8% 0px'});
  const servicesTitle=document.querySelector('.services-title'),workTitle=document.querySelector('.work-title'),processTitle=document.querySelector('.process-title'),toolsTitle=document.querySelector('[data-drop-title]'),contactTitle=document.querySelector('[data-scramble-heading]');
  [servicesTitle,workTitle,processTitle,toolsTitle,contactTitle].filter(Boolean).forEach(title=>sectionTitleObserver.observe(title));
  if(toolsTitle){
    const finalText=toolsTitle.textContent.trim();toolsTitle.setAttribute('aria-label',finalText);
    let index=0;
    toolsTitle.replaceChildren(...finalText.split(/(\s+)/).filter(Boolean).map(part=>{
      if(/^\s+$/.test(part))return document.createTextNode(' ');
      const word=document.createElement('span');word.className='tool-word';word.setAttribute('aria-hidden','true');
      word.append(...[...part].map(char=>{const span=document.createElement('span');span.textContent=char;span.style.setProperty('--letter-index',String(index++));return span}));
      return word;
    }));
  }
  document.querySelectorAll('.service-item').forEach((item,index)=>{
    item.setAttribute('aria-label',`${String(index+1).padStart(2,'0')} ${item.querySelector('h3')?.textContent||'Service'}`);
    const pixels=document.createElement('span');pixels.className='service-pixel';pixels.setAttribute('aria-hidden','true');item.append(pixels);
  });
  const processList=document.querySelector('.process-list');
  const updateProcessTimeline=()=>{
    if(!processList)return;const rect=processList.getBoundingClientRect();if(rect.bottom<0||rect.top>innerHeight)return;
    const progress=reduceMotion?1:Math.max(0,Math.min(1,(innerHeight*.72-rect.top)/rect.height));processList.style.setProperty('--process-progress',`${(progress*100).toFixed(2)}%`);
    processList.querySelectorAll('.process-row').forEach(row=>row.classList.toggle('is-reached',reduceMotion||row.getBoundingClientRect().top<innerHeight*.72));
  };
  scrollFrameTasks.add(updateProcessTimeline);
  updateProcessTimeline();
  // Scroll-fill paired poster headings; reduced motion keeps the full solid title.
  const posterTitles = [...document.querySelectorAll('[data-poster]')];
  const updatePosterFill = () => {
    posterTitles.forEach(title => {
      const rect = title.getBoundingClientRect();
      const progress = reduceMotion ? 1 : Math.max(0, Math.min(1, (window.innerHeight * .82 - rect.top) / (rect.height + window.innerHeight * .25)));
      title.style.setProperty('--poster-progress', progress.toFixed(3));
    });
  };
  scrollFrameTasks.add(updatePosterFill);
  updatePosterFill();})();
