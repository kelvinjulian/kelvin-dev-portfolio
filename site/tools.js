(() => {
  const section = document.querySelector('.tech-stack');
  const field = section?.querySelector('[data-tech-field]');
  if (!field) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = matchMedia('(max-width: 760px)');
  const filters = [...section.querySelectorAll('[data-tech-filter]')];
  const shake = section.querySelector('[data-tech-shake]');
  let items = [], activeFilter = '', physics = null, visible = false, attempted = false, groups = null, projects = [], inspectedItem = null;
  const inspectorName = section.querySelector('[data-inspector-name]'), inspectorDetail = section.querySelector('[data-inspector-detail]');
  const inspect = item => {
    inspectedItem = item;
    if (!item) { inspectorName.textContent = 'Explore the stack.'; inspectorDetail.textContent = 'Hover, focus, or tap a token to see its details.'; return; }
    const name = item.dataset.techName, category = item.dataset.techCategory;
    const project = projects.find(entry => entry.tags?.some(tag => tag.toLowerCase() === name.toLowerCase()));
    inspectorName.textContent = name;
    inspectorDetail.textContent = `${category.charAt(0).toUpperCase() + category.slice(1)} • ${project ? `Used in ${project.title}` : 'No project listed yet'}`;
  };
  fetch('data/projects.fallback.json').then(response => response.ok ? response.json() : null).then(data => { projects = data?.projects?.filter(project => project.is_published) || []; if(inspectedItem)inspect(inspectedItem); }).catch(() => {});
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  // Simple Icons slug, authentic brand color and collider shape.
  const brands = {
    'HTML':['html5','E34F26','pill'],'CSS':['css','663399','pill'],'JavaScript':['javascript','F7DF1E','pill'],'TypeScript':['typescript','3178C6','pill'],'React':['react','61DAFB','pill'],'Next.js':['nextdotjs','FFFFFF','pill'],'Tailwind CSS':['tailwindcss','06B6D4','pill'],'Vite':['vite','BD34FE','hex'],
    'Flutter':['flutter','02569B','pill'],'Dart':['dart','0175C2','pill'],'GetX':['','9B59B6','pill'],'React Native':['react','61DAFB','pill'],'Kotlin':['kotlin','7F52FF','pill'],'Android':['android','3DDC84','square'],'Swift':['swift','F05138','pill'],'Expo':['expo','FFFFFF','square'],
    'Node.js':['nodedotjs','5FA04E','hex'],'Express':['express','FFFFFF','pill'],'Laravel':['laravel','FF2D20','pill'],'PHP':['php','777BB4','pill'],'Python':['python','3776AB','square'],'REST API':['','F59E0B','square'],'GraphQL':['graphql','E10098','hex'],'Firebase':['firebase','FFCA28','circle'],'Supabase':['supabase','3ECF8E','circle'],
    'PostgreSQL':['postgresql','4169E1','circle'],'MySQL':['mysql','4479A1','circle'],'MongoDB':['mongodb','47A248','circle'],'SQLite':['sqlite','48A9DC','circle'],'Firestore':['firebase','FFCA28','circle'],'Prisma':['prisma','65C9D5','hex'],'SQL':['','E59B45','square'],
    'Git':['git','F05032','circle'],'GitHub':['github','FFFFFF','circle'],'Docker':['docker','2496ED','circle'],'Linux':['linux','FCC624','hex'],'Vercel':['vercel','FFFFFF','square'],'Postman':['postman','FF6C37','square'],'Figma':['figma','F24E1E','circle'],'Playwright':['playwright','2EAD33','square']
  };
  const priority = ['React','TypeScript','Flutter','Python','PostgreSQL','Git','Node.js','Firebase','Docker','Laravel','Supabase','Figma','Tailwind CSS','GraphQL','Vite','JavaScript','Next.js','Linux'];
  const render = data => {
    const selected = Object.entries(data).flatMap(([category,names]) => names.map(name => ({category,name})));
    selected.sort((a,b) => (priority.indexOf(a.name)<0?100:priority.indexOf(a.name)) - (priority.indexOf(b.name)<0?100:priority.indexOf(b.name)));
    items = selected.slice(0,mobile.matches?18:36).map(({name,category}) => {
      const [slug,color,shape] = brands[name] || ['', 'A8C6B2', 'pill'];
      const tile = document.createElement('div'); tile.className = `tech-wordmark tech-token--${shape}`;
      tile.dataset.techItem = ''; tile.dataset.techCategory = category; tile.dataset.techName = name; tile.dataset.shape = shape;
      tile.style.setProperty('--brand', `#${color}`); tile.setAttribute('aria-label', `Inspect ${name}`); tile.setAttribute('role','button'); tile.tabIndex=0;
      tile.addEventListener('pointerenter', event => { if(event.pointerType==='mouse') inspect(tile); });
      tile.addEventListener('pointerleave', event => { if(event.pointerType==='mouse' && document.activeElement!==tile) inspect(null); });
      tile.addEventListener('focus', () => inspect(tile)); tile.addEventListener('blur', () => inspect(null));
      tile.addEventListener('click', () => inspect(tile)); tile.addEventListener('keydown', event => { if(event.key==='Enter'||event.key===' '){event.preventDefault();inspect(tile);} });
      const logo = document.createElement('span'); logo.className = 'tech-token-logo'; logo.setAttribute('aria-hidden','true');
      const fallback = document.createElement('span'); fallback.className = 'tech-token-fallback';
      fallback.textContent = name.replace(/[^a-z0-9 ]/gi,'').split(' ').map(word=>word[0]).join('').slice(0,2).toUpperCase(); logo.append(fallback);
      if(slug){const img=document.createElement('img');img.alt='';img.draggable=false;img.addEventListener('load',()=>logo.classList.add('has-logo'));img.addEventListener('error',()=>img.remove());img.src=`https://cdn.simpleicons.org/${slug}/${color}`;logo.append(img);}
      const label=document.createElement('span');label.className='tech-token-label';label.textContent=name;tile.append(logo,label);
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
    const engine = Engine.create(); engine.gravity.x = 0; engine.gravity.y = 0;
    let width = field.clientWidth, height = field.clientHeight, walls = [], raf = 0, last = 0;
    const pointer = {active:false,x:0,y:0}, bodies = [];
    const sizes = items.map(item => ({w:item.offsetWidth,h:item.offsetHeight}));
    field.classList.replace('is-static','is-physics');
    const bounds=()=>{
      width=field.clientWidth;height=field.clientHeight;walls.forEach(w=>Composite.remove(engine.world,w));
      walls=[Bodies.rectangle(width/2,-30,width+120,60,{isStatic:true}),Bodies.rectangle(width/2,height+30,width+120,60,{isStatic:true}),Bodies.rectangle(-30,height/2,60,height+120,{isStatic:true}),Bodies.rectangle(width+30,height/2,60,height+120,{isStatic:true})];Composite.add(engine.world,walls);
    };
    bounds();
    const cols=mobile.matches?3:Math.max(3,Math.floor(width/170)), rows=Math.ceil(items.length/cols);
    items.forEach((item,index)=>{
      const {w,h}=sizes[index], shape=item.dataset.shape;
      const radius=Math.hypot(w,h)/2+4;
      const x=clamp((index%cols+.5)*width/cols,radius,width-radius), y=clamp((Math.floor(index/cols)+.5)*height/rows,radius,height-radius);
      const options={restitution:.88,friction:.02,frictionAir:.002,chamfer:{radius:shape==='pill'?h/2:13}};
      const body=shape==='circle'?Bodies.circle(x,y,w/2,{restitution:.88,friction:.02,frictionAir:.002}):shape==='hex'?Bodies.polygon(x,y,6,w/2,{restitution:.88,friction:.02,frictionAir:.002}):Bodies.rectangle(x,y,w,h,options);
      bodies.push(body);Composite.add(engine.world,body);Body.setVelocity(body,{x:Math.sin(index*2.4)*.7,y:Math.cos(index*1.7)*.7});
      item.addEventListener('pointerdown',event=>{if(event.button!==0)return;event.preventDefault();item.setPointerCapture(event.pointerId);item.dataset.dragging='true';item._drag={id:event.pointerId,x:event.clientX,y:event.clientY,t:performance.now(),vx:0,vy:0};Body.setAngularVelocity(body,0);});
      item.addEventListener('pointermove',event=>{
        const drag=item._drag;if(!drag||drag.id!==event.pointerId)return;
        const now=performance.now(),dt=Math.max(1,now-drag.t),rect=field.getBoundingClientRect();
        drag.vx=clamp((event.clientX-drag.x)/dt*16,-12,12);drag.vy=clamp((event.clientY-drag.y)/dt*16,-12,12);drag.x=event.clientX;drag.y=event.clientY;drag.t=now;
        const radius=Math.hypot(w,h)/2;Body.setPosition(body,{x:clamp(event.clientX-rect.left,radius,width-radius),y:clamp(event.clientY-rect.top,radius,height-radius)});Body.setVelocity(body,{x:0,y:0});
      });
      const finish=event=>{const drag=item._drag;if(!drag||drag.id!==event.pointerId)return;Body.setVelocity(body,{x:drag.vx,y:drag.vy});Body.setAngularVelocity(body,drag.vx*.01);item._drag=null;delete item.dataset.dragging;};
      item.addEventListener('pointerup',finish);item.addEventListener('pointercancel',finish);item.addEventListener('lostpointercapture',finish);
    });
    const move=event=>{if(event.pointerType!=='mouse')return;const r=field.getBoundingClientRect();pointer.x=event.clientX-r.left;pointer.y=event.clientY-r.top;pointer.active=true;};
    const leave=()=>{pointer.active=false};field.addEventListener('pointermove',move,{passive:true});field.addEventListener('pointerleave',leave);
    const burst=()=>bodies.forEach(body=>{const angle=Math.random()*Math.PI*2,speed=4+Math.random()*5;Body.setVelocity(body,{x:Math.cos(angle)*speed,y:Math.sin(angle)*speed});Body.setAngularVelocity(body,(Math.random()-.5)*.08);});
    const frame=now=>{
      if(!visible||document.hidden){raf=0;return;}
      const dt=Math.min(24,now-last||16.67);last=now;
      const selected=activeFilter ? items.filter(item=>item.dataset.techCategory===activeFilter) : [];
      bodies.forEach((body,index)=>{
        if(items[index]._drag)return;
        const dx=body.position.x-pointer.x,dy=body.position.y-pointer.y,d=Math.hypot(dx,dy);
        if(pointer.active&&d<125&&d>1)Body.applyForce(body,body.position,{x:dx/d*.00012,y:dy/d*.00012});
        let tx=width/2,ty=height/2,strength=.000000015;
        if(selected.includes(items[index])){const n=selected.indexOf(items[index]),angle=n*Math.PI*2/selected.length,radius=Math.min(width,height)*.25;tx+=Math.cos(angle)*radius;ty+=Math.sin(angle)*radius;strength=.0000003;}
        Body.applyForce(body,body.position,{x:(tx-body.position.x)*strength*body.mass,y:(ty-body.position.y)*strength*body.mass});
      });
      Engine.update(engine,dt);
      bodies.forEach((body,index)=>{
        const {w,h}=sizes[index],hw=(Math.abs(Math.cos(body.angle))*w+Math.abs(Math.sin(body.angle))*h)/2,hh=(Math.abs(Math.sin(body.angle))*w+Math.abs(Math.cos(body.angle))*h)/2;
        const x=clamp(body.position.x,hw+2,width-hw-2),y=clamp(body.position.y,hh+2,height-hh-2);
        const hitX=x!==body.position.x,hitY=y!==body.position.y;
        if(hitX||hitY){const v={...body.velocity};Body.setPosition(body,{x,y});Body.setVelocity(body,{x:hitX?-v.x*.85:v.x,y:hitY?-v.y*.85:v.y});}
        items[index].style.transform=`translate3d(${x-w/2}px,${y-h/2}px,0) rotate(${body.angle}rad)`;
      });
      raf=requestAnimationFrame(frame);
    };
    const start=()=>{if(visible&&!document.hidden&&!raf){last=performance.now();raf=requestAnimationFrame(frame)}};
    const resize=new ResizeObserver(bounds);resize.observe(field);document.addEventListener('visibilitychange',start);
    physics={burst,start,destroy:()=>{cancelAnimationFrame(raf);raf=0;resize.disconnect();document.removeEventListener('visibilitychange',start);field.removeEventListener('pointermove',move);field.removeEventListener('pointerleave',leave);field.classList.replace('is-physics','is-static');}};
    start();
  };
  const loadMatter = () => {
    if(attempted||reduced)return;attempted=true;
    const script=document.createElement('script');script.src='https://cdnjs.cloudflare.com/ajax/libs/matter-js/0.19.0/matter.min.js';script.async=true;
    script.onload=initPhysics;script.onerror=()=>{field.classList.add('is-static')};document.head.append(script);
  };
  const observer=new IntersectionObserver(entries=>{visible=entries.some(entry=>entry.isIntersecting);if(visible){loadMatter();physics?.start()}},{rootMargin:'240px'});observer.observe(field);
  if (window.TECH_DATA && typeof window.TECH_DATA === 'object') {
    groups = window.TECH_DATA;
    render(groups);
    if (attempted && window.Matter) initPhysics();
  } else {
    field.textContent = 'Technology list is temporarily unavailable.';
  }
  mobile.addEventListener('change',()=>{if(!groups)return;physics?.destroy();physics=null;render(groups);if(window.Matter&&!reduced)initPhysics()});
})();
