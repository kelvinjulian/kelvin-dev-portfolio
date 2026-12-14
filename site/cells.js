(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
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
    if(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){try{const gmailUrl=`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;const mailWindow=window.open(gmailUrl,'_blank','noopener');if(mailWindow){mailWindow.opener=null;opened=true}}catch{}}
    const finish=copied=>{if(status)status.textContent=opened?'Idea ready to send.':copied?'Idea copied / ready to send.':'Could not copy automatically. Your idea is ready to select and copy.';if(opened||copied)form.dispatchEvent(new CustomEvent('contact-feedback',{bubbles:true,detail:{state:opened?'DRAFT ✓':'COPIED ✓',button:form.querySelector('.idea-send')}}));};
    if(opened){finish(false);return}
    (async()=>{try{await navigator.clipboard.writeText(`${subject}\n\n${body}`);finish(true)}catch{try{const helper=document.createElement('textarea');helper.value=`${subject}\n\n${body}`;helper.style.position='fixed';helper.style.opacity='0';document.body.append(helper);helper.select();const copied=document.execCommand('copy');helper.remove();finish(copied)}catch{finish(false)}}})();
  });
})();
