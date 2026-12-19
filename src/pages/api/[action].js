import sharp from 'sharp'
import {hex,verify,setPassword,origin,init,save,history,inbox,write,photoFile} from '../../lib/store.mjs'
const sessions=new Map(), attempts=new Map()
const fail=(message,status=400)=>Response.json({message},{status})
function limited(key,count){
 const now=Date.now()
 for(const [k,v] of attempts)if(v.until<now)attempts.delete(k)
 const slot=attempts.get(key)||{until:now+600000,n:0}
 attempts.set(key,slot)
 return ++slot.n>count
}
export async function POST({request,params,cookies,clientAddress}){
 const a=params.action,h=request.headers
 if(h.get('origin')!==origin||h.get('x-atelier')!=='1')return fail('Bitte lade die Seite neu.',403)
 const ip=h.get('x-real-ip')||clientAddress
 const token=cookies.get('atelier')?.value
 for(const [k,v] of sessions)if(v<Date.now())sessions.delete(k)
 const logged=sessions.has(token)
 const ok=(value={})=>Response.json(value)
 try{
  if(a==='status')return ok({logged})
  if(!['login','request'].includes(a)&&!logged)return fail('Bitte melde dich erneut an.',401)
  if(a==='upload'){
   const buffer=Buffer.from(await request.arrayBuffer())
   const img=sharp(buffer,{limitInputPixels:54000000,failOn:'error'})
   const meta=await img.metadata()
   if(!['jpeg','png','webp','avif','heif'].includes(meta.format))throw Error()
   const file=await img.rotate().resize({width:2100,height:2100,fit:'inside',withoutEnlargement:true}).webp({quality:86}).toBuffer()
   const id=hex()
   write(photoFile(id),file)
   return ok({id})
  }
  if(!h.get('content-type')?.startsWith('application/json')||Number(h.get('content-length'))>524288)throw Error()
  const data=await request.json()
  if(a==='login'){
   if(limited('login'+ip,10)||limited('all',80))return fail('Bitte warte zehn Minuten und versuche es erneut.',429)
   if(!verify(data.password))return fail('Das Passwort stimmt nicht.',401)
   const id=hex()
   sessions.set(id,Date.now()+8*3600000)
   cookies.set('atelier',id,{path:'/',sameSite:'strict',secure:origin.startsWith('https:'),httpOnly:true,maxAge:28800})
   return ok()
  }
  if(a==='request'){
   if(limited('request'+ip,4)||limited('total',60))return fail('Bitte versuche es später nochmals oder ruf mich direkt an.',429)
   init()
   inbox(a,data)
   return ok()
  }
  if(a==='password'){
   if(!verify(data.current))return fail('Das bisherige Passwort stimmt nicht.')
   setPassword(data.password)
   sessions.clear()
  }else if(a==='logout'){
   sessions.delete(token)
   cookies.delete('atelier',{path:'/'})
  }else if(a==='save')save(data.base,data.changes,data.restore)
  else if(a==='history')return ok(history())
  else if(a==='inbox'||a==='done')return ok(inbox(a,data))
  else throw Error()
  return ok()
 }catch(err){
  if(err.message==='stale')return fail('Die Seite wurde inzwischen verändert. Kopiere deine Änderungen und lade die Seite neu.',409)
  return fail(a==='upload'?'Bitte wähle ein JPG, PNG oder WebP bis 15 MB.':'Bitte prüfe deine Eingaben. Nichts wurde gespeichert.')
 }
}
