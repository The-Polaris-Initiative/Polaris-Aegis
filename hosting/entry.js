import {createUniverse} from '/entry-scene.js';

const overlay=document.getElementById('polaris-entrance');
const form=overlay.querySelector('#entry-form');
const button=overlay.querySelector('.pi-enter');
const status=overlay.querySelector('.pi-status');
const panel=overlay.querySelector('.pi-panel');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const query=new URLSearchParams(location.search),next=query.get('next');
if(next?.startsWith('/')&&!next.startsWith('//')&&!/[\\\r\n]/.test(next))form.elements.next.value=next;
const variant=/^\/(?:products\/)?aegis(?:\/|$)/.test(new URL(form.elements.next.value,location.origin).pathname)?'aegis':'initiative';
overlay.dataset.variant=variant;
const scene=createUniverse(overlay.querySelector('canvas'),{variant});
const bootDuration=variant==='aegis'?2800:3600;
if(variant==='aegis'){overlay.querySelector('.pi-brand small').textContent='Aegis';overlay.querySelector('.pi-eyebrow').textContent='Polaris Aegis';overlay.querySelector('#pi-title').textContent='Practice, in focus.';overlay.querySelector('.pi-intro').textContent='A focused place for practice operations. Review the terms that guide your workspace.';overlay.querySelector('.pi-birth-caption').textContent='A deliberate opening.';button.querySelector('span').textContent='Enter Aegis';document.title='Enter Aegis · Polaris';}

let busy=false,ready=false,disposed=false;
const state={birth:0,black:0,zoom:1,white:0,reveal:0,time:0,center:[.5,.5]};
const clamp=value=>Math.max(0,Math.min(1,value));
const smooth=value=>{const t=clamp(value);return t*t*(3-2*t);};
const restingCenter=()=>innerWidth<=900?[.5,.22]:variant==='aegis'?[.72,.5]:[.29,.5];
const restingZoom=()=>innerWidth<=900&&variant==='aegis'?.66:1;
const skipMotion=()=>reduced.matches||['unavailable','context-lost','canvas2d'].includes(overlay.querySelector('canvas')?.dataset.renderer||'');
function draw(){if(!disposed)scene.render(state);}
function clock(duration,update){return new Promise(resolve=>{const start=performance.now();function tick(now){if(disposed){resolve();return;}const t=skipMotion()?1:clamp((now-start)/duration);update(t);if(t<1)requestAnimationFrame(tick);else resolve();}requestAnimationFrame(tick);});}
function sync(){button.disabled=busy||!ready||!form.elements.terms.checked||!form.elements.privacy.checked;}
panel.inert=true;sync();draw();
form.addEventListener('change',()=>{status.textContent='';sync();});

async function birth(){
 await Promise.race([Promise.all([document.fonts.load('400 16px "Polaris Manrope"'),document.fonts.load('400 52px "Polaris Newsreader"')]),new Promise(r=>setTimeout(r,2200))]);
 overlay.dataset.phase='birth';
 if(!reduced.matches)await clock(bootDuration,t=>{state.birth=t;state.time=t*bootDuration/1000;const c=restingCenter(),shift=smooth((t-.38)/.62);state.zoom=1+(restingZoom()-1)*shift;state.center=[.5+(c[0]-.5)*shift,.5+(c[1]-.5)*shift];draw();});
 state.birth=1;state.center=restingCenter();state.zoom=restingZoom();draw();ready=true;panel.inert=false;overlay.querySelector('.pi-birth-caption')?.setAttribute('aria-hidden','true');overlay.dataset.phase='agreement';overlay.dataset.ready='true';sync();
}
birth().catch(()=>{ready=true;panel.inert=false;overlay.dataset.ready='true';overlay.dataset.phase='agreement';sync();});
addEventListener('resize',()=>{if(!busy){state.center=ready?restingCenter():state.center;state.zoom=restingZoom();draw();}},{passive:true});
reduced.addEventListener('change',()=>{if(reduced.matches&&!busy&&ready){state.birth=1;state.center=restingCenter();state.zoom=restingZoom();draw();}});

function absorb(element,center,index){
 const rect=element.getBoundingClientRect();const x=rect.x+rect.width/2,y=rect.y+rect.height/2;
 const dx=x-center[0],dy=y-center[1],radius=Math.hypot(dx,dy),angle=Math.atan2(dy,dx);
 if(variant==='aegis')return element.animate([{opacity:1,transform:'translateX(0) scale(1)',filter:'blur(0px)',clipPath:'inset(0 0 0 0)'},{offset:.45,opacity:1,transform:'translateX(12px) scale(.995)',filter:'blur(0px)',clipPath:'inset(0 0 0 0)'},{opacity:0,transform:'translateX(44px) scale(.97)',filter:'blur(2px)',clipPath:'inset(0 0 0 100%)'}],{duration:1000,delay:Math.min(index*32,180),easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'});
 const frames=Array.from({length:61},(_,i)=>{const t=i/60,p=Math.pow(t,2.5),r=radius*(1-p),theta=angle+p*.5;return {offset:t,transform:`translate(${Math.cos(theta)*r-dx}px,${Math.sin(theta)*r-dy}px) rotate(${p*14}deg) scale(${Math.max(.001,1-p)},${Math.max(.001,(1-p)*(1-p*.4))})`,opacity:t<.76?1:(1-t)/.24};});
 return element.animate(frames,{duration:1800,delay:Math.min(index*20,120),easing:'linear',fill:'forwards'});
}

async function travel(content){
 overlay.dataset.phase='flight';overlay.inert=true;
 const animations=[];const origin=state.center.slice(),originZoom=state.zoom;
 try{
  if(skipMotion()){await overlay.animate([{opacity:1},{opacity:0}],{duration:180,fill:'forwards'}).finished;return;}
  const bounds=overlay.getBoundingClientRect(),point=[bounds.width*origin[0],bounds.height*origin[1]];
  // Animate the existing elements in place. No replacement text, cloned controls, or reparented overlay.
  overlay.querySelectorAll('.pi-absorb').forEach((el,i)=>animations.push(absorb(el,point,i)));
  await clock(variant==='aegis'?1250:1950,t=>{state.black=smooth(t/.75);state.time=bootDuration/1000+t*2;draw();});
  overlay.dataset.phase='horizon';
  await clock(variant==='aegis'?1250:1500,t=>{const p=smooth(t);state.zoom=originZoom+Math.pow(p,3)*(variant==='aegis'?6:32);state.center=[origin[0]+(.5-origin[0])*p,origin[1]+(.5-origin[1])*p];state.time=6+t*1.5;draw();});
  overlay.dataset.phase='white-hole';
  await clock(variant==='aegis'?600:800,t=>{state.white=smooth(t);state.time=7.5+t;draw();});
  // Remove the opaque background only after the canvas completely covers the viewport in light.
  overlay.style.background='transparent';overlay.querySelector('.pi-vignette').style.display='none';
  content.forEach(el=>{if(el.tagName==='SCRIPT'||el.tagName==='LINK')return;animations.push(el.animate([{transform:variant==='aegis'?'scale(1.025)':'scale(1.065)',filter:'blur(1px)'},{transform:'scale(1)',filter:'blur(0px)'}],{duration:1550,easing:'cubic-bezier(.16,1,.3,1)',fill:'forwards'}));});
  overlay.dataset.phase='arrival';
  await clock(1550,t=>{state.reveal=smooth(t);state.time=8.3+t*1.55;draw();});
 }finally{animations.forEach(animation=>animation.cancel());}
}

form.addEventListener('submit',async event=>{
 event.preventDefault();if(busy||!ready)return;
 if(!form.elements.terms.checked||!form.elements.privacy.checked){status.textContent='Please agree to both policies to enter.';return;}
 busy=true;sync();button.setAttribute('aria-busy','true');status.textContent='Preparing your visit…';
 let destination,installed=false,animationStarted=false,content=[];
 try{
  const response=await fetch(form.action,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(new FormData(form)),cache:'no-store',signal:AbortSignal.timeout(15000)});
  destination=new URL(response.url);
  if(!response.ok||destination.origin!==location.origin||destination.pathname.startsWith('/entry'))throw Error('Your agreement could not be saved. Enable cookies and try again.');
  const page=new DOMParser().parseFromString(await response.text(),'text/html');
  // Load destination styles without applying them to the still-visible entrance.
  const sheets=[];
  await Promise.all([...page.querySelectorAll('link[rel="stylesheet"]')].map(original=>new Promise((resolve,reject)=>{const link=document.createElement('link');link.rel='stylesheet';link.href=new URL(original.getAttribute('href'),destination).href;link.media='not all';const timer=setTimeout(()=>reject(Error('The site styling could not load. Please try again.')),10000);link.onload=()=>{clearTimeout(timer);resolve();};link.onerror=()=>{clearTimeout(timer);reject(Error('The site styling could not load. Please try again.'));};sheets.push(link);document.head.append(link);} )));
  const keep=overlay;
  [...document.body.childNodes].filter(node=>node!==keep).forEach(node=>node.remove());
  content=[...page.body.children].filter(el=>el.tagName!=='SCRIPT').map(el=>document.importNode(el,true));
  content.forEach(el=>{el.inert=true;document.body.insertBefore(el,keep);});
  document.body.className=page.body.className;document.body.dataset.page=page.body.dataset.page||'';document.body.style.overflow='hidden';
  sheets.forEach(link=>link.media='all');document.title=page.title;history.replaceState(null,'',destination.pathname+destination.search);installed=true;
  // Keep the overlay in its original document and original position for the entire camera move.
  const scrollStyle=document.documentElement.style.scrollBehavior;document.documentElement.style.scrollBehavior='auto';scrollTo(0,0);document.documentElement.style.scrollBehavior=scrollStyle;
  status.textContent='';
  await Promise.all([...page.querySelectorAll('script[src]')].map(original=>new Promise((resolve,reject)=>{const script=document.createElement('script');const scriptUrl=new URL(original.getAttribute('src'),destination);if(original.type==='module')scriptUrl.searchParams.set('_entry',String(Date.now()));script.src=scriptUrl.href;script.type=original.type;const timer=setTimeout(()=>reject(Error('The interactive site could not load. Please try again.')),12000);script.onload=()=>{clearTimeout(timer);resolve();};script.onerror=()=>{clearTimeout(timer);reject(Error('The interactive site could not load. Please try again.'));};document.body.append(script);})));
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  animationStarted=true;await travel(content);
  overlay.remove();disposed=true;scene.dispose();document.body.style.overflow='';content.forEach(el=>el.inert=false);window.dispatchEvent(new Event('polaris:entered'));const main=document.querySelector('main');if(main){main.tabIndex=-1;main.focus({preventScroll:true});}
 }catch(error){
  if(installed&&animationStarted){overlay.remove();disposed=true;scene.dispose();document.body.style.overflow='';content.forEach(el=>el.inert=false);return;}
  overlay.inert=false;status.textContent=error.message||'Unable to enter. Please try again.';busy=false;sync();button.removeAttribute('aria-busy');
 }
});
addEventListener('pagehide',()=>{disposed=true;scene.dispose();},{once:true});
