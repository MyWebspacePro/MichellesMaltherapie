import fs from 'node:fs'
import {photoFile} from '../../lib/store.mjs'
export function GET({params:{id}}){
 if(!/^[a-f0-9]{64}$/.test(id)||!fs.existsSync(photoFile(id)))return new Response(null,{status:404})
 return new Response(fs.readFileSync(photoFile(id)),{headers:{'Content-Type':'image/webp'}})
}
