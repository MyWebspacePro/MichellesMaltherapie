const $=q=>document.querySelector(q)
const all=q=>Array.from(document.querySelectorAll(q))
const body=document.body,box=$('#box'),panel=$('#panel'),page=body.dataset.page
let editing=false,dirty=false,undo=[],changes={},noticeTimer
const originals=new Map()
const images=all('[data-photo]')
const fields=all('[data-key]')
for(const el of fields) originals.set(el,el.textContent)
function notice(text){
 let node=$('#notice')
 if(!node){node=document.createElement('div');node.id='notice';node.role='status';body.append(node)}
 node.textContent=text
 clearTimeout(noticeTimer)
 noticeTimer=setTimeout(()=>node.remove(),4500)
}
async function api(action,data={}){
 const upload=action==='upload'
 const response=await fetch('/api/'+action,{method:'POST',headers:{'X-Atelier':'1','Content-Type':upload?'application/octet-stream':'application/json'},body:upload?data:JSON.stringify(data)})
 const out=await response.json().catch(()=>({message:'Verbindung unterbrochen. Bitte versuche es nochmals.'}))
 if(!response.ok)throw Error(out.message)
 return out
}
function modal(html,light=false){
 box.classList.toggle('lightbox',light)
 panel.innerHTML=html
 if(!box.open)box.showModal()
}
$('#close').onclick=()=>box.close()
box.addEventListener('click',e=>{if(e.target===box)box.close()})
box.addEventListener('close',()=>{panel.replaceChildren()})
const therapyNav=$('.therapy-nav')
const methodButton=$('#methods-toggle')
const methodLinks=$('#methods-nav')
const desktop=matchMedia('(min-width:901px)')
let closeTimer
function showMethods(open){
 clearTimeout(closeTimer)
 methodLinks.hidden=desktop.matches&&!open
 methodButton.setAttribute('aria-expanded',String(open))
}
// After a navigation the pointer can already be over the link before this deferred script runs.
function syncInitialHover(){
 if(desktop.matches&&matchMedia('(hover: hover)').matches&&therapyNav.matches(':hover'))showMethods(true)
}
showMethods(false)
syncInitialHover()
window.addEventListener('pageshow',syncInitialHover)
therapyNav.addEventListener('pointerenter',event=>{
 if(desktop.matches&&event.pointerType==='mouse')showMethods(true)
})
therapyNav.addEventListener('pointerleave',()=>{
 if(desktop.matches&&!methodLinks.contains(document.activeElement))
  closeTimer=setTimeout(()=>showMethods(false),180)
})
methodButton.onclick=()=>showMethods(methodLinks.hidden)
therapyNav.addEventListener('focusout',event=>{
 if(!therapyNav.contains(event.relatedTarget))showMethods(false)
})
therapyNav.addEventListener('keydown',event=>{
 if(desktop.matches&&event.key==='ArrowDown'&&!methodLinks.contains(event.target)){
  event.preventDefault()
  showMethods(true)
  methodLinks.querySelector('a').focus()
 }
})
document.addEventListener('pointerdown',event=>{
 if(!therapyNav.contains(event.target))showMethods(false)
})
function showNav(open){
 showMethods(false)
 $('#nav').classList.toggle('open',open)
 $('#menu').setAttribute('aria-expanded',String(open))
}
$('#menu').onclick=()=>showNav(!$('#nav').classList.contains('open'))
desktop.addEventListener('change',()=>showNav(false))
document.addEventListener('keydown',event=>{
 if(event.key!=='Escape')return
 if(desktop.matches&&!methodLinks.hidden){
  if(therapyNav.contains(document.activeElement))methodButton.focus()
  showMethods(false)
 }else if($('#nav').classList.contains('open')){
  showNav(false)
  $('#menu').focus()
 }
})
const gallery=all('.gallery img')
function lightbox(index){
 modal('<img alt=""><button style="position:absolute;left:8px;top:48%" aria-label="Vorheriges Bild">‹</button><button style="position:absolute;right:8px;top:48%" aria-label="Nächstes Bild">›</button>',true)
 const img=gallery[index]
 $('#panel img').src=img.src
 $('#panel img').alt=img.alt
 $('#panel img').style.filter=getComputedStyle(img).filter
 const move=delta=>lightbox((index+delta+gallery.length)%gallery.length)
 all('#panel button').forEach((b,i)=>b.onclick=()=>move(i?1:-1))
 box.onkeydown=e=>{if(box.classList.contains('lightbox')&&['ArrowLeft','ArrowRight'].includes(e.key))move(e.key==='ArrowLeft'?-1:1)}
}
gallery.forEach((img,i)=>img.closest('button').onclick=()=>{if(!editing)lightbox(i)})
if($('#callback'))$('#callback').onsubmit=async e=>{
 e.preventDefault()
 if(editing)return
 const form=e.currentTarget,output=form.querySelector('output'),button=form.querySelector('button')
 button.disabled=true
 try{
  await api('request',Object.fromEntries(new FormData(form)))
  form.reset()
  output.textContent='Vielen Dank! Deine Bitte ist angekommen. Ich rufe dich zurück.'
 }catch(error){output.textContent=error.message}
 finally{button.disabled=false}
}
function form(title,html,submit,handle){
 modal('<h2>'+title+'</h2><form>'+html+'<button class="btn">'+submit+'</button><output role="alert"></output></form>')
 const el=$('#panel form')
 el.onsubmit=async e=>{
  e.preventDefault()
  el.querySelector('button').disabled=true
  try{await handle(Object.fromEntries(new FormData(el)))}
  catch(err){el.querySelector('output').textContent=err.message}
  finally{el.querySelector('button').disabled=false}
 }
}
const openPractice=location.search==='?praxis'
function login(){
 if($('#bar')){toggle(true);box.close();return}
 form(openPractice?'Meine Praxis':'Website & Praxis','<label>Passwort<input required type="password" name="password" autocomplete="current-password" autofocus></label>','Anmelden',async data=>{
  await api('login',data)
  if(openPractice){location.replace('/praxis/');return}
  box.close()
  start()
  notice('Klicke auf einen Text oder ein Foto, um ihn zu ändern.')
 })
}
$('#login').onclick=login
function update(){
 dirty=Object.keys(changes).length>0||fields.some(el=>el.textContent!==originals.get(el))
 $('#save').disabled=!dirty
 $('#undo').disabled=!undo.length
 const price=$('[data-key="single"]')
 if(price){
  const n=Number(price.textContent.replace(',','.'))
  $('#short').textContent=isFinite(n)?(n*1.5).toFixed(2):'–'
  $('#long').textContent=isFinite(n)?(n*2).toFixed(2):'–'
 }
}
function toggle(enabled){
 editing=enabled
 body.classList.toggle('edit',enabled)
 $('#preview').textContent=enabled?'Vorschau':'Bearbeiten'
 fields.forEach(el=>{el.contentEditable=enabled?'plaintext-only':'false'})
 images.forEach(el=>{
  if(enabled){el.tabIndex=0;el.title='Foto bearbeiten'}
  else{el.removeAttribute('tabindex');el.removeAttribute('title')}
 })
 all('details').forEach(el=>el.open=enabled)
}
const photoControls=[
 ['zoom','Zoom',100,250,100],
 ['x','Ausschnitt horizontal',0,100,50],
 ['y','Ausschnitt vertikal',0,100,50],
 ['brightness','Helligkeit',50,150,100],
 ['contrast','Kontrast',50,150,100],
 ['saturation','Sättigung',0,200,100]
]
function applyPhotoSettings(frame,{zoom,x,y,brightness,contrast,saturation}){
 frame.style.setProperty('--photo-x',x+'%')
 frame.style.setProperty('--photo-y',y+'%')
 frame.style.setProperty('--photo-zoom',zoom/100)
 frame.style.setProperty('--photo-brightness',brightness+'%')
 frame.style.setProperty('--photo-contrast',contrast+'%')
 frame.style.setProperty('--photo-saturation',saturation+'%')
}
function editImage(img){
 const id=img.dataset.photo
 const frame=img.closest('.photo-frame')
 const photoRatio=frame.clientWidth/Math.max(1,frame.clientHeight)
 const sliders=photoControls.map(([name,label,min,max])=>
  '<label class="range"><span>'+label+'</span><span data-value="'+name+'" aria-hidden="true"></span><input type="range" name="'+name+'" min="'+min+'" max="'+max+'"></label>'
 ).join('')
 const controls='<div class="photo-tools"><div class="photo-preview"><span class="photo-frame"><img alt=""></span></div><div>'
  +'<label>Foto ersetzen<input name="file" type="file" accept="image/jpeg,image/webp,image/png,image/avif"></label>'
  +'<label>Bildbeschreibung<input name="alt" maxlength="220" required></label>'
  +sliders+'<button type="button" id="reset-photo">Regler zurücksetzen</button></div></div>'
 form('Foto bearbeiten',controls,'Übernehmen',async data=>{
  const before={src:img.src,alt:img.alt,style:frame.style.cssText}
  const snapshot={...changes}
  if(data.file.size){
   if(data.file.size>15*1024*1024)throw Error('Bitte wähle ein Foto bis 15 MB.')
   const result=await api('upload',data.file)
   changes['photo.'+id]=result.id
   img.src='/medien/'+result.id
  }
  changes['alt.'+id]=img.alt=data.alt
  changes['focus.'+id]=data.x+' '+data.y
  changes['look.'+id]=[data.zoom,data.brightness,data.contrast,data.saturation].join(' ')
  applyPhotoSettings(frame,data)
  undo.push(()=>{
   img.src=before.src
   img.alt=before.alt
   frame.style.cssText=before.style
   changes=snapshot
  })
  box.close();update();notice('Foto übernommen. Jetzt noch speichern.')
 })
 const previewFrame=$('#panel .photo-frame')
 const preview=$('#panel img')
 const inputs=$('#panel form').elements
 previewFrame.style.setProperty('--ratio',photoRatio)
 previewFrame.classList.toggle('photo-preview-cut',!!img.closest('.cut'))
 preview.src=img.src
 inputs.alt.value=img.alt
 for(const [name] of photoControls){
  const saved=parseFloat(frame.style.getPropertyValue('--photo-'+name))
  inputs[name].value=name==='zoom'?Math.round(saved*100):saved
 }
 function updatePreview(){
  const settings=Object.fromEntries(photoControls.map(([name])=>[name,inputs[name].value]))
  for(const [name,value] of Object.entries(settings)){
   const range=inputs[name]
   $('[data-value="'+name+'"]').textContent=value+' %'
   range.setAttribute('aria-valuetext',value+' Prozent')
  }
  applyPhotoSettings(previewFrame,settings)
 }
 for(const [name] of photoControls){
  inputs[name].oninput=()=>{
   if((name==='x'||name==='y')&&inputs.zoom.value==='100'&&preview.naturalHeight){
    const imageRatio=preview.naturalWidth/preview.naturalHeight
    const canPan=name==='x'?imageRatio>photoRatio*1.025:imageRatio*1.025<photoRatio
    if(!canPan)inputs.zoom.value='125'
   }
   updatePreview()
  }
 }
 let fileUrl
 function releaseFile(){if(fileUrl)URL.revokeObjectURL(fileUrl)}
 box.addEventListener('close',releaseFile,{once:true})
 inputs.file.onchange=()=>{
  releaseFile()
  const file=inputs.file.files[0]
  fileUrl=file?URL.createObjectURL(file):undefined
  preview.src=fileUrl||img.src
 }
 $('#reset-photo').onclick=()=>{
  for(const [name,,,,initial] of photoControls)inputs[name].value=initial
  updatePreview()
 }
 updatePreview()
}
function seo(){
 const a=page+'.title',b=page+'.description'
 form('Google-Vorschau','<label>Seitentitel<input required name="title" maxlength="100"></label><label>Beschreibung<textarea required rows="5" name="description" maxlength="320"></textarea></label>','Übernehmen',data=>{
  const snapshot={...changes}
  undo.push(()=>changes=snapshot)
  changes[a]=data.title;changes[b]=data.description
  box.close();update()
 })
 $('#panel input').value=changes[a]||document.title
 $('#panel textarea').value=changes[b]||$('meta[name="description"]').content
}
async function inbox(){
 const list=await api('inbox')
 $('#inbox').textContent='Rückrufe ('+list.length+')'
 modal('<h2>Offene Rückrufe</h2>')
 if(!list.length)panel.append('Keine offenen Anfragen.')
 for(const item of list){
  const row=document.createElement('article')
  row.append(item.name+' · '+new Date(item.time).toLocaleString('de-CH'),document.createElement('br'))
  const tel=document.createElement('a')
  tel.href='tel:'+item.tel;tel.textContent=item.tel
  const done=document.createElement('button')
  done.textContent='Erledigt & löschen'
  done.onclick=run(async()=>{if(confirm('Rückruf unwiderruflich löschen?')){await api('done',{id:item.id});await inbox()}})
  row.append(tel,done);panel.append(row)
 }
}
function run(fn){return async()=>{try{await fn()}catch(error){if(box.open)box.close();notice(error.message)}}}
function clearPractice(){
 for(const key of Object.keys(sessionStorage))if(key.startsWith('praxis-demo-'))sessionStorage.removeItem(key)
}
function reload(message){
 dirty=false;sessionStorage.setItem('notice',message);location.reload()
}
async function historyList(){
 const rows=await api('history')
 modal('<h2>Versionen der Website</h2>Die Wiederherstellung betrifft alle Seiten. Die aktuelle Version bleibt im Verlauf erhalten.')
 rows.forEach(([id,time,label],i)=>{
  const row=document.createElement('article')
  row.append(new Date(time).toLocaleString('de-CH')+' · '+label)
  if(i===0)row.append(' (aktuell)')
  else{
   const b=document.createElement('button');b.textContent='Wiederherstellen'
   b.onclick=run(async()=>{if(confirm('Gesamte Website wiederherstellen und ungespeicherte Änderungen verwerfen?')){
    await api('save',{restore:id,base:body.dataset.rev});reload('Version wiederhergestellt')
   }})
   row.append(b)
  }
  panel.append(row)
 })
}
function more(){
 modal('<h2>Website verwalten</h2><button id="seo">Google-Titel & Beschreibung</button><button id="history">Frühere Versionen</button><button id="pass">Passwort ändern</button><button id="discard">Änderungen verwerfen</button><button id="logout">Abmelden</button>')
 $('#seo').onclick=seo
 $('#history').onclick=run(historyList)
 $('#discard').onclick=()=>{if(!dirty||confirm('Ungespeicherte Änderungen verwerfen?'))reload('Änderungen verworfen')}
 $('#pass').onclick=()=>{
  if(dirty){box.close();notice('Bitte speichere zuerst.');return}
  form('Passwort ändern','<label>Aktuelles Passwort<input type="password" name="current" autocomplete="current-password" required></label><label>Neues Passwort (mindestens 14 Zeichen)<input name="password" type="password" autocomplete="new-password" minlength="14" maxlength="160" required></label><label>Passwort wiederholen<input type="password" name="check" required autocomplete="new-password"></label>','Passwort ändern',async data=>{
   if(data.password!==data.check)throw Error('Die Passwörter stimmen nicht überein.')
   await api('password',data);clearPractice();reload('Bitte melde dich mit dem neuen Passwort an.')
  })
 }
 $('#logout').onclick=run(async()=>{if(!dirty||confirm('Ohne Speichern abmelden?')){await api('logout');clearPractice();reload('Abgemeldet')}})
}
function start(){
 if($('#bar'))return
 const bar=document.createElement('div')
 bar.id='bar'
 bar.innerHTML='<button class="save" id="save">Speichern</button><button id="undo">Rückgängig</button><button id="preview">Vorschau</button><button id="practice">Meine Praxis</button><button id="inbox">Rückrufe</button><button id="more">Mehr</button>'
 body.append(bar)
 $('#practice').onclick=()=>{
  if(dirty){notice('Bitte speichere zuerst deine Änderungen.');return}
  location.assign('/praxis/')
 }
 $('#preview').onclick=()=>toggle(!editing)
 $('#undo').onclick=()=>{undo.pop()?.();update()}
 $('#inbox').onclick=run(inbox)
 $('#more').onclick=more
 api('inbox').then(list=>$('#inbox').textContent='Rückrufe ('+list.length+')').catch(()=>{})
 $('#save').onclick=run(async()=>{
  const patch={...changes}
  for(const el of fields){
   if(el.textContent===originals.get(el))continue
   const k=el.dataset.key
   const value=el.innerText.trim()
   if(!value||(['single','group'].includes(k)&&!/^\d{1,4}([.,]\d{1,2})?$/.test(value))){
    el.focus();throw Error('Bitte fülle dieses Feld korrekt aus.')
   }
   patch[k]=value
  }
  $('#save').disabled=true
  try{
   await api('save',{base:body.dataset.rev,changes:patch})
   reload('Gespeichert und veröffentlicht')
  }catch(e){
   $('#save').disabled=false
   if(e.message.includes('erneut an'))form('Erneut anmelden','<label>Passwort<input type="password" name="password" required></label>','Anmelden',async data=>{await api('login',data);box.close();$('#save').click()})
   else throw e
  }
 })
 body.addEventListener('click',e=>{
  if(!editing)return
  const img=e.target.closest('[data-photo]')
  const field=e.target.closest('[data-key]')
  if(img||field){
   e.preventDefault();e.stopPropagation()
   if(img)editImage(img)
   else if(document.activeElement!==field)field.focus()
  }
 },true)
 images.forEach(img=>img.onkeydown=e=>{if(editing&&e.key==='Enter')editImage(img)})
 fields.forEach(el=>{
  el.addEventListener('focus',()=>{el.beforeEdit=el.innerText})
  el.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();el.blur()}})
  el.addEventListener('input',update)
  el.addEventListener('blur',()=>{
   const before=el.beforeEdit
   if(before!==undefined&&before!==el.innerText){
    undo.push(()=>{el.textContent=before})
    update()
   }
  })
 })
 window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}})
 toggle(true);update()
}
if(sessionStorage.getItem('notice')){notice(sessionStorage.getItem('notice'));sessionStorage.removeItem('notice')}
api('status').then(data=>{
 if(data.logged){
  if(openPractice){location.replace('/praxis/');return}
  start()
  if(location.search==='?rueckrufe')run(inbox)()
 }else if(openPractice)login()
}).catch(()=>{})
