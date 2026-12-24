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
fix=json.load(open('/home/claude/i18n/dict_fix.json',encoding='utf8'))
NUM=re.compile(r'\d+(?:[.,:/]\d+)*')
numpats=[]
for k,v in fix['full'].items():
    put(k,v)
    nk=NUM.findall(k); ne=NUM.findall(v)
    if nk and len(nk)==len(ne):
        parts=NUM.split(k); src='^'+r'([\d.,:/]+)'.join(re.escape(p) for p in parts)+'$'
        it=iter(range(1,len(ne)+1)); en=NUM.sub(lambda m:'$%d'%next(it),v)
        numpats.append([src,en])
for k,v in fix['frag'].items(): put(k,v,True)
for k,v in VOCAB.items(): put(k,v)
pats.extend(numpats)
pats.append([r'^(\d+) จาก (\d+) รายการ$','$1 of $2 items'])
pats.append([r'^พขร\. ','Driver: '])
pats.append([r'^ตรวจ (\d{1,2}:\d{2}) · ','Inspected $1 · '])
pats.append([r'^เติม (\d{1,2}:\d{2}) · ','Refueled $1 · '])
pats.append([r'^ออก (\d{1,2}:\d{2}) · กลับ (\d{1,2}:\d{2})$','Out $1 · Back $2'])
pats.append([r'^ออก (\d{1,2}:\d{2})$','Out $1'])
pats.sort(key=lambda p:-len(p[0]))
FORCE=set('สมชาย วิชัย ประเสริฐ ธนากร อนุชา สุรศักดิ์ กิตติ วีระ เอกชัย พงษ์ศักดิ์ สมศักดิ์ ณัฐพล ใจดี แก้วมณี มั่นคง ศรีสุข บุญมา คำแก้ว ทองดี ปัญญาดี พรมมา จันทร์เพ็ง รักษา วงศ์ษา'.split())
NOSUB={'รายการ','ทะเบียน','จุดหมาย'}
subs=sorted([k for k,v in exact.items() if v!='' and k not in NOSUB and (len(k)>=6 or k in FORCE)],key=lambda k:-len(k))
gloss=sorted([[k,v] for k,v in GLOSS.items()],key=lambda kv:-len(kv[0]))
data={'exact':exact,'subs':subs,'pats':pats,'gloss':gloss}
ENGINE=open('/home/claude/i18n/engine.js',encoding='utf8').read().replace("/*__EN_CSS__*/''",json.dumps(open('/home/claude/i18n/en.css',encoding='utf8').read())).replace("/*__COMMON_CSS__*/''",json.dumps(open('/home/claude/i18n/common.css',encoding='utf8').read()))
out='/* SAND i18n (TH→EN display layer). Generated — do not edit by hand. */\n(function(){\nvar DICT='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n'+ENGINE+'\n})();\n'
open('/home/claude/_chk/js/i18n.js','w',encoding='utf8').write(out)
print('exact',len(exact),'subs',len(subs),'pats',len(pats),'gloss',len(gloss),'size KB',len(out.encode('utf8'))//1024)
