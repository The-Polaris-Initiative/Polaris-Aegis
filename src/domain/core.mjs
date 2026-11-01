export const STORAGE_KEY = 'polaris.revenue-lab.v1';
export const DATASET = 'POLARIS_SYNTHETIC_DEMO_ONLY';
export const CASE_STATUSES = ['New', 'In review', 'Ready for follow-up', 'Resolved', 'Dismissed'];
export const ENROLLMENT_STATUSES = ['Not started', 'Collecting evidence', 'Submitted', 'Approved'];
export const money = cents => new Intl.NumberFormat('en-US', {style:'currency',currency:'USD'}).format(cents/100);
export function isoDay(value = new Date()) { return new Date(value).toISOString().slice(0,10); }
export function daysUntil(day, today = isoDay()) { return Math.round((Date.parse(day+'T00:00:00Z')-Date.parse(today+'T00:00:00Z'))/86400000); }
export function expectedAllowed(state, item) {
 const contract=state.contracts.find(c=>c.id===item.contractId);
 const rate=contract?.rates.find(r=>r.code===item.code);
 if(!contract||!rate||item.serviceDate<contract.effective||item.serviceDate>contract.ends) return null;
 return rate.cents*item.units;
}
export function variance(state,item) { const expected=expectedAllowed(state,item);return expected===null?null:Math.max(0,expected-item.allowedCents); }
export function metrics(state){
 const payments=state.cases.filter(c=>c.kind==='payment'&&!['Resolved','Dismissed'].includes(c.status));
 return {flaggedCents:payments.reduce((n,c)=>n+(variance(state,c)??0),0),missingTerms:payments.filter(c=>expectedAllowed(state,c)===null).length,
 cashCents:state.cases.reduce((n,c)=>n+netRecovery(c),0),openCases:state.cases.filter(c=>!['Resolved','Dismissed'].includes(c.status)).length,
 readyDenials:state.cases.filter(c=>c.kind==='denial'&&c.status==='Ready for follow-up').length,
 enrollmentBlocked:state.enrollments.filter(e=>e.status!=='Approved'&&e.requirements.some(r=>!r.done)).length};
}
export function record(state,event){state.audit.unshift({id:'EVT-'+Date.now()+'-'+Math.random().toString(36).slice(2,7),at:new Date().toISOString(),...event});state.audit=state.audit.slice(0,500);return state;}
export function updateCase(state,id,patch){
 const next=structuredClone(state),item=next.cases.find(c=>c.id===id);if(!item)throw new Error('Case not found.');
 if(patch.status&&!CASE_STATUSES.includes(patch.status))throw new Error('Choose a valid status.');
 if(patch.status==='Dismissed'&&(!patch.confirmed||!DISMISS_REASONS.includes(patch.dismissReason)))throw new Error('Choose a dismissal reason and confirm the decision.');
 if(patch.status==='Resolved')throw new Error('Use the verified outcome action to resolve a case.');
 if(['Resolved','Dismissed'].includes(item.status))throw new Error('Closed cases are read-only.');
 if(patch.status==='Ready for follow-up'&&item.requirements.some(r=>!r.done))throw new Error('Complete the evidence checklist first.');
 const safe={};for(const key of ['status','owner','due'])if(key in patch)safe[key]=patch[key];
 if(safe.owner&&!['Demo billing lead','Demo practice manager','Unassigned'].includes(safe.owner))throw new Error('Choose a workspace owner.');
 if(safe.due&&!validDay(safe.due))throw new Error('Enter a valid due date.');
 Object.assign(item,safe);if(safe.status==='Dismissed')item.dismissal={reason:patch.dismissReason,at:new Date().toISOString()};return record(next,{entity:id,action:'Case updated',detail:Object.entries({...safe,...(item.dismissal&&safe.status==='Dismissed'?{reason:item.dismissal.reason}:{})}).map(([k,v])=>`${k}: ${v}`).join(' · ')});
}
export function toggleRequirement(state,collection,id,key){
 const next=structuredClone(state);if(!['cases','enrollments'].includes(collection))throw new Error('Unknown workflow.');
 const item=next[collection].find(c=>c.id===id);if(!item)throw new Error('Record not found.');
 if(['Resolved','Dismissed','Approved'].includes(item.status))throw new Error('Closed records are read-only.');
 const requirement=item.requirements.find(r=>r.id===key);if(!requirement)throw new Error('Evidence item not found.');
 requirement.done=!requirement.done;
 if(!requirement.done&&item.status==='Ready for follow-up')item.status='In review';
 if(!requirement.done&&collection==='enrollments'&&item.status==='Submitted')item.status='Collecting evidence';
 return record(next,{entity:id,action:requirement.done?'Evidence checked':'Evidence reopened',detail:requirement.label});
}
export function resolveCase(state,id,{cents,reference,confirmed}){
 if(!confirmed)throw new Error('Confirm the outcome against the demo remittance.');
 if(!Number.isSafeInteger(cents)||cents<0||cents>100000000)throw new Error('Enter a valid amount in dollars and cents.');
 if(typeof reference!=='string'||!reference.trim()||reference.length>100)throw new Error('Add a demo remittance reference (100 characters maximum).');
 const next=structuredClone(state),item=next.cases.find(c=>c.id===id);if(!item)throw new Error('Case not found.');
 if(['Resolved','Dismissed'].includes(item.status))throw new Error('This case already has a final outcome.');
 if(item.requirements.some(r=>!r.done))throw new Error('Complete the review evidence before recording an outcome.');
 const expected=expectedAllowed(next,item);if(expected===null)throw new Error('Resolve missing contract terms before recording an outcome.');
 const maximum=Math.max(0,expected-item.allowedCents);
 if(cents>maximum)throw new Error('Recovery exceeds the modeled variance. Review the contract or use a separate validated adjustment workflow.');
 item.status='Resolved';item.recoveredCents=cents;item.outcome={reference:reference.trim(),at:new Date().toISOString(),expectedCents:expected,allowedCents:item.allowedCents};
 return record(next,{entity:id,action:'Verified outcome recorded',detail:`${money(cents)} additional cash · ${reference.trim()}`});
}
export function updateEnrollment(state,id,status){
 if(!ENROLLMENT_STATUSES.includes(status))throw new Error('Choose a valid enrollment status.');
 const next=structuredClone(state),item=next.enrollments.find(e=>e.id===id);if(!item)throw new Error('Enrollment not found.');
 if(['Submitted','Approved'].includes(status)&&item.requirements.some(r=>!r.done))throw new Error('Complete the deficiency checklist before submission or approval.');
 if(status==='Approved'&&item.status!=='Submitted')throw new Error('Record submission before confirming approval.');
 if(item.status==='Approved')throw new Error('Approved records are read-only.');
 item.status=status;return record(next,{entity:id,action:'Enrollment status updated',detail:status+(status==='Approved'?' · human-confirmed demo approval':'')});
}
export function updateRate(state,id,code,cents){
 if(!Number.isSafeInteger(cents)||cents<=0||cents>10000000)throw new Error('Enter a positive rate up to $100,000.');
 const next=structuredClone(state),contract=next.contracts.find(c=>c.id===id),rate=contract?.rates.find(r=>r.code===code);if(!rate)throw new Error('Fee schedule row not found.');
 const old=rate.cents;rate.cents=cents;return record(next,{entity:id,action:'Demo fee schedule revised',detail:`${code}: ${money(old)} → ${money(cents)}; open cases recalculated; recorded cash unchanged`});
}
export function dollarsToCents(value){if(!/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(String(value)))throw new Error('Use a non-negative amount with at most two decimal places.');const [whole,part='']=String(value).split('.');const result=Number(whole)*100+Number(part.padEnd(2,'0'));if(!Number.isSafeInteger(result))throw new Error('Amount is too large.');return result;}
function validDay(v){return typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T00:00:00Z'))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;}
function reqs(prefix,labels,done=[]){return labels.map((label,i)=>({id:prefix+'-'+i,label,done:done.includes(i)}));}
export function createDemo(){
 const labels=['Contract version and fee schedule checked','Units, adjustments and patient responsibility reviewed','Existing biller activity checked for duplicate work'];
 const cases=[
 {id:'DEMO-1042',kind:'payment',code:'99214',units:1,contractId:'DEMO-C01',serviceDate:'2026-10-12',allowedCents:18500,status:'New',owner:'Demo billing lead',due:'2026-11-03',reason:'Allowed amount differs from the demo fee schedule',requirements:reqs('P1',labels),recoveredCents:0},
 {id:'DEMO-1043',kind:'payment',code:'20610',units:1,contractId:'DEMO-C01',serviceDate:'2026-10-14',allowedCents:9200,status:'In review',owner:'Demo billing lead',due:'2026-11-07',reason:'Review a modifier-related allowed amount difference',requirements:reqs('P2',labels,[0]),recoveredCents:0},
 {id:'DEMO-1044',kind:'denial',code:'99214',units:1,contractId:'DEMO-C01',serviceDate:'2026-10-15',allowedCents:0,status:'In review',owner:'Demo practice manager',due:'2026-11-02',reason:'Requested supporting documentation not yet assembled',requirements:reqs('D1',['Demo request and response deadline checked','Requested supporting documents accounted for','Biller approved the response route']),recoveredCents:0},
 {id:'DEMO-1045',kind:'payment',code:'97110',units:2,contractId:'DEMO-C02',serviceDate:'2026-10-16',allowedCents:6400,status:'New',owner:'Unassigned',due:'2026-11-10',reason:'Two-unit allowed amount needs comparison',requirements:reqs('P3',labels),recoveredCents:0},
 {id:'DEMO-1046',kind:'payment',code:'97530',units:1,contractId:'DEMO-C02',serviceDate:'2026-10-17',allowedCents:4800,status:'New',owner:'Unassigned',due:'2026-11-12',reason:'Fee schedule code is missing; do not infer entitlement',requirements:reqs('P4',labels),recoveredCents:0},
 {id:'DEMO-1047',kind:'denial',code:'20610',units:1,contractId:'DEMO-C01',serviceDate:'2026-10-19',allowedCents:0,status:'Ready for follow-up',owner:'Demo billing lead',due:'2026-11-05',reason:'Demo roster mismatch; evidence ready for payer follow-up',requirements:reqs('D2',['Demo roster effective date checked','Submission evidence accounted for','Biller approved the response route'],[0,1,2]),recoveredCents:0}
 ];
 return {version:1,dataset:DATASET,contracts:[{id:'DEMO-C01',payer:'Demo payer A',name:'Specialty fee schedule',effective:'2026-01-01',ends:'2026-12-31',notice:'2026-11-01',source:'Illustrative agreement A · version 2',rates:[{code:'99214',cents:24000},{code:'20610',cents:15000}]},{id:'DEMO-C02',payer:'Demo payer B',name:'Therapy fee schedule',effective:'2026-01-01',ends:'2026-12-31',notice:'2026-11-15',source:'Illustrative agreement B · version 1',rates:[{code:'97110',cents:4500}]}],cases,enrollments:[{id:'DEMO-E01',clinician:'Demo clinician 01',payer:'Demo payer A',location:'Demo location 01',due:'2026-11-09',status:'Collecting evidence',requirements:reqs('E1',['Current demo roster verified','Application evidence assembled','Deficiencies reviewed by enrollment lead'],[0])},{id:'DEMO-E02',clinician:'Demo clinician 02',payer:'Demo payer B',location:'Demo location 01',due:'2026-11-16',status:'Submitted',requirements:reqs('E2',['Current demo roster verified','Application evidence assembled','Deficiencies reviewed by enrollment lead'],[0,1,2])}],audit:[{id:'EVT-DEMO',at:'2026-10-31T18:00:00.000Z',entity:'Workspace',action:'Synthetic workspace created',detail:'Illustrative values and dates only. No real claims, patients or payer rules.'}]};
}
export function validateState(input){
 if(!input||typeof input!=='object'||input.version!==1||input.dataset!==DATASET)throw new Error('Only version 1 Polaris synthetic demo backups are supported.');
 const seed=createDemo();
 for(const name of ['contracts','cases','enrollments','audit'])if(!Array.isArray(input[name])||input[name].length>500)throw new Error('Invalid or oversized '+name+' collection.');
 if(input.contracts.length!==seed.contracts.length||input.cases.length!==seed.cases.length||input.enrollments.length!==seed.enrollments.length)throw new Error('This demo supports the original synthetic records only.');
 for(const name of ['contracts','cases','enrollments']){
  const ids=input[name].map(x=>x?.id);if(new Set(ids).size!==ids.length||ids.some(id=>!seed[name].some(s=>s.id===id)))throw new Error('Unknown or duplicate demo record.');
 }
 for(const c of input.contracts){const original=seed.contracts.find(s=>s.id===c.id);for(const k of ['payer','name','effective','ends','notice','source'])if(c[k]!==original[k])throw new Error('Synthetic contract labels and dates cannot be replaced.');if(!Array.isArray(c.rates)||c.rates.length!==original.rates.length)throw new Error('Invalid fee rows.');for(const r of c.rates)if(!original.rates.some(o=>o.code===r.code)||!Number.isSafeInteger(r.cents)||r.cents<=0||r.cents>10000000)throw new Error('Invalid rate.');}
 for(const name of ['cases','enrollments'])for(const item of input[name]){const original=seed[name].find(s=>s.id===item.id);const fixed=name==='cases'?['kind','code','units','contractId','serviceDate','allowedCents','reason']:['clinician','payer','location'];for(const k of fixed)if(item[k]!==original[k])throw new Error('Synthetic record identity cannot be replaced.');if(!validDay(item.due))throw new Error('Invalid date.');if(!(name==='cases'?CASE_STATUSES:ENROLLMENT_STATUSES).includes(item.status))throw new Error('Invalid workflow status.');if(!Array.isArray(item.requirements)||item.requirements.length!==original.requirements.length)throw new Error('Invalid evidence checklist.');for(let i=0;i<item.requirements.length;i++){const r=item.requirements[i],o=original.requirements[i];if(r.id!==o.id||r.label!==o.label||typeof r.done!=='boolean')throw new Error('Invalid evidence.');}
 if(name==='cases'){if(!Number.isSafeInteger(item.recoveredCents)||item.recoveredCents<0||item.recoveredCents>100000000)throw new Error('Invalid recovery amount.');if(!['Demo billing lead','Demo practice manager','Unassigned'].includes(item.owner))throw new Error('Invalid owner.');if(item.recoveredCents&&item.status!=='Resolved')throw new Error('Cash requires a resolved outcome.');if(item.status==='Resolved'&&(!item.outcome||!Number.isSafeInteger(item.outcome.expectedCents)||!Number.isSafeInteger(item.outcome.allowedCents)||typeof item.outcome.reference!=='string'||item.outcome.reference.length>100||!Number.isFinite(Date.parse(item.outcome.at))))throw new Error('Missing outcome evidence.');}}
 for(const event of input.audit)if(!event||['id','at','entity','action','detail'].some(k=>typeof event[k]!=='string'||event[k].length>500)||!Number.isFinite(Date.parse(event.at)))throw new Error('Invalid audit event.');
 return structuredClone(input);
}
// Validate backups as data, not as trusted application state. Unknown fields are rejected.
const shapes={root:['version','dataset','contracts','cases','enrollments','audit'],contract:['id','payer','name','effective','ends','notice','source','rates'],rate:['code','cents'],case:['id','kind','code','units','contractId','serviceDate','allowedCents','status','owner','due','reason','requirements','recoveredCents','outcome','dismissal','reversals'],enrollment:['id','clinician','payer','location','due','status','requirements'],requirement:['id','label','done'],outcome:['reference','at','expectedCents','allowedCents'],event:['id','at','entity','action','detail'],dismissal:['reason','at'],reversal:['cents','reason','at']};
export function validateBackup(input){
 const checkKeys=(obj,shape)=>{if(!obj||typeof obj!=='object'||Array.isArray(obj)||Object.keys(obj).some(k=>!shapes[shape].includes(k)))throw new Error('Backup contains unsupported fields. Use an original synthetic demo export.');};
 checkKeys(input,'root');
 const clean=validateState(input);
 for(const contract of clean.contracts){checkKeys(contract,'contract');const codes=contract.rates.map(r=>r.code);if(new Set(codes).size!==codes.length)throw new Error('Duplicate fee schedule codes are not allowed.');for(const rate of contract.rates)checkKeys(rate,'rate');}
 for(const [name,shape] of [['cases','case'],['enrollments','enrollment']])for(const item of clean[name]){checkKeys(item,shape);for(const r of item.requirements)checkKeys(r,'requirement');if(['Ready for follow-up','Submitted','Approved','Resolved'].includes(item.status)&&item.requirements.some(r=>!r.done))throw new Error('Completed workflow status requires all review evidence.');if(name==='cases'){
  if(item.status!=='Resolved'&&item.outcome!==undefined)throw new Error('An outcome must belong to a resolved case.');
  if(item.status==='Resolved'){checkKeys(item.outcome,'outcome');const o=item.outcome;if(o.expectedCents<0||o.allowedCents!==item.allowedCents||o.expectedCents>100000000||item.recoveredCents>Math.max(0,o.expectedCents-o.allowedCents)||!o.reference.trim())throw new Error('Recorded recovery does not match its review snapshot.');}
 }}
 for(const item of clean.cases){if(item.status==='Dismissed'&&!item.dismissal)throw new Error('Dismissal needs a recorded reason.');if(item.dismissal){checkKeys(item.dismissal,'dismissal');if(!DISMISS_REASONS.includes(item.dismissal.reason)||!Number.isFinite(Date.parse(item.dismissal.at)))throw new Error('Invalid dismissal evidence.');}if(item.reversals!==undefined){if(item.status!=='Resolved'||!Array.isArray(item.reversals)||item.reversals.length>100)throw new Error('Invalid correction history.');for(const r of item.reversals){checkKeys(r,'reversal');if(!Number.isSafeInteger(r.cents)||r.cents<=0||!REVERSAL_REASONS.includes(r.reason)||!Number.isFinite(Date.parse(r.at)))throw new Error('Invalid recovery correction.');}if(netRecovery(item)<0)throw new Error('Corrections exceed recorded recovery.');}}
 for(const event of clean.audit)checkKeys(event,'event');
 return clean;
}

export const DISMISS_REASONS=['Not a true variance','Already handled by existing biller','Outside review scope'];
export const REVERSAL_REASONS=['Refund or recoupment','Duplicate recovery correction','Entry correction'];
export function netRecovery(item){return item.recoveredCents-(item.reversals??[]).reduce((n,r)=>n+r.cents,0);}
export function reopenCase(state,id){const next=structuredClone(state),item=next.cases.find(c=>c.id===id);if(!item||item.status!=='Dismissed')throw new Error('Only dismissed cases can be reopened.');item.status='In review';return record(next,{entity:id,action:'Dismissed case reopened',detail:item.dismissal?.reason??'Review resumed'});}
export function reverseRecovery(state,id,{cents,reason,confirmed}){const next=structuredClone(state),item=next.cases.find(c=>c.id===id);if(!item||item.status!=='Resolved')throw new Error('Choose a resolved case.');if(!confirmed||!REVERSAL_REASONS.includes(reason))throw new Error('Choose a correction reason and confirm it.');if(!Number.isSafeInteger(cents)||cents<=0||cents>netRecovery(item))throw new Error('Correction must be positive and cannot exceed remaining recorded cash.');item.reversals??=[];if(item.reversals.length>=100)throw new Error('Correction history is full.');item.reversals.push({cents,reason,at:new Date().toISOString()});return record(next,{entity:id,action:'Recovery correction recorded',detail:`${money(cents)} reduction · ${reason}; original outcome preserved`});}
