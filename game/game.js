'use strict';
const $=id=>document.getElementById(id);
const preview=Demo.sealed?null:new URLSearchParams(location.search).get('preview');   //…demo.js
const dockPreview=preview==='dock',roamPreview=preview==='roam';
const key=preview==='snow'?'jiechun.preview.snow':preview==='life'?'jiechun.preview.life':dockPreview?'jiechun.preview.dock':roamPreview?'jiechun.preview.roam':'jiechun.chapter1.v1';
let saveOK=true;
function read(){try{return JSON.parse(localStorage.getItem(key))}catch{saveOK=false;return null}}
let saved=read(), s, screen='title',modal='', busy=false, timer;
const scene=$('scene'), view=$('view'), overlay=$('overlay');
const paths={
 book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 back:'M20 19v-4a5 5 0 0 0-5-5H4m6-6-6 6 6 6',
 home:'M2 11l10-8 10 8M5 10v10h5v-6h4v6h5V10',
 close:'M5 5l14 14M19 5 5 19',
 help:'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0M9 9a3 3 0 1 1 4 2.8q-1 .5-1 2M12 17v.2',
};
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[k]+'"/></svg>';
const btn=(a,label,c='')=>'<button class="'+c+'" data-act="'+a+'">'+label+'</button>';
const tool=(a,label,i=a)=>'<button data-act="'+a+'" title="'+label+'" aria-label="'+label+'" class="round '+'">'+icon(i)+'</button>';
const face=(i,c='')=>Figures.face(i,c,s?.origin?.id);
const locs={dock:[13,84],town:[21,53],herb:[15,21],bridge:[49,48],hall:[86,28],mill:[78,68],field:[84,77],fork:[61,52]};
const pins={dock:[6,73],town:[20,36],herb:[26,18],bridge:[49,31],hall:[78,17],mill:[72,51],field:[92,66]};
const road=[
 ['dock','town',[11,81],[12,74],[16,68],[16,62],[20,56]],
 ['town','herb',[20,48],[17,41],[11,38],[11,35],[17,28],[14,24]],
 ['town','bridge',[29,50],[35,50],[42,52],[45,49]],
 ['bridge','fork',[53,49],[56,52]],
 ['fork','hall',[67,48],[73,45],[74,41],[81,38],[84,32]],
 ['fork','mill',[64,58],[68,61],[73,65]],
 ['mill','field',[82,70],[84,73]]
];
function route(from,to,prev){
 if(from===to)return [locs[from]];
 for(const [a,b,...pts] of road){
   const next=from===a?b:from===b?a:null;
   if(!next||next===prev)continue;
   const rest=route(next,to,from);
   if(rest)return [locs[from],...(from===a?pts:pts.reverse()),...rest];
 }
}
function toast(t){$('toast').textContent=t;$('toast').className='show';clearTimeout(timer);timer=setTimeout(()=>$('toast').className='',2200)}
function persist(){
 WorldBook.sync();
 const data=JSON.stringify(s);
 saved=JSON.parse(data);
 try{localStorage.setItem(key,data);saveOK=true}catch{saveOK=false}
}
//…audio/bgm.js
function note(midi,d=1,vol=.06){Bgm.tap(midi,vol)}
function sound(){Bgm.sync()}
function tools(){
 const available=(screen==='map'||screen==='end')&&OriginEvents.snapshot(s)?.ready;
 $('tools').innerHTML=(['map','end'].includes(screen)?btn('saga','侠客行 · G','round jh-show'):'')+(screen!=='title'&&screen!=='years'&&s.liveScene?btn('world:life','继续行走','round jh-show'):'')+(['title','map','end'].includes(screen)&&!(screen==='title'&&globalThis.Demo?.on)?btn('jianghu',available?'江湖谱·奇遇':'江湖谱','round jh-show'):'')+(screen==='title'?'':tool('book','江湖手记 · J')+tool('home','…'));
}
function title(){
 screen='title';scene.className='title';scene.style.transform='';tools();
 view.innerHTML='<section class="menu"><h1>借春录</h1><div class="chapter"><i></i>'+(Demo.on?'第一章　<span>三短一长</span>':'第一回　<span>三月雪</span>')+'<i></i></div>'+
 btn(saved?'resume':'new',saved?'继续前缘':'初入江湖','brush')+
 (globalThis.Saves?.any()?btn('saves','读档','sub'):'')+(saved?btn('new','重入江湖','sub'):'')+
 btn('settings','设置','sub')+btn('help','操作指引','sub')+btn('quit','隐退江湖','sub')+'</section>'+
 '<div class="seal">景<br>和</div><small class="date">景和'+(Demo.on?'十二':'二十四')+'年　·　清明</small><small class="demo-ver">'+Demo.VERSION+'</small>';
}
function start(origin){s={loc:'dock',node:'intro',line:0,origin,jianghu:saved?{}:Jianghu.firstBook()};if(origin.wander)return WorldBook.free();jump('intro')}
function jump(node,flag){
 if(node==='map')s.liveScene=false;
 if(node==='end'&&endings[flag]){
   s[flag]=true;
   return WorldBook.ending(flag)
 }
 WorldBook.noteStory(flag);
 if(flag)s[flag]=true;
 if(flag==='peace')s.win=true;
 if(node==='map'||['skill','cure','mill'].includes(flag))chapterPractice.sync(s,flag);
 if(node==='fightQ'||node==='fightG'){
  const training=SpringPractice.effects(s.practice);
  s.duel={hp:training.hp,other:node==='fightG'?30:56,turn:0,qi:training.qi,salve:!!s.cure,msg:'…'};
  if(s.origin){
   s.duel.msg=lifepath.info(s).path.move;
   if(s.origin.id==='demon'&&!s.practice)s.duel.qi=2;
   if(s.origin.id==='paper')s.duel.paper=true;
  }
 }
 if(node==='bells')s.rings=[];
 s.line=0;s.node=node;persist();render();
 if(node==='map'&&s.origin&&['town','herb','mill','bridge'].includes(flag)){
   const v=OriginEvents.inspect(s);
   if(v?.ready.length){
     toast('江湖谱 · '+v.hint);
     $('toast').classList.add('tale-notice');
   }
 }
}
function render(){
 WorldBook.init();
 if(s.years&&!s.inYears){s.inYears=true;s.liveScene=false}
 if(!s.years&&s.world.snow.end&&s.node==='map')WorldBook.adopt();
 if(s.inYears&&!s.liveScene)return WorldBook.yearsMap();
 screen=s.node;tools();const map=screen==='map';
 scene.className=map?'valley':'valley zoom'+(screen==='end'?' faded':'');
 let [x,y]=locs[s.loc];
 scene.style.setProperty('--focus',x+'% '+y+'%');
 const dx=Math.min(25,Math.max(-25,50-x)),dy=Math.min(24,Math.max(-25,42-y));
 scene.style.transform=map?'':'scale(2.15) translate('+dx+'%,'+dy+'%)';
 if(map)return showMap();
 if(s.loc!=='dock'&&screen!=='end'){
   scene.className='roam-back';
   scene.style.setProperty('--land','url("'+new URL(Roam.background(s.loc),document.baseURI).href+'")');
   scene.style.transform='';
 }
 if(screen==='end')return end();
 if(screen==='bells')return bells();
 if(screen.startsWith('fight'))return fight();
 dialogue();
}
function showMap(){
 chapterPractice.sync(s);
 Roam.mount();
}
function showAtlas(){
 const markers=Object.keys(pins);
 const active=id=>id==='field'?!s.rice:id==='town'?(!s.town||s.bridge&&!s.vote):id==='herb'?(!s.herb||s.rice&&!s.cure):id==='bridge'?(!s.bridge&&proofCount(s)>=2):id==='hall'?s.bridge:id==='mill'?!s.mill:!s.letter;
 view.innerHTML=WorldBook.clock()+'<div class="atlas">'+
 markers.map((id,i)=>{const [x,y]=pins[id];return '<button data-act="go-'+id+'" style="left:'+x+'%;top:'+y+'%" class="pin '+(active(id)?'active':'')+'" title="'+(i+1)+' · 前往'+names[id]+'">'+names[id]+'</button>'}).join('')+
 '<div id="walker" style="left:'+locs[s.loc][0]+'%;top:'+locs[s.loc][1]+'%">'+face(0)+'</div></div>'+
 '<div class="stops"><h2>此刻 · '+names[s.loc]+'</h2>'+markers.map(id=>btn('go-'+id,(active(id)?'· ':'')+names[id])).join('')+'</div>'+
 '<div class="task"><b>行迹</b>'+objective(s)+'</div>'+btn('atlas','返回 · '+names[s.loc]+'　M','atlas-back');
}
async function walk(id){
 if(busy)return;busy=true;
 const pts=route(s.loc,id);
 const w=$('walker');const frames=pts.map(([x,y])=>({left:x+'%',top:y+'%'}));
 if(pts.length>1&&!Motion.matches){
  const duration=Math.min(1750,pts.length*115);
  Figures.walk(w,pts,duration);
  const a=w.animate(frames,{duration,fill:'forwards',easing:'ease-in-out'});
  await a.finished;
 }
 WorldBook.arrived(id,WorldBook.travel(s.loc,id));
 busy=false;s.loc=id;jump('map')
}
let options=[];
function caption(){return '<div class="place">青溪镇　<span>／</span>　'+names[s.loc]+'</div>'}
function choices(list){
 options=list;
 return '<div class="choices">'+list.map(([label],i)=>btn('pick'+i,'<em>'+(i+1)+'</em>'+label)).join('')+'</div>'
}
function dialogue(){
 const previous=view.querySelector('.dialog')?.dataset.voice;
 const page=lifepath.page(s), [speaker,line]=page[s.line], last=s.line===page.length-2;
 const hero=speaker==='沈渡'&&s.origin?lifepath.info(s).hero:null;
 const who=hero?hero.name:speaker,p=hero?[hero.title,0]:cast[speaker];
 const site=s.loc,stage=site==='dock'?null:SagaStage.keep('chapter:'+site,view.querySelector('.sg-stage'));   //…
 view.innerHTML=(stage?'<div class="sg-scene ch-back" style="--bg:url('+new URL('assets/scene/stage/'+site+'.png',document.baseURI).href+')"></div>':'')+caption()+(page.length-s.line>3?btn('skip','跳过 ››','sg-skip'):'')+'<div class="dialog '+(last?'choose':'')+'">'+
 (p||who&&!/留音|手记/.test(who)?'<img class="sg-bust portrait" alt="" src="'+Figures.bust(speaker==='沈渡'?'我':speaker)+'">':'')+
 '<div class="words '+(who&&!/留音|手记/.test(who)?'':'wide')+'">'+(who?'<h2>'+who+'<small>'+(p?p[0]:'')+'</small></h2>':'<h2 class="narrator">'+names[s.loc]+'</h2>')+
 '<div class="line">'+line+'</div><div class="foot">'+(s.line?btn('prev','‹ 上一句'):'')+
 (last?'':btn('next','继续　›','next'))+'</div></div></div>'+
 (last?choices(page.at(-1)):'<button class="advance" aria-label="继续" data-act="next"></button>');
 const panel=view.querySelector('.dialog');
 panel.dataset.voice=who;
 if(s.loc==='dock' && typeof whiteReedDock!=='undefined')whiteReedDock.show(s,scene,view);
 if(stage){view.querySelector('.ch-back').append(stage);SagaStage.say(speaker==='沈渡'?'我':speaker,line)}
 Speech.speak(panel,panel.querySelector('.line'),who,previous!==who);
}
function advance(){
 if(Speech.talking())return;
 const page=lifepath.page(s);if(!page)return;
 if(s.line>=page.length-2){if(options.length===1)pick(0);return}
 s.line++;persist();dialogue()
}
function pick(i){
 const op=options[i];if(!op)return;
 const [,next,flag]=op;
 jump(next,flag)
}
function bells(){
 view.innerHTML=caption()+'<div class="panel puzzle"><div class="eyebrow">工 家 旧 物</div><h2>水碓三铃</h2><p>…<br>…</p><div class="bells">'+['山','田','河'].map(x=>btn('ring'+x,x)).join('')+'</div><p>'+(s.rings.join('　·　')||'…')+'</p>'+btn('map','暂且离开','text')+'</div>'
}
function ring(x){
 note({山:62,田:71,河:66}[x],2.4,.12);
 if('山河田'[s.rings.length]!==x){s.rings=[];toast('…')}
 else s.rings.push(x);
 if(s.rings.length===3)return jump('millOpen');
 persist();bells()
}
function intent(){
 const plan=screen==='fightG'?[5,10,0,6]:[7,0,14,6,10,0,16];
 const w=WorldBook.current(),k=w?.saga?.core?.mode;
 return Math.round(plan[s.duel.turn%plan.length]*({story:.3,easy:.7,hard:1.15,extreme:1.3}[k]||1))
}
function fight(){
 const g=screen==='fightG', d=s.duel,n=intent(), lost=d.hp<=0;
 const training=SpringPractice.effects(s.practice);
 const moves=chapterPractice.moves(training);
 function fighter(i,name,hp,max){
 return '<div class="fighter">'+face(i)+'<h2>'+name+'</h2><div class="bar"><i style="width:'+hp/max*100+'%"></i></div>气势　'+hp+' / '+max+'</div>'
 }
 view.innerHTML=caption()+'<section class="panel arena"><div class="eyebrow">'+(g?'横江帮 · 切磋':'栖霞观 · 过招')+'　／　第 '+(d.turn+1)+' 合</div><canvas hidden aria-hidden="true" class="duel-stage" width="560" height="212"></canvas><div class="fighters">'+
 fighter(0,lifepath.info(s)?.hero.name||'沈渡',d.hp,training.hp)+'<div class="intent">'+(lost?'气息已乱':n?'对手将出招<br><strong>−'+Math.max(0,n-training.guard)+'</strong>':'对手正在<br><strong>调息</strong>')+'</div>'+
 fighter(g?1:3,g?'关红绡':'祁照',d.other,g?30:56)+'</div><p>'+d.msg+'</p>'+
 (lost?btn('retry','整息再战','ink'):'<div class="energy">真气　'+'● '.repeat(d.qi)+'○ '.repeat(3-d.qi)+'</div><div class="moves">'+moves.map(([a,b],i)=>i===3&&!s.skill||i===4&&!d.salve?'':'<button data-act="move'+i+'" '+(d.qi<[0,0,2,1,0][i]?'disabled':'')+'>'+a+'<small>'+(i===1&&s.origin?.id==='boat'?'抵消来势　真气 +2':b)+'</small></button>').join('')+'</div>')+btn(g?'pledge':'map',g?'收势问契':'退回山下','text')+'</section>'
 DuelArt.mount(view.querySelector('.duel-stage'),lifepath.info(s)?.hero.id||'boat',g?'guan':'qi');
}
async function move(i){
 if(busy||!Number.isInteger(i)||i<0||i>4)return;
 let d=s.duel,n=intent();
 if(d.hp<=0||i===2&&d.qi<2||i===3&&(!s.skill||!d.qi)||i===4&&!d.salve)return;
 const training=SpringPractice.effects(s.practice);
 const moves=chapterPractice.moves(training);
 const hit=[training.ferry,0,training.surge,n+training.reflect,0][i],incoming=i===1||i===3?0:Math.max(0,n-training.guard);
 const ward=incoming>0&&d.paper, hurt=ward?0:incoming;
 const xp=s.practice?.roster.shen.xp;
 const rank=SpringPractice.tier(xp?.[['step','tide','sluice','wave','sprout'][i]]||0);
 busy=true;
 const arena=view.querySelector('.arena');
 arena.setAttribute('aria-busy','true');
 try{
   await DuelArt.play(arena.querySelector('canvas'),{move:i,n,hurt,hit,ward,finish:hit>=d.other,rank});
 }finally{
   busy=false;
   arena.removeAttribute('aria-busy')
 }
 if(!arena.isConnected||s.duel!==d)return;
 if(ward)d.paper=false;
 if(i===4){d.salve=false;d.hp=Math.min(training.hp,d.hp+training.heal)}
 d.other=Math.max(0,d.other-hit);
 d.qi=Math.min(3,d.qi+[1,s.origin?.id==='boat'?2:1,-2,-1,0][i]);
 note(46+i*2,1,.1);
 if(!d.other)return jump(screen==='fightG'?'trained':'won');
 d.hp=Math.max(0,d.hp-hurt);d.turn++;
 d.msg=d.hp?'使出「'+moves[i][0]+'」　对手气势 −'+hit+'　自身气势 −'+hurt:'…';
 if(ward)d.msg+='　纸衣代受';
 persist();fight()
}
function end(){
 const k=Object.keys(endings).find(x=>s[x]);
 const clue={land:'…',sect:'…',share:'…'};
 view.innerHTML='<article class="panel finale"><div class="eyebrow">第一回　·　三月雪　终</div><h2>'+endings[k]+'</h2><p>'+clue[k]+'</p><p>…<br>…</p><p>…</p><div class="eyebrow">下回　·　…</div>'+btn('rewind','重回落印前','ink')+btn('home','返回题画','text')+'</article>'
 view.querySelector('.finale').insertAdjacentHTML('beforeend',btn('world','…','ink'));
}
