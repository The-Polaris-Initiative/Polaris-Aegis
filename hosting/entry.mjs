import {createHmac,timingSafeEqual} from 'node:crypto';
export const VERSION='2026-10-31.2';
export const COOKIE='__Host-polaris-entry';
export const AEGIS_COOKIE='__Host-aegis-entry';
export const AGE=60*60*24*30;
export function sign(secret,now=Date.now()){
 const payload=Buffer.from(JSON.stringify({v:VERSION,t:true,p:true,exp:Math.floor(now/1000)+AGE})).toString('base64url');
 return payload+'.'+createHmac('sha256',secret).update(payload).digest('base64url');
}
export function valid(token,secret,now=Date.now()){
 if(!secret||!token||token.length>1024)return false;
 try{const [data,mac,...extra]=token.split('.');if(extra.length||!data||!mac)return false;
 const expected=createHmac('sha256',secret).update(data).digest();const supplied=Buffer.from(mac,'base64url');
 if(expected.length!==supplied.length||!timingSafeEqual(expected,supplied))return false;
 const body=JSON.parse(Buffer.from(data,'base64url').toString());return body.v===VERSION&&body.t===true&&body.p===true&&Number.isFinite(body.exp)&&body.exp>now/1000;
 }catch{return false;}
}
export function destination(input){
 if(typeof input!=='string'||!input.startsWith('/')||input.startsWith('//')||/[\\\r\n]/.test(input))return '/';
 try{const url=new URL(input,'https://polaris.invalid');if(url.origin!=='https://polaris.invalid'||/^\/(entry|api\/entry)(\/|$)/.test(url.pathname))return '/';return url.pathname+url.search;}catch{return '/';}
}
export async function decision(request,secret){
 const url=new URL(request.url),path=url.pathname;
 const redirect=(to,cookie)=>new Response(null,{status:303,headers:{Location:to,'Cache-Control':'private, no-store',...(cookie?{'Set-Cookie':cookie}:{})}});
 if(path==='/api/entry/'||path==='/api/entry'){
  if(request.method!=='POST')return new Response('Method not allowed',{status:405,headers:{Allow:'POST','Cache-Control':'no-store'}});
  if(request.headers.get('origin')!==url.origin)return new Response('Invalid origin',{status:403});
  if(!secret)return new Response('Entry is temporarily unavailable. Please try again later.',{status:503,headers:{'Cache-Control':'no-store'}});
  if(Number(request.headers.get('content-length')||0)>4096)return new Response('Request too large',{status:413});
  const type=request.headers.get('content-type')||'';if(!type.startsWith('application/x-www-form-urlencoded'))return new Response('Unsupported form',{status:415});
  const body=await request.text();if(body.length>4096)return new Response('Request too large',{status:413});
  const form=new URLSearchParams(body),next=destination(form.get('next'));
  const entryCookie=/^\/(?:products\/)?aegis(?:\/|$)/.test(new URL(next,url.origin).pathname)?AEGIS_COOKIE:COOKIE;
  if(form.get('action')==='reset')return redirect('/entry/?next='+encodeURIComponent(next),`${entryCookie}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
  if(form.get('terms')!=='agree'||form.get('privacy')!=='agree'||form.get('version')!==VERSION)return redirect('/entry/?error=agreement&next='+encodeURIComponent(next));
  return redirect(next,`${entryCookie}=${sign(secret)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${AGE}`);
 }
 if(/^\/site-assets\/[A-Za-z0-9_-]+\.(js|css)$/.test(path))return null;
 // Exact public resources only. HTML aliases and all demo routes require acceptance.
 if(['/entry/','/entry','/entry/index.html','/privacy/','/privacy','/privacy/index.html','/terms/','/terms','/terms/index.html','/styles.css','/app.js','/entry.js','/entry.css','/entry-scene.js','/assets/fonts/manrope.ttf','/assets/fonts/newsreader.ttf','/assets/fonts/Manrope-OFL.txt','/assets/fonts/Newsreader-OFL.txt','/cosmos.js','/cosmos.css','/assets/polaris-compass.svg','/robots.txt','/sitemap.xml','/favicon.ico'].includes(path))return null;
 const requiredCookie=/^\/(?:products\/)?aegis(?:\/|$)/.test(path)?AEGIS_COOKIE:COOKIE;
 const cookies=(request.headers.get('cookie')||'').split(';').map(v=>v.trim());const token=cookies.find(v=>v.startsWith(requiredCookie+'='))?.slice(requiredCookie.length+1);
 if(valid(token,secret))return null;
 return redirect('/entry/?next='+encodeURIComponent(destination(path+url.search)));
}
