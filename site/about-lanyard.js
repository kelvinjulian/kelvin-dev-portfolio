(() => {
  const stage = document.querySelector('[data-lanyard-stage]');
  const about = document.querySelector('#about');
  const hinge = stage?.querySelector('[data-lanyard-hinge]');
  const card = stage?.querySelector('[data-id-card]');
  if (!about || !stage || !hinge || !card) return;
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
  const ribbon = document.querySelector('.marquee-ribbon');
  const clip = stage.querySelector('.lanyard-clip');
  let frame = 0, visible = false, last = 0, x = 0, y = 0, vx = 0, vy = 0;
  let tiltX = 0, tiltY = 0, targetX = 0, targetY = 0, rotation = 0, angularVelocity = 0;
  const stickers = [...stage.querySelectorAll('[data-lanyard-sticker]')];
  const tensionOutput = stage.querySelector('[data-lanyard-tension]'), angleOutput = stage.querySelector('[data-lanyard-angle]'), offsetOutput = stage.querySelector('[data-lanyard-offset]');
  const reticle = stage.querySelector('.lanyard-reticle');
  const strap = stage.querySelector('[data-lanyard-strap]');
  let geometry = null, stickerPositions = [], lastTelemetry = '';
  let cardWidth=0, cardHeight=0, clipOffset=0;
  const signed = n => `${n < 0 ? '-' : '+'}${String(Math.abs(Math.round(n))).padStart(3,'0')}`;
  const measure = () => {
    if (!ribbon) return;
    const sr = stage.getBoundingClientRect(), box = ribbon.getBoundingClientRect(), matrix = new DOMMatrixReadOnly(getComputedStyle(ribbon).transform);
    const anchorX = sr.left + hinge.offsetLeft + hinge.offsetWidth / 2;
    const anchorY = box.top + box.height / 2 + ribbon.offsetHeight / (2 * matrix.a) + (anchorX - box.left - box.width / 2) * matrix.b / matrix.a;
    const clipX = sr.left + hinge.offsetLeft + hinge.offsetWidth / 2;
    const clipY = sr.top + hinge.offsetTop + clip.offsetTop + clip.offsetHeight / 2;
    geometry = {anchorX:anchorX-sr.left, anchorY:anchorY-sr.top, clipX:clipX-sr.left, clipY:clipY-sr.top};
    stage.style.setProperty('--anchor-x',`${geometry.anchorX}px`); stage.style.setProperty('--anchor-y',`${geometry.anchorY}px`);
    cardWidth=card.offsetWidth; cardHeight=card.offsetHeight; clipOffset=clip.offsetTop+clip.offsetHeight/2;
    stickerPositions = stickers.map(el => ({el,x:el.offsetLeft+el.offsetWidth/2,y:el.offsetTop+el.offsetHeight/2}));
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
    strap.style.transform=`rotate(${angle}deg) scaleY(${length/240})`;
    const section=about.getBoundingClientRect();
    const tension=Math.min(100,Math.round(Math.hypot(x,y)/Math.hypot(section.width,section.height)*100));
    reticle.style.setProperty('--radar-scale',1+tension*.0015);
    const text=`${tension}|${angle.toFixed(1)}|${signed(x)} / ${signed(y)}`;
    if(text!==lastTelemetry){tensionOutput.textContent=`${String(tension).padStart(3,'0')}%`;angleOutput.textContent=`${angle>=0?'+':''}${angle.toFixed(1)}°`;offsetOutput.textContent=`${signed(x)} / ${signed(y)}`;lastTelemetry=text;}
    const cx=geometry.clipX+x,cy=geometry.clipY+y+cardHeight*.5, proximity=cardWidth*.5+140;
    stickerPositions.forEach(({el,x:sx,y:sy})=>{const dx=sx-cx,dy=sy-cy,d=Math.hypot(dx,dy)||1,strength=Math.max(0,1-d/proximity);el.style.setProperty('--sticker-x',`${dx/d*strength*28}px`);el.style.setProperty('--sticker-y',`${dy/d*strength*28}px`);el.style.setProperty('--sticker-tilt',`${dx/d*strength*10}deg`);});
  };
  const render = () => {
    hinge.style.setProperty('--drag-x', `${x.toFixed(2)}px`);
    hinge.style.setProperty('--drag-y', `${y.toFixed(2)}px`);
    hinge.style.setProperty('--drag-angle', `${rotation.toFixed(2)}deg`);
    card.style.setProperty('--id-rx', `${tiltX.toFixed(2)}deg`);
    card.style.setProperty('--id-ry', `${tiltY.toFixed(2)}deg`);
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
    render();
    if (drag || Math.abs(x)+Math.abs(y)+Math.abs(vx)+Math.abs(vy)+Math.abs(targetX-tiltX)+Math.abs(targetY-tiltY)+Math.abs(rotation)+Math.abs(angularVelocity)>.05) frame=requestAnimationFrame(paint);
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
  const reset=()=>{cancelAnimationFrame(frame);frame=0;drag=null;about.classList.remove('is-lanyard-dragging');x=y=vx=vy=tiltX=tiltY=targetX=targetY=rotation=angularVelocity=0;render();};
  reduced.addEventListener('change',()=>{if(reduced.matches)reset();else schedule();});
  addEventListener('resize',()=>{measure();render();},{passive:true});
  document.fonts?.ready.then(()=>{measure();render();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;}else{updateStrap();schedule();}});
  measure(); render();
})();
