(() => {
  // Manual resting-position controls. Desktop anchor is a viewport-relative inset
  // from the About content's right edge; smaller values move the card right.
  // Length and vertical offset are in pixels; positive offset moves the card down.
  const lanyardConfig = {
    desktopAnchorInset: '21vw', // 21vw puts the card near 70.5% at 1536px.
    strapLength: 240,          // Resting strap length adjustment, in pixels.
    verticalOffset: 0          // Additional resting card offset, in pixels.
  };
  const stage = document.querySelector('[data-lanyard-stage]');
  const about = document.querySelector('#about');
  const hinge = stage?.querySelector('[data-lanyard-hinge]');
  const card = stage?.querySelector('[data-id-card]');
  if (!about || !stage || !hinge || !card) return;
  stage.style.setProperty('--lanyard-anchor-inset', lanyardConfig.desktopAnchorInset);
  stage.style.setProperty('--lanyard-length', `${lanyardConfig.strapLength}px`);
  stage.style.setProperty('--lanyard-offset-y', `${lanyardConfig.verticalOffset}px`);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const image = card.querySelector('[data-id-avatar]');
  const fallback = card.querySelector('.id-avatar-fallback');
  if (image && fallback) {
    const showPortrait = () => { image.hidden = false; fallback.hidden = true; };
    const showFallback = () => { image.hidden = true; fallback.hidden = false; };
    image.addEventListener('load', showPortrait);
    image.addEventListener('error', showFallback);
    if (image.complete) {
      if (image.naturalWidth > 0) showPortrait();
      else showFallback();
    }
  }
  const front = card.querySelector('.id-front'), back = card.querySelector('.id-back');
  let suppressClick = false, drag = null;
  card.addEventListener('click', event => {
    if (suppressClick && event.detail !== 0) { suppressClick = false; return; }
    const flipped = card.getAttribute('aria-pressed') !== 'true';
    card.setAttribute('aria-pressed', String(flipped));
    card.setAttribute('aria-label', flipped ? 'Flip developer ID card to show portrait' : 'Flip developer ID card to show technical details');
    front.setAttribute('aria-hidden', String(flipped)); back.setAttribute('aria-hidden', String(!flipped));
  });
  const ribbon = document.querySelector('.marquee-ribbon');
  const clip = stage.querySelector('.lanyard-clip');
  let frame = 0, visible = false, last = 0, x = 0, y = 0, vx = 0, vy = 0;
  let tiltX = 0, tiltY = 0, targetX = 0, targetY = 0, rotation = 0, angularVelocity = 0;
  const strap = stage.querySelector('[data-lanyard-strap]');
  const watermark = stage.querySelector('[data-lanyard-watermark]');
  const orbit = stage.querySelector('[data-lanyard-orbit]');
  const charm = stage.querySelector('[data-lanyard-charm]');
  let geometry = null, clipOffset=0, orbitAngle=0, orbitSpeed=0, charmAngle=0, charmVelocity=0;
  const measure = () => {
    if (!ribbon) return;
    const sr = stage.getBoundingClientRect(), box = ribbon.getBoundingClientRect(), matrix = new DOMMatrixReadOnly(getComputedStyle(ribbon).transform);
    const anchorX = sr.left + hinge.offsetLeft + hinge.offsetWidth / 2;
    const anchorY = box.top + box.height / 2 + ribbon.offsetHeight / (2 * matrix.a) + (anchorX - box.left - box.width / 2) * matrix.b / matrix.a;
    const clipX = sr.left + hinge.offsetLeft + hinge.offsetWidth / 2;
    const clipY = sr.top + hinge.offsetTop + clip.offsetTop + clip.offsetHeight / 2;
    geometry = {anchorX:anchorX-sr.left, anchorY:anchorY-sr.top, clipX:clipX-sr.left, clipY:clipY-sr.top};
    stage.style.setProperty('--anchor-x',`${geometry.anchorX}px`); stage.style.setProperty('--anchor-y',`${geometry.anchorY}px`);
    clipOffset=clip.offsetTop+clip.offsetHeight/2;
  };
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const constrainPosition = (nextX, nextY) => {
    const section = about.getBoundingClientRect(), rect = card.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2 - x, centerY = rect.top + rect.height / 2 - y;
    return {
      x: clamp(nextX, section.left - centerX, section.right - centerX),
      y: clamp(nextY, section.top - centerY, section.bottom - centerY)
    };
  };
  const updateStrap = () => {
    if (!geometry) measure();
    if (!geometry) return;
    const radians=rotation*Math.PI/180, offset=clipOffset;
    const dx=geometry.clipX+x-Math.sin(radians)*offset-geometry.anchorX;
    const dy=geometry.clipY+y+(Math.cos(radians)-1)*offset-geometry.anchorY;
    const length=Math.hypot(dx,dy), angle=-Math.atan2(dx,dy)*180/Math.PI;
    strap.style.transform=`rotate(${angle}deg) scaleY(${length/lanyardConfig.strapLength})`;
    watermark.style.transform=`translate3d(${(-x*.04).toFixed(2)}px,${(-y*.04).toFixed(2)}px,0)`;
    orbit.style.transform=`translateX(-50%) rotate(${orbitAngle.toFixed(2)}deg)`;
    charm.style.transform=`rotate(${charmAngle.toFixed(2)}deg)`;
  };
  const render = () => {
    hinge.style.setProperty('--drag-x', `${x.toFixed(2)}px`);
    hinge.style.setProperty('--drag-y', `${y.toFixed(2)}px`);
    hinge.style.setProperty('--drag-angle', `${rotation.toFixed(2)}deg`);
    card.style.setProperty('--id-rx', `${tiltX.toFixed(2)}deg`);
    card.style.setProperty('--id-ry', `${tiltY.toFixed(2)}deg`);
    card.style.setProperty('--id-sx', `${(-tiltY * 0.9).toFixed(2)}px`);
    card.style.setProperty('--id-sy', `${(tiltX * 0.9).toFixed(2)}px`);
    updateStrap();
  };
  const paint = now => {
    frame = 0;
    if (!visible || document.hidden || reduced.matches) return;
    const dt = Math.min((now-last)/16.67 || 1, 2); last=now;
    if (!drag) {
      vx += (-x*.035-vx*.12)*dt; vy += (-y*.055-vy*.17)*dt;
      const next=constrainPosition(x+vx*dt,y+vy*dt);
      if(next.x!==x+vx*dt)vx=0;
      if(next.y!==y+vy*dt)vy=0;
      x=next.x; y=next.y;
    }
    const desiredRotation=clamp(x*.045+vx*.7,-22,22);
    angularVelocity += ((desiredRotation-rotation)*.045-angularVelocity*.18)*dt;
    rotation += angularVelocity*dt;
    tiltX += (targetX-tiltX)*.14*dt; tiltY += (targetY-tiltY)*.14*dt;
    const motion=drag && performance.now()-drag.time>80 ? 0 : vx;
    orbitSpeed += (clamp(motion*.055,-.5,.5)-orbitSpeed)*.08*dt;
    orbitAngle=(orbitAngle+(.06+orbitSpeed)*dt)%360;
    charmVelocity += ((clamp(-motion*3,-28,28)-charmAngle)*.035-charmVelocity*.14)*dt;
    charmAngle += charmVelocity*dt;
    render();
    frame=requestAnimationFrame(paint);
  };
  const schedule=()=>{if(!frame&&visible&&!document.hidden&&!reduced.matches){last=performance.now();frame=requestAnimationFrame(paint);}};
  const observer=new IntersectionObserver(entries=>{visible=entries.some(entry=>entry.isIntersecting);if(visible){updateStrap();schedule();}else{cancelAnimationFrame(frame);frame=0;}},{threshold:.01});
  observer.observe(stage);
  card.addEventListener('pointerdown', event => {
    if(reduced.matches || event.button!==0)return;
    suppressClick=false;
    drag={id:event.pointerId,startX:event.clientX,startY:event.clientY,originX:x,originY:y,lastX:event.clientX,lastY:event.clientY,time:performance.now(),moved:false};
    vx=vy=0;about.classList.add('is-lanyard-dragging');card.setPointerCapture(event.pointerId);
  });
  card.addEventListener('pointermove',event=>{
    if(reduced.matches)return;
    const rect=card.getBoundingClientRect(), px=clamp((event.clientX-rect.left)/rect.width,0,1),py=clamp((event.clientY-rect.top)/rect.height,0,1);
    if(event.pointerType==='mouse'||drag){targetY=(px-.5)*16;targetX=(.5-py)*12;card.style.setProperty('--light-x',`${px*100}%`);card.style.setProperty('--light-y',`${py*100}%`);}
    if(drag && event.pointerId===drag.id){
      const dx=event.clientX-drag.startX,dy=event.clientY-drag.startY,now=performance.now(),dt=Math.max(8,now-drag.time);
      if(Math.hypot(dx,dy)>=6)drag.moved=true;
      if(drag.moved){const next=constrainPosition(drag.originX+dx,drag.originY+dy);x=next.x;y=next.y;vx=clamp((event.clientX-drag.lastX)/dt*16,-8,8);vy=clamp((event.clientY-drag.lastY)/dt*16,-8,8);}
      drag.lastX=event.clientX;drag.lastY=event.clientY;drag.time=now;render();
    }
    schedule();
  });
  card.addEventListener('pointerleave',()=>{if(!drag){targetX=targetY=0;schedule();}});
  const release=event=>{if(!drag||event.pointerId!==drag.id)return;suppressClick=drag.moved;drag=null;about.classList.remove('is-lanyard-dragging');targetX=targetY=0;schedule();};
  card.addEventListener('pointerup',release);card.addEventListener('pointercancel',event=>{release(event);suppressClick=false;});card.addEventListener('lostpointercapture',release);
  const reset=()=>{cancelAnimationFrame(frame);frame=0;drag=null;about.classList.remove('is-lanyard-dragging');x=y=vx=vy=tiltX=tiltY=targetX=targetY=rotation=angularVelocity=orbitAngle=orbitSpeed=charmAngle=charmVelocity=0;render();};
  reduced.addEventListener('change',()=>{if(reduced.matches)reset();else schedule();});
  addEventListener('resize',()=>{measure();render();},{passive:true});
  document.fonts?.ready.then(()=>{measure();render();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;}else{updateStrap();schedule();}});
  measure(); render();
})();
