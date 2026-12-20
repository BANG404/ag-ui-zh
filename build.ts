import {marked} from 'marked'
import hljs from 'highlight.js'
import {readFileSync,existsSync,writeFileSync} from 'node:fs'
const read=(p:string)=>readFileSync(p,'utf8')
const ids=[...read('llms.txt').matchAll(/\(https:\/\/docs\.ag-ui\.com\/([^)]+)\.md\)/g)].map(m=>m[1])
const a2uiIds=["a2ui", "a2ui/built-with-a2ui", "a2ui/concepts/actions-and-functions", "a2ui/concepts/catalogs", "a2ui/concepts/data-binding", "a2ui/concepts/glossary", "a2ui/concepts/inference-formats", "a2ui/concepts/messages", "a2ui/concepts/overview", "a2ui/concepts/sdks", "a2ui/ecosystem/extensions", "a2ui/ecosystem/renderers", "a2ui/get-help", "a2ui/guides/a2ui-in-mcp-apps", "a2ui/guides/a2ui-over-mcp", "a2ui/guides/agent-integration", "a2ui/guides/authoring-universal-components", "a2ui/guides/client-integration", "a2ui/guides/decision-models", "a2ui/guides/defining-a-catalog", "a2ui/guides/extending-the-agent-sdk", "a2ui/guides/macros", "a2ui/guides/mcp-apps-in-a2ui", "a2ui/guides/mcp-catalog", "a2ui/guides/mcp-overview", "a2ui/quickstart", "a2ui/quickstart/agent", "a2ui/quickstart/agent/mobile", "a2ui/quickstart/agent/web", "a2ui/quickstart/decision-models", "a2ui/quickstart/decision-models/agent/card-dealer", "a2ui/quickstart/decision-models/agent/typeahead", "a2ui/quickstart/step-by-step", "a2ui/roadmap", "a2ui/specification/v0.9.1-a2ui", "a2ui/specification/v0.9.1-a2ui-extension-specification", "a2ui/specification/v0.9.1-basic-catalog-implementation-guide", "a2ui/specification/v0.9.1-evolution-guide", "a2ui/specification/v0.9.1/schemas", "a2ui/specification/v1.0-a2ui", "a2ui/specification/v1.0-a2ui-extension-specification", "a2ui/specification/v1.0-basic-catalog-implementation-guide", "a2ui/specification/v1.0-evolution-guide", "a2ui/specification/v1.0-mcp-extension-specification", "a2ui/specification/v1.0/schemas", "a2ui/when-to-use-a2ui"]
ids.splice(ids.indexOf('integrations/google-adk-js')+1,0,'integrations/omnara',...a2uiIds)
const slug=(s:string)=>s.toLowerCase().replace(/<[^>]*>|&\w+;|[^\p{L}\p{N}\s_-]/gu,'').trim().replace(/\s+/g,'-')
const routes=new Map(ids.map(s=>[s.replace(/\/index$/,''),s]))
routes.set('drafts/reasoning','concepts/reasoning')
const esc=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function group(s:string){
 const [a,b,c]=s.split('/')
 if(a=='spec')return b=='draft'?'协议规范 · 草案':'协议规范 · 1.0'
 if(a=='sdk')return ({js:'JavaScript',dotnet:'.NET',python:'Python'})[b]+' · '+(c.match(/encoder|proto/) && b=='js'?'编解码':c)
 if(a=='a2ui')return 'A2UI · '+({concepts:'核心概念',guides:'集成指南',quickstart:'快速入门',specification:'协议规范',ecosystem:'生态',roadmap:'路线图'}[b]||'概览')
 return ({a2ui:'外部资源',quickstart:'快速入门',concepts:'核心概念',integrations:'框架集成',drafts:'提案',tutorials:'教程',development:'项目与社区',support:'项目与社区',openbot:'应用与迁移','migrating-to-1-0':'应用与迁移','talk-to-us':'应用与迁移'})[a]||'开始阅读'
}
const pages=ids.map(id=>{
 const src=(lang:string)=>read(lang+'/'+id+'.md').replace(/\r/g,'').replace(/\n+[^\n]*\[Mintlify\]\(https:\/\/mintlify.com\).*$/s,'').trim()
 const en=src('en'),zh=existsSync('zh/'+id+'.md')?src('zh'):en
 const anchors:string[]=[]
 function render(raw:string,cn:boolean){
  let i=0
  const renderer=new marked.Renderer()
  renderer.code=({text,lang})=>{
   const name=lang?.split(/\s/)[0]||''
   if(name=='mermaid')return '<div class="diagram"><pre class="mermaid">'+esc(text.replace('Run 2 begins; resume','Run 2 begins, resume'))+'</pre></div>'
   const code=hljs.getLanguage(name)?hljs.highlight(text,{language:name,ignoreIllegals:true}).value:esc(text)
   return '<section><div>'+esc(name)+'<button class="copy">复制</button></div><pre><code class="hljs">'+code+'</code></pre></section>'
  }
  renderer.heading=function({tokens,depth}){
   const t=this.parser.parseInline(tokens)
   const key=slug(t)
   if(!cn){let k=key,n=1;while(anchors.includes(k))k=key+'-'+n++;anchors.push(k)}
   const anchor=anchors[i]||key
   const d=i++===0?1:Math.max(2,depth)
   return '<h'+d+' id="'+anchor+'">'+t+'</h'+d+'>'
  }
  raw=raw.replace(/<video width=[\s\S]*?<\/video>/g,'<video src="assets/dojo.mp4" controls muted preload="metadata"></video>')
  let html=marked.parse(raw,{renderer,async:false}) as string
  html=html.replace(/href="([^"]*)"/g,(all,href)=>{
   if(!href)return ''
   href=href.replace('subscriber.md#state-management','subscriber.md#state-change-handlers').replace('subscriber.md#usage-examples','subscriber.md#adding-subscribers-to-agents')
   if(href.startsWith('#'))return 'href="#/'+id+href+'"'
   const isAg = href.startsWith('https://docs.ag-ui.com/')
   const isA2 = href.startsWith('https://a2ui.org/') || (id.startsWith('a2ui') && href.startsWith('/'))
   if(!isAg && !isA2)return all
   const base = isAg ? 'https://docs.ag-ui.com/' : 'https://a2ui.org/'
   let path=href.startsWith('/')?href.slice(1):href.slice(base.length)
   const [rawPath,hash]=path.split('#')
   path=rawPath.replace(/\.md$/,'').replace(/\/index$/,'').replace(/\/$/,'')
   if(isAg && path.endsWith('schema.json'))return 'href="assets/'+path.replaceAll('/','-')+'"'
   if(isAg && path=='llms-full.txt')return 'href="full.txt"'
   const target=routes.get((isA2?'a2ui/':'')+path)
   return target?'href="#/'+target+(hash?'#'+hash:'')+'"':all
  }).replace(/src="https:[^"]*\/([^/"]+\.(?:png|gif|mp4))[^"]*"/g,(m,file)=>'src="assets/'+(file=='Dojo-overview.mp4'?'dojo.mp4':file)+'"')
  .replace(/<video ([^>]+)\/>/g,'<video $1 controls></video>').replace(/autoPlay/gi,'preload="metadata"')
  .replace(/<blockquote>\s*<p>\[!(NOTE|WARNING|TIP)\]<\/p>/gi,(_,x)=>'<blockquote><b>'+({NOTE:'说明',WARNING:'注意',TIP:'提示'})[x.toUpperCase()]+'</b>')
  .replaceAll('[card] ','').replace(/<table>/g,'<div class="table"><table>').replaceAll('</table>','</table></div>')
  .replace(/<h1([^>]*)>([^<]+)<\/h1>([\s\S]*?)<h2[^>]*>\2<\/h2>/,'<h1$1>$2</h1>$3')
  if(id=='drafts/overview')html+='<small>译注：官网旧版推理草案链接已失效，本地链接指向现行推理文档。</small>'
  if(['sdk/js/encoder','sdk/js/proto'].includes(id))html+='<blockquote>译注：官方此页只有标题，尚无正文。</blockquote>'
  return html
 }
 const english=render(en,false),chinese=render(zh,true)
 const title=zh.split('\n')[0].replace(/^# /,'').replaceAll('`','')
 return {id,group:group(id),title,en:english,zh:chinese}
})
const targets=new Map(pages.map(p=>[p.id,p]))
const missing=new Set()
for(const p of pages)for(const m of p.zh.matchAll(/href="#\/([^"#]+)(?:#([^"]+))?"/g)){
 const dest=targets.get(m[1])
 if(!dest||m[2]&&!dest.zh.includes('id="'+m[2]+'"'))missing.add(m[0])
}
console.log(pages.length,missing)
writeFileSync('assets/pages.js','const pages='+JSON.stringify(pages)+';')


