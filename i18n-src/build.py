# -*- coding: utf-8 -*-
import json,re,sys
sys.path.insert(0,'/home/claude/i18n')
from vocab import VOCAB,GLOSS
th=re.compile(r'[\u0E00-\u0E7F]')
def norm(s): return re.sub(r'\s+',' ',s.replace('\\n',' ')).strip()
static=json.load(open('/home/claude/i18n/dict_static.json',encoding='utf8'))
dyn=json.load(open('/home/claude/i18n/dict_dyn.json',encoding='utf8'))
exact={}; pats=[]
def put(k,v,over=False):
    k=norm(k); v=norm(v) if v else ''
    if not k or not th.search(k) and k not in ('ช','บ','ด'): return
    if '${' in k:
        parts=re.split(r'\$\{[^}]*\}',k)
        # english placeholders in order -> $1..$n
        i=[0]
        def rep(m): i[0]+=1; return '$%d'%i[0]
        en=re.sub(r'\$\{[^}]*\}',rep,v)
        src=''
        for n,p in enumerate(parts):
            src+=re.escape(p)
            if n<len(parts)-1:
                last = (n==len(parts)-2 and parts[-1]=='')
                src+= r'(\S+)' if (last or p=='') else r'(.+?)'
        pats.append([src,en]); return
    if over or k not in exact: exact[k]=v
for k,v in static.items(): put(k,v)
for k,v in dyn.items():
    put(k,v)
    if '<br>' in k: put(k.split('<br>')[0], v.split('<br>')[0])
for k,v in json.load(open('/home/claude/i18n/dict_extra.json',encoding='utf8')).items(): put(k,v)
for k,v in VOCAB.items(): put(k,v)
pats.sort(key=lambda p:-len(p[0]))
subs=sorted([k for k,v in exact.items() if len(k)>=6 and v!=''],key=lambda k:-len(k))
gloss=sorted([[k,v] for k,v in GLOSS.items()],key=lambda kv:-len(kv[0]))
data={'exact':exact,'subs':subs,'pats':pats,'gloss':gloss}
ENGINE=open('/home/claude/i18n/engine.js',encoding='utf8').read()
out='/* SAND i18n (TH→EN display layer). Generated — do not edit by hand. */\n(function(){\nvar DICT='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n'+ENGINE+'\n})();\n'
open('/home/claude/_chk/js/i18n.js','w',encoding='utf8').write(out)
print('exact',len(exact),'subs',len(subs),'pats',len(pats),'gloss',len(gloss),'size KB',len(out.encode('utf8'))//1024)
