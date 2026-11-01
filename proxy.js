import {next} from '@vercel/functions';
import {decision} from './hosting/entry.mjs';
export default async function proxy(request){const url=new URL(request.url);if(url.pathname==='/')return Response.redirect(new URL('/products/aegis/',url),307);return await decision(request,process.env.POLARIS_ENTRY_SECRET)||next();}
