import React from 'react';
import {createRoot,hydrateRoot} from 'react-dom/client';
import {App} from './site';
import './styles.css';
const root=document.getElementById('aegis-root');
if(root){
 const path=location.pathname.replace(/^\/products\/aegis\/?/,'').replace(/\/$/,'');
 const page=root.dataset.page||(location.pathname.startsWith('/aegis')?'workspace':path||'home');
 const app=<App page={page}/>;
 if(root.hasChildNodes())hydrateRoot(root,app);else createRoot(root).render(app);
}
