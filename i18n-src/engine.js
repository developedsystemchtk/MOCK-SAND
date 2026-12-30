var KEY='sand_lang';
function getParam(n){try{return new URLSearchParams(location.search).get(n);}catch(e){return null;}}
(function(){ var st=document.createElement('style'); st.id='sand-common-css'; st.textContent=/*__COMMON_CSS__*/''; (document.head||document.documentElement).appendChild(st); })();
var q=getParam('lang');
try{ if(q==='en'||q==='th') localStorage.setItem(KEY,q); }catch(e){}
var LANG='th'; try{ LANG=localStorage.getItem(KEY)||'th'; }catch(e){}
window.SAND_LANG=LANG; window.SAND_I18N_LOG=(function(){try{return localStorage.getItem('sand_i18n_debug')?{}:null;}catch(e){return null;}})();
var TH=/[\u0E00-\u0E3E\u0E40-\u0E7F]/;
var BEDATE=/(?:\d{1,2}\/(?:\d{1,2}\/)?25\d\d(?!\d)|(?<!\d)25\d\d-\d{2}-\d{2})/;

/* ───── ปุ่มสลับภาษา: แถบบางด้านบน (ไม่ทับส่วนหัวของหน้า) ───── */
function addToggle(){
  if(document.getElementById('sand-lang-bar')||!document.body) return;
  var bar=document.createElement('div'); bar.id='sand-lang-bar'; bar.setAttribute('data-no-i18n','1');
  bar.style.cssText='display:flex;justify-content:flex-end;align-items:center;gap:8px;box-sizing:border-box;width:100%;min-height:30px;padding:3px 10px;background:#14235a;color:#c9d3f0;font:600 11px/1 system-ui,Arial,sans-serif;position:relative;z-index:2147483000;';
  var lab=document.createElement('span'); lab.textContent='Language'; lab.style.cssText='opacity:.75;letter-spacing:.3px;'; bar.appendChild(lab);
  var grp=document.createElement('span'); grp.style.cssText='display:inline-flex;border-radius:999px;overflow:hidden;border:1px solid #8fa3e0;';
  ['TH','EN'].forEach(function(c){
    var a=document.createElement('button'); a.type='button'; a.textContent=c; a.setAttribute('aria-label',c==='EN'?'English':'Thai'); var on=(LANG==='en')===(c==='EN');
    a.style.cssText='border:0;margin:0;padding:5px 11px;min-width:34px;cursor:pointer;font:inherit;'+(on?'background:#fff;color:#14235a;':'background:transparent;color:#fff;');
    a.onclick=function(){ try{localStorage.setItem(KEY,c.toLowerCase());}catch(e){} var u=new URL(location.href); u.searchParams.set('lang',c.toLowerCase()); location.href=u.toString(); };
    grp.appendChild(a);
  });
  bar.appendChild(grp);
  document.body.insertBefore(bar,document.body.firstChild);
  // ถ้าหน้านี้มีส่วนหัวแบบ fixed ที่บังแถบไว้ → ย้ายไปเป็นปุ่มลอยมุมซ้ายล่างแทน
  setTimeout(function(){
    try{ var r=bar.getBoundingClientRect(); var el=document.elementFromPoint(Math.max(1,r.right-20),Math.min(window.innerHeight-1,Math.max(1,r.top+r.height/2)));
      if(el&&!bar.contains(el)&&r.top<window.innerHeight){ bar.style.cssText='position:fixed;left:8px;bottom:calc(8px + env(safe-area-inset-bottom,0px));width:auto;border-radius:999px;padding:4px 8px;background:rgba(20,35,90,.92);box-shadow:0 2px 10px rgba(0,0,0,.3);font:600 11px/1 system-ui,Arial,sans-serif;display:flex;gap:6px;align-items:center;z-index:2147483000;'; lab.style.display='none'; }
    }catch(e){}
  },600);
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',addToggle); else addToggle();
if(LANG!=='en') return;

/* ───── โหมดอังกฤษ ───── */
(function(){ var st=document.createElement('style'); st.id='sand-en-css'; st.textContent=/*__EN_CSS__*/''; (document.head||document.documentElement).appendChild(st); })();
window.SAND_YEAR_OFFSET=0;                       // วันที่เป็น ค.ศ. (SandDate)
document.documentElement.setAttribute('lang','en');

// วันที่/ตัวเลข: เปลี่ยนโลแคล th-TH → en-GB (ปฏิทินพุทธ → เกรกอเรียน)
(function(){
  function fix(l){ return (typeof l==='string'&&/^th/i.test(l))?'en-GB':l; }
  ['toLocaleDateString','toLocaleTimeString','toLocaleString'].forEach(function(m){
    var o=Date.prototype[m]; Date.prototype[m]=function(l,opt){ return o.call(this,fix(l),opt); };
    var n=Number.prototype[m]; if(n&&m==='toLocaleString') Number.prototype[m]=function(l,opt){ return n.call(this,fix(l),opt); };
  });
  var DTF=Intl.DateTimeFormat; Intl.DateTimeFormat=function(l,o){ return new DTF(fix(l),o); }; Intl.DateTimeFormat.prototype=DTF.prototype; Intl.DateTimeFormat.supportedLocalesOf=DTF.supportedLocalesOf;
  var NF=Intl.NumberFormat; Intl.NumberFormat=function(l,o){ return new NF(fix(l),o); }; Intl.NumberFormat.prototype=NF.prototype; Intl.NumberFormat.supportedLocalesOf=NF.supportedLocalesOf;
})();

var MON={'ม.ค.':'Jan','ก.พ.':'Feb','มี.ค.':'Mar','เม.ย.':'Apr','พ.ค.':'May','มิ.ย.':'Jun','ก.ค.':'Jul','ส.ค.':'Aug','ก.ย.':'Sep','ต.ค.':'Oct','พ.ย.':'Nov','ธ.ค.':'Dec','มกราคม':'January','กุมภาพันธ์':'February','มีนาคม':'March','เมษายน':'April','พฤษภาคม':'May','มิถุนายน':'June','กรกฎาคม':'July','สิงหาคม':'August','กันยายน':'September','ตุลาคม':'October','พฤศจิกายน':'November','ธันวาคม':'December'};
var MONRE=new RegExp('('+Object.keys(MON).sort(function(a,b){return b.length-a.length;}).map(function(s){return s.replace(/\./g,'\\.');}).join('|')+')(\\s*)(25\\d\\d)?','g');
var CONS={'ก':'K','ข':'KH','ค':'KH','ฆ':'KH','ง':'NG','จ':'CH','ฉ':'CH','ช':'CH','ซ':'S','ฌ':'CH','ญ':'Y','ฎ':'D','ฏ':'T','ฐ':'TH','ฑ':'TH','ฒ':'TH','ณ':'N','ด':'D','ต':'T','ถ':'TH','ท':'TH','ธ':'TH','น':'N','บ':'B','ป':'P','ผ':'PH','ฝ':'F','พ':'PH','ฟ':'F','ภ':'PH','ม':'M','ย':'Y','ร':'R','ล':'L','ว':'W','ศ':'S','ษ':'S','ส':'S','ห':'H','ฬ':'L','อ':'O','ฮ':'H'};

function preFix(s){
  // ทะเบียนรถ: "ฮก.1186 ชม." → "HK 1186 CM"
  s=s.replace(/([ก-ฮ]{1,3})\.(\d{1,4})\s*ชม(?:\.|(?![ก-๙]))/g,function(m,l,d){ return l.split('').map(function(c){return CONS[c]||c;}).join('')+'\u00A0'+d+'\u00A0CM'; });
  // ทะเบียนแบบตัดคำ (ไม่มี ชม.): "ฮก.1186" → "HK 1186"
  s=s.replace(/(?<![ก-๙])([ก-ฮ]{2,3})\.(\d{1,4})(?!\d)/g,function(m,l,d){ return l.split('').map(function(c){return CONS[c]||c;}).join('')+'\u00A0'+d; });
  // วันที่ พ.ศ. → ค.ศ.
  s=s.replace(/(\d{1,2})\/(\d{1,2})\/(25\d\d)/g,function(m,d,mo,y){return d+'/'+mo+'/'+(+y-543);});
  s=s.replace(/(\d{1,2})\/(25\d\d)(?!\d)/g,function(m,mo,y){return mo+'/'+(+y-543);});
  s=s.replace(/(25\d\d)-(\d{2})-(\d{2})/g,function(m,y,mo,d){return (+y-543)+'-'+mo+'-'+d;});
  s=s.replace(/พ\.ศ\.\s*(25\d\d)/g,function(m,y){return String(+y-543);});
  s=s.replace(MONRE,function(m,mn,sp,y){ return MON[mn]+(y?(sp||' ')+(+y-543):(sp||'')); });
  return s;
}
var NAMES=Object.keys(DICT.exact).filter(function(k){return /^(นาย|นาง|นางสาว|พว\.|นพ\.|พญ\.|คุณ)/.test(k)&&k.length<40;});
function fixTruncNames(s){
  return s.replace(/((?:นาย|นาง|นางสาว|พว\.|นพ\.|พญ\.|คุณ)[ก-๙]+(?: [ก-๙]*)?)…/g,function(m,t){
    for(var i=0;i<NAMES.length;i++){ var n=NAMES[i]; if(n.indexOf(t)===0&&n.length>t.length){ var en=DICT.exact[n]; var p=en.split(' '); var cut=t.indexOf(' ')>-1&&p.length>2?p.slice(0,2).join(' ')+' '+p[2].charAt(0)+'…':p.slice(0,2).join(' ')+'…'; return cut; } }
    return m; });
}
var PATS=DICT.pats.map(function(p){return [new RegExp(p[0],'g'),p[1]];});
var GLOSS=Object.create(null); DICT.gloss.forEach(function(p){ GLOSS[p[0]]=p[1]; });
var UNITS=[[/(\d[\d,.]*)\s*คัน/g,'$1 vehicles'],[/(\d[\d,.]*)\s*กม\./g,'$1 km'],[/(\d[\d,.]*)\s*ลิตร/g,'$1 L'],[/(\d[\d,.]*)\s*ล\.(?![ก-๙])/g,'$1 L'],[/(\d[\d,.]*)\s*บาท/g,'$1 THB'],[/(\d[\d,.]*)\s*ครั้ง/g,'$1 times'],[/(\d[\d,.]*)\s*รายการ/g,'$1 items'],[/(\d[\d,.]*)\s*เที่ยว/g,'$1 trips'],[/(\d[\d,.]*)\s*นาที/g,'$1 min'],[/(\d[\d,.]*)\s*วัน(?![ก-๙])/g,'$1 days'],[/(\d[\d,.]*)\s*คน(?![ก-๙])/g,'$1 people'],[/(\d{1,2}[:.]\d{2}(?::\d{2})?)\s*น\.(?![ก-๙])/g,'$1']];
var RC={'ก':'k','ข':'kh','ฃ':'kh','ค':'kh','ฅ':'kh','ฆ':'kh','ง':'ng','จ':'ch','ฉ':'ch','ช':'ch','ซ':'s','ฌ':'ch','ญ':'y','ฎ':'d','ฏ':'t','ฐ':'th','ฑ':'th','ฒ':'th','ณ':'n','ด':'d','ต':'t','ถ':'th','ท':'th','ธ':'th','น':'n','บ':'b','ป':'p','ผ':'ph','ฝ':'f','พ':'ph','ฟ':'f','ภ':'ph','ม':'m','ย':'y','ร':'r','ฤ':'rue','ล':'l','ฦ':'lue','ว':'w','ศ':'s','ษ':'s','ส':'s','ห':'h','ฬ':'l','อ':'o','ฮ':'h','ะ':'a','ั':'a','า':'a','ำ':'am','ิ':'i','ี':'i','ึ':'ue','ื':'ue','ุ':'u','ู':'u','เ':'e','แ':'ae','โ':'o','ใ':'ai','ไ':'ai','ๆ':'','ฯ':'','ฺ':'','฿':'THB'};
function romanize(s){ return s.replace(/[ก-๛]+/g,function(w){ w=w.replace(/.์/g,'').replace(/([เแโใไ])([ก-ฮ])/g,'$2$1'); var o=w.split('').map(function(c){ var d=c.charCodeAt(0)-0x0E50; if(d>=0&&d<10) return String(d); return RC[c]!==undefined?RC[c]:''; }).join(''); return o.charAt(0).toUpperCase()+o.slice(1); }); }
var cache=Object.create(null);
function tr(raw){
  if(typeof raw!=='string'||(!TH.test(raw)&&!BEDATE.test(raw))) return raw;
  var m=raw.match(/^(\s*)([\s\S]*?)(\s*)$/); var lead=m[1],core=m[2].replace(/\s+/g,' '),trail=m[3];
  if(!core) return raw;
  var hit=cache[core]; if(hit!==undefined) return lead+hit+trail;
  var out=core;
  if(!TH.test(out)){ out=preFix(out); cache[core]=out; return lead+out+trail; }
  if(DICT.exact[out]!==undefined){ out=DICT.exact[out]; }
  else{
    out=fixTruncNames(preFix(out));
    if(DICT.exact[out]!==undefined) out=DICT.exact[out];
    else{
      var i,s=out;
      for(i=0;i<PATS.length&&TH.test(s);i++){ s=s.replace(PATS[i][0],PATS[i][1]); }
      var subs=DICT.subs;
      for(i=0;i<subs.length&&TH.test(s);i++){ var k=subs[i]; if(s.indexOf(k)>-1) s=s.split(k).join(' '+DICT.exact[k]+' '); }
      if(TH.test(s)){ for(i=0;i<UNITS.length;i++) s=s.replace(UNITS[i][0],UNITS[i][1]); }
      if(TH.test(s)){ s=s.split(' ').map(function(tok){ var m=tok.match(/^([(\[“"'·•—-]*)([ก-๙.0-9()]+?)([)\]”"'·:,;!?…-]*)$/); if(!m) return tok; var g=GLOSS[m[2]]; return g===undefined?tok:m[1]+g+m[3]; }).join(' '); }
      out=s.replace(/\s+/g,' ').replace(/\(\s+/g,'(').replace(/\s+\)/g,')').replace(/\s+([:;,.!?%])/g,'$1').replace(/^\s+|\s+$/g,'');
    }
  }
  out=out.replace(/(^|[^\d.,])1 (Trips|trips|vehicles|items|times|days|people|Items)\b/g,function(m,p,w){ var s={Trips:'Trip',trips:'trip',vehicles:'vehicle',items:'item',Items:'Item',times:'time',days:'day',people:'person'}[w]; return p+'1 '+s; });
  out=out.replace(/(\d+)\s*วันล่าสุด/g,'last $1 days');
  if(TH.test(out)) out=romanize(out.replace(/นางสาว/g,'Ms. ').replace(/นาง(?=\s)/g,'Mrs.').replace(/นาย(?=\s)/g,'Mr.').replace(/สสจ\./g,'Provincial Health Office'));
  cache[core]=out; if(window.SAND_I18N_LOG) window.SAND_I18N_LOG[core]=out; return lead+out+trail;
}
window.sandTr=tr;

/* ───── DOM ───── */
var ATTR=['placeholder','title','alt','aria-label','data-label','data-title','data-tip'];
var SKIP={SCRIPT:1,STYLE:1,TEXTAREA:1,NOSCRIPT:1,CODE:0};
function skipEl(el,attrOnly){ for(var e=el;e&&e.nodeType===1;e=e.parentNode){ if((SKIP[e.tagName]&&!(attrOnly&&e.tagName==='TEXTAREA'&&e===el))||(e.hasAttribute&&e.hasAttribute('data-no-i18n'))) return true; } return false; }
function pinOption(o){ if(o.tagName==='OPTION'&&!o.hasAttribute('value')&&TH.test(o.textContent)) o.setAttribute('value',o.textContent); }
function hasText(x){ return x&&((x.nodeType===1&&x.tagName!=='BR'&&(x.textContent||'').trim()!=='')||(x.nodeType===3&&(x.nodeValue||'').trim()!=='')); }
function doText(n){ var v=n.nodeValue; if(!v||!TH.test(v)) return; var p=n.parentNode; if(p&&skipEl(p)) return; if(p&&p.tagName==='OPTION') pinOption(p); var t=tr(v);
  if(t!==v){
    // ภาษาไทยไม่เว้นวรรคระหว่างข้อความกับแท็กข้างเคียง แต่ภาษาอังกฤษต้องเว้น
    if(!/\s$/.test(t)&&/[A-Za-z0-9)]$/.test(t)){ var nx=n.nextSibling; if(nx&&nx.nodeType===1&&hasText(nx)&&!/^[\s.,:;!?)\]%]/.test(nx.textContent)) t+=' '; }
    if(!/^\s/.test(t)&&/^[A-Za-z0-9(]/.test(t)){ var pv=n.previousSibling; if(pv&&pv.nodeType===1&&hasText(pv)&&!/[\s(\[]$/.test(pv.textContent)) t=' '+t; }
    n.nodeValue=t; } }
function doAttrs(el){
  if(el.nodeType!==1||skipEl(el,true)) return;
  for(var i=0;i<ATTR.length;i++){ var a=ATTR[i],v=el.getAttribute(a); if(v&&TH.test(v)){ var t=tr(v); if(t!==v) el.setAttribute(a,t); } }
  if(el.tagName==='INPUT'&&/^(button|submit|reset)$/i.test(el.type)){ var vv=el.getAttribute('value'); if(vv&&TH.test(vv)){ var t2=tr(vv); if(t2!==vv) el.setAttribute('value',t2); } }
}
function walk(root){
  if(!root) return;
  if(root.nodeType===3){ doText(root); return; }
  if(root.nodeType!==1&&root.nodeType!==9&&root.nodeType!==11) return;
  if(root.nodeType===1){ if(skipEl(root)) return; doAttrs(root); }
  var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT,null),n;
  while((n=w.nextNode())){ if(n.nodeType===3) doText(n); else { doAttrs(n); if(n.shadowRoot) watchRoot(n.shadowRoot); } }
}
function title(){ if(TH.test(document.title)){ var t=tr(document.title); if(t!==document.title) document.title=t; } }
var OBS={childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATTR.concat(['value'])};
function onMut(ms){
  for(var i=0;i<ms.length;i++){ var m=ms[i];
    if(m.type==='characterData') doText(m.target);
    else if(m.type==='attributes') doAttrs(m.target);
    else for(var j=0;j<m.addedNodes.length;j++) walk(m.addedNodes[j]);
  }
  title();
}
function watchRoot(r){ if(r.__sandI18n) return; r.__sandI18n=1; walk(r); new MutationObserver(onMut).observe(r,OBS); }
(function(){ var o=Element.prototype.attachShadow; if(!o) return; Element.prototype.attachShadow=function(init){ var r=o.call(this,init); setTimeout(function(){ watchRoot(r); },0); return r; }; })();
function start(){
  walk(document.body); title();
  new MutationObserver(onMut).observe(document.documentElement,OBS);
  document.querySelectorAll('*').forEach(function(el){ if(el.shadowRoot) watchRoot(el.shadowRoot); });
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',start); else start();

// alert / confirm / prompt
['alert','confirm','prompt'].forEach(function(f){ var o=window[f]; if(!o) return; window[f]=function(m,d){ return o.call(window,tr(String(m==null?'':m)),d); }; });

// Chart.js: แปลป้ายกำกับในกราฟ
(function(){
  var _C; function trc(c){ try{ var d=c&&c.data; if(!d) return; if(Array.isArray(d.labels)) d.labels=d.labels.map(function(x){return typeof x==='string'?tr(x):x;}); (d.datasets||[]).forEach(function(s){ if(typeof s.label==='string') s.label=tr(s.label); }); }catch(e){} }
  Object.defineProperty(window,'Chart',{configurable:true,get:function(){return _C;},set:function(v){
    if(typeof v==='function'){ var W=function(ctx,cfg){ trc(cfg); return new v(ctx,cfg); }; W.prototype=v.prototype; Object.setPrototypeOf(W,v); _C=W; } else _C=v; }});
})();
