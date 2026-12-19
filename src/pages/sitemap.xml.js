import {pages,url} from '../lib/content.mjs'
import {indexed,origin} from '../lib/store.mjs'
export function GET(){return new Response('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+(indexed?Object.keys(pages).map(k=>'<url><loc>'+origin+url(k)+'</loc></url>').join(''):'')+'</urlset>',{headers:{'Content-Type':'application/xml'}})}
