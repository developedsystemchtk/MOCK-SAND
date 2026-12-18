var KEY='sand_lang';
function getParam(n){try{return new URLSearchParams(location.search).get(n);}catch(e){return null;}}
var q=getParam('lang');
try{ if(q==='en'||q==='th') localStorage.setItem(KEY,q); }catch(e){}
var LANG='th'; try{ LANG=localStorage.getItem(KEY)||'th'; }catch(e){}
window.SAND_LANG=LANG;
var TH=/[\u0E00-\u0E7F]/;
var BEDATE=/(?:\d{1,2}\/(?:\d{1,2}\/)?25\d\d(?!\d)|(?<!\d)25\d\d-\d{2}-\d{2})/;

/* ───── ปุ่มสลับภาษา (แสดงทั้งโหมด TH/EN) ───── */
function addToggle(){
  if(document.getElementById('sand-lang-toggle')||!document.body) return;
  var b=document.createElement('div'); b.id='sand-lang-toggle'; b.setAttribute('data-no-i18n','1');
  b.style.cssText='position:fixed;top:8px;right:8px;z-index:2147483000;display:flex;border-radius:999px;overflow:hidden;box-shadow:0 2px 10px rgba(20,35,90,.28);font:600 12px/1 system-ui,Arial,sans-serif;background:#fff;border:1px solid #14235a;';
  ['TH','EN'].forEach(function(c){
    var a=document.createElement('button'); a.type='button'; a.textContent=c; var on=(LANG==='en')===(c==='EN');
    a.style.cssText='border:0;padding:6px 10px;cursor:pointer;font:inherit;'+(on?'background:#14235a;color:#fff;':'background:#fff;color:#14235a;');
    a.onclick=function(){ try{localStorage.setItem(KEY,c.toLowerCase());}catch(e){} var u=new URL(location.href); u.searchParams.set('lang',c.toLowerCase()); location.href=u.toString(); };
    b.appendChild(a);
  });
  document.body.appendChild(b);
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',addToggle); else addToggle();
if(LANG!=='en') return;

/* ───── โหมดอังกฤษ ───── */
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
  s=s.replace(/([ก-ฮ]{1,3})\.(\d{1,4})\s*ชม(?:\.|(?![ก-๙]))/g,function(m,l,d){ return l.split('').map(function(c){return CONS[c]||c;}).join('')+' '+d+' CM'; });
  // วันที่ พ.ศ. → ค.ศ.
  s=s.replace(/(\d{1,2})\/(\d{1,2})\/(25\d\d)/g,function(m,d,mo,y){return d+'/'+mo+'/'+(+y-543);});
  s=s.replace(/(\d{1,2})\/(25\d\d)(?!\d)/g,function(m,mo,y){return mo+'/'+(+y-543);});
  s=s.replace(/(25\d\d)-(\d{2})-(\d{2})/g,function(m,y,mo,d){return (+y-543)+'-'+mo+'-'+d;});
  s=s.replace(/พ\.ศ\.\s*(25\d\d)/g,function(m,y){return String(+y-543);});
  s=s.replace(MONRE,function(m,mn,sp,y){ return MON[mn]+(y?(sp||' ')+(+y-543):(sp||'')); });
  return s;
}
var PATS=DICT.pats.map(function(p){return [new RegExp(p[0],'g'),p[1]];});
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
    out=preFix(out);
    if(DICT.exact[out]!==undefined) out=DICT.exact[out];
    else{
      var i,s=out;
      for(i=0;i<PATS.length&&TH.test(s);i++){ s=s.replace(PATS[i][0],PATS[i][1]); }
      var subs=DICT.subs;
      for(i=0;i<subs.length&&TH.test(s);i++){ var k=subs[i]; if(s.indexOf(k)>-1) s=s.split(k).join(' '+DICT.exact[k]+' '); }
      if(TH.test(s)){ var g=DICT.gloss; for(i=0;i<g.length&&TH.test(s);i++){ if(s.indexOf(g[i][0])>-1) s=s.split(g[i][0]).join(' '+g[i][1]+' '); } }
      out=s.replace(/\s+/g,' ').replace(/\(\s+/g,'(').replace(/\s+\)/g,')').replace(/\s+([:;,.!?%])/g,'$1').replace(/^\s+|\s+$/g,'');
    }
  }
  cache[core]=out; return lead+out+trail;
}
window.sandTr=tr;

/* ───── DOM ───── */
var ATTR=['placeholder','title','alt','aria-label','data-label','data-title','data-tip'];
var SKIP={SCRIPT:1,STYLE:1,TEXTAREA:1,NOSCRIPT:1,CODE:0};
function skipEl(el,attrOnly){ for(var e=el;e&&e.nodeType===1;e=e.parentNode){ if((SKIP[e.tagName]&&!(attrOnly&&e.tagName==='TEXTAREA'&&e===el))||(e.hasAttribute&&e.hasAttribute('data-no-i18n'))) return true; } return false; }
function pinOption(o){ if(o.tagName==='OPTION'&&!o.hasAttribute('value')&&TH.test(o.textContent)) o.setAttribute('value',o.textContent); }
function doText(n){ var v=n.nodeValue; if(!v||!TH.test(v)) return; var p=n.parentNode; if(p&&skipEl(p)) return; if(p&&p.tagName==='OPTION') pinOption(p); var t=tr(v); if(t!==v) n.nodeValue=t; }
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
  while((n=w.nextNode())){ if(n.nodeType===3) doText(n); else doAttrs(n); }
}
function title(){ if(TH.test(document.title)){ var t=tr(document.title); if(t!==document.title) document.title=t; } }
function start(){
  walk(document.body); title();
  new MutationObserver(function(ms){
    for(var i=0;i<ms.length;i++){ var m=ms[i];
      if(m.type==='characterData') doText(m.target);
      else if(m.type==='attributes') doAttrs(m.target);
      else for(var j=0;j<m.addedNodes.length;j++) walk(m.addedNodes[j]);
    }
    title();
  }).observe(document.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATTR.concat(['value'])});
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
