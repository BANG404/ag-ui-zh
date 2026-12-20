const {chromium}=require('playwright-core'),{pathToFileURL}=require('url'),assert=require('assert')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
 const tab=await browser.newPage({viewport:{width:1440,height:900}})
 tab.setDefaultTimeout(3500)
 const errors=[]
 tab.on('pageerror',e=>errors.push(e.message))
 tab.on('console',m=>{if(['error','warning'].includes(m.type()))errors.push(m.text().slice(0,220))})
 tab.on('requestfailed',r=>{if(!r.url().endsWith('.mp4')||r.failure()?.errorText!=='net::ERR_ABORTED')errors.push([r.url(),r.failure()])})
 await tab.goto(pathToFileURL(require('path').resolve('index.html')).href)
 await tab.waitForSelector('h1')
 assert(await tab.evaluate(()=>document.querySelector('video').readyState>0&&heads.at(-1).getBoundingClientRect().top>0))
  assert.equal(await tab.locator('nav a').count(),117)
 await tab.click('#language');assert.equal(await tab.textContent('h1'),'AG-UI Overview')
 await tab.click('#language')
 await tab.fill('#search','Omnara 快速入门')
 await tab.press('#search','Enter')
 await tab.waitForFunction(()=>location.hash==='#/integrations/omnara')
 await tab.locator('#toc a').first().click()
 console.log(tab.url(),await tab.textContent('h1'))
 await tab.setViewportSize({width:390,height:844})
 await tab.click('#menu')
 await tab.click('nav a[href="#/concepts/architecture"]')
 await tab.waitForSelector('article .mermaid svg')
 console.log('mobile',await tab.evaluate(()=>[innerWidth,document.documentElement.scrollWidth]))
 const checks=await tab.evaluate(()=>{
 let problems=[],images=new Set(),links=new Set(),diagrams=0
 for(const p of pages){
 const t=document.createElement('template')
 t.innerHTML=p.zh
 const dom=t.content
 for(const el of dom.querySelectorAll('a[href^="#/"]')){
   const [id,anchor]=el.getAttribute('href').slice(2).split('#')
   const dest=pages.find(a=>a.id===id)
   if(!dest||anchor&&!dest.zh.includes('id="'+anchor+'"'))problems.push(el.href)
 }
 if(dom.querySelector('video h2,video p,video h3'))problems.push('hidden '+p.id)
 for(const a of dom.querySelectorAll('[src]'))images.add(a.getAttribute('src'))
 for(const a of dom.querySelectorAll('a[href^="https://docs.ag-ui.com"]'))links.add(a.href)
 if(!dom.querySelector('h1')||dom.querySelector('script,iframe,object,[onload],[onclick]'))problems.push(p.id)
 diagrams+=dom.querySelectorAll('.mermaid').length
 }
 return {problems,images:[...images],links:[...links],diagrams}
 })
 console.log(checks);console.log(await tab.evaluate(()=>[document.querySelector(".mermaid svg")?.getAttribute("viewBox"),document.querySelector(".mermaid svg")?.outerHTML.includes("NaN")]))
 assert.deepStrictEqual(checks.problems,[]);assert.deepStrictEqual(checks.links,[]);assert.deepStrictEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
