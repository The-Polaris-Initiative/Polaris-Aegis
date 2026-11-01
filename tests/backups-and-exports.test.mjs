import test from 'node:test';
import assert from 'node:assert/strict';
import {
 createDemo,validateBackup,toggleRequirement,resolveCase,reverseRecovery,
 updateRate,updateCase,metrics,STORAGE_KEY,
} from '../src/domain/assurance.mjs';
import {createDemo as legacyDemo} from '../src/domain/core.mjs';
import {parseBackup,backupJson,caseCsv,csvCell,MAX_BACKUP_BYTES} from '../src/domain/export.mjs';
import {loadWorkspace,saveWorkspace,LEGACY_KEY} from '../src/domain/storage.mjs';

function reviewed(state=createDemo()){
 for(const r of state.cases[0].requirements)if(!r.done)state=toggleRequirement(state,'cases','DEMO-1042',r.id);
 state=resolveCase(state,'DEMO-1042',{cents:5500,reference:'Demo remittance',confirmed:true});
 state=reverseRecovery(state,'DEMO-1042',{cents:500,reason:'Entry correction',confirmed:true});
 return updateRate(state,'DEMO-C01','99214',30000);
}
function memory(){const map=new Map();return {map,getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,value)};}

test('JSON export restores edited state, original outcome snapshots and correction history exactly',()=>{
 const original=reviewed();
 const roundtrip=parseBackup(backupJson(original));
 assert.deepEqual(roundtrip,original);
 assert.equal(roundtrip.cases[0].outcome.expectedCents,24000);
 assert.equal(metrics(roundtrip).cashCents,5000);
 roundtrip.cases[0].owner='Unassigned';
 assert.equal(original.cases[0].owner,'Demo billing lead');
});

test('v1 import preserves previous rates, recovered cash, corrections and audit while adding v2 vendor data',()=>{
 const legacy=reviewed(legacyDemo());
 const migrated=parseBackup(JSON.stringify(legacy));
 assert.equal(migrated.version,2);
 for(const key of ['contracts','cases','enrollments','audit'])assert.deepEqual(migrated[key],legacy[key]);
 assert.equal(migrated.vendors.length,3);
 assert.equal(migrated.noticeReviews.length,5);
 assert.equal(metrics(migrated).cashCents,5000);
 const storage=memory();storage.setItem(LEGACY_KEY,JSON.stringify(legacy));
 const loaded=loadWorkspace(storage);saveWorkspace(storage,loaded.state,loaded);
 assert.equal(storage.getItem(LEGACY_KEY),JSON.stringify(legacy));
 assert.equal(JSON.parse(storage.getItem(STORAGE_KEY)).version,2);
});

test('parser reports malformed JSON and rejects oversized UTF-8 data before accepting any records',()=>{
 assert.throws(()=>parseBackup('{bad'),/not valid JSON/);
 assert.throws(()=>parseBackup(' '.repeat(MAX_BACKUP_BYTES+1)),/1 MB/);
 assert.throws(()=>parseBackup('é'.repeat(MAX_BACKUP_BYTES/2+1)),/1 MB/);
 for(const text of ['null','[]','{}','false','"example"'])assert.throws(()=>parseBackup(text));
});

const badBackups=[
 ['wrong dataset',s=>{s.dataset='REAL_DATA';}],
 ['unsupported version',s=>{s.version=9;}],
 ['unknown root fields',s=>{s.patient={name:'not accepted'};}],
 ['wrong collection count',s=>{s.cases.pop();}],
 ['duplicate case identity',s=>{s.cases[1].id=s.cases[0].id;}],
 ['modified case identity',s=>{s.cases[0].allowedCents=100;}],
 ['unknown nested case fields',s=>{s.cases[0].patientName='not accepted';}],
 ['invalid owner',s=>{s.cases[0].owner='Not a demo owner';}],
 ['impossible date',s=>{s.cases[0].due='2026-02-30';}],
 ['invalid status',s=>{s.cases[0].status='Paid automatically';}],
 ['unknown checklist fields',s=>{s.cases[0].requirements[0].document='not accepted';}],
 ['changed checklist labels',s=>{s.cases[0].requirements[0].label='Bypass review';}],
 ['non-boolean evidence',s=>{s.cases[0].requirements[0].done='true';}],
 ['ready with incomplete evidence',s=>{s.cases[0].status='Ready for follow-up';}],
 ['cash without outcome',s=>{s.cases[0].recoveredCents=100;}],
 ['outcome on open case',s=>{s.cases[0].outcome={reference:'Demo',at:'2026-11-01',expectedCents:24000,allowedCents:18500};}],
 ['dismissal without reason',s=>{s.cases[0].status='Dismissed';}],
 ['modified contract identity',s=>{s.contracts[0].source='External contract';}],
 ['duplicate fee schedule codes',s=>{s.contracts[0].rates[1].code=s.contracts[0].rates[0].code;}],
 ['invalid contract rate',s=>{s.contracts[0].rates[0].cents=1.5;}],
 ['unknown contract fields',s=>{s.contracts[0].rates[0].label='not accepted';}],
 ['enrollment approved without evidence',s=>{s.enrollments[0].status='Approved';}],
 ['modified enrollment identity',s=>{s.enrollments[0].clinician='External clinician';}],
 ['invalid audit timestamp',s=>{s.audit[0].at='not a date';}],
 ['unknown audit fields',s=>{s.audit[0].record='not accepted';}],
 ['oversized audit',s=>{s.audit=Array.from({length:501},()=>({...s.audit[0]}));}],
 ['duplicate vendor identity',s=>{s.vendors[1].id=s.vendors[0].id;}],
 ['modified vendor annual value',s=>{s.vendors[0].annualCents=1;}],
 ['unknown vendor fields',s=>{s.vendors[0].account='not accepted';}],
 ['invalid vendor date',s=>{s.vendors[0].reviewDue='2026-02-30';}],
 ['modified vendor check',s=>{s.vendors[0].checks[0].label='Bypass evidence';}],
 ['invalid vendor finding',s=>{s.vendors[0].findings[0].severity='Low';}],
 ['resolved finding without evidence',s=>{s.vendors[0].findings[0].status='Resolved';}],
 ['agreement located without evidence',s=>{s.vendors[0].agreementStatus='Evidence located';}],
 ['duplicate notice reviews',s=>{s.noticeReviews[1].id=s.noticeReviews[0].id;}],
 ['notice complete without exit evidence',s=>{s.noticeReviews.find(x=>x.id==='DEMO-V01').done=true;}],
];
test('strict imports reject unsupported fields, altered identities and inconsistent review states',async t=>{
 for(const [label,mutate] of badBackups)await t.test(label,()=>{
  const state=createDemo();mutate(state);assert.throws(()=>validateBackup(state));
 });
});

test('import rejects fabricated outcome amounts and invalid corrections',async t=>{
 const edits=[
  ['empty reference',s=>{s.cases[0].outcome.reference='  ';}],
  ['wrong reported amount',s=>{s.cases[0].outcome.allowedCents=0;}],
  ['recovery beyond snapshot',s=>{s.cases[0].recoveredCents=100000;}],
  ['negative snapshot',s=>{s.cases[0].outcome.expectedCents=-1;}],
  ['corrections beyond cash',s=>{s.cases[0].reversals[0].cents=6000;}],
  ['negative correction',s=>{s.cases[0].reversals[0].cents=-1;}],
  ['unknown correction reason',s=>{s.cases[0].reversals[0].reason='Unknown';}],
  ['correction history limit',s=>{s.cases[0].reversals=Array.from({length:101},()=>({...s.cases[0].reversals[0],cents:1}));}],
 ];
 for(const [label,mutate] of edits)await t.test(label,()=>{const state=reviewed();mutate(state);assert.throws(()=>validateBackup(state));});
});

test('CSV keeps closed variances at zero, missing terms blank, and net cash after corrections separate',()=>{
 let state=reviewed();
 state=updateCase(state,'DEMO-1043',{status:'Dismissed',dismissReason:'Outside review scope',confirmed:true});
 const lines=caseCsv(state).split('\r\n');
 assert.equal(lines.length,7);
 assert.match(lines[0],/"Open variance cents","Net recovery cents"$/);
 assert.match(lines.find(x=>x.startsWith('"DEMO-1042"')),/,"0","5000"$/);
 assert.match(lines.find(x=>x.startsWith('"DEMO-1043"')),/,"0","0"$/);
 assert.match(lines.find(x=>x.startsWith('"DEMO-1045"')),/,"2600","0"$/);
 assert.match(lines.find(x=>x.startsWith('"DEMO-1046"')),/,"","0"$/);
});

test('CSV quotes delimiters and neutralizes formula prefixes including leading whitespace',()=>{
 assert.equal(csvCell('a,"b"'),'"a,""b"""');
 for(const value of ['=1+1','+SUM(1,2)','-1','@SUM(1)',' =1','\t=1'])assert.equal(csvCell(value).startsWith('"\''),true);
 assert.equal(csvCell(null),'""');
 assert.equal(csvCell(5500),'"5500"');
});

test('invalid restore cannot replace the saved workspace; explicit reset preserves the old Revenue Lab key',()=>{
 const storage=memory();storage.setItem(LEGACY_KEY,'legacy-backup-to-preserve');
 storage.setItem(STORAGE_KEY,backupJson(reviewed()));
 const loaded=loadWorkspace(storage),before=storage.getItem(STORAGE_KEY);
 const bad=createDemo();bad.cases[0].patient='not accepted';
 assert.throws(()=>saveWorkspace(storage,bad,{...loaded,replace:true}));
 assert.equal(storage.getItem(STORAGE_KEY),before);
 const saved=saveWorkspace(storage,createDemo(),{...loaded,replace:true});
 assert.equal(metrics(saved.state).cashCents,0);
 assert.equal(storage.getItem(LEGACY_KEY),'legacy-backup-to-preserve');
});

test('quota failure retains the latest state in memory without pretending it was persisted',()=>{
 const before=backupJson(createDemo());
 const storage={getItem:()=>before,setItem(){throw Error('QuotaExceededError');}};
 const loaded=loadWorkspace(storage);
 const saved=saveWorkspace(storage,reviewed(),loaded);
 assert.equal(metrics(saved.state).cashCents,5000);
 assert.equal(saved.raw,before);
 assert.match(saved.notice,/full or unavailable/);
 assert.match(saved.notice,/session/);
});

test('a valid Aegis key takes precedence over an older or corrupt Revenue Lab key',()=>{
 const storage=memory();storage.setItem(STORAGE_KEY,backupJson(reviewed()));storage.setItem(LEGACY_KEY,'corrupt legacy');
 const loaded=loadWorkspace(storage);
 assert.equal(loaded.blocked,false);
 assert.equal(metrics(loaded.state).cashCents,5000);
 assert.equal(loaded.notice,'');
});
