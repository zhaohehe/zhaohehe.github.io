const $=q=>document.querySelector(q), main=$('main'), dialog=$('dialog')
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
$('.brand span').textContent=site.name
$('footer').textContent='© '+new Date().getFullYear()+' '+site.name
let night=matchMedia('(prefers-color-scheme: dark)').matches
try{night=JSON.parse(localStorage.getItem('blog-night'))??night}catch{}
function theme(){
 document.body.classList.toggle('night',night)
 $('#theme').innerHTML='<svg>'+(night?'<circle cx="12" cy="12" r="5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>':'<path d="M21 14A9 9 0 0 1 10 3a8 8 0 0 0 11 11Z"/>')+'</svg>'
}
theme()
$('#theme').onclick=()=>{night=!night;theme();try{localStorage.setItem('blog-night',night)}catch{}}
posts.sort((a,b)=>b.date.localeCompare(a.date))
let en=false
try{en=localStorage.getItem('photo-language')==='en'}catch{}
if(window.entryLang)en=window.entryLang==='en'
const tr=(zh,english)=>en?english:zh
let entries=[]
const row=p=>'<a class="row" href="#post/'+p.id+'"><time>'+p.date+'</time>'+esc(p.title)+'</a>'
const paragraphs=t=>t.split(/\n\s*\n/).map(s=>'<p>'+esc(s)+'</p>').join('')
const dateLine=p=>'<small>'+esc(p.location||p.tag)+'<i></i><time>'+p.date.replaceAll('-','.')+'</time></small>'
function essay(p){
 const lead=p.excerpt?'<p class="standfirst">'+esc(p.excerpt)+'</p>':''
 main.innerHTML='<article class="essay"><section class="feature"><div class="opener"><div>'+dateLine(p)+'<h1>'+esc(p.headline)+'</h1></div>'+lead+'</div></section><div class="reading"><aside class="chapters"></aside><div class="story">'+p.html+'</div></div><div class="colophon"><span>'+p.tags.map(t=>'#'+esc(t)).join('　')+'</span><a href="#gallery">'+tr('浏览摄影墙','All photographs')+'</a><button id="top">'+tr('回到开头','Back to top')+'</button></div></article>'
 const story=$('.story')
 const images=Array.from(story.querySelectorAll('img'))
 // Preserve source order and don't remove text written beside an inline photo.
 function standalone(img){
  const block=img.closest('p')
  return block&&(block.parentNode===story||p.layout==='magazine'&&block.parentElement.matches('.diptych,.vista,.dispatch,.closing'))&&!block.textContent.trim()&&block.querySelectorAll('img').length===1
 }
 function plate(img){
  const figure=document.createElement('figure')
  const strip=document.createElement('figcaption')
  const label=document.createElement('span')
  label.textContent=img.title||img.alt
  strip.append(label)
  img.closest('p').replaceWith(figure)
  figure.append(img,strip)
 }
 for(const img of images)if(standalone(img))plate(img)
 if(p.layout==='magazine')$('.essay').classList.add('magazine')
 if(p.layout==='single')$('.essay').classList.add('single')
 for(const pair of story.querySelectorAll('.diptych')){
  const photos=pair.querySelectorAll(':scope > figure > img')
  if(photos.length!==2)continue
  const [left,right]=photos
  function sizePair(){
   if(!left.naturalWidth||!right.naturalWidth)return
   const ratio=(left.naturalWidth/left.naturalHeight)/(right.naturalWidth/right.naturalHeight)
   pair.style.setProperty('--photo-ratio',ratio+'fr')
  }
  for(const photo of photos)if(!photo.complete)photo.addEventListener('load',sizePair,{once:true})
  sizePair()
 }
 const rail=$('.chapters')
 const headings=Array.from(story.querySelectorAll('h2'))
 if(headings.length>1){
  const label=document.createElement('div')
  label.textContent=tr('本篇目录','Contents')
  rail.append(label)
  const links=headings.map(h=>{
   const b=document.createElement('button')
   b.textContent=h.textContent
   b.onclick=()=>h.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
   rail.append(b)
   return b
  })
  const menu=document.createElement('select')
  menu.setAttribute('aria-label',label.textContent)
  menu.add(new Option(label.textContent,''))
  headings.forEach((h,i)=>menu.add(new Option(h.textContent,String(i))))
  menu.onchange=()=>{
   if(menu.value!=='')links[Number(menu.value)].click()
   menu.value=''
  }
  rail.append(menu)
  let active=-1
  function highlight(){
   let n=0
   headings.forEach((h,i)=>{if(h.getBoundingClientRect().top<innerHeight*.35)n=i})
   if(active===n)return
   active=n
   links.forEach((b,i)=>b.setAttribute('aria-current',n===i?'location':'false'))
  }
  window.onscroll=highlight
  highlight()
 }else rail.hidden=true
 const i=entries.indexOf(p)
 const neighbours=[[entries[i+1],tr('上一篇','Previous story')],[entries[i-1],tr('下一篇','Next story')]]
 const more=document.createElement('section')
 more.className='related'
 for(const [post,direction] of neighbours){
  if(!post)continue
  const link=document.createElement('a')
  link.href='#post/'+post.id
  link.innerHTML='<img loading="lazy" alt="" src="'+esc(post.img)+'"><div><small>'+direction+'</small><h3>'+esc(post.headline)+'</h3></div>'
  more.append(link)
 }
 if(more.childElementCount) $('.colophon').before(more)
 $('#top').onclick=()=>scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
 gallery(images,p.camera)
}

function feature(p){
 const frame='<div class="frame"><img class="cover" src="'+esc(p.img)+'" alt="'+esc(p.title)+'"><div class="credit"><span></span><div class="switch"><button id="back" aria-label="'+tr('上一幅','Previous')+'">‹</button><b></b><button id="forth" aria-label="'+tr('下一幅','Next')+'">›</button></div></div></div>'
 const parts=p.location.split(',').map(x=>x.trim())
 return '<section class="issue"><div class="copy"><small>'+esc(parts.slice(1).join(', ')||p.tag)+'<i></i><time>'+p.date.replaceAll('-','.')+'</time></small><a href="#post/'+p.id+'"><h1>'+esc(parts[0]||p.headline)+'</h1>'+(parts[0]?'<h2>'+esc(p.headline)+'</h2>':'')+'</a><p>'+esc(p.excerpt||'')+'</p><a class="read" href="#post/'+p.id+'">'+tr('阅读手记','Read the journal')+'</a></div>'+frame+'</section>'
}
function library(){
 const photos=[]
 for(const post of entries){
  const tmp=document.createElement('template')
  tmp.innerHTML=post.html
  for(const img of tmp.content.querySelectorAll('img')){
   img.dataset.camera=post.camera
   img.dataset.post=post.id
   img.dataset.place=post.location||post.headline
   img.dataset.day=img.dataset.day||post.date
   photos.push(img)
  }
 }
 return photos
}
function wall(){
 const photos=library()
 const heading=tr('摄影墙','Photographs')
 main.innerHTML='<section class="collection"><div class="bar"><h1>'+heading+'</h1><button id="shuffle"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h2c5 0 8 12 13 12h3m-3-3 3 3-3 3M3 18h2c2 0 3-1 5-4m4-5c2-3 3-3 5-3h2m-3-3 3 3-3 3"/></svg>'+tr('随机漫游','Shuffle')+'</button></div><div class="wall"></div></section>'
 if(!photos.length){$('#shuffle').hidden=true;return}
 for(let n=0;n<photos.length;n+=3){
  const group=document.createElement('div')
  group.className='spread'
  const batch=photos.slice(n,n+3)
  for(const img of batch){
   const figure=document.createElement('figure'),link=document.createElement('a')
   link.href='#post/'+img.dataset.post
   link.innerHTML='<span>'+esc(img.dataset.place)+'</span><time>'+img.dataset.day.replaceAll('-','.')+'</time>'
   link.setAttribute('aria-label',tr('阅读手记','Read journal')+' · '+img.dataset.place+' · '+img.dataset.day)
   figure.append(img,link)
   group.append(figure)
  }
  $('.wall').append(group)
 }
 gallery(photos)
 $('#shuffle').onclick=()=>{
  const groups=[...new Set(photos.map(img=>img.dataset.post))]
  const group=groups[Math.floor(Math.random()*groups.length)]
  const pool=photos.filter(img=>img.dataset.post===group)
  pool[Math.floor(Math.random()*pool.length)].click()
 }
}
function render(){
 window.onscroll=null
 entries=posts.map(p=>en?{...p,...p.en}:p)
 document.documentElement.lang=en?'en':'zh-CN'
 const hash=location.hash.slice(1),p=entries.find(x=>'post/'+x.id===hash)
 document.querySelectorAll('nav a').forEach((a,i)=>{
  a.textContent=tr(['手记','摄影墙','地点','归档','关于'],['Journal','Photos','Places','Archive','About'])[i]
  a.classList.toggle('on',a.hash===(p?'':location.hash))
 })
 $('#lang').textContent=tr('EN','中文')
 $('#find').ariaLabel=tr('搜索','Search')
 $('#theme').ariaLabel=tr('切换明暗主题','Toggle theme')
 $('input').placeholder=tr('搜索照片、地点或手记','Search photos, places or stories')
 $('#original').textContent=tr('原图','Original')
 $('#exit').ariaLabel=tr('关闭','Close')
 $('#next').ariaLabel=tr('下一张','Next')
 $('#prev').ariaLabel=tr('上一张','Previous')
 document.title=(p?p.title+' · ':'')+site.name
 if(hash==='gallery')wall()
 else if(hash==='archive'||hash==='places'){
  const places=hash==='places'
  const key=x=>places?(x.location||tr('未标注','Unspecified')):x.date.slice(0,4)
  const keys=[...new Set(entries.map(key))]
  if(places)keys.sort((a,b)=>a.split(',').pop().localeCompare(b.split(',').pop()))
  main.innerHTML='<article class="index"><h1>'+ (places?tr('地点','Places'):tr('归档','Archive'))+'</h1>'+keys.map(y=>'<h2>'+esc(y)+'</h2>'+entries.filter(x=>key(x)===y).map(row).join('')).join('')+'</article>'
 }else if(hash==='about')main.innerHTML='<article><h1>'+esc(en&&site.title_en||site.title)+'</h1>'+paragraphs(en&&site.about_en||site.about)+'</article>'
 else if(p){
  essay(p)
 }else if(entries.length){
  const latest=entries[0]
  main.innerHTML=feature(latest)+'<div class="story" hidden>'+latest.html+'</div>'
  gallery(undefined,latest.camera)
  if(entries.length>1){
   const rest=entries.slice(1)
   const tags=[...new Set(rest.map(x=>x.tag))]
   main.insertAdjacentHTML('beforeend','<div class="bar"><h2>'+tr('往期手记','Past journals')+'</h2><div class="filters"></div></div><section class="grid"></section>')
   function draw(tag){
    $('.grid').innerHTML=rest.filter(x=>!tag||x.tag===tag).map(x=>'<a class="card" href="#post/'+x.id+'"><img loading="lazy" src="'+esc(x.img)+'" alt="">'+dateLine(x)+'<h3>'+esc(x.headline)+'</h3></a>').join('')
    for(const b of $('.filters').children)b.setAttribute('aria-pressed',b.value===tag)
   }
   if(tags.length>1)for(const label of ['',...tags]){
    const b=document.createElement('button')
    b.value=label;b.textContent=label||tr('全部','All');b.onclick=()=>draw(label)
    $('.filters').append(b)
   }
   draw('')
  }
  const picks=library().filter(img=>img.getAttribute('src')!==latest.img).slice(0,3)
  if(picks.length){
   main.insertAdjacentHTML('beforeend','<section class="selection"><div><h2>'+tr('影像选集','Selected photographs')+'</h2><a href="#gallery">'+tr('全部照片','All photos')+'</a></div><div class="strip"></div></section>')
   picks.forEach(img=>{
    const a=document.createElement('a')
    a.href='#gallery';img.loading='lazy';a.append(img)
    a.onclick=e=>{e.preventDefault();pending=img.src;location.hash='gallery'}
    $('.strip').append(a)
   })
  }
 }else main.innerHTML='<p>'+tr('暂无作品','No stories yet')+'</p>'
}
let pending=''
$('#lang').onclick=()=>{en=!en;try{localStorage.setItem('photo-language',en?'en':'zh')}catch{}render()}
window.onhashchange=()=>{
 $('#viewer').close()
 render()
 scrollTo(0,0)
 if(pending){
  const target=Array.from(document.querySelectorAll('.wall img')).find(x=>x.src===pending)
  pending=''
  if(target)target.click()
 }
}
render()
function search(){
 const q=$('input').value.trim().toLowerCase()
 $('dialog section').innerHTML=entries.filter(p=>[p.title,p.headline,p.tag,p.body,p.location,p.html.replace(/<[^>]*>/g,' '),...p.tags].join(' ').toLowerCase().includes(q)).map(row).join('')||'<p>'+tr('未找到相关手记','No matches')+'</p>'
}
$('#find').onclick=()=>{$('input').value='';search();dialog.showModal()}
$('input').oninput=search
dialog.onclick=e=>{if(e.target.closest('a')||e.target===dialog)dialog.close()}

function gallery(collection,camera){
 const viewer=$('#viewer'),stage=$('.stage'),photo=$('.stage img')
 const photos=collection||Array.from(document.querySelectorAll('.story img'))
 let current=0,timer,tapTimer,fit=1,x=0,y=0,serial=0
 const film=$('#film'), pointers=new Map()
 const label=(id,name)=>{const b=$(id);b.title=name;b.setAttribute('aria-label',name)}
 label('#zoom',tr('放大','Zoom in'))
 label('#info',tr('拍摄信息','Photo details'))
 label('#expand',tr('全屏','Full screen'))
 label('#exit',tr('关闭','Close'))
 label('#prev',tr('上一张','Previous'))
 label('#next',tr('下一张','Next'))
 viewer.setAttribute('aria-label',tr('照片浏览','Photo viewer'))
 const screenBox=$('#photo-screen'),expand=$('#expand')
 const nativeActive=()=>document.fullscreenElement===screenBox
 const available=()=>document.fullscreenEnabled&&typeof screenBox.requestFullscreen==='function'
 let immersive=false
 function syncScreen(){
  const full=viewer.open&&(nativeActive()||immersive)
  viewer.classList.toggle('screen-mode',full)
  expand.setAttribute('aria-pressed',String(full))
  label('#expand',full?tr('退出全屏','Exit full screen'):available()?tr('全屏','Full screen'):tr('铺满窗口','Fill window'))
  if(!viewer.open)return
  pointers.clear()
  fit=1;x=y=0
  place()
  wake()
 }
 async function switchScreen(){
  if(expand.disabled||!viewer.open)return
  expand.disabled=true
  const leaving=nativeActive()
  try{
   if(leaving)await document.exitFullscreen()
   else if(immersive)immersive=false
   else if(available()){
    await screenBox.requestFullscreen()
    if(!viewer.open&&nativeActive())await document.exitFullscreen()
   }else immersive=true
  }catch{
   if(!leaving&&viewer.open)immersive=true
  }finally{
   expand.disabled=false
   syncScreen()
  }
 }
 viewer.oncancel=e=>{
  if(nativeActive()||immersive||expand.disabled){
   e.preventDefault()
   switchScreen()
  }
 }
 expand.onclick=switchScreen

 function wake(){
  clearTimeout(timer)
  viewer.classList.remove('idle')
  if(viewer.open)timer=setTimeout(()=>{
   if(!pointers.size&&!viewer.classList.contains('details')&&!viewer.matches('.keyboard'))viewer.classList.add('idle')
  },3200)
 }
 viewer.onpointermove=e=>{viewer.classList.remove('keyboard');if(e.pointerType==='mouse')wake()}
 viewer.onfocusin=wake
 viewer.onclick=e=>{if(e.target===viewer||e.target===screenBox)wake()}
 function place(){
  const w=stage.clientWidth,h=stage.clientHeight
  const ratio=photo.naturalWidth/(photo.naturalHeight||1)||1.5
  const mx=Math.max(0,(Math.min(w,h*ratio)*fit-w)/2),my=Math.max(0,(Math.min(h,w/ratio)*fit-h)/2)
  x=Math.max(-mx,Math.min(mx,x));y=Math.max(-my,Math.min(my,y))
  photo.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+fit+')'
  viewer.classList.toggle('magnified',fit>1)
  label('#zoom',fit>1?tr('适应窗口','Fit image'):tr('放大','Zoom in'))
 }
 function scaleTo(value,point,from=point){
  const r=stage.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2
  const next=Math.max(1,Math.min(6,value))
  x=(point?point.x-cx:0)-(from?from.x-cx-x:-x)*next/fit
  y=(point?point.y-cy:0)-(from?from.y-cy-y:-y)*next/fit
  fit=next;place()
 }
 function toggle(point){scaleTo(fit>1?1:2.25,point);wake()}
 function thumbnails(){
  film.replaceChildren()
  film.hidden=photos.length<2
  if(film.hidden)return
  for(const [i,img] of photos.entries()){
   const b=document.createElement('button'),mini=new Image()
   mini.alt='';mini.loading='lazy';mini.src=img.src
   b.append(mini)
   b.setAttribute('aria-label',tr('查看第 '+(i+1)+' 张','Photo '+(i+1)))
   b.onclick=()=>show(i)
   film.append(b)
  }
 }
 function show(i){
  const opening=!viewer.open
  const token=++serial
  current=(i+photos.length)%photos.length
  const img=photos[current],full=img.dataset.full||img.src
  clearTimeout(tapTimer)
  pointers.clear()
  $('#notice').textContent=''
  if(opening){
   thumbnails()
   viewer.classList.remove('details')
   $('#info').setAttribute('aria-pressed','false')
   viewer.showModal()
   document.addEventListener('fullscreenchange',syncScreen)
   syncScreen()
   window.addEventListener('resize',place)
  }
  fit=1;x=y=0;place()
  photo.onload=place
  photo.alt=img.alt
  photo.src=img.src
  if(full!==img.src){
   const hd=new Image()
   hd.onload=()=>{if(serial===token&&viewer.open)photo.src=full}
   hd.onerror=()=>{if(serial===token)$('#notice').textContent=tr('高清图暂不可用，正在显示预览图','Showing preview · original unavailable')}
   hd.src=full
  }
  const link=$('#original')
  link.href=full
  if(full.startsWith('data:')){
   link.download='photo-'+(current+1)+'.webp'
   link.textContent=tr('保存原图','Save photo')
  }else{
   link.removeAttribute('download')
   link.textContent=tr('查看原图','Original')
  }
  const details=[img.dataset.camera||camera,img.dataset.exif].filter(Boolean)
  $('#caption').innerHTML='<span>'+esc(img.title||img.alt)+'</span>'+details.map(t=>'<small>'+esc(t)+'</small>').join('')
  $('#info').hidden=false
  $('#number').textContent=(current+1)+' / '+photos.length
  $('#prev').hidden=$('#next').hidden=photos.length<2
  if(film.children.length){
   const old=film.querySelector('[aria-current=true]')
   if(old)old.removeAttribute('aria-current')
   const b=film.children[current]
   b.setAttribute('aria-current','true')
   film.scrollLeft=b.offsetLeft-(film.clientWidth-b.offsetWidth)/2
  }
  wake()
 }
 viewer.onclose=()=>{
  clearTimeout(timer);clearTimeout(tapTimer);serial++
  window.removeEventListener('resize',place)
  viewer.classList.remove('idle','magnified','details')
  pointers.clear()
  film.replaceChildren()
  viewer.classList.remove('keyboard')
  document.removeEventListener('fullscreenchange',syncScreen)
  immersive=false
  viewer.classList.remove('screen-mode')
  if(nativeActive())document.exitFullscreen().catch(()=>{})
  if(!collection&&photos.length)select(current)
 }
 let select
 if(!collection){
 const cover=$('.cover')
 select=function(i){
  current=i
  const img=photos[i]
  cover.src=img.src
  cover.alt=img.alt
  $('.credit span').textContent=img.title||img.alt
  $('.credit b').textContent=String(i+1).padStart(2,'0')+' / '+String(photos.length).padStart(2,'0')
 }
 $('.switch').hidden=photos.length<2
 $('#back').onclick=()=>select((current+photos.length-1)%photos.length)
 $('#forth').onclick=()=>select((current+1)%photos.length)
 let startX=0
 cover.ontouchstart=e=>startX=e.touches[0].clientX
 cover.ontouchend=e=>{
  const dx=e.changedTouches[0].clientX-startX
  if(photos.length>1&&Math.abs(dx)>55)(dx<0?$('#forth'):$('#back')).click()
 }
 if(photos.length){
  const idx=photos.findIndex(img=>img.src===cover.src)
  if(idx>=0)select(idx)
  cover.tabIndex=0
  cover.setAttribute('role','button')
  cover.onclick=()=>show(current)
  cover.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();show(current)}}



 }
 }
 photos.forEach((img,i)=>{
  if(img.title&&!collection){
   const caption=document.createElement('span')
   caption.className='legend'
   caption.textContent=img.title
   img.after(caption)
  }
  img.loading=img.closest('.wall')&&i<3?'eager':'lazy'
  img.tabIndex=0
  img.setAttribute('role','button')
  img.setAttribute('aria-label',tr('查看大图 ','View ')+(img.alt||i+1))
  img.onclick=e=>{e.preventDefault();show(i)}
  img.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();show(i)}}
 })
 $('#exit').onclick=()=>viewer.close()
 $('#prev').onclick=()=>show(current-1)
 $('#next').onclick=()=>show(current+1)
 $('#zoom').onclick=()=>toggle()
 $('#info').onclick=()=>{
  const visible=viewer.classList.toggle('details')
  $('#info').setAttribute('aria-pressed',String(visible));wake()
 }
 viewer.onkeydown=e=>{
  viewer.classList.toggle('keyboard',e.key==='Tab')
  wake()
  if(e.ctrlKey||e.metaKey||e.altKey)return
  switch(e.key){
   case 'f':case 'F':if(!e.repeat)switchScreen();break
   case 'ArrowLeft':show(current-1);break
   case 'ArrowRight':show(current+1);break
   case '+':case '=':scaleTo(fit*1.4);break
   case '-':scaleTo(fit/1.4);break
   case '0':scaleTo(1);break
   case 'i':$('#info').click();break
   default:return
  }
  e.preventDefault()
 }
 stage.onwheel=e=>{
  e.preventDefault()
  scaleTo(fit*Math.exp(-Math.max(-150,Math.min(150,e.deltaY))*.003),{x:e.clientX,y:e.clientY})
  wake()
 }
 let start,moved,multi,lastTap=0,tapPoint
 const point=e=>({x:e.clientX,y:e.clientY})
 const centre=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2})
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 stage.onpointerdown=e=>{
  if(e.button!==0)return
  if(!pointers.size){start=point(e);moved=false;multi=false}
  pointers.set(e.pointerId,point(e))
  if(pointers.size>1){multi=true;clearTimeout(tapTimer);lastTap=0}
  stage.setPointerCapture(e.pointerId)
 }
 stage.onpointermove=e=>{
  if(!pointers.has(e.pointerId))return
  const before=[...pointers.values()],a=pointers.get(e.pointerId),b=point(e)
  pointers.set(e.pointerId,b)
  if(pointers.size===2){
   const now=[...pointers.values()]
   scaleTo(fit*dist(...now)/Math.max(1,dist(...before)),centre(...now),centre(...before))
  }else if(pointers.size===1){
   if(dist(start,b)>6)moved=true
   if(fit>1){x+=b.x-a.x;y+=b.y-a.y;place()}
  }
 }
 stage.onpointercancel=()=>{pointers.clear();lastTap=0}
 stage.onpointerup=e=>{
  if(!pointers.delete(e.pointerId)||multi)return
  const b=point(e),dx=b.x-start.x,dy=b.y-start.y
  if(moved||dist(start,b)>6){
   if(fit===1&&Math.abs(dx)>48&&Math.abs(dx)>1.3*Math.abs(dy))show(current+(dx<0?1:-1))
   else if(fit===1&&dy>100&&dy>1.5*Math.abs(dx))viewer.close()
   return
  }
  if(e.pointerType==='mouse'){toggle(b);return}
  if(Date.now()-lastTap<300&&dist(tapPoint,b)<36){
   clearTimeout(tapTimer);lastTap=0;toggle(b)
  }else{
   lastTap=Date.now();tapPoint=b
   clearTimeout(tapTimer)
   tapTimer=setTimeout(()=>{
    if(viewer.classList.contains('idle'))wake()
    else viewer.classList.add('idle')
   },300)
  }
 }
}
