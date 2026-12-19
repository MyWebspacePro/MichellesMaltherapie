import {indexed} from './lib/store.mjs'
export async function onRequest(ctx,next){
 const r=await next()
 if(!indexed||ctx.url.pathname.startsWith('/praxis')||ctx.url.pathname.startsWith('/api/'))r.headers.set('X-Robots-Tag','noindex, nofollow')
 r.headers.set('X-Content-Type-Options','nosniff')
 r.headers.set('Referrer-Policy','strict-origin-when-cross-origin')
 r.headers.set('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'self'")
 r.headers.set('Cache-Control','no-store')
 return r
}
