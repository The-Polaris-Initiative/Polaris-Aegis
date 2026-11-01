const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
function activateTab(tab, focus = false) {
  tabs.forEach((item) => {
    const selected = item === tab;
    item.setAttribute('aria-selected', String(selected));
    item.tabIndex = selected ? 0 : -1;
    document.getElementById(item.getAttribute('aria-controls')).hidden = !selected;
  });
  if (focus) tab.focus();
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.getElementById(tab.getAttribute('aria-controls')).animate(
      [{ opacity: .3, transform: 'translateX(10px)' }, { opacity: 1, transform: 'translateX(0)' }],
      { duration: 280, easing: 'cubic-bezier(.2,.65,.25,1)' },
    );
  }
}
tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => activateTab(tab));
  tab.addEventListener('keydown', (event) => {
    let next;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % tabs.length;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + tabs.length) % tabs.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = tabs.length - 1;
    if (next === undefined) return;
    event.preventDefault();
    activateTab(tabs[next], true);
  });
});
const form = document.getElementById('preview-form');
const clinicType = document.getElementById('clinic-type');
const otherType = document.getElementById('other-type');
const result = document.getElementById('form-result');
if (form) {
form.querySelector('button[type="submit"]').disabled = false;
clinicType.addEventListener('change', () => {
  const other = clinicType.value === 'Other';
  document.getElementById('other-type-field').hidden = !other;
  otherType.disabled = !other;
  otherType.required = other;
});
form.addEventListener('submit', (event) => {
  event.preventDefault();
  result.textContent = 'Questionnaire checked. This preview has not sent or saved your answers, created an account, or reserved access.';
  result.focus();
});
form.addEventListener('input', () => { result.textContent = ''; });

}

if (document.body.dataset.page === "demo") {
// Sample-only vendor explorer. Records are illustrative and never leave this page.
const sampleVendors = [
  { name: 'Archive vendor', agreement: 'Expired', assessment: 'Review needed', owner: 'Operations', note: 'Confirm the agreement status and record the next review.' },
  { name: 'Billing vendor', agreement: 'Missing', assessment: 'Not started', owner: 'Administration', note: 'Locate the agreement and complete the vendor assessment.' },
  { name: 'Scheduling vendor', agreement: 'Active', assessment: 'Complete', owner: 'Operations', note: 'Keep supporting evidence and the review date together.' },
];
const clinicExamples = ['General medicine','Dental','Pediatrics','Ophthalmology'];
clinicExamples.forEach((clinic,i)=>{
 sampleVendors.push({name:clinic+' · equipment service',agreement:['Active','Missing','Expired','Active'][i],assessment:['Complete','Not started','Review needed','Review needed'][i],owner:clinic+' operations',note:'Illustrative equipment-service relationship. Confirm the scope of service and retain the evidence for review.'});
 sampleVendors.push({name:clinic+' · records platform',agreement:i%2?'Active':'Missing',assessment:'Not started',owner:clinic+' administration',note:'Illustrative technology relationship. Confirm agreement requirements and document the assessment before drawing conclusions.'});
});
sampleVendors.forEach((vendor,index)=>Object.assign(vendor,{id:index,review:'2026-11-30',findings:vendor.agreement==='Active'?'Confirm that supporting evidence is current.':'Agreement status needs follow-up.',history:[],checks:[false,false,false]}));
const originalVendors=JSON.stringify(sampleVendors);
document.querySelector('#overview')?.remove();
const explorer = document.createElement('section');
explorer.className = 'section wrap vendor-explorer';
explorer.id = 'interactive-preview';
explorer.innerHTML = `<div class="explorer-heading"><div><p class="preview-label">Interactive preview · illustrative data</p><h2>Vendor workspace</h2><p>Choose a fictional record. Review its details, update the evidence checklist, then save your changes locally.</p></div><a class="text-link" href="/signup">Explore the questionnaire ↗</a></div><div class="explorer-controls"><label for="vendor-search">Find a sample vendor<input id="vendor-search" type="search" placeholder="Search by vendor or owner…" autocomplete="off"></label><label for="vendor-filter">Agreement status<select id="vendor-filter"><option value="All">All statuses</option><option>Active</option><option>Missing</option><option>Expired</option></select></label></div><div class="explorer-grid"><div><p id="vendor-count" role="status"></p><div id="vendor-results"></div></div><article id="vendor-detail" aria-live="polite"></article></div><p class="fine-print">Demonstration only. These controls do not create or modify records in the Aegis application.</p>`;
document.getElementById('features').before(explorer);
const search = document.getElementById('vendor-search');
const filter = document.getElementById('vendor-filter');
const detail = document.getElementById('vendor-detail');
let selectedVendor = sampleVendors[0];
function showVendor(vendor) {
  selectedVendor = vendor;
  detail.replaceChildren();
  const heading = document.createElement('h3');
  heading.textContent = vendor.name;
  const label = document.createElement('p');
  label.className = 'preview-label';
  label.textContent = 'Sample vendor record';
  const facts = document.createElement('dl');
  [['Internal owner', vendor.owner], ['Agreement', vendor.agreement], ['Assessment', vendor.assessment]].forEach(([name, value]) => {
    const term = document.createElement('dt'); term.textContent = name;
    const description = document.createElement('dd'); description.textContent = value;
    facts.append(term, description);
  });
  const next = document.createElement('h4'); next.textContent = 'Next review action';
  const note = document.createElement('p'); note.textContent = vendor.note;
  detail.append(label, heading, facts, next, note);
  const editor=document.createElement('form');editor.className='demo-edit';
  editor.innerHTML='<label>Internal owner<input name="owner" required maxlength="100"></label><label>Agreement status<select name="agreement"><option>Active</option><option>Missing</option><option>Expired</option></select></label><label>Next review date<input name="review" type="date" required></label><label>Review notes<textarea name="findings" maxlength="1000" placeholder="Use fictional information only"></textarea></label><fieldset><legend>Evidence review · illustrative checklist</legend><label><input type="checkbox" name="check0"> Vendor contact and scope reviewed</label><label><input type="checkbox" name="check1"> Agreement evidence reviewed</label><label><input type="checkbox" name="check2"> Open questions documented</label></fieldset><button type="submit">Save sample review</button><p class="demo-status" role="status"></p>';
  ['owner','agreement','review','findings'].forEach(key=>editor.elements[key].value=vendor[key]);
  vendor.checks.forEach((checked,i)=>editor.elements['check'+i].checked=checked);
  editor.addEventListener('submit',event=>{event.preventDefault();['owner','agreement','review','findings'].forEach(key=>vendor[key]=editor.elements[key].value.trim());vendor.checks=vendor.checks.map((_,i)=>editor.elements['check'+i].checked);vendor.assessment=vendor.checks.every(Boolean)?'Checklist complete':vendor.checks.some(Boolean)?'Review in progress':'Not started';vendor.history.unshift('Sample review updated · '+new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}));renderVendors();const status=document.querySelector('.demo-status');if(status){status.closest('details').open=true;}if(status)status.textContent='Saved in this page only. Checklist completion is not a compliance determination.';});
  const history=document.createElement('div');history.className='demo-timeline';const title=document.createElement('h4');title.textContent='Activity in this session';history.append(title);for(const line of vendor.history.length?vendor.history:['No changes yet. Edit the sample review to begin.']){const item=document.createElement('p');item.textContent=line;history.append(item);}const reviewPanel=document.createElement("details");reviewPanel.className="demo-review-panel";const summary=document.createElement("summary");summary.textContent="Edit record & review evidence";reviewPanel.append(summary,editor);detail.append(reviewPanel,history);
  document.querySelectorAll('.vendor-choice').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.vendor === vendor.name)));
}
function renderVendors() {
  const query = search.value.trim().toLowerCase();
  const matches = sampleVendors.filter(vendor => `${vendor.name} ${vendor.owner}`.toLowerCase().includes(query) && (filter.value === 'All' || vendor.agreement === filter.value));
  const results = document.getElementById('vendor-results');
  results.replaceChildren();
  document.getElementById('vendor-count').textContent = `${matches.length} sample ${matches.length === 1 ? 'vendor' : 'vendors'}`;
  matches.forEach(vendor => {
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'vendor-choice'; button.dataset.vendor = vendor.name;
    const name = document.createElement('strong'); name.textContent = vendor.name;
    const status = document.createElement('span'); status.textContent = vendor.agreement;
    button.append(name, status); button.addEventListener('click', () => showVendor(vendor)); results.append(button);
  });
  if (!matches.length) { const empty = document.createElement('p'); empty.textContent = 'No matching sample vendors. Try another search or status.'; results.append(empty); detail.hidden = true; }
  else { detail.hidden = false; showVendor(matches.includes(selectedVendor) ? selectedVendor : matches[0]); }
}
search.addEventListener('input', renderVendors);
filter.addEventListener('change', renderVendors);
const resetDemo=document.createElement('button');resetDemo.type='button';resetDemo.className='demo-reset';resetDemo.textContent='Reset all sample records';resetDemo.addEventListener('click',()=>{sampleVendors.splice(0,sampleVendors.length,...JSON.parse(originalVendors));selectedVendor=sampleVendors[0];search.value='';filter.value='All';renderVendors();});explorer.append(resetDemo);
renderVendors();

}

if (form) {
const progress = document.createElement('p');
progress.className = 'questionnaire-progress';
progress.setAttribute('aria-live', 'polite');
form.querySelector('.form-title').after(progress);
function updateQuestionnaireProgress() {
  const required = Array.from(form.querySelectorAll('[required]')).filter(input => !input.disabled);
  const complete = required.filter(input => input.checkValidity()).length;
  progress.textContent = `${complete} of ${required.length} required fields complete`;
}
form.addEventListener('input', updateQuestionnaireProgress);
form.addEventListener('change', updateQuestionnaireProgress);
updateQuestionnaireProgress();
const review = document.createElement('div');
review.className = 'questionnaire-review';
review.hidden = true;
result.after(review);
form.addEventListener('submit', () => {
  review.replaceChildren();
  const heading = document.createElement('h3'); heading.textContent = 'Your preview summary';
  const summary = document.createElement('p');
  summary.textContent = `Clinic type: ${clinicType.value === 'Other' ? otherType.value : clinicType.value}. Role: ${document.getElementById('role').value}. Age requirement: confirmed 18+.`;
  const reset = document.createElement('button'); reset.type = 'button'; reset.className = 'text-link'; reset.textContent = 'Clear preview answers';
  reset.addEventListener('click', () => { form.reset(); clinicType.dispatchEvent(new Event('change')); review.hidden = true; result.textContent = 'Preview answers cleared.'; updateQuestionnaireProgress(); document.getElementById('given-name').focus(); });
  review.append(heading, summary, reset); review.hidden = false;
});
form.addEventListener('input', () => { review.hidden = true; });

}

// Motion is progressive enhancement: readable content never depends on it.
if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const reveal = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const isHeading = entry.target.tagName === 'H2';
      const isRow = entry.target.matches('.features-grid article, .faqs details');
      entry.target.animate([{ opacity: .4, transform: isHeading ? 'translateY(20px)' : isRow ? 'translateX(16px)' : 'scale(.98)' }, { opacity: 1, transform: 'translate(0) scale(1)' }], { duration: isHeading ? 750 : 450, easing: 'cubic-bezier(.16,1,.3,1)' });
      reveal.unobserve(entry.target);
    });
  }, { threshold: .15 });
  document.querySelectorAll('.section h2, .features-grid article, .steps article, .price-card, .faqs details, .signup-grid form, .about').forEach(element => reveal.observe(element));
}



if (!matchMedia("(prefers-reduced-motion: reduce)").matches) { const observer = new IntersectionObserver(entries => { for (const entry of entries) { if (entry.isIntersecting) { entry.target.animate([{opacity:.55,transform:"translateY(20px)"},{opacity:1,transform:"translateY(0)"}],{duration:700,easing:"cubic-bezier(.16,1,.3,1)"}); observer.unobserve(entry.target); } } },{threshold:.12}); document.querySelectorAll("[data-reveal]").forEach(el=>observer.observe(el)); }

// Product areas progressively enhance ordinary anchor-linked sections.
const featureNav = document.querySelector('.a-feature-switcher');
if (featureNav) {
  const links = [...featureNav.querySelectorAll('a')];
  const panels = [...document.querySelectorAll('.a-feature-panel')];
  featureNav.setAttribute('role', 'tablist');
  featureNav.setAttribute('aria-label', 'Product areas');
  function selectFeature(index, focus = false, updateUrl = true) {
    links.forEach((link, i) => {
      link.setAttribute('role', 'tab');
      link.setAttribute('aria-selected', String(i === index));
      link.setAttribute('aria-controls', panels[i].id);
      link.tabIndex = i === index ? 0 : -1;
      panels[i].hidden = i !== index;
      panels[i].setAttribute('role', 'tabpanel');
      panels[i].setAttribute('aria-labelledby', link.id);
      panels[i].tabIndex = 0;
    });
    if (focus) links[index].focus();
    if (updateUrl) history.replaceState(null, '', '#' + panels[index].id);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) panels[index].animate([{opacity:.6,transform:'translateY(12px)'},{opacity:1,transform:'translateY(0)'}],{duration:380,easing:'cubic-bezier(.16,1,.3,1)'});
  }
  links.forEach((link, index) => {
    link.addEventListener('click', event => { event.preventDefault(); selectFeature(index); });
    link.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % links.length;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index + links.length - 1) % links.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = links.length - 1;
      if (next === undefined) return;
      event.preventDefault(); selectFeature(next, true);
    });
  });
  const initial = panels.findIndex(panel => '#' + panel.id === location.hash);
  selectFeature(initial < 0 ? 0 : initial, false, false);
  addEventListener('hashchange', () => { const index = panels.findIndex(panel => '#' + panel.id === location.hash); if (index >= 0) selectFeature(index, false, false); });
}

const comparisonToggle = document.getElementById('compare-differences');
if (comparisonToggle) comparisonToggle.addEventListener('click', () => {
  const differences = comparisonToggle.getAttribute('aria-pressed') !== 'true';
  comparisonToggle.setAttribute('aria-pressed', String(differences));
  comparisonToggle.textContent = differences ? 'Show all features' : 'Show differences only';
  document.querySelectorAll('.a-compare tr[data-shared]').forEach(row => { row.hidden = differences; });
  document.getElementById('compare-summary').textContent = differences ? 'Showing the features and monthly price that differ between plans.' : 'All plan features and prices';
});

// Reading motion follows native scrolling; no wheel interception or scroll lock.
const pageProgress = document.createElement('div');
pageProgress.className = 'a-scroll-progress';pageProgress.setAttribute('aria-hidden','true');pageProgress.innerHTML='<span></span>';document.body.append(pageProgress);
const preparation = [...document.querySelectorAll('[data-preparation]')];
const preparationLinks = [...document.querySelectorAll('.a-preparation-nav a')];
if (document.body.dataset.page === 'about') {
  const headings=[...document.querySelectorAll('main h2')];
  const nav=document.createElement('nav');nav.className='a-page-chapters';nav.setAttribute('aria-label','About page sections');
  headings.forEach((heading,index)=>{heading.id ||= 'about-chapter-'+index;const a=document.createElement('a');a.href='#'+heading.id;a.textContent=heading.textContent;nav.append(a);});
  document.querySelector('.a-title')?.after(nav);
}
let scrollFrame=0;
function updatePagePosition(){
  scrollFrame=0;
  const range=document.documentElement.scrollHeight-innerHeight;
  pageProgress.firstElementChild.style.transform='scaleX('+(range>0?Math.min(1,Math.max(0,scrollY/range)):0)+')';
  if(preparation.length&&!document.querySelector('.workflow-interactive')){
    const current=[...preparation].reverse().find(section=>section.getBoundingClientRect().top<innerHeight*.55)||preparation[0];
    preparationLinks.forEach(a=>{if(a.hash==='#'+current.id)a.setAttribute('aria-current','step');else a.removeAttribute('aria-current');});
    const counter=document.querySelector('.a-preparation-position');if(counter)counter.textContent=String(preparation.indexOf(current)+1).padStart(2,'0')+' / 03';
  }
  const indexLinks=[...document.querySelectorAll('.a-page-chapters a')];
  if(indexLinks.length){const current=[...document.querySelectorAll('main h2[id]')].reverse().find(h=>h.getBoundingClientRect().top<200);indexLinks.forEach(a=>{if(a.hash==='#'+current?.id)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});}
}
function queuePagePosition(){if(!scrollFrame)scrollFrame=requestAnimationFrame(updatePagePosition);}
addEventListener('scroll',queuePagePosition,{passive:true});addEventListener('resize',queuePagePosition);queuePagePosition();

// Soft navigation light: work is limited to pointer movement and settles to idle.
const lightHeader=document.querySelector('.header');
if(lightHeader){
 const fine=matchMedia('(hover:hover) and (pointer:fine)');const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 let frame=0,x=0,y=0,targetX=0,targetY=0,inside=false;
 function drawLight(){frame=0;if(!inside)return;x+=(targetX-x)*.2;y+=(targetY-y)*.2;lightHeader.style.setProperty('--nav-x',x+'px');lightHeader.style.setProperty('--nav-y',y+'px');if(Math.abs(targetX-x)+Math.abs(targetY-y)>.2)frame=requestAnimationFrame(drawLight);}
 function leaveLight(){inside=false;cancelAnimationFrame(frame);frame=0;lightHeader.style.setProperty('--nav-lit','0');}
 lightHeader.addEventListener('pointermove',event=>{if(!fine.matches||reduced.matches)return;const box=lightHeader.getBoundingClientRect();targetX=event.clientX-box.left;targetY=event.clientY-box.top;if(!inside){inside=true;x=targetX;y=targetY;lightHeader.style.setProperty('--nav-lit','1');}if(!frame)frame=requestAnimationFrame(drawLight);});
 lightHeader.addEventListener('pointerleave',leaveLight);reduced.addEventListener('change',leaveLight);
}
if(!matchMedia('(prefers-reduced-motion:reduce)').matches){
 const sections=new IntersectionObserver(entries=>entries.forEach(entry=>{if(!entry.isIntersecting)return;entry.target.animate([{opacity:.6,transform:'translateY(18px)'},{opacity:1,transform:'translateY(0)'}],{duration:650,easing:'cubic-bezier(.16,1,.3,1)'});sections.unobserve(entry.target);}),{threshold:.1});
 document.querySelectorAll('.a-plan li,.a-feature-panel .a-object-list>div').forEach(node=>sections.observe(node));
}

// Help becomes a browsable answer collection; all answers remain available without JS.
if(document.body.dataset.page==='help'){
 const list=document.querySelector('.faqs');
 if(list){
  const questions=[...list.querySelectorAll('details')];
  const categoryFor=question=>{const text=question.querySelector('summary').textContent.toLowerCase();if(/difference|own key/.test(text))return'Plans';if(/patient|hipaa/.test(text))return'Data & limits';if(/sign up|help|working product/.test(text))return'Access & help';return'Product';};
  const tools=document.createElement('div');tools.className='a-help-tools';tools.innerHTML='<label for="help-search">Search answers<input id="help-search" type="search" autocomplete="off" placeholder="Find an answer…"></label><div role="group" aria-label="Question topics">'+['All questions','Product','Plans','Data & limits','Access & help'].map((label,index)=>'<button type="button" aria-pressed="'+(index===0)+'">'+label+'</button>').join('')+'</div><p role="status"></p>';
  list.before(tools);let category='All questions';const input=tools.querySelector('input');const buttons=[...tools.querySelectorAll('button')];
  function filterAnswers(){let count=0;const query=input.value.trim().toLowerCase();questions.forEach(question=>{const visible=(category==='All questions'||categoryFor(question)===category)&&question.textContent.toLowerCase().includes(query);question.hidden=!visible;if(visible)count++;});tools.querySelector('[role=status]').textContent=count+' '+(count===1?'answer':'answers')+(count?'':' — try another topic or search.');}
  buttons.forEach(button=>button.addEventListener('click',()=>{category=button.textContent;buttons.forEach(item=>item.setAttribute('aria-pressed',String(item===button)));filterAnswers();}));input.addEventListener('input',filterAnswers);filterAnswers();
 }
}
// Visible scroll choreography, with native scrolling and finite entrance animations.
(()=>{
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const main=document.querySelector('main');if(!main||reduced.matches)return;
 const atmosphere=document.createElement('div');atmosphere.className='polaris-atmosphere';atmosphere.setAttribute('aria-hidden','true');atmosphere.innerHTML='<i></i><i></i>';main.prepend(atmosphere);
 const seen=new WeakSet(),animations=new Set();let frame=0;
 const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
  entry.target.classList.toggle('scene-in-view',entry.isIntersecting);
  if(!entry.isIntersecting||seen.has(entry.target))return;seen.add(entry.target);
  [...entry.target.children].filter(el=>/^(H2|H3|P|ARTICLE|A|LI|DIV)$/.test(el.tagName)&&!el.matches('nav,[role=tabpanel],.polaris-atmosphere')).slice(0,7).forEach((el,index)=>{
   const animation=el.animate([{opacity:.25,transform:'translate3d(0,36px,0)'},{opacity:1,transform:'translate3d(0,0,0)'}],{duration:900,delay:index*65,easing:'cubic-bezier(.16,1,.3,1)'});animations.add(animation);animation.onfinish=()=>animations.delete(animation);
  });
 }),{threshold:.12});
 main.querySelectorAll('.a-preparation-chapters article,.a-principles,.a-now-next,.a-about-statement,.a-product-boundary,.a-workflow').forEach(node=>{node.classList.add('polaris-motion-scene');observer.observe(node);});
 const art=main.querySelector('.a-studio-art');
 function update(){frame=0;if(reduced.matches)return;const progress=Math.min(1,scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight));atmosphere.style.transform='translate3d('+(-70+progress*140)+'px,'+(-60+progress*120)+'px,0)';if(art){const box=art.closest('section').getBoundingClientRect();if(box.bottom>0&&box.top<innerHeight)art.style.translate='0 '+Math.min(65,Math.max(-25,-box.top*.10))+'px';}}
 function schedule(){if(!frame)frame=requestAnimationFrame(update);}
 addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);schedule();
 reduced.addEventListener('change',()=>{if(!reduced.matches)return;cancelAnimationFrame(frame);frame=0;animations.forEach(animation=>animation.cancel());atmosphere.remove();observer.disconnect();art?.style.removeProperty('translate');});
})();

// Progressive workflow chapters: without JavaScript every chapter stays readable.
(()=>{const nav=document.querySelector('.a-preparation-nav'),chapters=[...document.querySelectorAll('[data-preparation]')];if(!nav||!chapters.length)return;
const links=[...nav.querySelectorAll('a')];nav.setAttribute('role','tablist');let current=0;
function select(index,focus=false){current=index;links.forEach((link,i)=>{link.setAttribute('role','tab');link.id='workflow-tab-'+i;link.setAttribute('aria-controls',chapters[i].id);link.setAttribute('aria-selected',String(i===index));link.tabIndex=i===index?0:-1;chapters[i].hidden=i!==index;chapters[i].setAttribute('role','tabpanel');chapters[i].setAttribute('aria-labelledby',link.id);chapters[i].tabIndex=0;});const count=document.querySelector('.a-preparation-position');if(count)count.textContent=String(index+1).padStart(2,'0')+' / '+String(chapters.length).padStart(2,'0');if(focus)links[index].focus();}
links.forEach((link,index)=>{link.addEventListener('click',event=>{event.preventDefault();select(index);});link.addEventListener('keydown',event=>{let next=current;if(event.key==='ArrowDown'||event.key==='ArrowRight')next=(current+1)%links.length;else if(event.key==='ArrowUp'||event.key==='ArrowLeft')next=(current+links.length-1)%links.length;else if(event.key==='Home')next=0;else if(event.key==='End')next=links.length-1;else return;event.preventDefault();select(next,true);});});nav.closest('.a-preparation').classList.add('workflow-interactive');select(0);
})();

(()=>{const tabs=[...document.querySelectorAll('[data-evidence]')];if(!tabs.length)return;function select(tab,focus=false){tabs.forEach(item=>{const active=item===tab;item.tabIndex=active?0:-1;item.setAttribute('aria-selected',String(active));document.getElementById(item.getAttribute('aria-controls')).hidden=!active;});if(focus)tab.focus();}tabs.forEach((tab,index)=>{tab.addEventListener('click',()=>select(tab));tab.addEventListener('keydown',event=>{let next=index;if(['ArrowRight','ArrowDown'].includes(event.key))next=(index+1)%tabs.length;else if(['ArrowLeft','ArrowUp'].includes(event.key))next=(index+tabs.length-1)%tabs.length;else if(event.key==='Home')next=0;else if(event.key==='End')next=tabs.length-1;else return;event.preventDefault();select(tabs[next],true);});});})();
const studio=document.querySelector('.a-studio-hero');if(studio){const pause=document.createElement('button');pause.className='a-motion-control';pause.textContent='Pause motion';pause.setAttribute('aria-pressed','false');studio.append(pause);pause.addEventListener('click',()=>{const stopped=document.body.classList.toggle('a-motion-paused');pause.setAttribute('aria-pressed',String(stopped));pause.textContent=stopped?'Resume motion':'Pause motion';});}
