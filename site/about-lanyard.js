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
  const ribbon = document.querySelector('.marquee-ribbon');
  const clip = stage.querySelector('.lanyard-clip');
  let frame = 0, visible = false, last = 0, x = 0, y = 0, vx = 0, vy = 0;
  let tiltX = 0, tiltY = 0, targetX = 0, targetY = 0;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const updateStrap = () => {
    if (!ribbon) return;
    const stageRect = stage.getBoundingClientRect(), clipRect = clip.getBoundingClientRect();
    const clipX = clipRect.left + clipRect.width / 2, clipY = clipRect.top + clipRect.height / 2;
    // The lower edge is rotated; calculate its actual height at the fixed attachment x.
    const box = ribbon.getBoundingClientRect(), matrix = new DOMMatrixReadOnly(getComputedStyle(ribbon).transform);
    const centerX = box.left + box.width / 2, centerY = box.top + box.height / 2;
    const anchorX = stageRect.left + hinge.offsetLeft + hinge.offsetWidth / 2;
    const anchorY = centerY + ribbon.offsetHeight / (2 * matrix.a) + (anchorX - centerX) * matrix.b / matrix.a;
    const dx = clipX-anchorX, dy = clipY-anchorY;
    stage.style.setProperty('--anchor-x', `${anchorX-stageRect.left}px`);
    stage.style.setProperty('--anchor-y', `${anchorY-stageRect.top}px`);
    stage.style.setProperty('--strap-length', `${Math.hypot(dx,dy)}px`);
    stage.style.setProperty('--strap-angle', `${-Math.atan2(dx,dy)*180/Math.PI}deg`);
  };
  const render = () => {
    hinge.style.setProperty('--drag-x', `${x.toFixed(2)}px`);
    hinge.style.setProperty('--drag-y', `${y.toFixed(2)}px`);
    hinge.style.setProperty('--drag-angle', `${clamp(x*.045,-12,12).toFixed(2)}deg`);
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
      x += vx*dt; y += vy*dt;
    }
    tiltX += (targetX-tiltX)*.14*dt; tiltY += (targetY-tiltY)*.14*dt;
    render();
    if (drag || Math.abs(x)+Math.abs(y)+Math.abs(vx)+Math.abs(vy)+Math.abs(targetX-tiltX)+Math.abs(targetY-tiltY)>.05) frame=requestAnimationFrame(paint);
  };
  const schedule=()=>{if(!frame&&visible&&!document.hidden&&!reduced.matches){last=performance.now();frame=requestAnimationFrame(paint);}};
  const observer=new IntersectionObserver(entries=>{visible=entries.some(entry=>entry.isIntersecting);if(visible){updateStrap();schedule();}else{cancelAnimationFrame(frame);frame=0;}},{threshold:.01});
  observer.observe(stage);
  card.addEventListener('pointerdown', event => {
    if(reduced.matches || event.button!==0)return;
    suppressClick=false;
    drag={id:event.pointerId,startX:event.clientX,startY:event.clientY,originX:x,originY:y,lastX:event.clientX,lastY:event.clientY,time:performance.now(),moved:false};
    vx=vy=0;card.setPointerCapture(event.pointerId);
  });
  card.addEventListener('pointermove',event=>{
    if(reduced.matches)return;
    const rect=card.getBoundingClientRect(), px=clamp((event.clientX-rect.left)/rect.width,0,1),py=clamp((event.clientY-rect.top)/rect.height,0,1);
    if(event.pointerType==='mouse'||drag){targetY=(px-.5)*16;targetX=(.5-py)*12;card.style.setProperty('--light-x',`${px*100}%`);card.style.setProperty('--light-y',`${py*100}%`);}
    if(drag && event.pointerId===drag.id){
      const dx=event.clientX-drag.startX,dy=event.clientY-drag.startY,now=performance.now(),dt=Math.max(8,now-drag.time);
      if(Math.hypot(dx,dy)>=6)drag.moved=true;
      if(drag.moved){x=clamp(drag.originX+dx,-180,180);y=clamp(drag.originY+dy,-130,190);vx=clamp((event.clientX-drag.lastX)/dt*16,-8,8);vy=clamp((event.clientY-drag.lastY)/dt*16,-8,8);}
      drag.lastX=event.clientX;drag.lastY=event.clientY;drag.time=now;render();
    }
    schedule();
  });
  card.addEventListener('pointerleave',()=>{if(!drag){targetX=targetY=0;schedule();}});
  const release=event=>{if(!drag||event.pointerId!==drag.id)return;suppressClick=drag.moved;drag=null;targetX=targetY=0;schedule();};
  card.addEventListener('pointerup',release);card.addEventListener('pointercancel',event=>{release(event);suppressClick=false;});
  const reset=()=>{cancelAnimationFrame(frame);frame=0;drag=null;x=y=vx=vy=tiltX=tiltY=targetX=targetY=0;render();};
  reduced.addEventListener('change',()=>{if(reduced.matches)reset();else schedule();});
  addEventListener('resize',updateStrap,{passive:true});
  document.fonts?.ready.then(updateStrap);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;}else{updateStrap();schedule();}});
  updateStrap();
})();
