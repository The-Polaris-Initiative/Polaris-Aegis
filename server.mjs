import { redesign } from './pages.mjs';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = import.meta.url.endsWith('/[eval1]') ? process.cwd() : path.dirname(fileURLToPath(import.meta.url));
const routes = { '/assets/polaris-compass.svg': 'assets/polaris-compass.svg', '/llms.txt': 'llms.txt', '/robots.txt': 'robots.txt', '/': 'index.html', '/index.html': 'index.html', '/styles.css': 'styles.css', '/app.js': 'app.js', '/refinement.css': 'refinement.css', '/design.css': 'design.css', '/assets/aegis-studio.webp': 'assets/aegis-studio.webp', '/assets/aegis-studio-small.webp': 'assets/aegis-studio-small.webp', '/assets/oversight-folios.webp': 'assets/oversight-folios.webp', '/assets/oversight-folios-small.webp': 'assets/oversight-folios-small.webp' };
const pages = { '/': ['home', '', ''], '/product': ['product','The product.','Vendor records, agreements and risk reviews, connected.'], '/demo': ['demo','Explore Aegis.','An interactive product preview with illustrative records.'], '/pricing': ['pricing','Pricing.','One onboarding fee and one monthly subscription. Preview only.'], '/help': ['help','Help & questions.','Clear answers about the current product and its limits.'], '/signup': ['signup','Your clinic.','Explore the account questionnaire. Registration is not yet open.'], '/about': ['about','Behind Aegis.','Built by Pavitr Kunadia.'] };
http.createServer((req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname.replace(/\/$/, '') || '/';
  if(pathname === "/index.html"){res.writeHead(302,{Location:"/"});res.end();return;}
  const page = pages[pathname];
  const file = page ? 'index.html' : routes[pathname];
  if (!file) { res.writeHead(404); res.end('Not found'); return; }
  fs.readFile(path.join(root, file), (err, data) => {
    if (err) { res.writeHead(500); res.end('Unable to load file'); return; }
    const type = file.endsWith('.svg') ? 'image/svg+xml' : file.endsWith('.txt') ? 'text/plain; charset=utf-8' : file.endsWith('.webp') ? 'image/webp' : file.endsWith('.css') ? 'text/css' : file.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8';
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'" });
    if(page){
      let html=data.toString().replace('<body>',`<body data-page="${page[0]}">`);
      html=html.replace(/href="#overview"/g,'href="/demo"').replace(/href="#interactive-preview"/g,'href="/demo#interactive-preview"').replace(/href="#workflow"/g,'href="/product#workflow"').replace(/href="#pricing"/g,'href="/pricing"').replace(/href="#questions"/g,'href="/help"').replace(/href="#signup"/g,'href="/signup"').replace(/href="#about"/g,'href="/about"').replace(/href="#"/g,'href="/"');
      html=html.replace(/<nav aria-label="Main navigation">[\s\S]*?<\/nav>/,`<nav aria-label="Main navigation">${[['/product','Product'],['/demo','Demo'],['/pricing','Pricing'],['/help','Help'],['/about','About']].map(([href,label])=>`<a href="${href}"${href===pathname?' aria-current="page"':''}>${label}</a>`).join('')}</nav>`);
      if(page[0]!=='home')html=html.replace('<main id="main">',`<main id="main"><div class="aegis-page-heading"><h1>${page[1]}</h1><p>${page[2]}</p></div>`).replace('<h1 id="hero-title">','<h2 id="hero-title">').replace('In focus.</h1>','In focus.</h2>');
      html=html.replace('</main>','<section class="aegis-destinations wrap"><a href="/product"><h2>The product</h2><p>See how records, agreements and assessments connect.</p><span>Explore Aegis ↗</span></a><a href="/demo"><h2>Try the preview</h2><p>Explore illustrative vendors and a review workflow.</p><span>Open interactive demo ↗</span></a><a href="/pricing"><h2>Clear pricing</h2><p>Understand the proposed onboarding and monthly fees.</p><span>View pricing ↗</span></a></section></main>');
      html=html.replace('<title>Polaris Aegis — Vendor risk, in view.</title>',`<title>${page[1] || 'Vendor oversight.'} · Polaris Aegis</title>`);
      html=redesign(html,page[0]);
      res.end(html);
    }else res.end(data);
  });
}).listen(4173, '127.0.0.1', () => console.log('Aegis preview: http://127.0.0.1:4173 (Ctrl+C to stop)'));
