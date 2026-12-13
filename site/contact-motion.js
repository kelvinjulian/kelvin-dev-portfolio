(() => {
  const footer = document.querySelector('#contact');
  if (!footer) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clock = footer.querySelector('[data-bandung-clock]');
  const formatter = new Intl.DateTimeFormat('en-GB', {timeZone:'Asia/Jakarta', hour:'2-digit', minute:'2-digit', second:'2-digit', hour12:false});
  const updateClock = () => { clock.textContent = formatter.format(new Date()); };
  updateClock();
  setInterval(() => { if (!document.hidden) updateClock(); }, 1000);
  const terminal = footer.querySelector('[data-terminal-state]');
  let feedbackTimer;
  footer.addEventListener('contact-feedback', event => {
    const {state, button} = event.detail;
    terminal.textContent = state; clearTimeout(feedbackTimer);
    feedbackTimer = setTimeout(() => { terminal.textContent = 'READY'; }, 2500);
    if (reduced || !button) return;
    for (let i = 0; i < 10; i++) {
      const spark = document.createElement('i'), angle = Math.PI * 2 * i / 10, distance = 30 + (i % 3) * 10;
      spark.className = 'idea-spark'; spark.setAttribute('aria-hidden','true');
      spark.style.setProperty('--spark-x', `${Math.cos(angle) * distance}px`); spark.style.setProperty('--spark-y', `${Math.sin(angle) * distance}px`);
      spark.style.setProperty('--spark-color', i % 2 ? '#5fd49a' : '#f4b63f'); button.append(spark); setTimeout(() => spark.remove(), 650);
    }
  });
  const copyRow = footer.querySelector('[data-copy-email-row]');
  const copyScrambleEl = footer.querySelector('[data-copy-scramble]');
  let scrambleTimer = 0, resetScrambleTimer = 0;
  const scrambleTo = (el, targetText) => {
    if (!el) return;
    clearInterval(scrambleTimer);
    if (reduced) { el.textContent = targetText; return; }
    const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789✓';
    let step = 0;
    const total = 10;
    scrambleTimer = setInterval(() => {
      step++;
      if (step >= total) { clearInterval(scrambleTimer); el.textContent = targetText; return; }
      const reveal = Math.floor((step / total) * targetText.length);
      el.textContent = targetText.slice(0, reveal) + Array.from({ length: targetText.length - reveal }, () => glyphs[Math.floor(Math.random() * glyphs.length)]).join('');
    }, 28);
  };
  copyRow?.addEventListener('click', async () => {
    const email = window.CONFIG?.email || '';
    const original = 'CLICK TO COPY';
    clearTimeout(resetScrambleTimer);
    if (!email) {
      scrambleTo(copyScrambleEl, 'SET IN CMS');
      resetScrambleTimer = setTimeout(() => scrambleTo(copyScrambleEl, original), 2200);
      return;
    }
    try {
      await navigator.clipboard.writeText(email);
      scrambleTo(copyScrambleEl, 'COPIED ✓');
      copyRow.dispatchEvent(new CustomEvent('contact-feedback', { bubbles: true, detail: { state: 'COPIED ✓', button: copyRow } }));
      resetScrambleTimer = setTimeout(() => scrambleTo(copyScrambleEl, original), 2000);
    } catch {
      scrambleTo(copyScrambleEl, email);
      resetScrambleTimer = setTimeout(() => scrambleTo(copyScrambleEl, original), 2200);
    }
  });
  if (!matchMedia('(pointer:fine)').matches || reduced) return;
  const radar = footer.querySelector('.contact-radar'), letters = [...footer.querySelectorAll('.footer-echo>span')];
  let pointerFrame = 0, pointerX = 0, pointerY = 0;
  const resetPointer = () => { radar.style.removeProperty('--radar-x'); radar.style.removeProperty('--radar-y'); radar.style.removeProperty('--badge-x'); radar.style.removeProperty('--badge-y'); letters.forEach(letter => {letter.style.removeProperty('--letter-lift');letter.style.removeProperty('--letter-glow');}); };
  footer.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return;
    pointerX = event.clientX; pointerY = event.clientY;
    if (pointerFrame) return;
    pointerFrame = requestAnimationFrame(() => {
      pointerFrame = 0;
      const rect = footer.getBoundingClientRect(), x = (pointerX / innerWidth - .5), y = ((pointerY - rect.top) / rect.height - .5);
      radar.style.setProperty('--radar-x', `${x * 16}px`); radar.style.setProperty('--radar-y', `${y * 16}px`);
      radar.style.setProperty('--badge-x', `${-y * 10}deg`); radar.style.setProperty('--badge-y', `${x * 12}deg`);
      letters.forEach(letter => {const box=letter.getBoundingClientRect(),distance=Math.hypot(pointerX-(box.left+box.width/2),pointerY-(box.top+box.height/2)),strength=Math.max(0,1-distance/190);letter.style.setProperty('--letter-lift', `${-strength*10}px`);letter.style.setProperty('--letter-glow', `${strength*20}px`);});
    });
  }, {passive:true});
  footer.addEventListener('pointerleave', () => {if(pointerFrame)cancelAnimationFrame(pointerFrame);pointerFrame=0;resetPointer();});
})();
