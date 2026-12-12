const { chromium } = require('C:/Users/kelvinjulian/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
(async()=>{
 const browser=await chromium.launch({headless:true});
 const context=await browser.newContext({viewport:{width:1536,height:1024}});
 await context.route('**/*',r=>r.request().url().startsWith('https://')?r.fulfill({status:200,contentType:'text/plain',body:''}):r.continue());
 const page=await context.newPage(); await page.goto('http://127.0.0.1:5500',{waitUntil:'domcontentloaded'});
 const cdp=await context.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate',{rate:4}); await cdp.send('Performance.enable');
 await page.evaluate(()=>{window.__perf={frames:[],long:[]};let last=performance.now();const tick=now=>{window.__perf.frames.push(now-last);last=now;requestAnimationFrame(tick)};requestAnimationFrame(tick);new PerformanceObserver(list=>window.__perf.long.push(...list.getEntries().map(e=>({start:e.startTime,duration:e.duration,name:e.name,attribution:e.attribution.map(a=>({name:a.name,containerType:a.containerType,containerName:a.containerName,containerId:a.containerId,src:a.src}))})))).observe({type:'longtask',buffered:true})});
 const sections=await page.locator('main section, .site-footer').evaluateAll(els=>els.map((e,i)=>({i,name:e.id||e.className.split(' ')[0],top:e.offsetTop,height:e.offsetHeight})));
 const rows=[];
 for(let i=0;i<sections.length;i++){
   const s=sections[i]; const before=await cdp.send('Performance.getMetrics');
   await page.evaluate(async(top)=>{scrollTo({top,behavior:'instant'});await new Promise(resolve=>setTimeout(resolve,80));for(let i=0;i<12;i++)await new Promise(requestAnimationFrame)},s.top);
   const after=await cdp.send('Performance.getMetrics');
   const map=Object.fromEntries(after.metrics.map(x=>[x.name,x.value])); const prev=Object.fromEntries(before.metrics.map(x=>[x.name,x.value]));
   rows.push({section:s.name,scrollMs:Math.round((map.TaskDuration-prev.TaskDuration)*1000),scriptMs:Math.round((map.ScriptDuration-prev.ScriptDuration)*1000),paintMs:Math.round((map.PaintDuration-prev.PaintDuration)*1000),layoutMs:Math.round((map.LayoutDuration-prev.LayoutDuration)*1000)});
 }
 const sample=await page.evaluate(()=>{const f=window.__perf.frames.slice(1).filter(x=>x>0),sorted=[...f].sort((a,b)=>a-b),long=window.__perf.long;return{medianFrameMs:+sorted[Math.floor(sorted.length/2)].toFixed(2),medianFps:+(1000/sorted[Math.floor(sorted.length/2)]).toFixed(1),frames:f.length,longTasks:long.length,maxLongTaskMs:Math.max(0,...long.map(x=>x.duration)).toFixed(1),longTasks50:long.filter(x=>x.duration>50).map(x=>({duration:+x.duration.toFixed(1),start:+x.start.toFixed(1)}))}});
 sample.longTaskDurations=sample.longTasks50.map(item=>item.duration);sample.longTasks50=sample.longTasks50.length;
 console.log(JSON.stringify({cpuThrottle:4,sample,rows},null,2)); await browser.close();
})();
