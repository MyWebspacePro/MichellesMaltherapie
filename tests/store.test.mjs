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
