from pathlib import Path
import re,collections
fences=r'(?ms)^ *```[^\n]*\n.*?^ *``` *$'
pages=list(Path('en').rglob('*.md'))
total=0
for f in pages:
 a=f.read_text(encoding='utf8');b=(Path('zh')/f.relative_to('en')).read_text(encoding='utf8')
 total+=len(re.findall(fences,a))
 if re.findall(fences,a)!=re.findall(fences,b):print('code',f)
 a,b=[re.sub(fences,'',x) for x in [a,b]]
 def urls(s):return collections.Counter(re.findall(r'\]\(([^)]*)\)',s))
 if urls(a)!=urls(b):print('urls',f,list((urls(a)-urls(b)).keys())[:3],list((urls(b)-urls(a)).keys())[:3])
 if len(re.findall('^#+ ',a,re.M))!=len(re.findall('^#+ ',b,re.M)):print('heading',f)
 for l in b.splitlines():
  t=re.sub(r'`[^`]*`|https?://\S+','',l)
  if re.search(r'(?:[a-zA-Z]{2,} ){4,}',t) and not re.search('[一-龥]',t):print('en',f,t[:70])
print(len(pages),total)
