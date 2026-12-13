(() => {
  const section = document.querySelector('.tech-stack');
  const field = section?.querySelector('[data-tech-field]');
  if (!field) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = matchMedia('(max-width: 760px)');
  const filters = [...section.querySelectorAll('[data-tech-filter]')];
  const shake = section.querySelector('[data-tech-shake]');
  let items = [], activeFilter = '', physics = null, visible = false, attempted = false, groups = null;
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const render = data => {
    const categories = Object.keys(data), selected = [];
    for (let i = 0; selected.length < (mobile.matches ? 18 : 36); i++) {
      let added = false;
      categories.forEach(category => { if (data[category][i] && selected.length < (mobile.matches ? 18 : 36)) { selected.push({ category, name: data[category][i] }); added = true; } });
      if (!added) break;
    }
    items = selected.map(({name, category}) => {
      const tile = document.createElement('div'); tile.className = 'tech-wordmark';
      tile.dataset.techItem = ''; tile.dataset.techCategory = category;
      const label = document.createElement('span'); label.textContent = name; tile.append(label);
      return tile;
    });
    field.replaceChildren(...items); applyFilter();
  };
  const applyFilter = () => {
    filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.techFilter === activeFilter)));
    items.forEach(item => { item.classList.toggle('is-dimmed', Boolean(activeFilter && item.dataset.techCategory !== activeFilter)); item.classList.toggle('is-selected', item.dataset.techCategory === activeFilter); });
  };
  filters.forEach(button => button.addEventListener('click', () => { activeFilter = activeFilter === button.dataset.techFilter ? '' : button.dataset.techFilter; applyFilter(); }));
  shake.addEventListener('click', () => physics?.burst());
  const initPhysics = () => {
    if (!window.Matter || reduced || !items.length || physics) return;
    const { Engine, Bodies, Body, Composite } = window.Matter;
    const engine = Engine.create(); engine.gravity.scale = 0;
    const tileSize = items[0].getBoundingClientRect().width, half = tileSize / 2 + 5;
    let width = field.clientWidth, height = field.clientHeight, walls = [], raf = 0, last = 0, burstDone = false;
    const pointer = { active: false, x: 0, y: 0 }, bodies = [];
    const bounds = () => {
      width = field.clientWidth; height = field.clientHeight;
      walls.forEach(w => Composite.remove(engine.world, w));
      walls = [Bodies.rectangle(width/2, -25, width+100, 50, {isStatic:true}), Bodies.rectangle(width/2, height+25, width+100, 50, {isStatic:true}), Bodies.rectangle(-25,height/2,50,height+100,{isStatic:true}), Bodies.rectangle(width+25,height/2,50,height+100,{isStatic:true})];
      Composite.add(engine.world, walls);
      bodies.forEach(body => Body.setPosition(body, {x:clamp(body.position.x,half,width-half),y:clamp(body.position.y,half,height-half)}));
    };
    field.classList.replace('is-static', 'is-physics'); bounds();
    const columns = Math.max(1, Math.floor((width - 16) / (tileSize + 8)));
    const rows = Math.ceil(items.length / columns);
    items.forEach((item, index) => {
      const x = clamp((index % columns + .5) * width / columns, half, width-half);
      const y = clamp((Math.floor(index / columns) + .5) * height / rows, half, height-half);
      const body = Bodies.rectangle(x,y,tileSize+6,tileSize+6,{restitution:.7,frictionAir:.02,inertia:Infinity});
      bodies.push(body); Composite.add(engine.world,body);
      item.addEventListener('pointerdown', event => {
        if (event.button !== 0) return;
        event.preventDefault(); item.setPointerCapture(event.pointerId); item.dataset.dragging = 'true';
        item._drag = {id:event.pointerId,x:event.clientX,y:event.clientY,t:performance.now(),vx:0,vy:0};
      });
      item.addEventListener('pointermove', event => {
        const drag = item._drag; if (!drag || drag.id !== event.pointerId) return;
        const now=performance.now(), dt=Math.max(1,now-drag.t), rect=field.getBoundingClientRect();
        drag.vx=clamp((event.clientX-drag.x)/dt*16,-8,8); drag.vy=clamp((event.clientY-drag.y)/dt*16,-8,8);
        drag.x=event.clientX; drag.y=event.clientY; drag.t=now;
        Body.setPosition(body,{x:clamp(event.clientX-rect.left,half,width-half),y:clamp(event.clientY-rect.top,half,height-half)}); Body.setVelocity(body,{x:0,y:0});
      });
      const finish = event => {const drag=item._drag;if(!drag||drag.id!==event.pointerId)return;Body.setVelocity(body,{x:drag.vx,y:drag.vy});item._drag=null;delete item.dataset.dragging;};
      item.addEventListener('pointerup',finish);item.addEventListener('pointercancel',finish);
    });

    field.addEventListener('pointermove',event=>{if(event.pointerType!=='mouse')return;const r=field.getBoundingClientRect();pointer.x=event.clientX-r.left;pointer.y=event.clientY-r.top;pointer.active=true;},{passive:true});
    field.addEventListener('pointerleave',()=>{pointer.active=false});
    const burst = () => bodies.forEach((body,index)=>{const angle=index*2.399;Body.setVelocity(body,{x:Math.cos(angle)*2,y:Math.sin(angle)*2});});
    const frame = now => {
      if (!visible || document.hidden) { raf=0; return; }
      const dt=Math.min(24,now-last||16.67);last=now;
      bodies.forEach((body,index)=>{
        if(items[index]._drag)return;
        const dx=body.position.x-pointer.x,dy=body.position.y-pointer.y,d=Math.hypot(dx,dy);
        if(pointer.active&&d<130&&d>1)Body.applyForce(body,body.position,{x:dx/d*.00002,y:dy/d*.00002});
        const selected=activeFilter&&items[index].dataset.techCategory===activeFilter;
        const cx=width/2-body.position.x,cy=height/2-body.position.y,len=Math.max(1,Math.hypot(cx,cy));
        Body.applyForce(body,body.position,{x:Math.sin(now/2400+index)*.0000006+(selected?cx/len*.000006:0),y:Math.cos(now/2700+index)*.0000006+(selected?cy/len*.000006:0)});
      });
      Engine.update(engine,dt);
      bodies.forEach((body,index)=>{const x=clamp(body.position.x,half,width-half),y=clamp(body.position.y,half,height-half);if(x!==body.position.x||y!==body.position.y)Body.setPosition(body,{x,y});items[index].style.transform=`translate3d(${x-tileSize/2}px,${y-tileSize/2}px,0)`;});
      raf=requestAnimationFrame(frame);
    };
    const start=()=>{if(visible&&!document.hidden&&!raf){if(!burstDone){burst();burstDone=true}last=performance.now();raf=requestAnimationFrame(frame)}};
    const resize=new ResizeObserver(bounds);resize.observe(field);
    document.addEventListener('visibilitychange',start);
    physics={burst,start,destroy:()=>{cancelAnimationFrame(raf);resize.disconnect();document.removeEventListener('visibilitychange',start);field.classList.replace('is-physics','is-static');}};
    start();
  };
  const loadMatter = () => {
    if(attempted||reduced)return;attempted=true;
    const script=document.createElement('script');script.src='https://cdnjs.cloudflare.com/ajax/libs/matter-js/0.19.0/matter.min.js';script.async=true;
    script.onload=initPhysics;script.onerror=()=>{field.classList.add('is-static')};document.head.append(script);
  };
  const observer=new IntersectionObserver(entries=>{visible=entries.some(entry=>entry.isIntersecting);if(visible){loadMatter();physics?.start()}},{rootMargin:'240px'});observer.observe(field);
  fetch('data/tech.json').then(response=>{if(!response.ok)throw Error('data unavailable');return response.json()}).then(data=>{groups=data;render(data);if(attempted&&window.Matter)initPhysics()}).catch(()=>{field.textContent='Technology list is temporarily unavailable.'});
  mobile.addEventListener('change',()=>{if(!groups)return;physics?.destroy();physics=null;render(groups);if(window.Matter&&!reduced)initPhysics()});
})();
