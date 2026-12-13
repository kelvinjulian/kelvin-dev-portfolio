(() => {
  const stage = document.querySelector('[data-lanyard-stage]');
  const hinge = stage?.querySelector('[data-lanyard-hinge]');
  const card = stage?.querySelector('[data-id-card]');
  if (!stage || !hinge || !card) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const image = card.querySelector('[data-id-avatar]');
  const fallback = card.querySelector('.id-avatar-fallback');
  const probe = new Image();
  probe.onload = () => { image.src = probe.src; image.hidden = false; fallback.hidden = true; };
  probe.src = 'assets/profile/avatar.jpg';
  const front = card.querySelector('.id-front'), back = card.querySelector('.id-back');
  let suppressClick = false, drag = null;
  card.addEventListener('click', event => {
    if (suppressClick && event.detail !== 0) { suppressClick = false; return; }
    const flipped = card.getAttribute('aria-pressed') !== 'true';
    card.setAttribute('aria-pressed', String(flipped));
    card.setAttribute('aria-label', flipped ? 'Flip developer ID card to show portrait' : 'Flip developer ID card to show technical details');
    front.setAttribute('aria-hidden', String(flipped)); back.setAttribute('aria-hidden', String(!flipped));
  });
  let frame = 0, visible = false, entered = false, last = 0;
  let angle = 0, velocity = 0, drop = 0, dropVelocity = 0, tiltX = 0, tiltY = 0, targetX = 0, targetY = 0;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const paint = now => {
    frame = 0;
    if (!visible || document.hidden || reduced.matches) return;
    const dt = Math.min((now - last) / 16.67 || 1, 2); last = now;
    if (!drag) { velocity += (-angle * .035 - velocity * .14) * dt; angle += velocity * dt; }
    dropVelocity += (-drop * .045 - dropVelocity * .22) * dt; drop += dropVelocity * dt;
    tiltX += (targetX - tiltX) * .13 * dt; tiltY += (targetY - tiltY) * .13 * dt;
    hinge.style.setProperty('--lanyard-swing', `${angle.toFixed(2)}deg`);
    hinge.style.setProperty('--lanyard-drop', `${drop.toFixed(2)}px`);
    card.style.setProperty('--id-rx', `${tiltX.toFixed(2)}deg`); card.style.setProperty('--id-ry', `${tiltY.toFixed(2)}deg`);
    if (drag || Math.abs(angle)+Math.abs(velocity)+Math.abs(drop)+Math.abs(dropVelocity)+Math.abs(targetX-tiltX)+Math.abs(targetY-tiltY) > .03) frame = requestAnimationFrame(paint);
  };
  const schedule = () => { if (!frame && visible && !document.hidden && !reduced.matches) { last = performance.now(); frame = requestAnimationFrame(paint); } };
  const observer = new IntersectionObserver(entries => {
    visible = entries.some(entry => entry.isIntersecting);
    if (visible && !entered && !reduced.matches) { entered = true; drop = -120; dropVelocity = 0; angle = 12; velocity = 0; }
    if (visible) schedule(); else { cancelAnimationFrame(frame); frame = 0; }
  }, {threshold:.1});
  observer.observe(stage);
  stage.addEventListener('pointermove', event => {
    if (reduced.matches) return;
    const rect = card.getBoundingClientRect();
    const x = clamp((event.clientX - rect.left) / rect.width, 0, 1), y = clamp((event.clientY - rect.top) / rect.height, 0, 1);
    if (event.pointerType === 'mouse' || drag) { targetY = (x-.5)*16; targetX = (.5-y)*12; card.style.setProperty('--light-x', `${x*100}%`); card.style.setProperty('--light-y', `${y*100}%`); }
    if (drag && event.pointerId === drag.id) { const dx=event.clientX-drag.x; if(Math.abs(dx)>6 || Math.abs(event.clientY-drag.y)>6) drag.moved=true; angle=clamp(drag.angle+dx*.08,-18,18); velocity=clamp((event.clientX-drag.lastX)*.025,-2,2); drag.lastX=event.clientX; }
    schedule();
  });
  stage.addEventListener('pointerleave', () => { if (!drag) { targetX=0; targetY=0; schedule(); } });
  card.addEventListener('pointerdown', event => {
    if (reduced.matches || event.button !== 0) return;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,lastX:event.clientX,angle,moved:false}; card.setPointerCapture(event.pointerId);
  });
  const release = event => {
    if (!drag || event.pointerId !== drag.id) return;
    suppressClick = drag.moved; drag = null; targetX=0; targetY=0; schedule();
  };
  card.addEventListener('pointerup',release); card.addEventListener('pointercancel',release);
  reduced.addEventListener('change', () => {
    if (reduced.matches) { cancelAnimationFrame(frame); frame=0; drag=null; angle=velocity=drop=dropVelocity=tiltX=tiltY=targetX=targetY=0; ['--lanyard-swing','--lanyard-drop'].forEach(prop=>hinge.style.removeProperty(prop)); ['--id-rx','--id-ry'].forEach(prop=>card.style.removeProperty(prop)); }
    else { entered=true; schedule(); }
  });
  document.addEventListener('visibilitychange', () => { if(document.hidden){cancelAnimationFrame(frame);frame=0;}else schedule(); });
})();