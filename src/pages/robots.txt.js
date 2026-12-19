import {indexed,origin} from '../lib/store.mjs'
export function GET(){return new Response('User-agent: *\nDisallow: /api/\n'+(indexed?'Sitemap: '+origin+'/sitemap.xml\n':''))}
