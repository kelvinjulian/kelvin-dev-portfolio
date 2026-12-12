(() => {
  const stages = [...document.querySelectorAll('[data-cell-canvas]')].map(canvas => ({
    canvas,
    context: canvas.getContext('2d'),
    root: canvas.closest('.about-section,.site-footer'),
    width: 0,
    height: 0,
    live: false
  })).filter(stage => stage.context && stage.root);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(pointer:fine)').matches && !reduced;
  const sourceSprites = {
    braces: ['..1...1', '..1...1', '..1...1', '...1.1.', '....1..', '...1.1.', '..1...1'],
    code: ['.1...1.', '1.....1', '...2...', '..2....', '.2.....', '1.....1', '.1...1.'],
    caret: ['.......', '1......', '.1.....', '..1....', '...1...', '....111', '.......'],
    semicolon: ['..111..', '..1.1..', '..111..', '.......', '...1...', '...1...', '..1....'],
    commit: ['...1...', '.1...1.', '1.....1', '1.....1', '1.....1', '.1...1.', '...1...'],
    brackets: ['1.....1', '1.....1', '1......', '1......', '1......', '1.....1', '1.....1'],
    sparkle: ['...1...', '..121..', '.1.1.1.', '1112111', '.1.1.1.', '..121..', '...1...'],
    leaf: ['....1..', '...111.', '..1121.', '.11221.', '112221.', '.11111.', '....1..']
  };
  const colors = { sky: '#7FB6D5', coral: '#E0674A', sand: '#E6D9A8', sage: '#B7C9B0', gold: '#F4B63F' };
  const palettes = {
    braces: ['sage','sky','coral'], code: ['sky','sage','sand'], caret: ['coral','sage','sky'],
    semicolon: ['sage','sand','sky'], commit: ['coral','sage','sky'], brackets: ['sky','sage','coral'],
    sparkle: ['sand','sage','sky'], leaf: ['sage','sand','coral']
  };
  const sprites = Object.fromEntries(Object.entries(sourceSprites).map(([name, rows]) => [name, Array.from({length:12},(_,y)=>Array.from({length:12},(_,x)=>rows[Math.floor(y*rows.length/12)][Math.floor(x*rows[0].length/12)]).join(''))]));
  const anchors = [...document.querySelectorAll('[data-cell-sprite]')].filter(anchor => stages.some(stage => stage.root === anchor));
  const live = new Set(), cursorTrail = [], ripples = [], bursts = [];
  const scatterState = new Map();
  const pointer = { x: -1000, y: -1000, stage: null };
  let frame = 0, timer = 0, lastDraw = 0, lastTrail = 0;
  const resizeStage = stage => {
    if (!stage.live) return;
    const rect = stage.root.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    stage.width = rect.width; stage.height = rect.height;
    const width = Math.round(stage.width*dpr), height = Math.round(stage.height*dpr);
    if(stage.canvas.width!==width||stage.canvas.height!==height){stage.canvas.width=width;stage.canvas.height=height;stage.context.setTransform(dpr,0,0,dpr,0,0);draw(performance.now())}
  };
  const isRunning = () => !document.hidden && !reduced && (live.size > 0 || cursorTrail.length || ripples.length || bursts.length);
  const draw = now => {
    if (!stages.length) return;
    if (now-lastDraw<240&&now!==0) { if(isRunning()&&!timer)timer=setTimeout(()=>{timer=0;requestAnimationFrame(draw)},Math.max(30,240-(now-lastDraw)));return; }
    lastDraw=now; frame++;
    stages.forEach(stage=>{
      if(!stage.live||!stage.width||!stage.height)return;
      const {context,root,width,height}=stage;
      context.clearRect(0,0,width,height);
      live.forEach(anchor=>{
        if(anchor!==root)return;
        const rect=root.getBoundingClientRect(),x0=0,y0=0;
        const keys=(root.dataset.cellSprite||'').split(',').map(key=>key.trim()).filter(key=>sprites[key]).slice(0,5);
        const spots=[[24,24],[width-192,24],[24,height-192],[width-192,height-192],[width*.5-96,height*.5-96]];
        keys.forEach((key,index)=>{
          const [rawX,rawY]=spots[index%spots.length],x=Math.max(8,Math.min(width-176,rawX)),y=Math.max(8,Math.min(height-176,rawY));
          const step=14,bitmap=sprites[key],stops=palettes[key],gradient=context.createLinearGradient(x,y,x+step*12,y+step*12);
          gradient.addColorStop(0,colors[stops[0]]);gradient.addColorStop(.52,colors[stops[1]]);gradient.addColorStop(1,colors[stops[2]]);
          context.fillStyle=gradient;context.globalAlpha=.56;
          bitmap.forEach((line,row)=>[...line].forEach((cell,col)=>{
            if(cell==='.'||((row*17+col*31+key.length*13)%100)<12)return;
            const flicker=!reduced&&((row*11+col*7+frame+key.length)%127)<3;if(flicker)return;
            const px=x+col*step,py=y+row*step;
            let sx=0,sy=0;
            // Idle sprites only flicker. Avoid per-pixel distance and Map work unless
            // the pointer is inside this stage and within scattering range.
            if(pointer.stage===root){
              const dx=pointer.x-(px+step/2),dy=pointer.y-(py+step/2);
              if(Math.abs(dx)<120&&Math.abs(dy)<120){
                const distance=Math.hypot(dx,dy);
                if(distance<120){
                  const stateKey=`${root.id||root.className}:${key}:${row}:${col}`,state=scatterState.get(stateKey)||{x:0,y:0};
                  const target=(120-distance)/18;
                  state.x+=(Math.sign(dx)*target-state.x)*.22;state.y+=(Math.sign(dy)*target-state.y)*.22;
                  scatterState.set(stateKey,state);sx=Math.round(state.x/step)*step;sy=Math.round(state.y/step)*step;
                }
              }
            }
            context.fillRect(px+sx,py+sy,step,step);
          }));
          void rect;void x0;void y0;
        });
      });
      const nowTime=performance.now();
      cursorTrail.forEach(cell=>{if(cell.root!==root)return;const age=nowTime-cell.born;if(age>650)return;context.globalAlpha=(1-age/650)*.62;context.fillStyle=colors[cell.color];context.fillRect(cell.x,cell.y,14,14)});
      ripples.forEach(ripple=>{if(ripple.root!==root)return;const age=nowTime-ripple.born;if(age>800)return;const radius=age/800*7;context.fillStyle=colors.sand;context.globalAlpha=(1-age/800)*.78;for(let row=-7;row<=7;row++)for(let col=-7;col<=7;col++){const distance=Math.abs(col)+Math.abs(row);if(distance<radius-.65||distance>radius+.65||((row*13+col*7)%5===0))continue;context.fillRect(ripple.x+col*14,ripple.y+row*14,14,14)}});
      bursts.forEach(burst=>{if(burst.root!==root)return;const age=nowTime-burst.born;if(age>700)return;const distance=age/700*9;for(let i=0;i<20;i++){const angle=i/20*Math.PI*2;context.globalAlpha=(1-age/700)*.9;context.fillStyle=colors[['gold','coral','sage','sky'][i%4]];context.fillRect(burst.x+Math.round(Math.cos(angle)*distance)*10,burst.y+Math.round(Math.sin(angle)*distance)*10,10,10)}});
      context.globalAlpha=1;
    });
    for(let i=cursorTrail.length-1;i>=0;i--)if(now-cursorTrail[i].born>650)cursorTrail.splice(i,1);
    for(let i=ripples.length-1;i>=0;i--)if(now-ripples[i].born>800)ripples.splice(i,1);
    for(let i=bursts.length-1;i>=0;i--)if(now-bursts[i].born>700)bursts.splice(i,1);
    if(isRunning()&&!timer){
      const reacting=cursorTrail.length||ripples.length||bursts.length||pointer.stage;
      const interval=reacting?90:1100;
      timer=setTimeout(()=>{timer=0;requestAnimationFrame(draw)},interval);
    }
  };
  if(stages.length){
    const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
      const stage=stages.find(item=>item.root===entry.target);if(!stage)return;stage.live=entry.isIntersecting;
      if(stage.live){live.add(stage.root);resizeStage(stage)}else{live.delete(stage.root)}
      draw(performance.now());
    }),{rootMargin:'70px'});
    stages.forEach(stage=>observer.observe(stage.root));
    const resizeObserver=new ResizeObserver(()=>stages.forEach(resizeStage));stages.forEach(stage=>resizeObserver.observe(stage.root));
    document.addEventListener('visibilitychange',()=>{clearTimeout(timer);timer=0;if(!document.hidden)draw(performance.now())});
    addEventListener('pointermove',event=>{
      if(event.pointerType!=='mouse')return;
      const under=document.elementFromPoint(event.clientX,event.clientY),root=under?.closest('.about-section,.site-footer'),stage=stages.find(item=>item.root===root);
      pointer.stage=root||null;
      if(stage){const bounds=root.getBoundingClientRect();pointer.x=event.clientX-bounds.left;pointer.y=event.clientY-bounds.top;
        if(finePointer&&performance.now()-lastTrail>45){cursorTrail.push({root,x:Math.floor(pointer.x/14)*14,y:Math.floor(pointer.y/14)*14,born:performance.now(),color:['sage','sky','coral'][cursorTrail.length%3]});if(cursorTrail.length>18)cursorTrail.shift();lastTrail=performance.now()}}
      draw(performance.now());
    },{passive:true});
    if(!reduced)addEventListener('click',event=>{
      const root=document.elementFromPoint(event.clientX,event.clientY)?.closest('.about-section,.site-footer'),stage=stages.find(item=>item.root===root);if(!stage)return;
      const bounds=root.getBoundingClientRect();ripples.push({root,x:Math.round((event.clientX-bounds.left)/14)*14,y:Math.round((event.clientY-bounds.top)/14)*14,born:performance.now()});if(ripples.length>3)ripples.shift();draw(performance.now());
    });
    addEventListener('idea:burst',event=>{
      const root=event.target.closest('.site-footer');if(!root)return;const bounds=root.getBoundingClientRect();bursts.push({root,x:(event.detail?.x??innerWidth/2)-bounds.left,y:(event.detail?.y??innerHeight/2)-bounds.top,born:performance.now()});if(bursts.length>2)bursts.shift();draw(performance.now());
    });
  }

  const form=document.querySelector('[data-idea-form]'),input=form?.querySelector('input'),status=document.querySelector('[data-idea-status]');
  const examples=['Build a booking app for my cafe','Make invoices easier for a small studio','Help local farmers reach more customers','Organize lessons for a growing school','Make everyday finances easier to follow'];
  if(input&&!reduced){let active=false,phrase=0,letter=0,direction=1,pause=0,typeTimer=0;
    const observer=new IntersectionObserver(entries=>{active=entries.some(entry=>entry.isIntersecting);clearTimeout(typeTimer);if(active&&!document.hidden)typeTimer=setTimeout(type,180)});observer.observe(input);
    input.addEventListener('focus',()=>clearTimeout(typeTimer));input.addEventListener('blur',()=>{if(active&&!document.hidden)typeTimer=setTimeout(type,220)});
    const type=()=>{if(!active||document.hidden||document.activeElement===input)return;const current=examples[phrase];if(pause>0)pause--;else{letter+=direction;if(letter>=current.length){letter=current.length;direction=-1;pause=16}else if(letter<=0){letter=0;direction=1;phrase=(phrase+1)%examples.length;pause=3}}input.placeholder=current.slice(0,letter);typeTimer=setTimeout(type,direction>0?62:30)};
    document.addEventListener('visibilitychange',()=>{clearTimeout(typeTimer);if(!document.hidden&&active)typeTimer=setTimeout(type,180)});
  }
  form?.addEventListener('submit',event=>{
    event.preventDefault();const email=window.CONFIG?.email||'',idea=input?.value.trim()||'';if(!idea)return;
    const subject='An idea for a digital product',body=`Hi Kelvin,\n\n${idea}\n\n— Sent from kelvin.dev`;let opened=false;
    if(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){try{const mailWindow=window.open(`mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,'_blank');if(mailWindow){mailWindow.opener=null;opened=true}}catch{}}
    const finish=copied=>{if(status)status.textContent=opened?'Idea ready to send.':copied?'Idea copied / ready to send.':'Could not copy automatically. Your idea is ready to select and copy.';const rect=form.querySelector('[type="submit"]').getBoundingClientRect();form.dispatchEvent(new CustomEvent('idea:burst',{bubbles:true,detail:{x:rect.left+rect.width/2,y:rect.top+rect.height/2}}))};
    if(opened){finish(false);return}
    (async()=>{try{await navigator.clipboard.writeText(`${subject}\n\n${body}`);finish(true)}catch{try{const helper=document.createElement('textarea');helper.value=`${subject}\n\n${body}`;helper.style.position='fixed';helper.style.opacity='0';document.body.append(helper);helper.select();const copied=document.execCommand('copy');helper.remove();finish(copied)}catch{finish(false)}}})();
  });
})();
