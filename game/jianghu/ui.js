(function(J){
'use strict';
const {sects, byId, available, resolve, relations}=J;
const slot='jiechun.jianghu.v1';
const numerals='…';
const numeral=i=>i<10?numerals[i]:'十'+numerals[i-10];
const color=k=>['血仇','宿敌','积怨','受制','旧债','师怨','对峙','勾连','决裂','追凶','反目','分裂','问罪'].includes(k)?'bad':'';
const go=(id,label=byId[id].name)=>`<button data-go="${id}">${label}</button>`;
const getEnd=(id,key)=>byId[id].endings.find(e=>e.key===key);
const atSite={dock:'river',town:'gai',hall:'snow',herb:'grass',mill:'chi',bridge:'wu',field:'tai'};
let loose;
function firstBook(){
 if(loose)return loose;
 try{return JSON.parse(localStorage.getItem(slot))||{}}catch{return {}}
}
function open(host, {close, site, initial, store, game, readOnly=false}={}){
 let data=initial??firstBook(),saved=true;
 let picks=resolve(data.picks);
 let id=atSite[site]||sects.find(s=>s.id===data.last)?.id||'chi';
 const status=game&&OriginEvents.snapshot(game);
 const personal=status?personalBook(game,readOnly):null;
 let person=0, mode=status?.ready&&!readOnly?'tales':'story', editing=false;
 const book=document.createElement('section');
 book.className='jh';
 book.setAttribute('aria-label','江湖谱');
 host.replaceChildren(book);
 book.innerHTML=`<header><strong><i>春</i> 江湖谱</strong><div class="jh-mode"><button data-mode="story">门派志</button><button data-mode="net">恩仇录</button></div><span class="jh-count"></span>${close?'<button data-exit aria-label="合上江湖谱">合卷 ×</button>':''}</header>
 <div class="jh-body"><aside><label><input type="search" placeholder="搜门派、人物" aria-label="…" maxlength="30"></label><nav aria-label="十二派"></nav></aside><div class="jh-main" tabindex="0"></div></div>`;
 const find=sel=>book.querySelector(sel);
 const main=find('.jh-main');
 const list=find('nav');
 const search=find('input');
 if(personal){
   book.classList.add('has-tales');
   find('.jh-mode').insertAdjacentHTML('beforeend','<button data-mode="tales">奇遇</button>');
 }
 function save(){
  const updated={picks,last:id};
  try{
   if(store)store(updated);
   else{loose=updated;localStorage.setItem(slot,JSON.stringify(updated))}
   saved=true;
  }catch{saved=false}
 }
 function menu(){
  const q=search.value.trim();
  list.innerHTML=sects.map((s,i)=>{
   let match=s.people.findIndex(p=>p.name.includes(q));
   if(match<0)match=s.people.findIndex(p=>p.detail.includes(q));
   if(q&&match===-1&&![s.name,s.place,s.art,s.title].some(x=>x.includes(q)))return '';
   return `<button data-go="${s.id}" ${q&&match>=0?'data-who="'+match+'"':''} aria-current="${mode==='story'&&id===s.id}"><span>${numeral(i)}</span>${s.name}<small>${q&&match>=0?s.people[match].name:picks[s.id]?'已录':''}</small></button>`;
  }).join('')||'<p>…</p>';
 }
 function profile(s){
  const p=s.people[person];
  return `<div class="jh-faces">${s.people.map((x,i)=>`<button data-person="${i}" aria-pressed="${person===i}">${x.name}<small>${x.role}</small></button>`).join('')}</div>
  <div class="jh-bio" aria-live="polite"><p>${p.detail}</p><blockquote>「${p.voice}」</blockquote></div>`;
 }
 function link(edge,here){
  const other=edge.a===here?edge.b:edge.a;
  return `<div class="jh-line"><div><b class="${color(edge.kind)}">${edge.kind}</b>${here?go(other):go(edge.a)+' <span>与</span> '+go(edge.b)}${edge.via?'<em>新</em>':''}</div><p>${edge.note}</p></div>`;
 }
 function options(s){
  const done=getEnd(id,picks[id]);
  if(done&&!editing){
   const opened=sects.filter(t=>t.endings.some(e=>e.needs?.[0]===id&&e.needs[1]===done.key));
   const next=sects.find(t=>!picks[t.id]);
   const [sender,,title,request]=J.letters[id][done.key];
   return `<section class="jh-result" tabindex="-1"><small>你选择了　${done.action}</small><h3>${done.title}</h3><p>${done.text}</p>
   <details><summary>后续来信　${sender} · ${title}</summary><p>「${request}」</p><small>${close?'…':'…'}</small></details>
   ${opened.map(t=>go(t.id,'新机缘　'+t.name+' · '+t.title+' →')).join('')}
   <div><button data-edit>重选此事</button>${next?go(next.id,'下一桩　'+next.name+' →'):'<button data-mode="net">…→</button>'}</div></section>`;
  }
  return `<section class="jh-options" tabindex="-1"><h4>你如何作答${done?'<button data-keep>保留原判</button>':''}</h4>${s.endings.map((e,i)=>{
   if(!available(e,picks)){
    const [src,key]=e.needs;
    return `<button class="jh-lock" data-go="${src}"><span>缘</span>前往${byId[src].name}，先选「${getEnd(src,key).action}」<b>→</b></button>`;
   }
   return `<button data-pick="${e.key}"><span>${e.needs?'缘':numeral(i)}</span>${e.action}<b>›</b></button>`;
  }).join('')}</section>`;
 }
 function story(edges){
  const s=byId[id];
  return `<div class="jh-land ${s.site}"><div><small>卷${numeral(sects.indexOf(s))}　／　${s.place}</small><h2>${s.name}<i>${s.seal}</i></h2><div>${s.motto}</div></div></div>
   <div class="jh-cols"><article>
   ${personal?personal.tie(id):''}
   <h4>门派源流 <span>绝学　${s.art}</span></h4><p>${s.past}</p>
   <h3>${s.title}</h3>
   ${s.scenes.map(([heading,text])=>`<p><b>${heading}</b>　${text.replaceAll('\n','<br>')}</p>`).join('')}
   ${options(s)}</article>
   <div class="jh-side"><h4>门中人物 <span>点名阅传</span></h4><div class="jh-profiles">${profile(s)}</div>
   <h4>江湖往来</h4>${edges.filter(e=>[e.a,e.b].includes(id)).map(e=>link(e,id)).join('')}</div></div>`;
 }
 function ledger(edges){
  const changes=edges.filter(e=>e.via);
  return `<section class="jh-ledger"><h2>恩仇录</h2><p>…${changes.length}…</p>
   ${Object.keys(picks).length?'<h4>此行见闻</h4><div class="jh-done">'+sects.filter(s=>picks[s.id]).map(s=>go(s.id,s.name+' · '+getEnd(s.id,picks[s.id]).title)).join('')+'</div>':''}
   <div class="jh-edges">${changes.concat(edges.filter(e=>!e.via)).map(e=>link(e)).join('')}</div>${personal?personal.list():''}</section>`;
 }
 function render(anchor){
  menu();
  find('.jh-count').textContent=(saved?'已录 ':'暂存 ')+Object.keys(picks).length+' / '+sects.length;
  for(const el of book.querySelectorAll('header [data-mode]'))el.setAttribute('aria-pressed',String(el.dataset.mode===mode));
  main.innerHTML=mode==='tales'?personal.html():mode==='net'?ledger(relations(picks)):story(relations(picks));
  const active=find('[aria-current="true"]');
  if(active)active.scrollIntoView({block:'nearest',inline:'nearest'});
  if(anchor){
   const a=find(anchor);
   if(!a)return;
   a.tabIndex=-1;
   a.focus({preventScroll:true});
   a.scrollIntoView({block:'center'});
  }else main.scrollTop=0;
 }
 search.addEventListener('input',menu);
 search.addEventListener('keydown',e=>{
  if(e.key==='Enter')list.querySelector('button')?.click();
  if(e.key==='Escape'&&search.value){e.preventDefault();e.stopPropagation();search.value='';menu()}
 });
 book.addEventListener('click',e=>{
  e.stopPropagation();
  const t=e.target.closest('button');
  if(!t)return;
  const d=t.dataset;
  if('exit' in d)return close();
  if(personal?.handle(d,save,render))return;
  if(d.person!=null){
   person=Number(d.person);
   find('.jh-profiles').innerHTML=profile(byId[id]);
   find('[data-person="'+person+'"]').focus({preventScroll:true});
   return;
  }
  if(d.pick){
   const choice=getEnd(id,d.pick);
   if(!choice||!available(choice,picks))return;
   const changed=resolve({...picks,[id]:d.pick});
   const lost=sects.filter(s=>picks[s.id]&&!changed[s.id]).map(s=>s.name);
   if(lost.length&&!confirm('改选后，'+lost.join('、')+'…'))return;
   picks=changed;editing=false;save();render('.jh-result');return;
  }
  if('edit' in d||'keep' in d){
   editing='edit' in d;
   render(editing?'.jh-options':'.jh-result');return;
  }
  if(d.go||d.mode){
   mode=d.mode||'story';editing=false;search.value='';
   if(d.go){id=d.go;person=Number(d.who||0);save()}
   render();
   if(d.who!=null){
    const member=find('[data-person="'+person+'"]');
    member.scrollIntoView({block:'center'});
    member.focus({preventScroll:true});
    return;
   }
   main.focus({preventScroll:true});
  }
 });
 render();
}
J.open=open;
J.firstBook=firstBook;
})(window.Jianghu);
