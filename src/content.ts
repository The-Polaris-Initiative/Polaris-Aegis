export const base='/products/aegis';
export const nav=[{label:'Product',path:'product'},{label:'Pricing',path:'pricing'},{label:'About',path:'about'},{label:'Help',path:'help'}];
export const homeCopy={
 heading:['Practice work.','In clear view.'],
 introduction:'Bring the agreement, the payment and the next decision into one connected review.',
 primary:'Open the workspace',secondary:'Try the workbench',
 purposeHeading:['The details stay','connected.'],
 purposeBody:'A fee schedule becomes a comparison. A missing document becomes a next step. The context stays with the work, so people can make the decision.',
};
export const workbenchStages=[
 {id:'contracts',label:'Contracts',caption:'The source of the terms',title:'Start with the agreement.',description:'Change a demo rate. See the payment comparison update from the same terms.'},
 {id:'revenue',label:'Revenue',caption:'The difference to review',title:'Trace the payment difference.',description:'Compare the contract with the reported allowed amount, then check the evidence.'},
 {id:'enrollment',label:'Enrollment',caption:'The missing evidence',title:'Make the next step explicit.',description:'Complete the illustrative checklist before recording a submission or approval.'},
 {id:'risk',label:'Risk',caption:'The review behind the record',title:'Keep the evidence close.',description:'Check the vendor agreement and record a person’s review of the finding.'},
] as const;
export const reviewPrinciples=[
 {title:'Read the source.',body:'The fee schedule and agreement version remain visible.',path:'contracts'},
 {title:'Compare the record.',body:'Modeled differences stay separate from verified cash.',path:'revenue'},
 {title:'Own the next step.',body:'Evidence, responsibility and review move together.',path:'risk'},
];
export const pages=['home','product','demo','pricing','help','signup','about','workspace'];
export const titles={home:'Clarity behind care',product:'The Aegis workflow',demo:'Explore the demonstration',pricing:'Plans in perspective',help:'Aegis help',signup:'Explore Aegis',about:'Why Aegis exists',workspace:'Practice workspace'};
export const disciplines=[
 {id:'contracts',label:'Contracts',title:'Start with the terms.',body:'Keep payer fee schedules, vendor commitments and notice dates close to the work they govern.',detail:'Review a rate, check its source and trace the effect on an open payment exception.'},
 {id:'revenue',label:'Revenue',title:'See the difference.',body:'Compare allowed amounts, assemble denial evidence and follow the work through to a reviewed outcome.',detail:'A flagged difference stays separate from cash. Record recovery only after a person checks the evidence.'},
 {id:'enrollment',label:'Enrollment',title:'Know what is missing.',body:'Give enrollment deficiencies an owner, a checklist and a next step.',detail:'Submission and approval remain separate states. Readiness does not imply that a clinician can bill.'},
 {id:'risk',label:'Risk',title:'Keep evidence in view.',body:'Connect vendor relationships, agreement evidence and findings in one review.',detail:'Completing a checklist is a record of review, never a certification of compliance.'}
];
export const questions=[
 ['What can I do in the demonstration?','Review synthetic payer terms, compare payment differences, prepare denial follow-up, complete enrollment evidence and review vendor findings. You can save changes in this browser and export a backup.'],
 ['Can I upload real patient or practice data?','No. The demonstration accepts only its original synthetic dataset and validated backups. Do not enter patient information, real claims or customer documents.'],
 ['Does Aegis decide whether an agreement is compliant?','No. Evidence and findings help organize human review. They are not legal advice, a compliance certification or a substitute for professional judgment.'],
 ['Is a flagged payment difference recovered revenue?','No. A modeled variance is an unvalidated difference between synthetic terms and allowed amounts. Confirmed outcomes are recorded separately and can be corrected without erasing their history.'],
 ['Are accounts and subscriptions available?','Not yet. This release is a public website and local demonstration. Prices are proposed; there is no checkout, account registration or connection to a payer.'],
 ['Where is the demonstration saved?','In browser storage on this device when available. Export a JSON backup before clearing browser data. Opening another browser does not sync your changes.'],
 ['What happens to my earlier demo records?','The workspace retains the existing Aegis storage key and validates version 2 backups. Version 1 Revenue Lab backups can be restored and migrated without dropping their reviewed outcomes.'],
 ['What is planned for Aegis Pro?','The proposed direction includes multi-location organization and assisted review. These capabilities are not implemented in this release; final scope and terms will be published before paid access opens.']
];
export const plans=[{name:'Aegis',price:100,initial:225,description:'The core practice review workflow.',status:'Proposed base plan'},{name:'Aegis Pro',price:175,initial:300,description:'A wider view across locations.',status:'Planned expansion'}];
export const comparison=[['Contracts and fee schedules','Demonstrated','Planned inclusion',true],['Revenue and enrollment review','Demonstrated','Planned inclusion',true],['Vendor evidence and findings','Demonstrated','Planned inclusion',true],['Multi-location organization','Not included','Planned',false],['Assisted review','Not included','Planned',false],['Shared accounts and integrations','Not live','Not live',true]];
