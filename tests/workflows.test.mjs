import test from 'node:test';
import assert from 'node:assert/strict';
import {
 createDemo,validateBackup,metrics,expectedAllowed,variance,updateCase,
 toggleRequirement,resolveCase,reopenCase,reverseRecovery,updateEnrollment,
 updateRate,dollarsToCents,workQueue,setNoticeReview,toggleVendorCheck,
 updateVendor,updateFinding,assuranceMetrics,record,
} from '../src/domain/assurance.mjs';

function complete(state,id,collection='cases'){
 for(const requirement of state[collection].find(item=>item.id===id).requirements){
  if(!requirement.done)state=toggleRequirement(state,collection,id,requirement.id);
 }
 return state;
}
const resolve=(state,id,cents)=>resolveCase(complete(state,id),id,{cents,reference:'Demo verified remittance',confirmed:true});

test('fee changes recalculate open unit-based amounts without inferring missing entitlement',()=>{
 const original=createDemo();
 const updated=updateRate(original,'DEMO-C02','97110',5000);
 assert.equal(expectedAllowed(updated,updated.cases[3]),10000);
 assert.equal(variance(updated,updated.cases[3]),3600);
 assert.equal(metrics(updated).flaggedCents,14900);
 assert.equal(metrics(original).flaggedCents,13900);
 assert.equal(expectedAllowed(updated,updated.cases[4]),null);
 const outside={...updated.cases[0],serviceDate:'2027-01-01'};
 assert.equal(expectedAllowed(updated,outside),null);
 const overpaid={...updated.cases[0],allowedCents:30000};
 assert.equal(variance(updated,overpaid),0);
});

test('money input rejects unsafe, fractional-cent and ambiguous values',()=>{
 for(const value of ['-1','1.001','1e3','01',' 2','2 ','$5','NaN','Infinity','9007199254740992'])assert.throws(()=>dollarsToCents(value),value);
 assert.equal(dollarsToCents('0'),0);
 assert.equal(dollarsToCents('0.01'),1);
 assert.equal(dollarsToCents('12.3'),1230);
 for(const cents of [0,-1,1.1,10000001,Infinity,NaN])assert.throws(()=>updateRate(createDemo(),'DEMO-C01','99214',cents));
 assert.throws(()=>updateRate(createDemo(),'DEMO-C01','missing',500));
});

test('case evidence gates readiness and reopening evidence removes readiness',()=>{
 let state=createDemo();
 assert.throws(()=>updateCase(state,'DEMO-1044',{status:'Ready for follow-up'}),/evidence/);
 state=complete(state,'DEMO-1044');
 state=updateCase(state,'DEMO-1044',{status:'Ready for follow-up',owner:'Demo billing lead',due:'2026-12-04'});
 assert.equal(metrics(state).readyDenials,2);
 state=toggleRequirement(state,'cases','DEMO-1044','D1-0');
 assert.equal(state.cases[2].status,'In review');
 assert.equal(metrics(state).readyDenials,1);
 assert.throws(()=>updateCase(state,'DEMO-1044',{status:'Resolved'}),/verified outcome/);
 assert.throws(()=>updateCase(state,'DEMO-1044',{owner:'Unknown owner'}),/owner/);
 assert.throws(()=>updateCase(state,'DEMO-1044',{due:'2026-02-30'}),/date/);
 assert.throws(()=>toggleRequirement(state,'cases','DEMO-1044','unknown'),/not found/);
 assert.doesNotThrow(()=>validateBackup(state));
});

test('dismissal changes open totals only after a reason and confirmation, and can be reopened',()=>{
 const initial=createDemo();
 for(const patch of [{status:'Dismissed'},{status:'Dismissed',dismissReason:'Outside review scope'},{status:'Dismissed',dismissReason:'invented',confirmed:true}])assert.throws(()=>updateCase(initial,'DEMO-1042',patch));
 let state=updateCase(initial,'DEMO-1042',{status:'Dismissed',dismissReason:'Outside review scope',confirmed:true});
 assert.equal(metrics(state).flaggedCents,8400);
 assert.equal(metrics(state).cashCents,0);
 assert.equal(metrics(state).openCases,5);
 assert.throws(()=>updateCase(state,'DEMO-1042',{status:'New'}),/read-only/);
 assert.throws(()=>toggleRequirement(state,'cases','DEMO-1042','P1-0'),/read-only/);
 state=reopenCase(state,'DEMO-1042');
 assert.equal(state.cases[0].status,'In review');
 assert.equal(metrics(state).flaggedCents,13900);
 assert.equal(state.cases[0].dismissal.reason,'Outside review scope');
 assert.throws(()=>reopenCase(state,'DEMO-1042'),/Only dismissed/);
 assert.doesNotThrow(()=>validateBackup(state));
});

test('resolved payments and denials affect cash independently from outstanding payment variances',()=>{
 let state=resolve(createDemo(),'DEMO-1042',5500);
 state=resolve(state,'DEMO-1047',12000);
 assert.deepEqual({open:metrics(state).flaggedCents,cash:metrics(state).cashCents,count:metrics(state).openCases,ready:metrics(state).readyDenials},{open:8400,cash:17500,count:4,ready:0});
 assert.throws(()=>resolveCase(state,'DEMO-1042',{cents:0,reference:'Demo',confirmed:true}),/final outcome/);
 assert.throws(()=>toggleRequirement(state,'cases','DEMO-1042','P1-0'),/read-only/);
 state=reverseRecovery(state,'DEMO-1042',{cents:5500,reason:'Refund or recoupment',confirmed:true});
 assert.equal(metrics(state).cashCents,12000);
 assert.equal(state.cases[0].recoveredCents,5500);
 assert.throws(()=>reverseRecovery(state,'DEMO-1042',{cents:1,reason:'Entry correction',confirmed:true}),/remaining/);
 assert.throws(()=>reverseRecovery(state,'DEMO-1047',{cents:1,reason:'Entry correction',confirmed:false}),/confirm/);
 assert.doesNotThrow(()=>validateBackup(state));
});

test('unknown terms, missing references and invalid outcome values cannot become cash',()=>{
 const missing=complete(createDemo(),'DEMO-1046');
 assert.throws(()=>resolveCase(missing,'DEMO-1046',{cents:0,reference:'Demo',confirmed:true}),/missing contract terms/);
 const ready=complete(createDemo(),'DEMO-1042');
 for(const reference of ['', '   ', 'x'.repeat(101), null])assert.throws(()=>resolveCase(ready,'DEMO-1042',{cents:1,reference,confirmed:true}),/reference/);
 for(const cents of [-1,1.1,NaN,Infinity,100000001])assert.throws(()=>resolveCase(ready,'DEMO-1042',{cents,reference:'Demo',confirmed:true}),/valid amount/);
 const zero=resolveCase(ready,'DEMO-1042',{cents:0,reference:'Demo zero additional cash',confirmed:true});
 assert.equal(metrics(zero).cashCents,0);
 assert.equal(metrics(zero).flaggedCents,8400);
});

test('enrollment requires completed evidence and submission before approval',()=>{
 let state=complete(createDemo(),'DEMO-E01','enrollments');
 assert.throws(()=>updateEnrollment(state,'DEMO-E01','Approved'),/submission/);
 state=updateEnrollment(state,'DEMO-E01','Submitted');
 state=toggleRequirement(state,'enrollments','DEMO-E01','E1-0');
 assert.equal(state.enrollments[0].status,'Collecting evidence');
 assert.throws(()=>updateEnrollment(state,'DEMO-E01','Approved'),/checklist/);
 state=complete(state,'DEMO-E01','enrollments');
 state=updateEnrollment(state,'DEMO-E01','Submitted');
 state=updateEnrollment(state,'DEMO-E01','Approved');
 assert.throws(()=>toggleRequirement(state,'enrollments','DEMO-E01','E1-0'),/read-only/);
 assert.throws(()=>updateEnrollment(state,'DEMO-E01','Submitted'),/read-only/);
 assert.equal(workQueue(state,'2026-11-01').some(row=>row.id==='DEMO-E01'),false);
 assert.doesNotThrow(()=>validateBackup(state));
});

test('notice review removes its queue item only after review and required vendor evidence',()=>{
 let state=createDemo();
 assert.equal(assuranceMetrics(state,'2026-10-31').noticeCount,4);
 assert.equal(assuranceMetrics(state,'2026-11-01').noticeCount,5);
 const queue=workQueue(state,'2026-11-01');
 assert.equal(queue.length,15);
 assert.deepEqual(queue.map(x=>x.due),queue.map(x=>x.due).sort());
 assert.throws(()=>setNoticeReview(state,'DEMO-C01',true,false),/Confirm/);
 assert.throws(()=>setNoticeReview(state,'DEMO-V01',true,true),/terms evidence/);
 state=setNoticeReview(state,'DEMO-C01',true,true);
 assert.equal(workQueue(state,'2026-11-01').some(r=>r.id==='DEMO-C01-notice'),false);
 state=toggleVendorCheck(state,'DEMO-V01','V1-2');
 state=setNoticeReview(state,'DEMO-V01',true,true);
 assert.equal(assuranceMetrics(state,'2026-11-01').noticeCount,3);
 state=toggleVendorCheck(state,'DEMO-V01','V1-2');
 assert.equal(state.noticeReviews.find(r=>r.id==='DEMO-V01').done,false);
 assert.equal(assuranceMetrics(state,'2026-11-01').noticeCount,4);
 assert.doesNotThrow(()=>validateBackup(state));
});

test('vendor ownership, findings and evidence update related counts and audit without certifying compliance',()=>{
 let state=createDemo();
 assert.throws(()=>updateVendor(state,'DEMO-V01',{owner:'External',reviewDue:'2026-11-09'}),/owner/);
 assert.throws(()=>updateVendor(state,'DEMO-V01',{owner:'Unassigned',reviewDue:'2026-02-30'}),/date/);
 state=updateVendor(state,'DEMO-V01',{owner:'Demo practice manager',reviewDue:'2026-11-20'});
 assert.equal(state.vendors[0].reviewDue,'2026-11-20');
 assert.throws(()=>updateFinding(state,'DEMO-V01','DEMO-F01','In review',false),/confirm/);
 for(const check of state.vendors[0].checks)if(!check.done)state=toggleVendorCheck(state,'DEMO-V01',check.id);
 state=updateFinding(state,'DEMO-V01','DEMO-F01','Resolved',true);
 state=updateFinding(state,'DEMO-V01','DEMO-F02','Resolved',true);
 assert.equal(assuranceMetrics(state).openFindings,1);
 assert.equal(assuranceMetrics(state).vendorsNeedingReview,1);
 assert.equal(workQueue(state).some(r=>r.id==='DEMO-V01-review'),false);
 state=toggleVendorCheck(state,'DEMO-V01','V1-0');
 assert.equal(assuranceMetrics(state).openFindings,3);
 assert.equal(state.vendors[0].agreementStatus,'Missing evidence');
 assert.doesNotThrow(()=>validateBackup(state));
});

test('review history remains bounded and records latest actions first',()=>{
 let state=createDemo();
 for(let i=0;i<510;i++)state=record(state,{entity:'Workspace',action:'Synthetic review',detail:String(i)});
 assert.equal(state.audit.length,500);
 assert.equal(state.audit[0].detail,'509');
 assert.equal(state.audit.at(-1).detail,'10');
 assert.doesNotThrow(()=>validateBackup(state));
});
