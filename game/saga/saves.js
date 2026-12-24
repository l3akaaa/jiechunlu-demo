'use strict';
// 存档簿：手动六格，自动五格。自动的在打架前、岔路前、换一场戏时存，满了从最旧的盖起。
// 一直在往前写的那份进度（game.js 的 key）照旧，这里存的是当时的一份副本。读档走 SaveFile.take，会先查一遍再换。
const Saves=(()=>{
 const SLOTS=6,AUTOS=5,id=n=>key+'.slot.'+n,AUTO=key+'.autos',BACK='jiechunlu-resume';
 const esc=t=>String(t??'').replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[ch]);
 const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
 const why={fight:'打架前',choice:'选之前',scene:'新的一段',load:'读档前'};
 const playing=()=>typeof screen==='string'&&screen!=='title'&&!!s;
 // 这一格叫什么：哪一段戏，正说到哪一句
 function about(g){
   const w=g.years||g.world,c=w?.saga?.core?.scene,p=c&&Saga.lines(w,c.id,c.at),row=p?.lines?.[Math.min(c.line||0,p.lines.length-1)];
   const past=c?.id==='opening'&&globalThis.SagaPack?.quests.filter(q=>Object.keys(Saga.scripts.get('opening').nodes).indexOf(q[0])<=Object.keys(Saga.scripts.get('opening').nodes).indexOf(c.at)).at(-1);
   return {title:p?.title||(c&&Saga.scripts.get(c.id)?.title)||(w&&Saga.T.sites[w.place])||'借春录',line:past?past[1]:(Array.isArray(row)?row[1]:row)||'',site:p?.site||w?.place||'dock',at:c?c.id+':'+c.at:''};
 }
 const pack=(kind='')=>{const save=JSON.parse(JSON.stringify(s));return {game:'jiechunlu',v:1,at:Date.now(),kind,...{about:about(save)},save}};
 const put=(k,x)=>{try{localStorage.setItem(k,JSON.stringify(x));return true}catch{return false}};
 const autos=()=>{const x=read(AUTO);return Array.isArray(x)?x.filter(q=>q?.save&&q.about):[]};
 function auto(kind){
   if(!playing())return false;
   let list=autos();const x=pack(kind);
   if(list[0]?.about.at===x.about.at&&kind!=='load')list.shift();           // 同一处反复进出，只留最后一回
   list=[x,...list].slice(0,AUTOS);
   while(list.length&&!put(AUTO,list))list.pop();                           // 浏览器快满了，就少留几份
   return !!list.length;
 }
 const slot=n=>{const x=read(id(n));return x?.save&&x.about?x:null};
 const any=()=>autos().length>0||[...Array(SLOTS)].some((_,i)=>slot(i+1));
 function load(x){
   if(playing())auto('load');
   try{if(!SaveFile.sound(JSON.parse(JSON.stringify(x.save))))throw 0}catch{return toast('这一格坏了，读不了')}
   if(!SaveFile.take({save:x.save}))return toast('浏览器存不下了，没换成');
   try{sessionStorage.setItem(BACK,'1')}catch{}
   location.reload();
 }
 addEventListener('load',()=>{try{if(sessionStorage.getItem(BACK)){sessionStorage.removeItem(BACK);document.querySelector('[data-act=resume]')?.click()}}catch{}});

 // —— 存档簿 ——
 let box=null,ask='';
 const when=t=>{const d=new Date(t),two=n=>String(n).padStart(2,'0');return (d.getMonth()+1)+'/'+d.getDate()+' '+two(d.getHours())+':'+two(d.getMinutes())};
 const btn=(cmd,label,cls='')=>'<button type="button" data-sv="'+cmd+'" class="'+cls+(ask===cmd?' sv-sure':'')+'">'+label+'</button>';
 function row(x,cmd,name,own){
   const pic=x?'<i style="background-image:url(assets/scene/stage/'+esc(x.about.site)+'.png)"></i>':'<i></i>';
   const acts=(own&&playing()?btn('put:'+cmd,ask==='put:'+cmd?'盖掉原来的？':'存在这里'):'')+(x?btn('get:'+cmd,ask==='get:'+cmd?'确定读它？':'读这个','sv-get'):'')+(own&&x?btn('del:'+cmd,ask==='del:'+cmd?'真的删掉？':'删掉','sv-del'):'');
   return '<li'+(x?'':' class="sv-none"')+'>'+pic+'<div><b><em>'+name+'</em>'+(x?'<span>'+esc(x.about.title)+'</span>':'<span>空着</span>')+'</b>'+(x?'<small><span>'+esc(x.about.line)+'</span><time>'+when(x.at)+'</time></small>':'')+'</div><p>'+acts+'</p></li>';
 }
 function draw(focus){
   const list=autos();
   box.innerHTML='<article><header><h1>存档</h1><button type="button" data-sv="close" class="pk-close" aria-label="关上">✕</button></header><section>'+
     '<h2>自己存的</h2><ul>'+[...Array(SLOTS)].map((_,i)=>row(slot(i+1),'s'+(i+1),String(i+1),true)).join('')+'</ul>'+
     '<h2>自动存的<small>打架前、选岔路前、换一段戏，都会存一份</small></h2><ul>'+(list.length?list.map((x,i)=>row(x,'a'+i,why[x.kind]||'自动',false)).join(''):'<li class="sv-none"><i></i><div><b><span>还没有</span></b></div></li>')+'</ul></section></article>';
   (focus&&box.querySelector('[data-sv="'+focus+'"]')||box.querySelector('[data-sv=close]')).focus({preventScroll:true});
 }
 function run(cmd){
   if(cmd==='close')return box.close();
   const [what,at]=cmd.split(':'),n=+at.slice(1),x=at[0]==='s'?slot(n):autos()[n],top=box.querySelector('section').scrollTop;
   const again=()=>{draw(cmd);box.querySelector('section').scrollTop=top};
   if((what==='put'&&x||what==='del'||what==='get'&&playing())&&ask!==cmd){ask=cmd;return again()}      // 会盖掉东西的，再点一下才算
   ask='';
   if(what==='put'){const ok=put(id(n),pack());again();return toast(ok?'存好了':'浏览器存不下了，没存成')}
   if(what==='del'){localStorage.removeItem(id(n));return again()}
   if(what==='get'&&x)return load(x);
 }
 function open(){
   if(box?.open)return;
   ask='';const own=box=document.createElement('dialog');own.id='save-book';own.setAttribute('aria-label','存档');
   own.onclose=()=>{own.remove();if(box===own)box=null;if(typeof screen==='string'&&screen==='title')title()};
   own.addEventListener('keydown',e=>{e.stopPropagation();if(e.key.toLowerCase()==='k')own.close()});
   own.onclick=e=>{e.stopPropagation();if(e.target===own)return own.close();const c=e.target.closest('[data-sv]')?.dataset.sv;if(c)run(c);else if(ask){ask='';draw()}};
   document.body.append(own);own.showModal();draw();
 }
 return {open,auto,any,autos,slot,get isOpen(){return !!box?.open}};
})();
globalThis.Saves=Saves;
