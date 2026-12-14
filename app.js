const $=id=>document.getElementById(id),esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const icons={
logo:'M2 10v4m5-9v14M12 2v20m5-16v12m5-9v6',
upload:'M12 16V3m-5 5 5-5 5 5M3 14v5q0 2 2 2h14q2 0 2-2v-5',
more:'M4 12a1 1 0 1 0 2 0 1 1 0 1 0-2 0m7 0a1 1 0 1 0 2 0 1 1 0 1 0-2 0m7 0a1 1 0 1 0 2 0 1 1 0 1 0-2 0',
metro:'M13 4h-3L3 21h18l-4-11M8 17h8M12 17l7-14',
text:'M3 6h9M3 11h7M3 16h4M20 16V4l-4 1M20 16a3 2.5 0 1 1-6 0 3 2.5 0 1 1 6 0',
plus:'M12 4v16M4 12h16',pen:'M4 15 16 3q1-1 2 0l3 3q1 1 0 2L9 20l-6 1zM14 5l5 5',
focus:'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
prev:'M5 5v14M19 5 8 12l11 7z',next:'M19 5v14M5 5l11 7-11 7z',play:'M6 3.8v16.4L20 12z',pause:'M5 4h4v16H5zM15 4h4v16h-4z',
loop:'M3 11V8a3 3 0 0 1 3-3h14l-3-3m3 3-3 3m4 5v3a3 3 0 0 1-3 3H4l3 3m-3-3 3-3',
keys:'M3 5h18v14H3zM9 5v14m6-14v14M8 5v7h2V5m4 0v7h2V5',
guitar:'M14 8 20 2l2 2-6 6m-2-2q-4-2-5 2l-1 1C0 11 1 19 6 21q6 2 7-5l2-1q3-2 1-5zM8 15a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0',
note:'M9 17V5l12-2v12M9 17a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0m12-2a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0',
close:'M6 6l12 12M18 6 6 18',check:'M4 13l5 5L20 6'}
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'"/></svg>'
document.querySelectorAll('[data-i]').forEach(b=>b.innerHTML=icon(b.dataset.i)+b.innerHTML)
const meters=['2/4','3/4','4/4','5/4','6/4','2/2','3/8','5/8','6/8','7/8','9/8','12/8'],options=(a,v)=>a.map(x=>'<option '+(x==v?'selected':'')+'>'+x+'</option>').join('')
const audio=new Audio(),score=$('score'),wave=$('wave'),modal=$('modal')
let key,p,track=0,edit=false,follow=true,loop=-1,historyStack=[],n,step,count,last=-2,bar=-1,peaks=[],timer,frame,url,bufferId=0,ctx
function demo(){
 let t=blank('暮色列車'),ch=['Fmaj7','G','Em7','Am7','Fmaj7','Gsus4','Cmaj7','Am7'],lyrics=['沿著/暮色/穿過/街口','風把/晚霞/吹向/遠方','窗外/亮起/一盞/微光','陪我/慢慢/回家','城市/在/身後/睡著','月亮/靠在/我的/肩膀','最後/一班/列車/出發','帶著/未完/的夢']
 t.bpm=96
 for(let i=0;i<16;i++){
 let j=i%8;t.tracks[0].c[i*4]=ch[j];t.tracks[1].c[i*4]=['F','G','Em','Am','F','Gsus4','C','Am'][j]
 if(j==5)t.tracks[1].c[i*4+2]='G'
 if(i>=8||i<4)lyrics[j].split('/').forEach((s,k)=>t.words[i*4+k]=s)
 }
 return t
}
function blank(name){return {name,bpm:120,meter:'4/4',offset:0,tracks:[{name:'鋼琴',c:{}},{name:'吉他',c:{}}],words:{}}}
function toast(s){$('toast').textContent=s;$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,2900)}
let detector,estimate=null,analysis='',autoApply=false,sourceName='',accent,waveColor
const database=new Promise(resolve=>{
 try{
 let req=indexedDB.open('Chordroom:'+new URL('./',location.href).pathname,2)
 req.onupgradeneeded=()=>{for(let name of ['scores','audio','catalog'])if(!req.result.objectStoreNames.contains(name))req.result.createObjectStore(name)}
 req.onsuccess=()=>resolve(req.result)
 req.onblocked=req.onerror=()=>resolve(null)
 }catch{resolve(null)}
})
async function readScore(k){
 const db=await database
 let old
 try{old=JSON.parse(localStorage.getItem(ns+k))}catch{}
 if(!db)return old
 try{
 const record=await new Promise((ok,no)=>{let q=db.transaction('scores').objectStore('scores').get(k);q.onsuccess=()=>ok(q.result);q.onerror=no})
 return (old?.updated||0)>(record?.updated||0)?old:record||old
 }catch{return old}
}
async function save(){
 p.updated=Date.now()
 const data=JSON.stringify(p),k=key,db=await database
 try{
 await new Promise((ok,no)=>{let tx=db.transaction('scores','readwrite');tx.objectStore('scores').put(JSON.parse(data),k);tx.oncomplete=ok;tx.onabort=tx.onerror=no})
 }catch{try{localStorage.setItem(ns+k,data)}catch{toast('無法自動儲存，請從選單匯出譜面')}}
}
const themes=[['purple','暮紫','#15151c','#c4afff'],['blue','黑＋淡藍','#05070a','#b1deff'],['mono','Mono','#101010','#fafafa']]
function applyTheme(name){
 let choice=themes.find(x=>x[0]===name)||themes[0]
 document.body.dataset.theme=choice[0];accent=choice[3];waveColor=getComputedStyle(document.body).getPropertyValue('--wave')||'#696576'
 try{localStorage.setItem('cr-theme',choice[0])}catch{}
 draw()
}
$('theme').innerHTML='<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path fill="currentColor" d="M12 3a9 9 0 0 0 0 18Z"/></svg>'
$('theme').onclick=()=>{
 show('主題顏色','<div id=themes>'+themes.map(([k,label,b,c])=>'<button data-theme="'+k+'" aria-pressed="'+(document.body.dataset.theme===k)+'"><i style="--base:'+b+';--tone:'+c+'"></i>'+label+'</button>').join('')+'</div><p>所有歌曲共用此裝置上的主題設定。</p>')
 $('themes').onclick=e=>{let b=e.target.closest('button');if(!b)return;applyTheme(b.dataset.theme);for(let x of $('themes').children)x.setAttribute('aria-pressed',x===b)}
}
try{applyTheme(localStorage.getItem('cr-theme'))}catch{applyTheme('purple')}
$('pencil').innerHTML=icon('pen')
function heading(){
 $('title').textContent=p.name
 $('sub').textContent=[p.artist,p.album,p.tonality,p.performer].filter(Boolean).join(' · ')||sourceName
 $('cover').src=p.cover||(key==='cr:demo1'?'dusk.png':'note.svg');$('cover').style.imageRendering=p.cover?'auto':'pixelated'
}
const fields=[['name','曲名'],['artist','作者／音樂人'],['album','所屬專輯'],['performer','演奏者'],['tonality','調性'],['composer','作曲'],['lyricist','作詞']]
function details(){
 let cover=p.cover||'',revision=0
 show('歌曲資訊','<div class=row><img id=previewCover alt="封面"><button id=pick>更換封面</button><button id=removeCover>移除</button><input hidden id=imageFile type=file accept="image/*"></div><div id=details>'+field('曲名','name',p.name)+'<div class=pair>'+fields.slice(1).map(([id,label])=>field(label,id,p[id])).join('')+field('BPM','bpm',p.bpm,'number')+'<label>拍號<select id=sign>'+options(meters,p.meter)+'</select></label></div><label>備註<textarea style="height:74px" id=notes>'+esc(p.notes)+'</textarea></label></div><p>封面會裁切成正方形。資訊和譜面儲存在這個瀏覽器，可從選單匯出備份。</p>',()=>{
 const bpm=Number($('bpm').value),meter=$('sign').value
 if(!$('name').value.trim())throw Error('請填寫曲名')
 if(bpm<15||bpm>600||!Number.isFinite(bpm))throw Error('BPM 需在 15–600')
 snapshot();for(let [id] of fields)p[id]=$(id).value.trim()
 if(p.bpm!==bpm||p.meter!==meter)setLoop(-1)
 Object.assign(p,{bpm,meter,cover,notes:$('notes').value});commit()
 })
 $('tonality').placeholder='例如 F♯ minor'
 const preview=$('previewCover'),ok=$('ok'),error=$('err')
 function display(){preview.src=cover||(key==='cr:demo1'?'dusk.png':'note.svg');$('removeCover').disabled=!cover}
 display()
 $('pick').onclick=()=>$('imageFile').click()
 $('removeCover').onclick=()=>{revision++;cover='';ok.disabled=false;display()}
 $('imageFile').onchange=async e=>{
 let f=e.target.files[0];if(!f)return;e.target.value=''
 let token=++revision,img=new Image(),uri=URL.createObjectURL(f);ok.disabled=true;error.textContent=''
 try{
 img.src=uri;await img.decode();if(token!==revision)return
 let c=document.createElement('canvas'),s=Math.min(img.naturalWidth,img.naturalHeight)
 c.width=c.height=Math.min(s,640)
 c.getContext('2d').drawImage(img,(img.naturalWidth-s)/2,(img.naturalHeight-s)/2,s,s,0,0,c.width,c.height)
 cover=c.toDataURL('image/jpeg',.85);display()
 }catch{error.textContent='無法讀取封面，請改用 JPG 或 PNG'}
 finally{if(token===revision)ok.disabled=false;URL.revokeObjectURL(uri)}
 }
}
$('art').onclick=document.querySelector('.meta').onclick=details
function status(msg){
 analysis=msg;$('autoStatus').textContent=msg
 if($('autoResult')){$('autoResult').textContent=msg;$('useAuto').disabled=!estimate}
}
function detected(value,id){
 if(id!==bufferId)return
 detector?.terminate();detector=null;estimate=value
 if(!value){status('未測出 BPM · 可手動點拍');return}
 if(autoApply&&!historyStack.length&&(!modal.open||$('themes'))){
 p.bpm=value;autoApply=false;render();save()
 }
 status('偵測約 '+value+' BPM')
}
async function analyze(f,id){
 try{
 if(f?.size>160000000||audio.duration>1200){status('音檔較長 · 請手動點拍');return}
 const data=f?await f.arrayBuffer():await (await fetch('dusk.mp3')).arrayBuffer()
 if(id!==bufferId)return
 const decoder=new (window.OfflineAudioContext||window.webkitOfflineAudioContext)(1,1,12000)
 const b=await decoder.decodeAudioData(data);if(id!==bufferId)return
 let a=b.getChannelData(0),w=a.length/1200
 peaks=Array.from({length:1200},(_,i)=>{let m=0;for(let j=Math.floor(i*w);j<(i+1)*w;j+=Math.max(1,Math.floor(w/100)))m=Math.max(m,Math.abs(a[j]||0));return m})
 let max=Math.max(.001,...peaks);peaks=peaks.map(x=>Math.pow(x/max,.75));draw()
 const size=Math.min(a.length,b.sampleRate*120),begin=Math.floor((a.length-size)/2),samples=a.slice(begin,begin+size)
 if(b.numberOfChannels>1){
 let right=b.getChannelData(1)
 for(let i=0;i<samples.length;i++)samples[i]=(samples[i]+right[begin+i])*.5
 }
 detector=new Worker('tempo.js')
 detector.onmessage=e=>detected(e.data,id)
 detector.onerror=()=>detected(null,id)
 detector.postMessage({a:samples,sr:b.sampleRate},[samples.buffer])
 }catch{detected(null,id)}
}
function snapshot(){autoApply=false;historyStack.push(JSON.stringify(p));if(historyStack.length>25)historyStack.shift()}
async function start(f,existing=null,restored=null){
 revision++
 stored=!!existing;activeFile=f||null
 if(!f)lastSong(DEMO)
 closeSpeed();trigger.disabled=true;
 const id=++bufferId;detector?.terminate();detector=null;estimate=null;status('正在偵測 BPM…')

 count=0;bar=-1;last=-2;
 audio.pause();cancelAnimationFrame(frame);if(url)URL.revokeObjectURL(url)
 key=f?(existing||fileID()):DEMO;let saved
 saved=restored||(f&&!existing?null:await readScore(key));if(id!==bufferId)return;autoApply=!!f&&!saved
 p=saved||(f?blank(f.name.replace(/\.[^.]+$/,'')):demo());historyStack=[];track=0;edit=false;follow=true;loop=-1;peaks=[];score.innerHTML=''
 sourceName=f?'本機音訊 · '+f.name:'Chordroom  ·  原創示範曲'
 audio.preload='auto';audio.src=f?(url=URL.createObjectURL(f)):'dusk.mp3'
 heading();audio.onloadedmetadata=()=>{if(id!==bufferId)return;if(!(audio.duration>0&&Number.isFinite(audio.duration))||p.offset>=audio.duration){start();toast('音檔長度或首拍無效');return}
 resetSpeed();render();score.scrollTop=0
 if(f&&!existing){save();remember(f,key,id,audio.duration)}
 if(existing)lastSong(existing)
 analyze(f,id)};audio.load()
 
}

audio.onerror=()=>{if(key!=='cr:demo1'){start();toast('無法播放這個檔案，請試試 MP3 或 WAV')}else toast('示範音訊未載入，請匯入歌曲')}
function draw(){
 const w=wave.clientWidth,h=wave.clientHeight,d=devicePixelRatio||1;if(!w)return
 if(wave.width!==Math.round(w*d)||wave.height!==Math.round(h*d)){wave.width=Math.round(w*d);wave.height=Math.round(h*d)}
 let g=wave.getContext('2d');g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h)
 let t=w*(audio.currentTime/audio.duration||0)
 for(let x=0;x<w;x+=4){
 let a=peaks[Math.floor(x/w*peaks.length)]||0,y=Math.max(4,a*(h-5))
 g.fillStyle=x<=t?accent:waveColor;g.fillRect(x,(h-y)/2,2.6,y)
 }
 g.fillStyle=accent;g.fillRect(Math.min(t,w-2),0,2,h)
}
new ResizeObserver(draw).observe(wave)
let dragging=false
function scrub(e){let r=wave.getBoundingClientRect();seek((e.clientX-r.left)/r.width*audio.duration)}
wave.onpointerdown=e=>{wave.setPointerCapture(e.pointerId);dragging=true;scrub(e)}
wave.onpointermove=e=>{if(dragging)scrub(e)}
wave.onlostpointercapture=()=>dragging=false
function clock(t){let s=Math.floor(t||0);return [Math.floor(s/60),s%60].map(v=>String(v).padStart(2,'0')).join(':')}
function seek(t){if(!isFinite(audio.duration)||!isFinite(t))return;audio.currentTime=Math.min(audio.duration,Math.max(t,0));if(loop>=0&&Math.floor((t-p.offset)/step/n)!==loop)setLoop(-1);follow=true;tick(true)}
function go(i){seek(p.offset+i*step)}
function setLoop(i){loop=i;$('loop').classList.toggle('active',i>=0)}
function render(){
 heading()
 if(!isFinite(audio.duration)||!audio.duration)return
 if(baseTempo!==p.bpm)resetSpeed()
 n=parseInt(p.meter);step=60/p.bpm;count=Math.ceil((audio.duration-p.offset)/step-1e-6)
 $('tempo').innerHTML=icon('metro')+p.bpm+' BPM';$('meter').textContent=p.meter
 $('tracks').innerHTML=p.tracks.map((t,i)=>'<button class="'+(track===i?'active':'')+'" data-t="'+i+'">'+icon(t.name.includes('琴')?'keys':t.name.includes('吉他')?'guitar':'note')+esc(t.name)+'</button>').join('')
 $('tracks').children[track].scrollIntoView({block:'nearest',inline:'nearest'})
 $('edit').innerHTML=edit?icon('check')+'完成':icon('pen')+'編輯';$('edit').classList.toggle('active',edit);$('guide').hidden=!edit
 score.className=(edit?'editing ':'')+(n>6?'dense':'');score.style.setProperty('--n',n);score.style.setProperty('--half',Math.ceil(n/2))
 let html='',c=p.tracks[track].c
 for(let i=0;i<count;i+=n){
 let cells='',words='',dense=n>6&&innerWidth<=720
 for(let j=i;j<Math.min(count,i+n);j++){
 let a=c[j]||'',k=j-i,cols=dense?Math.ceil(n/2):n,order=Math.floor(k/cols)*2+1
 cells+='<button class="beat '+(a.length>5?'long':'')+'" data-b="'+j+'" aria-label="第 '+(i/n+1)+' 小節 第 '+(k+1)+' 拍 '+esc(a)+'" style="grid-column:'+(k%cols+1)+';grid-row:'+order+'">'+esc(a)+'</button>'
 words+='<button class="lyric" data-b="'+j+'" style="grid-column:'+(k%cols+1)+';grid-row:'+(order+1)+'">'+esc(p.words[j])+'</button>'
 }
 html+='<section class=bar><button class=num data-j="'+i+'">'+String(i/n+1).padStart(2,'0')+'</button><div class=grid><div class=beats style="display:contents">'+cells+'</div><div class=words style="display:contents">'+words+'</div></div></section>'
 }
 score.innerHTML=html;last=-2;bar=-1;setLoop(loop);tick(true)
}
function tick(force=false){
 if(!count||!score.children.length)return
 let t=audio.currentTime
 if(loop>=0&&!audio.paused&&t>=p.offset+(loop+1)*n*step){audio.currentTime=t=p.offset+loop*n*step}
 $('time').textContent=clock(t);$('total').textContent=clock(audio.duration);wave.setAttribute('aria-valuenow',Math.round(100*t/audio.duration)||0);draw()
 let i=Math.min(count-1,Math.max(-1,Math.floor((t-p.offset)/step+1e-5))),b=Math.floor(i/n)
 $('follow').classList.toggle('active',follow)
 if(i===last&&!force)return
 score.querySelector('.current')?.classList.remove('current');score.querySelector('.now')?.classList.remove('now');score.querySelector('.live')?.classList.remove('live')
 let row=score.children[b];if(row){
 row.classList.add('live');row.querySelectorAll('.beat')[i%n]?.classList.add('current');row.querySelectorAll('.lyric')[i%n]?.classList.add('now')
 if(follow&&(bar!==b||force)){
 let y=row.getBoundingClientRect().top-score.getBoundingClientRect().top
 if(y<0||y+row.offsetHeight>score.clientHeight-8||force)score.scrollTo({top:score.scrollTop+y-Math.max(0,(score.clientHeight-row.offsetHeight)*.3),behavior:force?'instant':'smooth'})
 }}
 let j=i,c=p.tracks[track].c;while(j>=0&&!c[j])j--
 $('now').textContent=c[j]||'—';$('pos').textContent=i<0?'前奏':'第 '+(b+1)+' 小節 · 第 '+(i%n+1)+' 拍'
 bar=b;last=i
}
function pump(){tick();if(!audio.paused)frame=requestAnimationFrame(pump)}
audio.onplay=()=>{cancelAnimationFrame(frame);$('play').innerHTML=icon('pause');$('play').ariaLabel='暫停';pump()}
audio.onpause=()=>{$('play').innerHTML=icon('play');$('play').ariaLabel='播放';tick()}
audio.onended=()=>{if(loop>=0){go(loop*n);audio.play()}}
$('play').innerHTML=icon('play')
$('play').onclick=()=>{if(audio.paused){follow=true;tick(true);audio.play().catch(()=>toast('請重新載入音訊'))}else audio.pause()}
// Playback tempo is transient. The chart and seek positions stay in audio time.
const panel=$('speedPanel'),ruler=$('ruler'),input=$('targetBpm'),trigger=$('rate')
let baseTempo=0,target=0,drag=null
const formatTempo=x=>Number(x.toFixed(3))
function resetSpeed(){
 baseTempo=p.bpm;trigger.disabled=false;setSpeed(baseTempo)
}
function setSpeed(value){
 if(!baseTempo)return
 const low=baseTempo/4,high=baseTempo*2
 target=Math.min(high,Math.max(low,value))
 audio.preservesPitch=true
 audio.playbackRate=target/baseTempo
 $('rateNumber').textContent=formatTempo(target)
 trigger.classList.toggle('active',target!==baseTempo)
 trigger.title='播放速度 '+formatTempo(target)+' BPM'
 $('normal').textContent='原速 '+formatTempo(baseTempo)+' BPM'
 $('slower').disabled=target<=low;$('faster').disabled=target>=high
 if(document.activeElement!==input)input.value=formatTempo(target)
 ruler.setAttribute('aria-valuemin',low);ruler.setAttribute('aria-valuemax',high)
 ruler.setAttribute('aria-valuenow',target)
 ruler.setAttribute('aria-valuetext',formatTempo(target)+' BPM')
 let marks=''
 for(let i=Math.ceil(target-23);i<=target+23;i++){
  if(i<low||i>high)continue
  marks+='<i class="'+(i%10===0?'major':i%5===0?'middle':'')+'" style="left:calc(50% + '+((i-target)*10)+'px)">'+(i%10===0?'<span>'+i+'</span>':'')+'</i>'
 }
 $('marks').innerHTML=marks
}
function closeSpeed(){
 if(panel.hidden)return
 input.blur();panel.hidden=true;trigger.setAttribute('aria-expanded','false');drag=null
}
$('dismiss').innerHTML=icon('close')
$('dismiss').onclick=closeSpeed
trigger.onclick=()=>{
 if(!panel.hidden)return closeSpeed()
 panel.hidden=false;trigger.setAttribute('aria-expanded','true');ruler.focus({preventScroll:true})
}
document.addEventListener('pointerdown',e=>{
 if(!panel.hidden&&!panel.contains(e.target)&&!trigger.contains(e.target)&&!$('play').contains(e.target))closeSpeed()
},true)
document.addEventListener('keydown',e=>{
 if(panel.hidden)return
 if(e.key==='Escape'){input.value=formatTempo(target);closeSpeed();trigger.focus();e.stopPropagation()}
},true)
$('normal').onclick=()=>setSpeed(baseTempo)
$('slower').onclick=()=>setSpeed(formatTempo(target-1))
$('faster').onclick=()=>setSpeed(formatTempo(target+1))
input.onfocus=()=>input.select()
input.onclick=()=>input.select()
input.onkeydown=e=>{
 if(e.key==='Enter'){e.preventDefault();input.blur()}
}
input.onblur=()=>{
 let value=Number(input.value.trim().replace(',','.'))
 if(value>=baseTempo/4&&value<=baseTempo*2)setSpeed(formatTempo(value))
 else{
  $('speedHint').textContent='可輸入 '+formatTempo(baseTempo/4)+' – '+formatTempo(baseTempo*2)+' BPM'
  clearTimeout(input.hintTimeout)
  input.hintTimeout=setTimeout(()=>$('speedHint').textContent='左右滑動調速，點數字精確輸入',2800)
 }
 input.value=formatTempo(target)
}
ruler.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return
 ruler.focus({preventScroll:true});ruler.setPointerCapture(e.pointerId)
 drag={id:e.pointerId,x:e.clientX,start:target}
}
ruler.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId)return
 const delta=Math.round((drag.x-e.clientX)/10)
 let next=delta?Math.round(drag.start+delta):drag.start
 if(next!==target)setSpeed(next)
}
ruler.onlostpointercapture=()=>drag=null
ruler.onkeydown=e=>{
 let dir={ArrowLeft:-1,ArrowRight:1,ArrowUp:1,ArrowDown:-1}[e.key]
 if(!dir)return
 e.preventDefault();e.stopPropagation();setSpeed(formatTempo(target+dir*(e.shiftKey?5:1)))
}
ruler.addEventListener('wheel',e=>{
 e.preventDefault()
 const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:-e.deltaY
 setSpeed(formatTempo(target+Math.sign(delta)))
},{passive:false})
$('prev').onclick=()=>bar<=0?seek(0):go((bar-1)*n)
$('next').onclick=()=>go(Math.min(Math.ceil(count/n)-1,bar+1)*n)
$('loop').onclick=()=>{setLoop(loop>=0?-1:Math.max(bar,0));toast(loop<0?'已關閉循環':'循環第 '+(loop+1)+' 小節')}
$('follow').onclick=()=>{follow=!follow;tick(true);toast(follow?'跟隨播放':'自由瀏覽')}
for(let e of ['wheel','touchmove'])score.addEventListener(e,()=>{follow=false;$('follow').classList.remove('active')},{passive:true})
$('edit').onclick=()=>{edit=!edit;if(edit){audio.pause();follow=false}render()}
score.onclick=e=>{let b=e.target.closest('button');if(!b)return;if(b.dataset.j!=null)return go(+b.dataset.j);let i=+b.dataset.b;if(edit)cell(i,b.classList.contains('lyric'));else go(i)}
document.onkeydown=e=>{if(modal.open||e.target.matches('select,input,textarea'))return;if(e.code==='Space'){e.preventDefault();$('play').click()}if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();seek(audio.currentTime+(e.key==='ArrowRight'?step:-step))}}
$('load').onclick=()=>$('file').click()

function show(title,html,ok,caption='儲存'){
 closeSpeed();audio.pause();modal.innerHTML='<div class=row><h2>'+esc(title)+'</h2><button class="plain push" id=close aria-label="關閉">'+icon('close')+'</button></div>'+html+'<p id=err role=alert></p>'+(ok?'<div class=row><button id=ok class="accent push">'+caption+'</button></div>':'')
 $('close').onclick=()=>modal.close();if(ok)$('ok').onclick=()=>{try{ok()}catch(e){$('err').textContent=e.message}}
 if(!modal.open)modal.showModal()
 modal.onkeydown=e=>{if(e.key==='Enter'&&e.target.matches('input')&&ok){e.preventDefault();$('ok').click()}}
}
function commit(){save();modal.close();render()}
function field(label,id,v,type='text'){return '<label>'+esc(label)+'<input id="'+id+'" type="'+type+'" value="'+esc(v)+'"></label>'}
function cell(i,word=false){
 audio.pause();follow=false
 function write(){snapshot();p.tracks[track].c[i]=$('ch').value.trim();p.words[i]=$('word').value.trim();commit()}
 show(p.tracks[track].name+' · 第 '+(1+Math.floor(i/n))+' 小節，第 '+(i%n+1)+' 拍',field('和弦（留空延續上一拍，N.C. 停止）','ch',p.tracks[track].c[i])+'<div class=row>'+['C','Dm','Em','F','G','Am','Bdim','N.C.','清除'].map(x=>'<button data-fill="'+x+'">'+x+'</button>').join('')+'</div>'+field('歌詞（所有樂器共用）','word',p.words[i])+'<div class=row><button id=advance>儲存並編輯下一拍</button></div>',write)
 modal.querySelectorAll('[data-fill]').forEach(b=>b.onclick=()=>{$('ch').value=b.dataset.fill==='清除'?'':b.dataset.fill})
 $('advance').disabled=i+1>=count;$('advance').onclick=()=>{write();cell(i+1,word)}
 $(word?'word':'ch').select()
}
function instrument(add){
 show(add?'新增樂器':'編輯樂器',field('樂器名稱','ins',add?'':p.tracks[track].name)+(add||p.tracks.length===1?'':'<div><button id=remove>移除此軌</button></div>'),()=>{
 let name=$('ins').value.trim();if(!name)throw Error('請輸入名稱')
 snapshot();if(add){track=p.tracks.length;p.tracks.push({name,c:{}})}else p.tracks[track].name=name;commit()
 })
 $('ins').select();if($('remove'))$('remove').onclick=()=>{snapshot();p.tracks.splice(track,1);track=0;commit();toast('已移除，可在選單復原')}
}
$('add').onclick=()=>instrument(true)
$('tracks').onclick=e=>{let b=e.target.closest('button');if(!b)return;let i=+b.dataset.t;if(track===i)instrument(false);else{track=i;render()}}
function timing(){
 let taps=[],playing=!audio.paused
 show('節拍與對位','<div class=row><span id=autoResult></span><button id=useAuto>使用偵測值</button></div><div class=pair>'+field('BPM','bpm',p.bpm,'number')+'<label>拍號<select id=sign>'+options(meters,p.meter)+'</select></label></div><div class=row><button id=half>½ 倍</button><button id=double>2 倍</button><button id=listen class=push></button></div><div><button id=tap>跟著音樂敲拍 · TAP</button></div><div class=row><small id=taps>連敲 4 次以上，或按空白鍵</small><button class="push plain" id=reset>重測</button></div>'+field('第一拍在音訊中的秒數','offset',p.offset,'number')+'<div class=row><button id=here>用目前位置</button><small id=cursor></small></div><p>自動測速為估計值。每格代表拍號分母的音符，6/8 若附點四分音符為 60 BPM，請填 180。改動後按原順序重排，超出歌曲的標註會暫時隱藏。</p>',()=>{
 let bpm=Number($('bpm').value),offset=Number($('offset').value)
 if(!(bpm>=15&&bpm<=600&&offset>=0&&offset<audio.duration&&$('offset').value))throw Error('BPM 需在 15–600，首拍需在歌曲範圍內')
 snapshot();Object.assign(p,{bpm,meter:$('sign').value,offset});setLoop(-1);follow=true;commit()
 },'套用')
 status(analysis)
 const sync=()=>{$('listen').textContent=(audio.paused?'播放':'暫停')+' · '+formatTempo(target)+' BPM';$('cursor').textContent=audio.currentTime.toFixed(2)+' 秒'}
 sync();let timer=setInterval(sync,180)
 modal.addEventListener('close',()=>{clearInterval(timer);if(!playing)audio.pause()},{once:true})
 $('listen').onclick=()=>{$('play').click();sync()}
 if(playing)$('listen').click()
 $('useAuto').onclick=()=>{$('bpm').value=estimate}
 $('half').onclick=()=>{$('bpm').value=Number($('bpm').value)/2}
 $('double').onclick=()=>{$('bpm').value=Number($('bpm').value)*2}
 $('here').onclick=()=>$('offset').value=audio.currentTime.toFixed(3)
 $('reset').onclick=()=>{taps=[];$('taps').textContent='請重新敲拍'}
 function tap(){
 let t=performance.now()
 if(t-taps.at(-1)>4100)taps=[]
 taps.push(t);if(taps.length>13)taps.shift()
 if(taps.length>1){
 let intervals=taps.slice(1).map((v,i)=>v-taps[i]).sort((a,b)=>a-b)
 if(intervals.length>=5)intervals=intervals.slice(1,-1)
 let ms=intervals.reduce((a,b)=>a+b,0)/intervals.length
 $('bpm').value=Math.round(60000/ms/(audio.paused?1:audio.playbackRate)*10)/10
 }
 $('taps').textContent=taps.length+' 次'+(taps.length>1?' · '+$('bpm').value+' BPM':'')
 }
 $('tap').onclick=tap
 let original=modal.onkeydown
 modal.onkeydown=e=>{if(e.code==='Space'&&!e.target.matches('input,select')){e.preventDefault();if(!e.repeat)tap()}else original(e)}
}
$('tempo').onclick=$('meter').onclick=timing
const hints=[
 '每行一小節，和弦放在對應歌詞前。各段平均分拍，使用 / 可逐拍指定。',
 '每行一小節，以 / 切分拍格。未分拍的中文會按字平均分配。只更新歌詞。',
 '每行或 | 分隔一小節，空格分開和弦，平均分拍。用 - 保留延音。只更新目前樂器。',
 '依 [分:秒.毫秒] 對齊最近的一拍。只更新有時間標記的歌詞，忽略起始小節。']
const examples=['[C]沿著[Am]暮色\n[F]風/吹/[G]過/來','沿著/暮色/穿過/街口\n風又吹過來','C Am | F G\nC - G/B -','[00:00.00]沿著暮色\n[00:02.50]風又吹過來']
function parse(src,mode,begin){
 let updates=new Map(),skip=0
 function put(i,c,w){
 if(i<0||i>=count){skip++;return}
 let prev=updates.get(i)
 if(mode===3&&prev)w=prev.w+' '+w
 updates.set(i,{c,w})
 }
 if(mode===3){
 for(let line of src.split('\n')){
 let w=line.replace(/\[.*?\]/g,'').trim()
 for(let m of line.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g))put(Math.round((+m[1]*60 + +m[2]-p.offset)/step),undefined,w)
 }
 }else{
 if(!Number.isInteger(begin/n)||begin<0||begin>=count)throw Error('請指定有效的起始小節')
 let lines=src.trim().split(/\r?\n/).flatMap(line=>line.trim().replace(/^\||\|$/g,'').split('|'))
 lines.forEach((line,r)=>{
 let start=begin+r*n;line=line.trim();if(!line)return
 let parts=[],explicit=/\/(?![^\[]*\])/.test(line)&&mode!==2
 if(mode===2)parts=line.split(/\s+/).map(x=>[x,undefined])
 else if(explicit||mode===0&&line.includes('[')){
 let a=explicit?line.split(/\/(?![^\[]*\])/):line.split(/(?=\[)/)
 parts=a.map(x=>{let m=x.trim().match(/^\[([^\]]*)\](.*)$/);return m&&mode===0?[m[1],m[2]]:[undefined,x.trim()]})
 }else{
 let a=/\s/.test(line)?line.split(/\s+/):Array.from(line)
 for(let j=0;j<Math.min(n,a.length);j++){let len=Math.min(n,a.length);parts.push([undefined,a.slice(Math.floor(j*a.length/len),Math.floor((j+1)*a.length/len)).join(/\s/.test(line)?' ':'')])}
 }
 if(parts.length>n)throw Error('第 '+(r+1)+' 行的段數超過每小節 '+n+' 格，請加 | 換小節')
 let hasC=parts.some(x=>x[0]!=null),hasW=mode!==2&&parts.some(x=>x[1])
 for(let k=0;k<n;k++)put(start+k,hasC?'':undefined,hasW?'':undefined)
 parts.forEach(([c,w],k)=>put(start+(explicit?k:Math.floor(k*n/parts.length)),hasC?(c==='-'?'':c||''):undefined,hasW?w:undefined))
 })
 }
 if(!updates.size)throw Error('沒有可對位的內容，請檢查格式或時間')
 return {updates,skip}
}
$('bulk').onclick=()=>{
 show('匯入詞譜 · '+p.tracks[track].name,'<label>格式<select id=mode>'+options(['和弦＋歌詞（方括號）','純歌詞','和弦進行','LRC 時間歌詞'])+'</select></label><p id=hint></p><textarea id=src aria-label="詞譜文字"></textarea><div class=row><button id=txt>讀取文字檔</button><input type=file hidden id=txtfile accept=".txt,.lrc,.cho,.chordpro"></div>'+field('從第幾小節開始','begin',Math.max(1,bar+1),'number')+'<p id=preview></p>',()=>{
 let {updates}=read();snapshot();for(let [i,{c,w}] of updates){if(c!==undefined)p.tracks[track].c[i]=c;if(w!==undefined)p.words[i]=w}
 commit();go(Math.min(...updates.keys()));toast('已匯入，選單可復原')
 },'套用對位')
 function read(){return parse($('src').value,$('mode').selectedIndex,(Number($('begin').value)-1)*n)}
 function preview(){
 let m=$('mode').selectedIndex;$('hint').textContent=hints[m];$('src').placeholder=examples[m];$('begin').parentElement.hidden=m===3
 $('preview').textContent='';$('ok').disabled=true;$('err').textContent='';if(!$('src').value.trim())return
 try{let {updates,skip}=read();$('preview').textContent='將更新 '+updates.size+' 格'+(skip?'，略過範圍外 '+skip+' 格':'')+'。預覽 '+[...updates.values()].slice(0,n).map(x=>(x.c?'['+x.c+']':'')+(x.w||'')||'·').join('  ');$('ok').disabled=false}catch(e){$('err').textContent=e.message}
 }
 $('txt').onclick=()=>$('txtfile').click();$('txtfile').onchange=async e=>{let f=e.target.files[0];if(!f)return;if(/\.lrc$/i.test(f.name))$('mode').selectedIndex=3;$('src').value=await f.text();preview()}
 $('mode').onchange=$('src').oninput=$('begin').oninput=preview;preview()
}
$('menu').onclick=()=>{
 show('譜面管理','<p>音檔及標註保存在本機曲庫。JSON 含封面和譜面，不含音檔。換裝置請從曲庫備份目前歌曲。</p><div class=row><button id=libOpen>本機曲庫</button><button id=detailsBtn>歌曲資訊</button><button id=undo>復原上次編輯</button><button id=demo>開啟示範曲</button></div><div class=row><button id=export>匯出譜面 JSON</button><button id=import>載入譜面 JSON</button></div><p>點拍格跳播，點「編輯」開始標註。點樂器名稱可管理該軌。空白鍵播放或暫停，左右方向鍵移動一拍。循環鍵會重播當前小節。</p>')
 $('libOpen').onclick=library; $('detailsBtn').onclick=details; $('undo').disabled=!historyStack.length;$('undo').onclick=()=>{p=JSON.parse(historyStack.pop());track=Math.min(track,p.tracks.length-1);setLoop(-1);commit()}
 $('demo').onclick=()=>{modal.close();start()}
 $('export').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(p,null,2)],{type:'application/json'}));a.download=p.name+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
 $('import').onclick=()=>$('json').click()
}
$('json').onchange=async e=>{
 let f=e.target.files[0];e.target.value='';if(!f)return
 try{
 let a=JSON.parse(await f.text());validateScore(a,audio.duration)
 show('載入譜面','<p>將以「'+esc(a.name)+'」的 '+a.tracks.length+' 軌標註和歌曲資訊取代目前的譜面，保留播放音訊。</p>',()=>{snapshot();p={...p,...a,name:a.name||p.name};track=0;setLoop(-1);commit()},'載入')
 }catch{$('err').textContent='譜面格式不符或首拍超出音訊長度'}
}
matchMedia('(max-width:720px)').onchange=render
function validateScore(a,duration){
 const valid=o=>o&&typeof o==='object'&&Object.entries(o).every(([k,v])=>/^\d+$/.test(k)&&typeof v==='string')
 if(!meters.includes(a.meter)||!Number.isFinite(a.bpm)||a.bpm<15||a.bpm>600||!Number.isFinite(a.offset)||a.offset<0||a.offset>=duration||!valid(a.words)||!Array.isArray(a.tracks)||!a.tracks.length||!a.tracks.every(t=>typeof t.name==='string'&&valid(t.c)))throw Error()
 if(a.cover&&!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(a.cover))throw Error()
 for(let [id] of [...fields,['notes'],['cover']])if(a[id]!=null&&typeof a[id]!=='string')throw Error()
}
