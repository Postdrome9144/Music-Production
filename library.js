// Audio stays on the device. Scores are separate so editing a chord never rewrites audio.
const DEMO='cr:demo1'
const ns='cr:'+new URL('./',location.href).pathname+':'
let activeFile=null,offlineText='正在準備離線使用…',stored=false,revision=0
function availability(message){
 offlineText=message
 if($('availability'))$('availability').textContent=message
}
if('serviceWorker' in navigator&&isSecureContext){
 navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(reg=>{
  const check=()=>{if(reg.waiting)availability('更新已備妥，關閉所有分頁再開啟即可套用')}
  reg.addEventListener('updatefound',()=>reg.installing?.addEventListener('statechange',check))
  navigator.serviceWorker.ready.then(()=>{availability('已可離線使用');check()})
  reg.installing?.addEventListener('statechange',e=>{if(e.target.state==='redundant'&&!reg.active)availability('離線安裝失敗，請連網後重新整理')})
 }).catch(()=>availability('離線安裝失敗，請檢查 HTTPS 及連線'))
}else availability('目前環境不支援離線安裝')
function lastSong(k){try{localStorage.setItem(ns+'last',k)}catch{}}
function fileID(){return 'audio:'+crypto.randomUUID()}
function bytes(n){return n<1048576?Math.ceil(n/1024)+' KB':(n/1048576).toFixed(1)+' MB'}
async function query(store,method,...args){
 const db=await database
 if(!db)throw Error('本機資料庫不可用')
 return new Promise((ok,no)=>{
  const req=db.transaction(store).objectStore(store)[method](...args)
  req.onsuccess=()=>ok(req.result);req.onerror=()=>no(req.error)
 })
}
async function updateStores(action){
 const db=await database
 if(!db)throw Error()
 await new Promise((ok,no)=>{
  const tx=db.transaction(['audio','scores','catalog'],'readwrite')
  tx.oncomplete=ok;tx.onerror=tx.onabort=no
  try{action(tx.objectStore('audio'),tx.objectStore('catalog'),tx.objectStore('scores'))}catch(e){tx.abort();no(e)}
 })
}
async function remember(f,k,id,duration){
 const entry={key:k,name:f.name,size:f.size,duration,added:Date.now()}
 try{
  const blob=f.slice(0,f.size,f.type)
  await updateStores((files,list)=>{files.put(blob,k);list.put(entry,k)})
  if(id!==bufferId)return
  stored=true;lastSong(k);toast('已存入本機曲庫')
 }catch{
  if(id===bufferId){
   stored=false;lastSong(DEMO)
   toast('無法保存音檔，請確認可用空間並備份此曲')
  }
 }
}
async function getSong(k){
 const [entry,blob]=await Promise.all([query('catalog','get',k),query('audio','get',k)])
 if(!entry||!blob||blob.size!==entry.size)throw Error('音檔不存在')
 return new File([blob],entry.name,{type:blob.type,lastModified:entry.added})
}
async function openSong(k){
 const r=++revision
 try{
  const f=await getSong(k)
  if(r===revision)await start(f,k)
 }catch{if(r===revision){start();toast('無法讀取本機歌曲，已開啟示範曲')}}
}
function boot(){
 let k
 try{k=localStorage.getItem(ns+'last')}catch{}
 if(k?.startsWith('audio:'))openSong(k);else start()
}
function backup(){
 if(!activeFile)return
 const meta=new TextEncoder().encode(JSON.stringify({version:1,name:activeFile.name,type:activeFile.type,size:activeFile.size,score:p}))
 const head=new Uint8Array(8);head.set([67,82,77,49])
 new DataView(head.buffer).setUint32(4,meta.length)
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([head,meta,activeFile],{type:'application/octet-stream'}))
 link.download=p.name.replace(/[\\/:*?"<>|]/g,'_')+'.chordroom'
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}
async function restore(file){
 try{
  const head=new DataView(await file.slice(0,8).arrayBuffer())
  const length=head.getUint32(4)
  if(head.getUint32(0)!==0x43524d31||length>32000000||length+8>=file.size)throw Error()
  const meta=JSON.parse(await file.slice(8,8+length).text())
  if(meta.version!==1||typeof meta.name!=='string'||typeof meta.type!=='string'||meta.size!==file.size-8-length)throw Error()
  validateScore(meta.score,Infinity)
  const f=new File([file.slice(8+length)],meta.name,{type:meta.type.startsWith('audio/')?meta.type:''})
  show('還原歌曲','<p>將「'+esc(meta.score.name)+'」的音檔、封面與譜面加入曲庫，保留現有歌曲。</p>',()=>{modal.close();start(f,null,meta.score)},'加入曲庫')
 }catch{show('無法還原','<p>請選擇完整的 .chordroom 單曲備份。純譜面 JSON 請先開啟音檔，再從譜面管理載入。</p>')}
}
function removeSong(entry,name){
 show('移除本機歌曲','<p>將刪除「'+esc(name)+'」的本機音檔、資訊和標註。原始檔不受影響。若要保留編輯內容，請先備份此曲。</p><div><button id=cancelRemove>返回曲庫</button></div>',async()=>{
  $('ok').disabled=true
  try{
   await updateStores((files,list,scores)=>{for(let store of [files,list,scores])store.delete(entry.key)})
   try{localStorage.removeItem(ns+entry.key)}catch{}
   if(key===entry.key)await start()
   library()
  }catch{$('err').textContent='移除失敗，請重新開啟曲庫';$('ok').disabled=false}
 },'確認移除')
 $('cancelRemove').onclick=library
}
async function library(){
 show('本機曲庫','<div id=availability></div><div class=row><button id=addLocal class=accent>匯入歌曲</button><button id=restoreLocal>還原備份</button></div><input id=libSearch type=search placeholder="搜尋曲名、作者或專輯" aria-label="搜尋歌曲"><div id=libList>讀取中…</div><p id=libStorage></p><div class=row><button id=backLocal>備份目前歌曲</button><button id=sample>示範曲</button></div><p>備份包含音檔、封面與全部標註。清除網站資料可能刪除曲庫，請另存備份。</p>')
 $('availability').textContent=offlineText
 $('sample').onclick=()=>{modal.close();start()}
 $('addLocal').onclick=()=>$('file').click()
 $('backLocal').disabled=!activeFile;$('backLocal').onclick=backup
 $('restoreLocal').onclick=()=>$('restoreFile').click()
 const list=$('libList'),filter=$('libSearch')
 try{
  const entries=await query('catalog','getAll')
  entries.sort((a,b)=>b.added-a.added)
  const songs=await Promise.all(entries.map(async e=>({e,s:await readScore(e.key)||blank(e.name)})))
  if(list!==$('libList'))return
  $('libStorage').textContent=entries.length+' 首 · 音檔共 '+bytes(entries.reduce((a,e)=>a+e.size,0))+(activeFile&&!stored?' · 目前的音檔尚未存入曲庫':'')
  function drawList(){
   list.replaceChildren()
   for(let {e,s} of songs){
    if(![s.name,s.artist,s.album,s.performer,e.name].join(' ').toLowerCase().includes(filter.value.trim().toLowerCase()))continue
    let row=document.createElement('div')
    row.className='libraryRow'
    row.innerHTML='<button class="entry '+(key===e.key?'active':'')+'"><img alt="" src="'+esc(s.cover||'note.svg')+'"><div><b>'+esc(s.name)+'</b><small>'+esc([s.artist,s.tonality,s.bpm+' BPM',clock(e.duration)].filter(Boolean).join(' · '))+'</small></div></button><button class=plain aria-label="移除 '+esc(s.name)+'">'+icon('close')+'</button>'
    row.firstChild.onclick=()=>{modal.close();if(key!==e.key)openSong(e.key)}
    row.lastChild.onclick=()=>removeSong(e,s.name)
    list.append(row)
   }
   if(!list.children.length)list.textContent=entries.length?'沒有符合的歌曲':'匯入第一首歌，就能在這裡離線播放。'
  }
  filter.oninput=drawList;drawList()
 }catch{list.textContent='本機儲存不可用，請使用一般瀏覽模式並允許網站儲存資料。'}
}
$('collection').onclick=library
$('restoreFile').onchange=e=>{let f=e.target.files[0];e.target.value='';if(f)restore(f)}
$('file').onchange=e=>{
 let f=e.target.files[0];e.target.value=''
 if(!f)return
 modal.close()
 navigator.storage?.persist?.().catch(()=>{})
 start(f)
}
boot()
