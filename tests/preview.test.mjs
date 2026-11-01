import test from 'node:test';
import assert from 'node:assert/strict';
import {createDemo,toggleRequirement,toggleVendorCheck,updateCase,variance,validateBackup} from '../src/domain/assurance.mjs';
import {changePreviewRate,createPreviewConfirmation,hasPreviewConfirmation,advancePreviewEnrollment,reviewPreviewFinding} from '../src/preview.mjs';

function complete(state,collection,id){
 for(const check of state[collection].find(item=>item.id===id).requirements)if(!check.done)state=toggleRequirement(state,collection,id,check.id);
 return state;
}

test('preview rate revision recalculates variance and invalidates only affected source reviews',()=>{
 let state=complete(createDemo(),'cases','DEMO-1042');
 state=updateCase(state,'DEMO-1042',{status:'Ready for follow-up'});
 state=complete(state,'cases','DEMO-1044');
 state=updateCase(state,'DEMO-1044',{status:'Ready for follow-up'});
 const next=changePreviewRate(state,'DEMO-C01','99214','250');
 assert.equal(variance(next,next.cases[0]),6500);
 const record=next.cases.find(item=>item.id==='DEMO-1042');
 assert.equal(record.status,'In review');
 assert.deepEqual(record.requirements.map(check=>check.done),[false,true,true]);
 // Denial response checklists do not assert a fee schedule review.
 assert.deepEqual(next.cases[2],state.cases[2]);
 assert.deepEqual(next.cases[1],state.cases[1]);
 assert.equal(state.cases[0].status,'Ready for follow-up');
 assert.doesNotThrow(()=>validateBackup(next));
});

test('applying an unchanged rate preserves source evidence; invalid rates do not mutate preview state',()=>{
 const state=complete(createDemo(),'cases','DEMO-1042');
 assert.equal(changePreviewRate(state,'DEMO-C01','99214','240.00'),state);
 const before=JSON.stringify(state);
 for(const value of ['250.001','-250','unknown','0','100001'])assert.throws(()=>changePreviewRate(state,'DEMO-C01','99214',value));
 assert.equal(JSON.stringify(state),before);
});

test('enrollment needs a fresh state-bound confirmation for submission and then approval',()=>{
 const state=complete(createDemo(),'enrollments','DEMO-E01');
 assert.throws(()=>advancePreviewEnrollment(state,'DEMO-E01',null),/Confirm/);
 const confirmation=createPreviewConfirmation(state,'enrollment','DEMO-E01');
 const submitted=advancePreviewEnrollment(state,'DEMO-E01',confirmation);
 assert.equal(submitted.enrollments[0].status,'Submitted');
 assert.equal(hasPreviewConfirmation(submitted,'enrollment','DEMO-E01',confirmation),false);
 assert.throws(()=>advancePreviewEnrollment(submitted,'DEMO-E01',confirmation),/Confirm/);
 const fresh=createPreviewConfirmation(submitted,'enrollment','DEMO-E01');
 const approved=advancePreviewEnrollment(submitted,'DEMO-E01',fresh);
 assert.equal(approved.enrollments[0].status,'Approved');
 assert.doesNotThrow(()=>validateBackup(approved));
});

test('confirmation never substitutes for complete enrollment evidence',()=>{
 const state=createDemo(),confirmation=createPreviewConfirmation(state,'enrollment','DEMO-E01');
 assert.throws(()=>advancePreviewEnrollment(state,'DEMO-E01',confirmation),/checklist/);
});

test('confirmation cannot be reused for another record, stage, edited evidence or reset state',()=>{
 const state=createDemo(),confirmation=createPreviewConfirmation(state,'enrollment','DEMO-E01');
 assert.equal(hasPreviewConfirmation(state,'enrollment','DEMO-E02',confirmation),false);
 assert.equal(hasPreviewConfirmation(state,'risk','DEMO-V01',confirmation),false);
 assert.equal(hasPreviewConfirmation(createDemo(),'enrollment','DEMO-E01',confirmation),false);
 assert.equal(hasPreviewConfirmation(structuredClone(state),'enrollment','DEMO-E01',confirmation),false);
 const changed=toggleRequirement(state,'enrollments','DEMO-E01','E1-1');
 assert.equal(hasPreviewConfirmation(changed,'enrollment','DEMO-E01',confirmation),false);
 assert.throws(()=>createPreviewConfirmation(state,'enrollment','missing'),/valid preview record/);
});

test('risk preview requires fresh confirmation and never turns review into resolution',()=>{
 const state=createDemo();
 assert.throws(()=>reviewPreviewFinding(state,'DEMO-V01',true),/Confirm/);
 const confirmation=createPreviewConfirmation(state,'risk','DEMO-V01');
 assert.throws(()=>reviewPreviewFinding(state,'DEMO-V02',confirmation),/Confirm/);
 const changed=toggleVendorCheck(state,'DEMO-V01','V1-0');
 assert.throws(()=>reviewPreviewFinding(changed,'DEMO-V01',confirmation),/Confirm/);
 const next=reviewPreviewFinding(changed,'DEMO-V01',createPreviewConfirmation(changed,'risk','DEMO-V01'));
 assert.equal(next.vendors[0].findings[0].status,'In review');
 assert.equal(next.vendors[0].findings[1].status,'In review');
 assert.equal(next.vendors[0].checks.filter(check=>check.done).length,1);
 assert.throws(()=>reviewPreviewFinding(next,'DEMO-V01',confirmation),/Confirm/);
 assert.doesNotThrow(()=>validateBackup(next));
});
