import {createDemo,validateBackup,STORAGE_KEY} from './assurance.mjs';
export const LEGACY_KEY='polaris.revenue-lab.v1';
export function loadWorkspace(storage){
 let raw=null,legacy=null;
 try{raw=storage.getItem(STORAGE_KEY);if(raw===null)legacy=storage.getItem(LEGACY_KEY);}
 catch{return {state:createDemo(),raw,blocked:false,notice:'Storage is unavailable. Your changes work for this session; export before closing.'};}
 try{return {state:raw!==null?validateBackup(JSON.parse(raw)):legacy!==null?validateBackup(JSON.parse(legacy)):createDemo(),raw,blocked:false,notice:legacy!==null?'Your earlier Revenue Lab records were migrated in memory. The original backup is preserved. Your next edit saves the Aegis version.':''};}
 catch{return {state:createDemo(),raw,blocked:true,notice:'The saved workspace could not be read and has not been overwritten. Restore a valid backup or explicitly reset.'};}
}
export function saveWorkspace(storage,next,{raw,blocked,replace=false}){
 if(blocked&&!replace)throw Error('The unreadable saved workspace is protected. Restore a backup or explicitly reset before editing.');
 const clean=validateBackup(next);let current=raw;
 try{current=storage.getItem(STORAGE_KEY);}catch{return {state:clean,raw,notice:'Storage is unavailable. Export before closing; changes are held in this session.'};}
 if(!replace&&current!==raw)throw Error('Another tab changed this workspace. Reload before editing to protect its work.');
 const value=JSON.stringify(clean);try{storage.setItem(STORAGE_KEY,value);return {state:clean,raw:value,notice:''};}catch{return {state:clean,raw,notice:'Storage is full or unavailable. Export before closing; changes are held in this session.'};}
}
