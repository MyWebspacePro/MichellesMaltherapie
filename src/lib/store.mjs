import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {randomBytes,createCipheriv,createDecipheriv,scryptSync,timingSafeEqual} from 'node:crypto'
import {prices} from './content.mjs'

export const dir=process.env.DATA_DIR || './data'
export const origin=process.env.ORIGIN || 'http://127.0.0.1:4351'
export const indexed=process.env.INDEX_SITE==='true'
const repo=dir+'/website'
export const hex=()=>randomBytes(32).toString('hex')
export function write(file,value){
 fs.writeFileSync(file+'.tmp',value,{mode:0o600})
 fs.renameSync(file+'.tmp',file)
}
function git(...args){
 return execFileSync('git',['-c','user.name=Atelier','-c','user.email=atelier@localhost',...args],{cwd:repo,encoding:'utf8'}).trim()
}
function commit(values,label){
 write(repo+'/seite.json',JSON.stringify(values,null,2)+'\n')
 git('add','seite.json')
 for(const [key,id] of Object.entries(values))if(key.startsWith('photo.'))git('add','bilder/'+id+'.webp')
 git('commit','--allow-empty','-qm',label)
 cached=undefined
}
export function init(){
 fs.mkdirSync(repo+'/bilder',{recursive:true,mode:0o700})
 if(!fs.existsSync(repo+'/.git'))git('init','-q','-b','main')
 if(!fs.existsSync(repo+'/seite.json'))commit({},'Ursprüngliche Website')
 if(!fs.existsSync(dir+'/key'))write(dir+'/key',randomBytes(32))
}
let cached
export function read(){
 init()
 if(cached)return structuredClone(cached)
 const revision=git('rev-parse','HEAD')
 cached={revision,fields:JSON.parse(git('show',revision+':seite.json'))}
 return structuredClone(cached)
}
export function history(){
 return git('log','-40','--format=%H|%cI|%s').split('\n').map(line=>line.split('|'))
}
export function save(base,changes,restore){
 const {fields,revision}=read()
 if(base!==revision)throw Error('stale')
 if(restore){
  if(!history().some(([id])=>id===restore))throw Error()
  commit(JSON.parse(git('show',restore+':seite.json')),'Frühere Fassung wiederhergestellt')
 }else{
  if(!changes||Object.keys(changes).length>300)throw Error()
  for(const [key,value] of Object.entries(changes)){
   if(!/^[a-z][a-zA-Z0-9_.-]{0,80}$/.test(key)||typeof value!=='string'||!value.trim()||value.length>5000)throw Error()
   if(key.startsWith('photo.')&&(!/^[a-f0-9]{64}$/.test(value)||!fs.existsSync(repo+'/bilder/'+value+'.webp')))throw Error()
   if(key.startsWith('focus.')&&!/^([0-9]{1,2}|100) ([0-9]{1,2}|100)$/.test(value))throw Error()
   if(key.startsWith('look.')){
    const limits=[[100,250],[50,150],[50,150],[0,200]]
    const values=value.split(' ')
    if(values.length!==limits.length||values.some((item,i)=>{
     const [minimum,maximum]=limits[i]
     return !/^\d{1,3}$/.test(item)||Number(item)<minimum||Number(item)>maximum
    }))throw Error()
   }
   if(Object.hasOwn(prices,key)&&(!/^\d{1,4}([.,]\d{1,2})?$/.test(value)||Number(value.replace(',','.'))<=0))throw Error()
   if(key==='email'&&!/^[^\s@?]+@[^\s@?]+\.[a-z]{2,}$/i.test(value))throw Error()
   if(key==='phone'&&!/^[+\d ()-]{8,28}$/.test(value))throw Error()
   fields[key]=value
  }
  commit(fields,'Website bearbeitet')
 }
}
export const photoFile=id=>repo+'/bilder/'+id+'.webp'
export function setPassword(password){
 if(password.length<14||password.length>160)throw Error('14–160 Zeichen erforderlich')
 const salt=hex()
 write(dir+'/auth',salt+':'+scryptSync(password,salt,64).toString('hex'))
}
export function verify(password){
 if(!fs.existsSync(dir+'/auth')||typeof password!=='string'||password.length>160)return false
 const [salt,hash]=fs.readFileSync(dir+'/auth','utf8').split(':')
 return timingSafeEqual(scryptSync(password,salt,64),Buffer.from(hash,'hex'))
}
export function inbox(action,body){
 const file=dir+'/anfragen'
 const key=fs.readFileSync(dir+'/key')
 let list=[]
 if(fs.existsSync(file)){
  const buf=fs.readFileSync(file)
  const cipher=createDecipheriv('aes-256-gcm',key,buf.subarray(0,12))
  cipher.setAuthTag(buf.subarray(12,28))
  list=JSON.parse(Buffer.concat([cipher.update(buf.subarray(28)),cipher.final()]).toString())
 }
 list=list.filter(row=>Date.now()-row.time<30*86400000)
 if(action==='request'){
  if(typeof body.name!=='string'||!body.name.trim()||body.name.length>90||!/^[-0-9 +()]{7,30}$/.test(body.tel)||!body.consent||body.website||list.length>=250)throw Error()
  list.unshift({id:hex(),name:body.name,tel:body.tel,time:Date.now()})
 }
 if(action==='done')list=list.filter(row=>row.id!==body.id)
 const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv)
 const data=Buffer.concat([cipher.update(JSON.stringify(list)),cipher.final()])
 write(file,Buffer.concat([iv,cipher.getAuthTag(),data]))
 return list
}
