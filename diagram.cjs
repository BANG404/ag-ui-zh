const {chromium}=require('playwright-core')
;(async()=>{
const browser=await chromium.launch({channel:'chrome'})
try{
 const tab=await browser.newPage()
 await tab.goto(require('url').pathToFileURL(require('path').resolve('index.html')).href+'#/concepts/architecture')
 await tab.waitForSelector('.mermaid svg',{timeout:3000})
 console.log(await tab.evaluate(async()=>{
 const codes=new Map()
 for(const p of pages){
  const t=document.createElement('template')
  t.innerHTML=p.zh
  for(const d of t.content.querySelectorAll('.mermaid'))codes.set(d.textContent,p.id)
 }
 let bad=[],i=0
 for(const [code,id] of codes)try{
 const {svg}=await mermaid.render('audit'+(++i),code)
 if(svg.includes('NaN'))bad.push([id,'NaN'])
 }catch(e){bad.push([id,String(e).slice(0,150)])}
 return {unique:i,bad}
 }))
}finally{await browser.close()}
})()
