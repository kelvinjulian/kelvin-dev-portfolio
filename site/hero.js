(() => {
  const hero = document.querySelector('.hero');
  const stage = hero?.querySelector('.hero-stage');
  if (!stage) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(pointer: fine)');
  const screens = [...stage.querySelectorAll('[data-hero-project]')];
  const links = [...stage.querySelectorAll('[data-hero-link]')];
  const depths = [.55, 1, .78, 1.2];
  links.forEach(link => {
    const screen = screens.find(item => item.dataset.heroProject === link.dataset.heroLink);
    const activate = () => screen?.classList.add('is-exploring');
    const deactivate = () => screen?.classList.remove('is-exploring');
    link.addEventListener('pointerenter', activate);
    link.addEventListener('pointerleave', deactivate);
    link.addEventListener('focus', activate);
    link.addEventListener('blur', deactivate);
    link.addEventListener('click', event => {
      event.preventDefault();
      const project = [...document.querySelectorAll('.project-list > .project')].find(item => item.dataset.slug === link.dataset.heroLink);
      const target = project || document.querySelector('#work');
      if (!target) return;
      target.scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth', block: 'center' });
      if (project) {
        const button = project.querySelector('[data-case-open]');
        if (button) button.focus({ preventScroll: true });
      }
    });
  });
  let frame = 0, currentX = 0, currentY = 0, targetX = 0, targetY = 0;
  const paint = () => {
    frame = 0;
    currentX += (targetX - currentX) * .12; currentY += (targetY - currentY) * .12;
    screens.forEach((screen, index) => {
      const depth = depths[index];
      screen.style.setProperty('--hero-x', `${(currentX * 15 * depth).toFixed(2)}px`);
      screen.style.setProperty('--hero-y', `${(currentY * 11 * depth).toFixed(2)}px`);
      screen.style.setProperty('--hero-ry', `${(currentX * 3 * depth).toFixed(2)}deg`);
      screen.style.setProperty('--hero-rx', `${(-currentY * 2.5 * depth).toFixed(2)}deg`);
    });
    if (Math.abs(targetX-currentX) + Math.abs(targetY-currentY) > .002) frame = requestAnimationFrame(paint);
  };
  const schedule = () => { if (!frame && !document.hidden && !reduced.matches && fine.matches) frame = requestAnimationFrame(paint); };
  stage.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || reduced.matches || !fine.matches) return;
    const rect = stage.getBoundingClientRect();
    targetX = Math.max(-1, Math.min(1, (event.clientX - rect.left) / rect.width * 2 - 1));
    targetY = Math.max(-1, Math.min(1, (event.clientY - rect.top) / rect.height * 2 - 1));
    schedule();
  }, { passive: true });
  stage.addEventListener('pointerleave', () => { targetX = 0; targetY = 0; schedule(); });
  reduced.addEventListener('change', () => { if (reduced.matches) { cancelAnimationFrame(frame); frame = 0; screens.forEach(screen => ['--hero-x','--hero-y','--hero-rx','--hero-ry'].forEach(name => screen.style.removeProperty(name))); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(frame); frame = 0; } else schedule(); });
})();
