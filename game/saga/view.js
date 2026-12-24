'use strict';
// 「侠客行」总册与剧情播放。各系统只需交出自己那一页。
const SagaBook=(()=>{
 let tab='home',arg='',notice='',playing=null;
 const e=text=>String(text??'').replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[ch]);
 const world=()=>{WorldBook.init();const w=WorldBook.current();Saga.setup(w);return w};
 const b=(action,label,cls='')=>'<button class="'+cls+'" data-act="'+action+'">'+label+'</button>';
 // 交给各系统的工具。act 前缀已带好，例如 ui.btn('train:3','修习')。
 const tools_=id=>({
   btn:(action,label,cls)=>b('saga:'+id+':'+action,label,cls),esc:e,
   go:(id2,label,cls)=>b('saga:'+id2,label,cls),
   person:(p,label)=>b('world:person:'+p.id,e(label||p.name),'rw-link'),
   say:text=>{notice=text},open,redraw:draw,play,save,close:closeBook,
   portrait:(who,cls)=>portrait(who,cls)
 });
 function portrait(who,cls=''){
   // 支线的过客自带外形，其余由小像按名字推定。
   const src=Figures.portrait?.(Saga.get('side')?.face?.(who)||who);
   return src?'<img class="sg-face '+cls+'" alt="" src="'+src+'">':'';
 }
 function save(){persist();if(!saveOK)toast('本次未能写入浏览器存档，请勿关闭页面')}
 function home(w){
   const q=WorldBook.quest?.(w),rows=Saga.cues(w);
   if(q&&w.snow&&!w.snow.end)rows.unshift({title:'主线',text:q.text,act:q.site===w.place?'':'world:go:'+q.site,label:'带我去',urgent:true});
   return '<h3>眼前之事</h3>'+(rows.map(r=>'<section class="sg-cue'+(r.urgent?' sg-urgent':'')+'"><div><b>'+e(r.title)+'</b><p>'+e(r.text)+'</p></div>'+
     (r.act?b(r.act,r.label||'前往',r.urgent?'rw-primary':''):'')+'</section>').join('')||'<p>江湖暂且无事。去走走，或歇上几日。</p>')+
     '<h3>诸般事务</h3><div class="rw-grid">'+Saga.list().filter(m=>m.panel).map(m=>b('saga:'+m.id,'<strong>'+m.tab+'</strong><small>'+e(m.brief?.(w,w.saga[m.id])||'')+'</small>','rw-entry')).join('')+'</div>';
 }
 function draw(){
   const w=world(),m=Saga.get(tab);
   if(tab!=='home'&&!m?.panel)tab='home';
   const old=modal==='saga'&&overlay.querySelector('.rw-paper'),top=old&&old.dataset.tab===tab+arg?old.scrollTop:0;
   modal='saga';overlay.hidden=false;
   overlay.innerHTML='<article class="river-book saga-book" role="dialog" aria-label="侠客行"><header><strong>侠客行</strong><span>'+Saga.T.stamp(w.time,true)+'　'+(Saga.T.sites[w.place]||'')+'</span>'+tool('close','合上')+'</header>'+
    '<nav>'+[{id:'home',tab:'要事'},...Saga.list().filter(x=>x.panel)].map(x=>{
      const n=x.badge?.(w,w.saga[x.id]);
      return b(x.id==='home'?'saga:home':'saga:'+x.id,x.tab+(n?'<sup>'+n+'</sup>':''),tab===x.id?'rw-chosen':'');
    }).join('')+'</nav><div class="rw-paper" data-tab="'+tab+arg+'">'+(notice?'<div class="rw-notice" role="status">'+notice+'</div>':'')+
    (tab==='home'?home(w):m.panel(w,tools_(tab),arg,w.saga[tab]))+'</div></article>';
   const paper=overlay.querySelector('.rw-paper');
   paper.scrollTop=top;
   if(tab!=='home')m.mounted?.(paper,w,tools_(tab),arg);
 }
 function open(id='home',value=''){notice='';tab=id;arg=value;draw()}
 async function act(a){
   const [,id='home',cmd,...rest]=a.split(':');
   const w=world();
   if(id==='scene')return sceneAct(cmd,rest[0]);
   if(id==='core'&&cmd==='play'){
     const q=w.saga.core.queue[+rest[0]];
     if(!q)return draw();
     if(!s.inYears)return toast('先了结清明前夜的事');
     return play(q.id,q.at);
   }
   const m=Saga.get(id);
   if(!cmd||id==='home')return open(id);
   if(cmd==='view')return open(id,rest.join(':'));
   notice='';
   const before=modal;
   await m?.act?.(w,cmd,rest,tools_(id),w.saga[id]);
   save();
   // 系统自己切走界面（开战、播剧情、合上书）时，不再抢回来。
   if(modal===before&&before==='saga'){if(m?.panel)tab=id;draw()}
 }
 // —— 剧情 ——
 function play(id,at='start',done){
   const w=world(),c=w.saga.core;
   if(!Saga.lines(w,id,at)){toast('这一幕还没写好');return false}
   c.queue=c.queue.filter(q=>q.id!==id||q.at!==at);
   c.seen[id+':'+at]=w.time;
   c.scene={id,at,line:0};
   playing={done};hand=null;ended=false;
   save();paint(true);
   return true;
 }
 // —— 转场：慢慢暗下去，换好了再慢慢亮起来。隔了一段时间的，暗处给一行字 ——
 let dark=false,veil=null,shown=null;
 const wait=ms=>new Promise(ok=>setTimeout(ok,ms));
 async function fade(change,text=''){
   if(dark||Motion.matches)return change();
   dark=true;veil||=Object.assign(document.createElement('div'),{className:'sg-veil'});veil.textContent='';
   if(!veil.isConnected)document.body.append(veil);
   veil.hidden=false;void veil.offsetWidth;veil.classList.add('on');await wait(480);
   if(text){const p=document.createElement('p');p.textContent=text;veil.append(p);await wait(1700);p.classList.add('off');await wait(400)}
   try{return change()}finally{dark=false;await wait(90);if(!dark){veil.classList.remove('on');await wait(750);if(!dark&&!veil.classList.contains('on'))veil.hidden=true}}
 }
 // —— 玩家亲手做的一下 —— 敲船板、让半步。敲得快慢都算，等多久都行，没有失败。
 const demo=()=>globalThis.Demo?.on?globalThis.Demo:null;   // 试玩版：第一章演完就收

 // 试玩版不给跳：故事才开头就摆个「跳到章末」，等于劝人别看。
 const leap=()=>demo()?'':b('saga:scene:leap','跳过序章 ››','sg-skip');
 // 跳过一大段之前先问一声，免得误触。空格、点别处都算「接着看」。
 const asking=()=>overlay.querySelector('.sg-ask');
 function ask(){
   Speech.finish();
   const box=document.createElement('div');box.className='sg-ask';box.setAttribute('role','alertdialog');box.setAttribute('aria-label','要跳过吗');
   box.innerHTML='<p>'+'跳到二十岁？'+'<small>中间的剧情就看不到了</small></p>'+b('saga:scene:stay','接着看')+b('saga:scene:leapok','跳过去');
   overlay.querySelector('.sg-scene,.sg-card')?.append(box);globalThis.Lang?.apply(box);
 }
 let hand=null,ended=false;
 const beats=h=>'<button class="sg-hand" data-act="saga:scene:next" aria-label="'+(h.kind==='tap'?'敲一下':'让半步')+'">'+(h.kind==='tap'?'<span>'+[0,1,2,3].map(i=>'<i class="'+(i===3?'sg-long ':'')+(i<h.n?'sg-hit':i===h.n?'sg-now':'')+'"></i>').join('')+'</span>':'<b>让半步</b>')+'<small>按空格，或点一下画面</small></button>';
 const showHand=()=>{const box=overlay.querySelector('.sg-foot');if(box&&hand){box.classList.add('sg-hands');box.hidden=!hand.on;box.innerHTML=beats(hand)}};
 const still=(c,h)=>hand===h&&world().saga.core.scene===c&&c.at+':'+c.line===h.here&&modal==='saga-scene';
 async function useHand(w,c,page,skip){
   const h=hand;if(!h.on||h.busy)return;
   if(h.kind==='slip'){
     if(Speech.talking())return;
     h.on=false;h.busy=true;SagaStage.slip(false);showHand();await SagaStage.act([[h.who,'miss','我']]);
   }else{
     Speech.finish();
     if(skip)SagaStage.rest(h.who);else SagaStage.beat(h.who,++h.n===4);
     showHand();if(!skip&&h.n<4)return;
     h.busy=true;await wait(skip?0:page.hush||1000);
   }
   if(!still(c,h)){if(hand===h)hand=null;return}h.done=true;return sceneAct('next');
 }
 const voiced=line=>Array.isArray(line)?line:['',line];
 // 同一场戏里翻页，人留在原地接着演；换了日子、地方、衣裳，才拉幕。
 function paint(fresh){
   const w=world(),c=w.saga.core.scene,page=c&&Saga.lines(w,c.id,c.at);
   if(!page)return render(fresh);
   const now={id:c.id,title:page.card?'':page.title||'',dress:Object.values(page.dress||{}).join(''),site:page.site||w.place,card:!!page.card,at:c.at};
   const cut=!shown||modal!=='saga-scene'&&modal!=='saga-walk'&&modal!=='saga-fight'||['id','title','dress','site','card'].some(k=>shown[k]!==now[k])||now.card&&shown.at!==c.at||!!page.cut&&shown.at!==c.at;
   const fought=shown?.fought,moved=shown&&!now.card&&shown.title!==now.title&&!c.line;shown=now;
   if(moved)globalThis.Saves?.auto('scene');
   if(!fresh||!cut&&!fought)return render(fresh,cut&&fresh);
   modal='saga-scene';
   return void fade(()=>{if(world().saga.core.scene===c)render(fresh,cut)},cut&&!c.line&&typeof page.cut==='string'&&page.cut||'');
 }
 function render(fresh,cut){
   const w=world(),c=w.saga.core.scene;
   if(!c)return finish();
   const page=Saga.lines(w,c.id,c.at);
   if(!page){w.saga.core.scene=null;return finish()}
   c.line=Math.min(c.line,Math.max(0,page.lines.length-1));   // 改短了的幕，旧档接着最后一句
   // 小时候的样子、换过的衣裳只在这一幕里算数。序章里的「爹」「师父」也各有其人。
   const own=c.id==='opening'?{爹:'沈长舟',师父:'关大川'}:{};
   Figures.dress({...(c.id==='opening'?{爹:'shen',沈长舟:'shen',师父:'chuan',关大川:'chuan',钱万贯:'clay'}:{}),...page.dress});
   Figures.feel(Object.fromEntries(Object.entries(page.feel||{}).map(([who,f])=>[Figures.resolve(who),typeof f==='string'?f:Object.entries(f).findLast(([i])=>i<=c.line)?.[1]])));
   globalThis.Bgm?.air?.(airOf(page,c.line)||(page.card?page.site||'':page.site||w.place),mood(page,page.walk&&c.walk?9:c.line));   // 环境声跟着地方和天色走，黑底字卡没有地方
   if(page.walk&&(c.walk||!page.lines.length)){if(cut)SagaStage.keep(c.id+':'+Object.values(page.dress||{}).join('')+':'+(page.site||w.place),null,mood(page,9),{site:page.site||w.place,cut:true});if(cut)SagaStage.settle([{who:'我',x:page.walk.me[0],y:page.walk.me[1]}]);return stroll(w,c,page)}
   globalThis.Bgm?.play?.(page.music||'');
   if(page.card)return card(c,page);
   const rows=page.lines,last=c.line>=rows.length-1;
   const [who,text]=voiced(rows[c.line]||['','']);
   const hero=who==='我'?lifepath.info(s)?.hero.name||'沈渡':who;
   const job=page.hand?.[c.line],spot=c.at+':'+c.line;
   if(!job)hand=null;else if(hand?.here!==spot)hand={here:spot,kind:job[0],who:own[job[1]]||job[1],n:0,on:job[0]==='tap'};
   modal='saga-scene';overlay.hidden=false;
   const before=overlay.querySelector('.sg-scene')?.dataset.voice;
   const stage=SagaStage.keep(c.id+':'+Object.values(page.dress||{}).join('')+':'+(page.site||w.place),overlay.querySelector('.sg-stage'),mood(page,c.line),{site:page.site||w.place,cut:!!cut||undefined,ship:!!page.ship,boats:!!page.fleet});
   if(page.walk&&!c.walked){if(cut)SagaStage.settle([{who:'我',x:page.walk.me[0],y:page.walk.me[1]}]);SagaStage.extras(page.walk.spots.filter(q=>!q.late))}
   overlay.innerHTML='<section class="sg-scene" data-voice="'+e(who)+'" style="--bg:url('+background(page.site||w.place)+')">'+
     (c.id==='opening'?leap():'')+holdMark()+
     '<div class="sg-place">'+e(page.title||Saga.scripts.get(c.id).title||'')+'<span>'+e(Saga.T.sites[page.site||w.place]||'')+'</span></div>'+
     '<div class="sg-dialog'+(who?'':' sg-narr')+(text?'':' sg-mute')+'">'+(who?'<img class="sg-bust" alt="" src="'+Figures.bust(Saga.get('side')?.face?.(who)||who)+'">':'')+
     '<div class="sg-words">'+(who?'<h2>'+e(hero)+'</h2>':'')+'<div class="line">'+e(text)+'</div>'+
     (last&&page.choices.length?'<div class="sg-choices">'+page.choices.map((x,i)=>'<button data-act="saga:scene:pick:'+i+'"'+(x.locked?' disabled':'')+'><em>'+(i+1)+'</em>'+e(x.text)+(x.locked?'<small>'+e(x.locked)+'</small>':x.hint?'<small>'+e(x.hint)+'</small>':'')+'</button>').join('')+'</div>':
      '<div class="sg-foot">'+(c.line&&!page.sail&&!page.off&&!page.acts&&!page.hand?b('saga:scene:prev','‹ 上一句'):'')+b('saga:scene:next',last&&!page.to&&!page.walk?'了结　›':'继续　›')+'</div>')+
     '</div></div></section>';
   if(last&&page.choices.length>1&&shown?.forked!==c.at){if(shown)shown.forked=c.at;globalThis.Saves?.auto('choice')}
   const panel=overlay.querySelector('.sg-dialog');
   overlay.querySelector('.sg-scene').prepend(stage);
   if(cut&&page.cast)SagaStage.settle(Object.entries(page.cast).map(([n,[x,y,row,hold]])=>({who:own[n]||n,x,y,row,hold})));
   if(cut)SagaStage.seat((page.with||[...new Set(rows.map(voiced).map(([n])=>n))].filter(n=>n==='爹'||n==='师父')).map(n=>own[n]||n).filter(n=>!page.walk||page.walk.spots.every(q=>q.who!==n)));
   for(const [name,at] of Object.entries(page.off||{}))if(c.line>=at)SagaStage.leave(own[name]||name);   // 说完就走的人
   if(page.sail&&c.line>=page.sail.at)SagaStage.sail(own[page.sail.who]||page.sail.who);
   if(who==='我'&&c.line===0&&!page.walk){const mate=rows.map(voiced).find(([n])=>n&&n!=='我');if(mate)SagaStage.meet(own[mate[0]]||mate[0])}   // 我先开口，听话的人也得在场
   SagaStage.say(own[who]||who,text);
   const list=page.acts?.[c.line],here=c.at+':'+c.line;
   if(list&&shown?.acted!==here){if(shown)shown.acted=here;void SagaStage.act(list,n=>own[n]||n).then(ok=>{if(ok&&hand&&!hand.done&&hand.kind==='slip'&&still(c,hand)){hand.on=true;SagaStage.slip(true);showHand()}if(ok&&!text&&w.saga.core.scene===c&&c.at+':'+c.line===here)sceneAct('next')})}
   if(hand&&!hand.done){showHand();if(hand.kind==='tap'&&hand.n<4)SagaStage.raise(hand.who)}
   Speech.speak(panel,panel.querySelector('.line'),who,fresh||before!==who);
   cue();
 }
  const banks={canal:'canal-bank',gorge:'gorge-gate'};   // 对白时要有岸可站
  const background=site=>new URL('assets/scene/stage/'+(banks[site]||site)+'.png',document.baseURI).href;
 const mood=(page,line=0)=>Object.entries(page.moods||{}).filter(([n])=>line>=n).at(-1)?.[1]??page.mood??(/夜里/.test(page.title)?'storm':/冬/.test(page.title)?'winter':/天亮/.test(page.title)?'dawn':/夜/.test(page.title||Saga.scripts.get(world().saga.core.scene?.id)?.title)?'night':'');
 const airOf=(page,line)=>typeof page.air==='object'?Object.entries(page.air).filter(([n])=>line>=n).at(-1)?.[1]:page.air;
 // 整屏的字：一句一句浮上来
 function card(c,page){
   if(SagaStage.busy())SagaStage.reset();   // 上一幕没演完的动作别带到字卡上，不然按键全被它吃掉
   modal='saga-scene';overlay.hidden=false;
   const old=overlay.querySelector('.sg-card');
   if(!old||old.dataset.at!==c.at)overlay.innerHTML='<section class="sg-card'+(page.black?' sg-black':'')+'" data-at="'+e(c.at)+'" data-act="saga:scene:next" style="--bg:url('+background(page.site||'dock')+')">'+leap()+'<div class="sg-lines"></div><small>点一下，或按空格继续</small>'+holdMark()+'</section>';
   const box=overlay.querySelector('.sg-lines');
   if(box.children.length>c.line+1)box.innerHTML='';
   for(let i=box.children.length;i<=c.line;i++){const p=document.createElement('p');p.textContent=voiced(page.lines[i])[1];box.append(p);calm=performance.now()+(Motion.matches?0:Math.min(2000,700+p.textContent.length*(globalThis.Lang?.now==='en'?11:28)))}
   cue();
 }
 // 自己走动的一段，走完该找的人再接下一幕
 async function stroll(w,c,page){
   modal='saga-walk';overlay.hidden=false;c.walk||=[];
   const site=page.site||w.place,at=c.at;
   const end=await SagaWalk.start(overlay,{site,background:background(site),walk:page.walk,title:page.title||Saga.scripts.get(c.id).title||'',mood:mood(page,9),from:SagaStage.where('我'),view:SagaStage.view(),done:c.walk,taught:!!Saga.flag(w,'taught:walk'),
     save:list=>{c.walk=list;Saga.flag(w,'taught:walk',true);save()}});
   if(w.saga.core.scene!==c||c.at!==at)return;
   if(end)SagaStage.settle([{who:'我',...end.me},...end.spots.filter(q=>q.who)],end.cam);
   if(page.choices.length){c.line=page.lines.length-1;delete c.walk;page.walk=null;c.walked=at;return paint(true)}
   return follow(w,page);
 }
 // 话说完、动作演完，才轮到玩家按下一句。没到时按了不算，也不会加快。
 let calm=0,dashing=false,cueing=0;
 const staging=()=>Speech.talking()||SagaStage.busy()||performance.now()<calm;
 function cue(){
   clearInterval(cueing);const own=overlay.querySelector('.sg-scene,.sg-card');if(!own)return;
   const look=()=>{if(!own.isConnected)return clearInterval(cueing);const on=staging();own.classList.toggle('sg-playing',on);if(!on)clearInterval(cueing)};
   look();if(own.classList.contains('sg-playing'))cueing=setInterval(look,60);
 }
 const holdMark=()=>'<span class="sg-hold" data-hold><i></i>长按 C 跳一段</span>';
 // 长按 C：把眼前这一段飞快演完，停在要玩家选、要玩家动手的地方；没有就接到下一段开头。
 async function dash(){
   if(modal==='saga-walk')return void SagaWalk.dash();
   if(dashing||dark||modal!=='saga-scene'||asking())return;
   const w=world(),c=w.saga.core.scene,at=c?.at;if(!c)return;
   dashing=true;const live=()=>modal==='saga-scene'&&world().saga.core.scene===c&&c.at===at,frame=()=>new Promise(ok=>setTimeout(ok,16));
   overlay.querySelector('.sg-scene')?.classList.add('sg-dash');
   try{for(let n=0;live()&&n<900;n++){
     Speech.finish();calm=0;SagaStage.hurry(true);
     if(SagaStage.busy()){await frame();continue}
     const page=Saga.lines(w,c.id,at),line=c.line;await frame();if(!live()||c.line!==line||SagaStage.busy())continue;
     if(hand&&!hand.done)break;
     const last=line>=page.lines.length-1;if(last&&page.choices.length&&!(page.walk&&c.walked!==at))break;
     Speech.finish();calm=0;await sceneAct('next');if(last)break;
   }}finally{dashing=false;SagaStage.hurry(false);overlay.querySelector('.sg-dash')?.classList.remove('sg-dash');cue()}
 }
 const HOLD=650;let held=0;
 const letGo=()=>{clearTimeout(held);held=0;document.querySelectorAll('.sg-hold.on').forEach(x=>x.classList.remove('on'))};
 const press=()=>{if(held||!['saga-scene','saga-walk'].includes(modal)||document.querySelector('dialog[open]'))return;const mark=overlay.querySelector('.sg-hold');if(!mark)return;mark.classList.add('on');held=setTimeout(()=>{document.querySelectorAll('.sg-hold.on').forEach(x=>x.classList.remove('on'));void dash()},HOLD)};
 addEventListener('keydown',e=>{if(e.key.toLowerCase()!=='c'||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;press()});
 addEventListener('keyup',e=>{if(e.key.toLowerCase()==='c')letGo()});addEventListener('blur',letGo);
 addEventListener('pointerdown',e=>{if(e.target.closest?.('[data-hold]')){e.preventDefault();e.stopPropagation();press()}},true);
 for(const k of ['pointerup','pointercancel'])addEventListener(k,letGo,true);
 addEventListener('click',e=>{if(e.target.closest?.('[data-hold]')){e.preventDefault();e.stopPropagation()}},true);
 async function sceneAct(cmd,i){
   if(dark)return;   // 拉着幕，先别点
   const w=world(),c=w.saga.core.scene;
   if(!c)return finish();
   const page=Saga.lines(w,c.id,c.at);
   if(cmd==='prev'){c.line=Math.max(0,c.line-1);return paint()}
   if(cmd!=='leapok'&&asking())return asking().remove();
   if(cmd==='stay')return;
   if(cmd==='leap')return ask();
   if(cmd==='leapok'&&c.id==='opening'){Speech.finish();globalThis.SagaWalk?.stop();Saga.apply(w,Saga.scripts.get(c.id).nodes.now?.fx);w.saga.core.scene=null;save();return finish(c.id)}
   const last=c.line>=page.lines.length-1;
   if(cmd==='next'){
     if(hand&&!hand.done&&(hand.on||hand.busy))return useHand(w,c,page);
     if(staging())return;
     if(!last){c.line++;save();return paint()}
     if(page.walk&&c.walked!==c.at){c.walk=[];save();return paint(true)}
     if(page.choices.length)return;
     if(c.id==='opening'&&c.at==='end1'&&demo()){if(ended)return;ended=true;save();return demo().end()}   // 停在章末，不进后面的草稿
     return follow(w,page);
   }
   if(cmd==='pick'){
     const x=page.choices[+i];
     if(!last||!x||x.locked)return;
     while(SagaStage.busy()){await wait(60);if(w.saga.core.scene!==c||!last)return}   // 选了就等他演完再走
     return follow(w,x);
   }
 }
 // step 可带 fx（后果）、fight（交锋，胜负分别去 win / lose）、to（下一幕）。
 async function follow(w,step){
   const c=w.saga.core.scene;
   if(step.fight){
     globalThis.Saves?.auto('fight');
     const spec={hold:true,mood:mood(Saga.lines(w,c.id,c.at)||{}),...(typeof step.fight==='function'?step.fight(w):step.fight)};
     let bout;await fade(()=>{bout=fight(w,spec)});const result=await bout;if(shown)shown.fought=true;
     if(result==='quit'){save();return paint(true)}
     Saga.apply(w,result==='win'?step.winFx:step.loseFx);
     step={fx:step.fx,to:result==='win'?step.win:step.lose};
   }
   Saga.apply(w,step.fx);
   const to=typeof step.to==='function'?step.to(w):step.to;
   if(to){
     c.at=to;c.line=0;delete c.walk;delete c.walked;w.saga.core.seen[c.id+':'+to]=w.time;save();return paint(true);
   }
   w.saga.core.scene=null;
   Saga.emit(w,'scene-end',{id:c.id,at:c.at});
   save();finish(c.id);
 }
 // 序章演完接清明前夜，清明前夜演完出门。续档接着演，走的也是这条路。
 const after={opening:()=>play('prologue','start'),prologue:()=>{jump('map','started');toast('去灯市找关红绡')}};
 function finish(id){
   const done=playing?.done||after[id];playing=null;shown=null;hand=null;globalThis.Bgm?.air?.('','');SagaStage.reset();Figures.dress(null);
   const w=world();
   if(Saga.flag(w,'ending')&&!w.saga.core.recorded){closeBook();return NewGame.results(w,()=>done?done():open('home'))}
   if(done){if(after[id]===done)return void fade(()=>{closeBook();done()});closeBook();return done()}
   closeBook();
 }
 // 返回 'win' | 'lose' | 'quit'。战斗系统未就位时按胜处理，供单独调试剧情。
 async function fight(w,spec){
   const view=globalThis.SagaCombatView;
   if(!view)return 'win';
   modal='saga-fight';overlay.hidden=false;
   return view.start(overlay,w,spec);
 }
 function key(ev){
   if(modal==='saga-fight')return globalThis.SagaCombatView?.key?.(ev);
   if(modal==='saga-walk')return;   // 走动时按键由 walk.js 自己收
   if(modal==='saga'){if(ev.key==='Escape'||ev.key.toLowerCase()==='g')closeBook();return}
   if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();sceneAct('next')}
   if(/^[1-9]$/.test(ev.key))sceneAct('pick',+ev.key-1);
 }
 // 读档时若停在半幕戏里，接着演。
 function resume(){
   if(!s?.inYears||modal)return;
   const w=world();
   if(w.saga.core.scene){hand=null;ended=false;paint(true)}
 }
 return {open,act,play,fight,key,resume,portrait,background,holdMark};
})();
