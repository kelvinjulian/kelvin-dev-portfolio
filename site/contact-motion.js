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
  const copyButtons = [...footer.querySelectorAll('[data-copy-contact], [data-copy-email-row]')];
  const seenCopyButtons = new Set();
  copyButtons.forEach((btn) => {
    if (seenCopyButtons.has(btn)) return;
    seenCopyButtons.add(btn);
    const scrambleEl = btn.querySelector('[data-copy-scramble]') || btn;
    let scrambleTimer = 0, resetTimer = 0;

    const scrambleTo = (targetText) => {
      clearInterval(scrambleTimer);
      if (reduced) { scrambleEl.textContent = targetText; return; }
      const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789✓';
      let step = 0;
      const total = 10;
      scrambleTimer = setInterval(() => {
        step++;
        if (step >= total) { clearInterval(scrambleTimer); scrambleEl.textContent = targetText; return; }
        const reveal = Math.floor((step / total) * targetText.length);
        scrambleEl.textContent = targetText.slice(0, reveal) + Array.from({ length: targetText.length - reveal }, () => glyphs[Math.floor(Math.random() * glyphs.length)]).join('');
      }, 28);
    };

    const resolveCopyValue = () => {
      if (btn.dataset.copyValue) return btn.dataset.copyValue.trim();
      const kind = btn.dataset.copyContact;
      if (kind === 'email' && window.CONFIG?.email) return window.CONFIG.email;
      if (kind === 'whatsapp' && window.CONFIG?.whatsappNumber) return `+${window.CONFIG.whatsappNumber}`;
      const row = btn.closest('.contact-index-row');
      return row?.querySelector('.contact-index-main strong')?.textContent?.trim() || '';
    };

    btn.addEventListener('click', async () => {
      const value = resolveCopyValue();
      const original = 'COPY';
      clearTimeout(resetTimer);
      if (!value) {
        scrambleTo('SET IN CMS');
        resetTimer = setTimeout(() => scrambleTo(original), 2200);
        return;
      }
      const markCopied = () => {
        btn.classList.add('is-copied');
        scrambleTo('COPIED ✓');
        btn.dispatchEvent(new CustomEvent('contact-feedback', { bubbles: true, detail: { state: 'COPIED ✓', button: btn } }));
        resetTimer = setTimeout(() => {
          btn.classList.remove('is-copied');
          scrambleTo(original);
        }, 2000);
      };
      try {
        await navigator.clipboard.writeText(value);
        markCopied();
      } catch {
        try {
          const helper = document.createElement('textarea');
          helper.value = value;
          helper.style.position = 'fixed';
          helper.style.opacity = '0';
          document.body.append(helper);
          helper.select();
          document.execCommand('copy');
          helper.remove();
          markCopied();
        } catch {
          scrambleTo(value);
          resetTimer = setTimeout(() => scrambleTo(original), 2200);
        }
      }
    });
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
