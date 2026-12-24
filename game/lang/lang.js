// 中英切换，中文再分「白话」「古风」两档。游戏内部、存档和剧情判断始终用原文，只在字显示出来的时候换。
// 古风就是原文，白话在 plain.js。Lang.style 读当前档，Lang.setStyle('plain'|'old') 切换，默认白话。
// 英文都在 en.js，键是中文整句，{0} {1} 是拼接处的空位。{0|day|days} 按空位是否为 1 选单复数。
(function(root){
'use strict';
const KEY='jiechunlu-lang',STYLE='jiechunlu-style',han=/[\u3400-\u9fff]/,node=typeof document==='undefined';
const dict=new Map,cache=new Map,missed=new Set;
let forms=[],words=[],lang='zh',style='plain';

const digits={〇:0,零:0,一:1,二:2,两:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9};
function number(t){
  if(!/^[〇零一二两三四五六七八九十百千万]+$/.test(t))return null;
  if(!/[十百千万]/.test(t))return [...t].map(c=>digits[c]).join('');
  let all=0,part=0,n=0;
  for(const c of t){
    const u={十:10,百:100,千:1000}[c];
    if(u){part+=(n||1)*u;n=0}else if(c==='万'){all+=(part+n)*1e4;part=n=0}else n=digits[c];
  }
  return String(all+part+n);
}
// 后来入世的人，名字是临时拼的，按拼音写
const family={闻:'Wen',许:'Xu',何:'He',萧:'Xiao',孟:'Meng',应:'Ying',江:'Jiang',易:'Yi',唐:'Tang',裴:'Pei',谢:'Xie',夏:'Xia',周:'Zhou',白:'Bai',燕:'Yan',秦:'Qin',楚:'Chu',温:'Wen',黎:'Li',林:'Lin',关:'Guan',杜:'Du',祁:'Qi',沈:'Shen',丁:'Ding',陶:'Tao',汤:'Tang',钱:'Qian',鲍:'Bao',韩:'Han',陆:'Lu',顾:'Gu',桑:'Sang',宋:'Song',祝:'Zhu',柳:'Liu',叶:'Ye',骆:'Luo',莫:'Mo',罗:'Luo',游:'You',范:'Fan',葛:'Ge',方:'Fang',晏:'Yan',殷:'Yin',马:'Ma',季:'Ji',左:'Zuo',尹:'Yin',魏:'Wei'};
const first={长:'chang',行:'xing',清:'qing',沐:'mu',云:'yun',知:'zhi',晚:'wan',松:'song',竹:'zhu',月:'yue',临:'lin',明:'ming',南:'nan',山:'shan',秋:'qiu',怀:'huai',照:'zhao',溪:'xi',如:'ru',问:'wen'};
const last={舟:'zhou',水:'shui',溪:'xi',棠:'tang',远:'yuan',心:'xin',风:'feng',禾:'he',川:'chuan',晴:'qing',石:'shi',庭:'ting',然:'ran',岚:'lan',归:'gui',桐:'tong',歌:'ge',雨:'yu',雪:'xue',宁:'ning'};
const hours={子:'Rat',丑:'Ox',寅:'Tiger',卯:'Rabbit',辰:'Dragon',巳:'Snake',午:'Horse',未:'Goat',申:'Monkey',酉:'Rooster',戌:'Dog',亥:'Pig'};
function person(t){
  const [a,b,c]=t;
  if(t.length!==3||!Object.hasOwn(family,a)||!Object.hasOwn(first,b)||!Object.hasOwn(last,c))return null;
  const given=first[b]+(/^[aeo]/.test(last[c])?"'":'')+last[c];
  return family[a]+' '+given[0].toUpperCase()+given.slice(1);
}

const marks={'，':', ','。':'. ','、':', ','；':'; ','：':': ','？':'? ','！':'! ','（':' (','）':') ','「':'“','」':'”','『':'‘','』':'’','《':'','》':'','　':'  ','……':'… ','——':' — '};
const tidy=t=>t.replace(/ +([,.;:?!)”])/g,'$1').replace(/([“(]) +/g,'$1').replace(/(\S) {3,}(?=\S)/g,'$1  ');
function load(table){
  for(const [k,v] of Object.entries(table))if(v)dict.set(k,v);
  forms=[];words=[];cache.clear();
  for(const [k,v] of dict){
    if(!/\{\d/.test(k)){if(k.length>1&&k.length<9)words.push(k);continue}
    const parts=k.split(/\{\d+\}/),weight=parts.join('').replace(/[^\u3400-\u9fff]/g,'').length;
    const slots=[...k.matchAll(/\{(\d+)\}/g)].map(m=>+m[1]);
    let source='';parts.forEach((x,i)=>source+=x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/\s+/g,'\\s*')+(i<slots.length?'([^\\n]*?)':''));
    forms.push({re:new RegExp('^'+source+'$'),key:[...parts].sort((a,b)=>b.length-a.length)[0].trim(),weight,slots,out:v});
  }
  forms.sort((a,b)=>b.weight-a.weight);
  words.sort((a,b)=>b.length-a.length);
}
function exact(t){
  if(!han.test(t))return /[，。、；：？！（）「」]/.test(t)?tidy([...t].map(c=>marks[c]??c).join('')).trim():t;
  const k=t.match(/^([子丑寅卯辰巳午未申酉戌亥])时(\d)刻$/);
  if(k)return hours[k[1]]+' hour, mark '+k[2];
  return dict.get(t)??number(t)??person(t);
}
function fill(f,m,depth){
  const got={};
  for(let i=0;i<f.slots.length;i++){
    const raw=m[i+1],lead=raw.match(/^\s*/)[0],tail=raw.trim()?raw.match(/\s*$/)[0]:'',v=whole(raw.trim(),depth+1);
    if(v==null)return null;
    got[f.slots[i]]=lead+v+tail;
  }
  return tidy(f.out.replace(/\{(\d+)(?:\|([^|}]*)\|([^}]*))?\}/g,(_,i,one,many)=>one==null?got[i]??'':(got[i]??'').trim()==='1'?one:many));
}
// 整句能全部译出才算数，否则返回 null
function whole(t,depth=0){
  const hit=exact(t);
  if(hit!=null)return hit;
  if(cache.has(t))return cache.get(t);
  if(depth>6)return null;
  let out=null;
  const fit=min=>{for(const f of forms){if(min?f.weight<3:f.weight>=3)continue;if(!t.includes(f.key))continue;const m=f.re.exec(t);if(!m||m.slice(1).some(x=>x===t))continue;const v=fill(f,m,depth);if(v!=null)return v}return null};
  const cut=re=>{
    const bits=t.split(re);
    if(bits.filter(x=>x&&han.test(x)).length<1||bits.length<2)return null;
    let s='';
    for(const b of bits){
      if(!b)continue;
      if(Object.hasOwn(marks,b)){s+=marks[b];continue}
      const v=whole(b.trim(),depth+1);if(v==null)return null;
      if(/[.!?…][”’]?$/.test(s)&&/^[\w“‘]/.test(v))s+=' ';
      s+=b.match(/^\s*/)[0]+v+(b.trim()?b.match(/\s*$/)[0]:'');
    }
    return tidy(s).trim();
  };
  out=fit(true)??cut(/(\n)/)??cut(/([　]+|\s+[·•›‹]\s*|\s*[·•›‹]\s+)/)??cut(/(?<=[。！？…])(?![。！？…」』）])/)??cut(/([「」『』《》（）])/)??cut(/(……|——|[。；？！])/)??cut(/(：)/)??cut(/([，、])/)??cut(/(\s+)/)??fit(false);
  if(depth<4||out!=null)cache.set(t,out);
  if(cache.size>6000)cache.delete(cache.keys().next().value);
  return out;
}
// 实在拼不出的，拆成认得的词
function pieces(t){
  let s='',i=0;
  while(i<t.length){
    if(!han.test(t[i])&&!Object.hasOwn(marks,t[i])){s+=t[i++];continue}
    if(Object.hasOwn(marks,t[i])){s+=marks[t[i++]];continue}
    const w=person(t.slice(i,i+3))?t.slice(i,i+3):words.find(x=>t.startsWith(x,i))??t[i];
    const v=person(w)??dict.get(w)??number(w)??w;
    s+=(s&&/[\w)]$/.test(s)?' ':'')+v+(/\w$/.test(v)&&/[\w\u3400-\u9fff]/.test(t[i+w.length]||'')?' ':'');i+=w.length;
  }
  const v=tidy(s).replace(/ {2,}/g,' ').trim();
  return han.test(v)&&/[，。！？…]/.test(t)?t:v;   // 还没译的整句话，留中文原句，别中英夹着
}
// —— 白话 ——
// 先找整句，再套带空位的句式，再按标点拆开逐句找，最后只换认得的词。找不到就照原文。
const easy=new Map,said=new Map;
let shapes=[],terms=null,swap=new Map,spots=[];
function loadPlain(book){
  easy.clear();said.clear();shapes=[];swap=new Map;spots=book.spots||[];
  for(const [k,v] of book.say){
    if(!/\{\d/.test(k)){easy.set(k,v);continue}
    const parts=k.split(/\{\d+\}/),slots=[...k.matchAll(/\{(\d+)\}/g)].map(m=>+m[1]);let source='';
    parts.forEach((x,i)=>source+=x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/\s+/g,'\\s*')+(i<slots.length?'([^\\n]*?)':''));
    shapes.push({re:new RegExp('^'+source+'$'),key:[...parts].sort((a,b)=>b.length-a.length)[0].trim(),weight:parts.join('').length,slots,out:v});
  }
  shapes.sort((a,b)=>b.weight-a.weight);
  for(const k of book.keep)swap.set(k,k);
  for(const [k,v] of book.words)swap.set(k,v);
  const all=[...swap.keys()].sort((a,b)=>b.length-a.length).map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
  terms=all.length?new RegExp(all.join('|'),'g'):null;
}
// 一个时辰两小时，子时从夜里十一点起
const clock=(h,m)=>(h<5?'凌晨':h<8?'早上':h<12?'上午':h<13?'中午':h<18?'下午':h<23?'晚上':'深夜')+((h+11)%12+1)+':'+String(m).padStart(2,'0');
const watchOf={子:23,丑:1,寅:3,卯:5,辰:7,巳:9,午:11,未:13,申:15,酉:17,戌:19,亥:21};
const seasons={春:'春天',夏:'夏天',秋:'秋天',冬:'冬天'};
const times=t=>t.replace(/([子丑寅卯辰巳午未申酉戌亥])时(\d)刻/g,(_,h,k)=>{const m=watchOf[h]*60+(k-1)*15;return clock(Math.floor(m/60)%24,m%60)})
  .replace(/([春夏秋冬]) (?=\d+月)/g,(_,x)=>seasons[x]+' ');
const swapped=t=>{t=times(t);return terms?t.replace(terms,x=>swap.get(x)):t};
const breaks=/(\n|　+|\s[·•]\s|[。！？…]+[」』]?|[「」『』《》]|：)/;
function plain(t,depth=0){
  if(!han.test(t))return t;
  const hit=easy.get(t)??said.get(t);
  if(hit!=null)return hit;
  let out=null;
  if(depth<4)for(const f of shapes){
    if(!t.includes(f.key))continue;
    const m=f.re.exec(t);if(!m||m.slice(1).some(x=>x===t))continue;
    const got={};f.slots.forEach((n,i)=>got[n]=loose(m[i+1],depth+1));
    out=f.out.replace(/\{(\d+)\}/g,(_,i)=>got[i]??'').replace(/(\S) {2,}/g,'$1 ');break;
  }
  if(out==null&&depth<4){
    const bits=t.split(breaks);
    if(bits.length>1){
      // 句号要跟着前一句走，整句的词条都带标点
      let s='';
      for(let i=0;i<bits.length;i++){
        if(!bits[i])continue;
        const end=bits[i+1]||'';
        if(/^[。！？…]/.test(end)){
          const stop=end.replace(/[」』]$/,''),rest=end.slice(stop.length),full=bits[i]+stop,key=full.trim();
          s+=easy.has(key)?full.replace(key,()=>easy.get(key)):loose(bits[i],depth+1)+stop;s+=rest;i++;
        }else s+=loose(bits[i],depth+1);
      }
      out=s;
    }
  }
  out??=swapped(t);
  said.set(t,out);if(said.size>8000)said.delete(said.keys().next().value);
  return out;
}
const loose=(t,depth)=>{const body=t.trim();return body?t.replace(body,()=>plain(body,depth)):t};
function tr(text){
  text=String(text??'');
  if(!han.test(text))return text;
  if(lang!=='en')return style==='plain'?loose(text,0):text;
  const lead=text.match(/^\s*/)[0],tail=text.match(/\s*$/)[0],body=text.trim();
  let v=whole(body);
  if(v==null){
    if(body.includes('\n'))v=body.split('\n').map(tr).join('\n');
    else{missed.add(body);v=pieces(body)}
  }
  return lead+v+tail;
}
const mode=()=>lang==='en'?'en':style;
const api={tr,load,loadPlain,missed,number,person,get now(){return lang},use(x){lang=x},get style(){return style},setStyle(x){style=x==='old'?'old':'plain';return style}};
if(node){style='old';module.exports=api;return}
root.Lang=api;

const source=new WeakMap,attrs=['aria-label','title','alt','placeholder'];
const inline=/^(B|STRONG|EM|I|SPAN|SMALL|A|TIME|LABEL|KBD)$/;
function text(n){
  const old=source.get(n);
  if(old&&n.data===old.out&&old.mode===mode())return;
  const zh=old&&n.data===old.out?old.zh:n.data;
  if(mode()==='old'){if(old&&n.data===old.out)n.data=zh;source.delete(n);return}
  if(!han.test(zh)||/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentNode?.nodeName))return;
  const spot=mode()==='plain'&&spots.find(([at,book])=>Object.hasOwn(book,zh.trim())&&n.parentElement?.closest(at));
  let out=spot?spot[1][zh.trim()]:tr(zh);
  if(lang!=='en'){source.set(n,{zh,out,mode:style});if(n.data!==out)n.data=out;return}
  const before=n.previousSibling,after=n.nextSibling;
  if(!before||before.nodeName==='BR')out=out.replace(/^(\s*[“‘(]?)([a-z])/,(_,a,b)=>a+b.toUpperCase());
  if(before&&inline.test(before.nodeName)&&/^[\w“(]/.test(out))out=' '+out;
  if(after&&inline.test(after.nodeName)&&/[\w,.;:”)]$/.test(out))out+=' ';
  source.set(n,{zh,out,mode:'en'});
  if(n.data!==out)n.data=out;
}
const kept=new WeakMap;
function attr(el,name){
  const now=el.getAttribute(name);if(now==null)return;
  const all=kept.get(el)||{},old=all[name],zh=old&&old.out===now?old.zh:now;
  if(old&&old.out===now&&old.mode===mode())return;
  if(mode()==='old'){if(old&&old.out===now)el.setAttribute(name,zh);delete all[name];return}
  if(!han.test(zh))return;
  const out=tr(zh);all[name]={zh,out,mode:mode()};kept.set(el,all);
  if(now!==out)el.setAttribute(name,out);
}
function apply(top){
  if(!top)return;
  if(top.nodeType===3)return text(top);
  if(top.nodeType!==1)return;
  const walk=document.createTreeWalker(top,5);
  for(let n=top;n;n=walk.nextNode()){
    if(n.nodeType===3)text(n);
    else for(const a of attrs)if(n.hasAttribute(a))attr(n,a);
  }
}
const watch=new MutationObserver(list=>{
  for(const m of list){
    if(m.type==='characterData')text(m.target);
    else if(m.type==='attributes')attr(m.target,m.attributeName);
    else for(const n of m.addedNodes)apply(n);
  }
});
const here=(document.currentScript?.src||'').replace(/lang\.js.*$/,'');
function ready(){return new Promise((ok,no)=>{
  if(root.LangEN){if(!dict.size)load(root.LangEN);return ok()}
  const s=document.createElement('script');s.src=here+'en.js';s.onload=()=>{load(root.LangEN);ok()};s.onerror=no;document.head.append(s);
})}
async function set(to,save=true){
  if(to==='en')await ready();
  lang=to==='en'?'en':'zh';
  if(save)try{localStorage.setItem(KEY,lang)}catch{}
  document.documentElement.lang=lang==='en'?'en':'zh-CN';
  refresh();
}
function refresh(){
  watch.disconnect();
  apply(document.documentElement);
  if(mode()!=='old')watch.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs});
}
function readyPlain(){return new Promise((ok,no)=>{
  if(easy.size)return ok();
  if(root.PlainZH){loadPlain(root.PlainZH);return ok()}
  const s=document.createElement('script');s.src=here+'plain.js';s.onload=()=>{loadPlain(root.PlainZH);ok()};s.onerror=no;document.head.append(s);
})}
async function setStyle(to,save=true){
  to=to==='old'?'old':'plain';
  style=to; // 先换档再等词典，界面上的选中状态才跟得上
  if(to==='plain'&&!easy.size)await readyPlain().catch(()=>{});
  if(style!==to)return style;
  if(save)try{localStorage.setItem(STYLE,style)}catch{}
  refresh();
  return style;
}
Object.assign(api,{apply,set,setStyle});
for(const k of ['fillText','strokeText','measureText']){
  const was=CanvasRenderingContext2D.prototype[k];
  CanvasRenderingContext2D.prototype[k]=function(t,...rest){return was.call(this,tr(t),...rest)};
}
let want='zh';
try{style=(new URLSearchParams(location.search).get('style')||localStorage.getItem(STYLE))==='old'?'old':'plain'}catch{}
if(style==='plain'){
  if(document.readyState==='loading')document.write('<script src="'+here+'plain.js"><\/script><script>Lang.setStyle("plain",false)<\/script>');
  else setStyle('plain',false);
}
try{want=new URLSearchParams(location.search).get('lang')||localStorage.getItem(KEY)||'zh'}catch{}
if(want==='en'){
  // 先装好英文再让页面往下走，免得闪一下中文
  if(document.readyState==='loading')document.write('<script src="'+here+'en.js"><\/script><script>Lang.set("en",false)<\/script>');
  else set('en',false);
}
})(typeof window==='object'?window:globalThis);
