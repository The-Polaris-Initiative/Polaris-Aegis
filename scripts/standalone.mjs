import {cp,mkdir,copyFile,writeFile} from 'node:fs/promises';
import {entrancePage} from '../hosting/view.mjs';
await mkdir('.deploy/products/aegis',{recursive:true});await cp('dist','.deploy/products/aegis',{recursive:true});await mkdir('.deploy/aegis',{recursive:true});await copyFile('dist/workspace/index.html','.deploy/aegis/index.html');
for(const name of ['terms','privacy','site-assets','assets'])await cp('hosting/'+name,'.deploy/'+name,{recursive:true});
await mkdir('.deploy/entry',{recursive:true});await writeFile('.deploy/entry/index.html',entrancePage());for(const [src,dst] of [['entry.js','entry.js'],['entry.css','entry.css'],['scene.js','entry-scene.js']])await copyFile('hosting/'+src,'.deploy/'+dst);
