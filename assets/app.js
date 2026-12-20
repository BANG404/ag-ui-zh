const $=s=>document.querySelector(s)
const search=$('#search'),nav=$('#nav'),content=$('#content'),toc=$('#toc')
let lang='zh',page,heads=[],diagramLib
const index=pages.map(p=>{
 const t=document.createElement('template')
 t.innerHTML=p.zh+p.en
 return (p.group+' '+p.title+' '+p.id+' '+t.content.textContent).toLowerCase()
})
function drawNav(){
 const q=search.value.trim().toLowerCase()
 nav.replaceChildren()
 let group=''
 pages.forEach((p,i)=>{
  if(!index[i].includes(q))return
  if(group!==p.group){
   const b=document.createElement('b');b.textContent=group=p.group;nav.append(b)
  }
  const a=document.createElement('a')
  a.href='#/'+p.id;a.textContent=p.title
  if(p===page)a.className='active'
  if(q){const s=document.createElement('small');s.textContent=p.id;a.append(s)}
  nav.append(a)
 })
 if(!nav.children.length)nav.textContent='未找到匹配的文档'
 if(!q&&nav.querySelector('.active')){
  const a=nav.querySelector('.active'),r=a.getBoundingClientRect(),n=nav.getBoundingClientRect()
  if(r.bottom>n.bottom||r.top<n.top)nav.scrollTop+=r.top-n.top-n.height/3
 }
}
function drawToc(){
 heads=[...content.querySelectorAll('h2,h3')]
 toc.innerHTML=heads.length?'<b>本页目录</b>':''
 for(const h of heads){
  const a=document.createElement('a')
  a.textContent=h.textContent;a.href='#/'+page.id+'#'+h.id
  if(h.tagName==='H3')a.className='sub'
  toc.append(a)
 }
 toc.scrollTop=0
}
let current
function mark(){
 const i=heads.findLastIndex(h=>h.getBoundingClientRect().top<125)
 const a=toc.children[i+1]
 if(current===a)return
 current?.classList.remove('current')
 current=a
 if(i<0||!a)return
 a.classList.add('current')
 if(a.offsetTop<toc.scrollTop||a.offsetTop>toc.scrollTop+toc.clientHeight-45)toc.scrollTop=a.offsetTop-80
}
function diagrams(){
 const nodes=[...content.querySelectorAll('.mermaid')]
 if(!nodes.length)return
 if(!diagramLib)diagramLib=new Promise(resolve=>{
  const s=document.createElement('script');s.src='assets/mermaid.min.js'
  s.onload=()=>{mermaid.initialize({startOnLoad:false,securityLevel:'strict',theme:'neutral',flowchart:{htmlLabels:false},suppressErrorRendering:true});resolve()}
  document.head.append(s)
 })
 diagramLib.then(async()=>{
  for(const n of nodes){
   if(!n.isConnected)continue
   const code=n.textContent
   try{const {svg}=await mermaid.render('d'+crypto.randomUUID(),code);n.innerHTML=svg}
   catch(e){n.textContent=code;console.warn(String(e))}
  }
 })
}
function render(force=false){
 const [id,anchor]=location.hash.slice(2).split('#')
 const p=pages.find(x=>x.id===id)||pages[0]
 document.body.classList.remove('open')
 if(p!==page||force){
  page=p;document.title=p.title+' · AG-UI 中文文档'
  $('#source').href=page.id.startsWith('a2ui')?'https://a2ui.org/'+page.id.slice(5).replace(/^\//,''):'https://docs.ag-ui.com/'+page.id.replace(/\/index$/,'')
  $('#crumb').textContent=page.group
  $('#language').textContent=lang==='zh'?'EN 原文':'中文译文'
  content.lang=lang==='zh'?'zh-CN':'en'
  content.innerHTML=page[lang]
  const i=pages.indexOf(page)
  $('#pager').innerHTML=[pages[i-1],pages[i+1]].map((item,j)=>item?'<a class="'+(j?'next':'prev')+'" href="#/'+item.id+'"><small>'+(j?'下一篇 →':'← 上一篇')+'</small>'+item.title+'</a>':'').join('')
  drawNav();drawToc();diagrams()
 }
 const target=anchor&&document.getElementById(decodeURIComponent(anchor))
 if(target)target.scrollIntoView()
 else window.scrollTo(0,0)
 mark()
}
$('#language').onclick=()=>{lang=lang==='zh'?'en':'zh';render(true)}
$('#menu').onclick=()=>{document.body.classList.toggle('open');drawNav()}
search.oninput=()=>{nav.scrollTop=0;drawNav()}
nav.onclick=e=>{if(e.target.closest('a')){document.body.classList.remove('open');search.value='';setTimeout(drawNav,0)}}
document.addEventListener('keydown',e=>{
 if(e.key==='/'&&e.target!==search){e.preventDefault();document.body.classList.add('open');search.focus()}
 if(e.key==='Escape'){search.value='';drawNav();search.blur();document.body.classList.remove('open')}
 if(e.key==='Enter'&&e.target===search)nav.querySelector('a')?.click()
})
content.addEventListener('click',async e=>{
 if(!e.target.matches('.copy'))return
 const b=e.target
 try{await navigator.clipboard.writeText(b.closest('section').querySelector('code').textContent);b.textContent='已复制'}
 catch{b.textContent='请手动复制'}
 setTimeout(()=>b.textContent='复制',1600)
})
window.addEventListener("load",()=>{toc.scrollTop=0;mark()});window.addEventListener('hashchange',()=>render())
window.addEventListener('scroll',mark,{passive:true})
history.scrollRestoration='manual'
render()
