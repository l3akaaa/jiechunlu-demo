'use strict';
// 随身三样：任务、地图、人物。剧情里右上角的三个小图标，点开是同一块牌子的三页。
// 快捷键：J 任务，M 地图，P 人物（C 留给长按跳一段）。只看不改，不碰存档。
const SagaPack=(()=>{
 const esc=t=>String(t??'').replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[ch]);
 const icon=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';
 const tabs={
   quest:['任务','J',icon('M6 4h11a2 2 0 0 1 2 2v2h-4M6 4a2 2 0 0 0-2 2v2h3v10a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-1h-9M7 8V6a2 2 0 0 0-1-2M10 9h4M10 13h4')],
   map:['地图','M',icon('M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14')],
   hero:['人物','P',icon('M12 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM4 20c0-4 3.5-6 8-6s8 2 8 6z')]
 };
 // 第一章的事，从哪一幕起算
 const quests=[
   ['morning','帮爹干早上的活','看看缆绳松没松，再看看鱼篓。干完去栈桥上找爹。'],
   ['ferry','送客人过河','北边来了个老兵。帮爹扶着船。'],
   ['errand','去镇上买青团','三文钱买三个，给娘上坟用。找韩婶。'],
   ['block','把青团带回家','路上有三个大孩子堵着。'],
   ['home','回渡口找爹','青团就剩一个了。爹在栈桥那头。'],
   ['teach','跟爹学第一招','别人推你，往旁边让半步。'],
   ['buyer','看着渡口','下午来了两拨客人，跟爹一起招呼。'],
   ['supper','记住暗号','三短一长，就是喊你回家吃饭。'],
   ['cold','送爹上船','爹撑大船去山上接人，说天亮就回。'],
   ['watch','守住自家的船','有人在解船绳。'],
   ['dawn','等爹回来','天亮了，去水边等着。']];
 const ages=[['start','八岁'],['years','十四岁'],['grown','十八岁'],['winter','二十岁']];
 const places=[['dock','白蘋渡',14,80,'start'],['town','青溪镇',20.5,38,'errand'],['hall','栖霞观',88,13,'ferry']];
 let box=null,tab='quest';
 const world=()=>{try{return WorldBook.current()}catch{return null}};
 const scene=()=>world()?.saga?.core?.scene;
 const nodes=()=>Object.keys(Saga.scripts.get('opening').nodes),at=id=>nodes().indexOf(id);
 const now=()=>{const c=scene();return c?.id==='opening'?at(c.at):1e4};
 const shown=()=>{const p=document.getElementById('pack');return !!p&&getComputedStyle(p).display!=='none'};
 // 这时候会什么，一样一样写清楚
 function known(w,n){
   const got=[],arms=Arena.arms,has=name=>(w.arts||[]).includes(name);
   if(n<at('teen')){
     got.push(['一拳','没学过武，就这么抡一拳']);
     if(n>=at('taught')||has('过船步'))got.push(['过船步','两个人错身的时候，往旁边让半步']);
     if(n>=at('night'))got.push(['听潮诀','跟着河水喘气，肚子里会热'],['热气一拳','把肚子里那口热气送到拳头上']);
     return got;
   }
   got.push(['过船步','两个人错身的时候，往旁边让半步'],['听潮诀','跟着河水喘气，肚子里会热']);
   for(const k of arms.棍.skills.slice(0,n>=at('again')?3:2))got.push([k.name,k.desc]);
   for(const a of w.arts||[])if(!['过船步','听潮诀'].includes(a))got.push([a,Saga.get('hero').artInfo(a).text||'']);
   return got;
 }
 const pages={
   quest(){
     const n=now(),past=quests.filter(([id])=>at(id)<=n);if(!past.length)past.push(['','还没有要办的事','先听爹说。']);const cur=past.pop(),goal=globalThis.SagaWalk?.view()?.walk?.goal;
     return '<h2>眼下</h2><div class="pk-now"><b>'+esc(goal||cur[1])+'</b><p>'+esc(cur[2])+'</p></div>'+
       (past.length?'<h2>办完的</h2><ul class="pk-done">'+past.reverse().map(q=>'<li>'+esc(q[1])+'</li>').join('')+'</ul>':'');
   },
   map(){
     const n=now(),here=SagaWalk.view()?.site||(scene()&&Saga.lines(world(),scene().id,scene().at)?.site)||world()?.place;
     return '<div class="pk-map">'+places.filter(p=>at(p[4])<=n).map(([id,name,x,y])=>'<span class="'+(id===here?'pk-here':'')+'" style="left:'+x+'%;top:'+y+'%">'+name+(id===here?'<small>你在这儿</small>':'')+'</span>').join('')+'</div>';
   },
   hero(){
     const w=world(),n=now(),H=Saga.get('hero'),st=H.state?.(w)||Saga.of(w,'hero'),done=n>=at('night'),age=ages.filter(a=>at(a[0])<=n).at(-1)[1];
     return '<div class="pk-hero"><img alt="" src="'+Figures.bust('我')+'"><div><h2>'+esc(globalThis.lifepath?.info?.(s)?.hero.name||'沈渡')+'<small>'+age+'</small></h2><p class="pk-realm">'+(done?'<span>'+H.realms[st.realm].name+['一层','二层','三层'][st.layer-1]+'</span>':'<span>还没练过内功</span>')+'</p>'+
       '<h3>属性</h3><dl>'+H.roots.map(r=>{const v=H.rootOf(w,r.key);return '<dt>'+r.name+'</dt><dd><i style="--v:'+Math.min(100,v*8)+'%"></i><b>'+v+'</b><small>'+r.text+'</small></dd>'}).join('')+'</dl></div>'+
       '<div><h3>会的功夫</h3><ul class="pk-arts">'+known(w,n).map(([a,t])=>'<li><b>'+esc(a)+'</b><p>'+esc(t)+'</p></li>').join('')+'</ul></div></div>';
   }
 };
 function draw(){
   box.innerHTML='<article><header><nav role="tablist">'+Object.entries(tabs).map(([k,[name,key,pic]])=>'<button type="button" role="tab" data-pk="'+k+'" aria-selected="'+(k===tab)+'">'+pic+'<span>'+name+'</span><kbd>'+key+'</kbd></button>').join('')+'</nav><button type="button" data-pk="close" class="pk-close" aria-label="关上">✕</button></header><section data-page="'+tab+'">'+pages[tab]()+'</section></article>';
 }
 function open(id='quest'){
   if(!world()||!scene())return;tab=id;
   if(box?.open)return draw();
   const own=box=document.createElement('dialog');own.id='pack-book';own.setAttribute('aria-label','随身');
   own.onclose=()=>{own.remove();if(box===own)box=null};
   own.addEventListener('keydown',e=>{e.stopPropagation();const k=e.key.toLowerCase(),hit=Object.entries(tabs).find(([,t])=>t[1].toLowerCase()===k)?.[0];if(hit){if(hit===tab)own.close();else{tab=hit;draw()}}});
   own.onclick=e=>{e.stopPropagation();if(e.target===own)return own.close();const c=e.target.closest('[data-pk]')?.dataset.pk;if(c==='close')own.close();else if(c){tab=c;draw()}};
   document.body.append(own);own.showModal();draw();
 }
 const bar=document.getElementById('pack');
 if(bar){
   bar.innerHTML=Object.entries(tabs).map(([k,[name,key,pic]])=>'<button type="button" data-pk="'+k+'" title="'+name+' · '+key+'">'+pic+'<span>'+name+'</span></button>').join('');
   bar.innerHTML+='<button type="button" data-pk="save" title="存档 · K">'+icon('M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6')+'<span>存档</span></button>';
   bar.onclick=e=>{e.stopPropagation();const c=e.target.closest('[data-pk]');if(c){c.blur();c.dataset.pk==='save'?Saves.open():open(c.dataset.pk)}};
 }
 addEventListener('keydown',e=>{
   if(e.ctrlKey||e.metaKey||e.altKey||e.repeat||document.querySelector('dialog[open]')||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)||!shown())return;
   const hit=Object.entries(tabs).find(([,t])=>t[1].toLowerCase()===e.key.toLowerCase())?.[0];
   if(hit||e.key.toLowerCase()==='k'){e.preventDefault();e.stopImmediatePropagation();hit?open(hit):Saves.open()}
 },true);
 return {open,quests,get isOpen(){return !!box?.open}};
})();
globalThis.SagaPack=SagaPack;
