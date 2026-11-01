import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {render} from '../.render/server.js';
const manifest=JSON.parse(await readFile('dist/.vite/manifest.json','utf8'));
const entry=manifest['src/client.tsx'];
const routes={home:'',product:'product',demo:'demo',pricing:'pricing',help:'help',signup:'signup',about:'about',workspace:'workspace'};
const names={home:'Clarity behind care',product:'Product',demo:'Demonstration',pricing:'Proposed plans',help:'Help',signup:'Explore Aegis',about:'About',workspace:'Practice workspace'};
for(const [page,path] of Object.entries(routes)){
 const dir='dist/'+path;await mkdir(dir,{recursive:true});
 const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="description" content="Aegis brings contracts, revenue follow-up, enrollment and vendor evidence into a coherent practice review workflow. Explore the synthetic demonstration."><title>${names[page]} · Polaris Aegis</title><link rel="icon" href="/products/aegis/polaris-compass.svg"><link rel="preload" href="/products/aegis/fonts/manrope.ttf" as="font" type="font/ttf" crossorigin>${entry.css.map(css=>`<link rel="stylesheet" href="/products/aegis/${css}">`).join('')}<script type="module" src="/products/aegis/${entry.file}"></script></head><body><div id="aegis-root" data-page="${page}">${render(page)}</div></body></html>`;
 await writeFile(dir+'/index.html',html);
}
console.log('Prerendered seven Aegis public pages and the practice workspace.');
