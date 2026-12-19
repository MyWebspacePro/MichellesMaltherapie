import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
process.env.DATA_DIR=fs.mkdtempSync(path.join(os.tmpdir(),'atelier-test-'))
const s=await import('../src/lib/store.mjs')
test('Bearbeiten, Konflikte, Wiederherstellung',()=>{
 let {revision}=s.read()
 s.save(revision,{single:'85','home.a':'Hallo'})
 assert.equal(s.read().fields.single,'85')
 assert.throws(()=>s.save(revision,{single:'2'}))
 assert.throws(()=>s.save(s.read().revision,{single:'-10'}))
 assert.throws(()=>s.save(s.read().revision,{'photo.home.x':'../outside'}))
 s.save(s.read().revision,{'look.home.hero':'125 95 110 0','focus.home.hero':'10 90'})
 assert.equal(s.read().fields['look.home.hero'],'125 95 110 0')
 for(const value of ['99 100 100 100','251 100 100 100','100 151 100 100','100 100 49 100','100 100 100 201','100 100','100 100 100 10%']){
  assert.throws(()=>s.save(s.read().revision,{'look.home.hero':value}))
 }
 s.save(s.read().revision,null,revision)
 assert.deepEqual(s.read().fields,{})
})
test('Passwort und getrennte Rückrufliste',()=>{
 s.setPassword('Beispiel für Testzwecke')
 assert.ok(s.verify('Beispiel für Testzwecke'))
 assert.ok(!s.verify('falsch'))
 const [entry]=s.inbox('request',{tel:'000000000',name:'Testperson',consent:true})
 assert.ok(!fs.readFileSync(s.dir+'/anfragen').includes('Testperson'))
 assert.equal(s.inbox('done',{id:entry.id}).length,0)
})
