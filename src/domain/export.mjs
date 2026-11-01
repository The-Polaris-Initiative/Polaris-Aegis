import {validateBackup,variance,netRecovery} from './assurance.mjs';

export const MAX_BACKUP_BYTES=1000000;

export function parseBackup(text){
 if(typeof text!=='string'||new TextEncoder().encode(text).byteLength>MAX_BACKUP_BYTES)throw new Error('Choose a demo JSON backup smaller than 1 MB.');
 let data;try{data=JSON.parse(text);}catch{throw new Error('The file is not valid JSON. Choose an exported Aegis or Revenue Lab backup.');}
 return validateBackup(data);
}

export function backupJson(state){return JSON.stringify(validateBackup(state),null,2);}

export function csvCell(value){
 const text=String(value??'');
 const safe=/^[\s]*[=+@-]/.test(text)||/^[\t\r\n]/.test(text)?"'"+text:text;
 return '"'+safe.replace(/"/g,'""')+'"';
}

export function caseCsv(state){
 const clean=validateBackup(state);
 const header=['Case','Type','Procedure','Status','Owner','Due','Open variance cents','Net recovery cents'];
 const rows=clean.cases.map(c=>[c.id,c.kind,c.code,c.status,c.owner,c.due,['Resolved','Dismissed'].includes(c.status)?0:variance(clean,c),netRecovery(c)]);
 return [header,...rows].map(row=>row.map(csvCell).join(',')).join('\r\n');
}
