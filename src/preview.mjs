import {updateRate,dollarsToCents,toggleRequirement,updateEnrollment,updateFinding} from './domain/assurance.mjs';

// The marketing workbench owns this transient state. It never loads or saves the workspace.
export function changePreviewRate(state,contractId,code,dollars){
 const cents=dollarsToCents(dollars);
 const rate=state.contracts.find(contract=>contract.id===contractId)?.rates.find(rate=>rate.code===code);
 if(rate?.cents===cents)return state;
 let next=updateRate(state,contractId,code,cents);
 for(const item of next.cases){
  // Payment evidence explicitly checks the fee schedule. Denial checklists track
  // response documents/rosters, so a rate edit does not invalidate those checks.
  if(item.kind!=='payment'||item.contractId!==contractId||item.code!==code||['Resolved','Dismissed'].includes(item.status))continue;
  const sourceCheck=item.requirements[0];
  if(sourceCheck?.done)next=toggleRequirement(next,'cases',item.id,sourceCheck.id);
 }
 return next;
}

function previewRecord(state,stage,id){
 if(stage==='enrollment')return state.enrollments.find(record=>record.id===id);
 if(stage==='risk')return state.vendors.find(record=>record.id===id);
 return undefined;
}

// A confirmation belongs to one immutable state snapshot and record. This is an
// interaction guard, not authentication or evidence that a real payer was contacted.
export function createPreviewConfirmation(state,stage,id){
 if(!previewRecord(state,stage,id))throw new Error('Choose a valid preview record before confirming review.');
 return Object.freeze({state,stage,id});
}
export function hasPreviewConfirmation(state,stage,id,confirmation){
 return Boolean(confirmation&&confirmation.state===state&&confirmation.stage===stage&&confirmation.id===id&&previewRecord(state,stage,id));
}
export function advancePreviewEnrollment(state,id,confirmation){
 if(!hasPreviewConfirmation(state,'enrollment',id,confirmation))throw new Error('Confirm that you reviewed this enrollment evidence.');
 const enrollment=previewRecord(state,'enrollment',id);
 return updateEnrollment(state,id,enrollment.status==='Submitted'?'Approved':'Submitted');
}
export function reviewPreviewFinding(state,id,confirmation){
 if(!hasPreviewConfirmation(state,'risk',id,confirmation))throw new Error('Confirm that you checked this finding.');
 const vendor=previewRecord(state,'risk',id);
 if(!vendor.findings.length)throw new Error('This synthetic vendor has no findings to review.');
 return updateFinding(state,id,vendor.findings[0].id,'In review',true);
}
