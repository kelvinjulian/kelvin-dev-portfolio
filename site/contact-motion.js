(() => {
  if (!matchMedia('(pointer:fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.querySelectorAll('.contact-card').forEach(card => {
    card.addEventListener('pointermove', event => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--tilt-x', `${((event.clientY - rect.top) / rect.height - .5) * -6}deg`);
      card.style.setProperty('--tilt-y', `${((event.clientX - rect.left) / rect.width - .5) * 6}deg`);
    }, { passive: true });
    card.addEventListener('pointerleave', () => { card.style.removeProperty('--tilt-x'); card.style.removeProperty('--tilt-y'); });
  });
  const layer = document.querySelector('.cursor-layer');
  if (!layer) return;
  const trail = document.createElement('div'); trail.className = 'contact-comet'; trail.setAttribute('aria-hidden', 'true');
  const particles = Array.from({length: 8}, () => { const particle = document.createElement('i'); trail.append(particle); return { element: particle, x: 0, y: 0 }; });
  layer.prepend(trail);
  let x = 0, y = 0, frame = 0, lastMove = 0, active = false;
  const tick = now => {
    frame = 0;
    if (!active || document.hidden || now - lastMove > 350) { trail.classList.remove('is-visible'); active = false; return; }
    let px = x, py = y;
    particles.forEach((point, index) => { point.x += (px - point.x) * .32; point.y += (py - point.y) * .32; point.element.style.transform = `translate3d(${point.x}px,${point.y}px,0) translate(-50%,-50%) scale(${1-index*.09})`; px = point.x; py = point.y; });
    frame = requestAnimationFrame(tick);
  };
  addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return;
    const target = event.target instanceof Element && event.target.closest('#about, #contact');
    if (!target) { active = false; trail.classList.remove('is-visible'); if (frame) cancelAnimationFrame(frame); frame = 0; return; }
    x = event.clientX; y = event.clientY; lastMove = performance.now();
    if (!active) { particles.forEach(point => { point.x = x; point.y = y; }); active = true; trail.classList.add('is-visible'); }
    if (!frame) frame = requestAnimationFrame(tick);
  }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { active = false; trail.classList.remove('is-visible'); if (frame) cancelAnimationFrame(frame); frame = 0; } });
})();
