'use strict';
// 剧情里能自己走动的一小段：走过去、说话、看东西。场地能不能走，跟交手时用的是同一张图。
const SagaWalk=(()=>{
 const TW=30,TH=20,OX=8,OY=7,SW=557,SH=314,{min,max,hypot,round,floor}=Math;
 const esc=t=>String(t??'').replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[ch]);
 const pics=new Map;
 const pic=src=>{if(!pics.has(src)){const i=new Image;i.src=src;pics.set(src,i)}return pics.get(src)};
 let now=null;
 const open=(v,x,y)=>(v.rows[floor((y-OY)/TH)]||'')[floor((x-OX)/TW)]==='.';
 const fits=(v,x,y)=>open(v,x-5,y-3)&&open(v,x+5,y-3)&&!v.spots.some(q=>q.solid&&hypot(q.x-x,(q.y-y)*1.6)<13);
 const mid=(i,j)=>[OX+i*TW+TW/2,OY+j*TH+13];
 // 站不下就挪到最近的空地
 function settle(v,x,y){
   if(open(v,x,y))return [x,y];let best=null;
   v.rows.forEach((row,j)=>[...row].forEach((c,i)=>{if(c!=='.')return;const [a,b]=mid(i,j),d=hypot(a-x,b-y);if(!best||d<best[0])best=[d,a,b]}));
   return best?best.slice(1):[x,y];
 }
 const ready=(v,q)=>(q.need||[]).every(id=>v.done.has(id));
 // 人不带记号、不发光：各干各的，走近了会停下手看你。能碰的东西描一道浅边。
 const wanted=(v,q)=>ready(v,q)&&!v.done.has(q.id);
 const near=v=>v.spots.filter(q=>hypot(q.x-v.me.x,(q.y-v.me.y)*1.3)<40).sort((a,b)=>wanted(v,b)-wanted(v,a)||hypot(a.x-v.me.x,a.y-v.me.y)-hypot(b.x-v.me.x,b.y-v.me.y))[0];

 function start(host,{site,background,walk,title='',mood='',done=[],taught=false,from=null,view=null,save=()=>{},talked=()=>{}}){
   stop();
   return new Promise(ok=>{
     const f=Arena.fields[Arena.fieldOf(site)]||Arena.fields.dock;
     const v=now={host,site,mood,walk,ok,save,talked,taught,rows:f.rows,bg:pic(background),done:new Set(done),keys:new Set,path:[],talk:null,went:0,cam:view&&{x:view.x,y:view.y},z:view?view.z:1,last:0};
     v.spots=walk.spots.map(q=>{const [x,y]=settle(v,q.x,q.y);return {...q,x,y,solid:!!q.who,skin:q.who&&Figures.resolve(q.who),row:0}});
     const [x,y]=from||settle(v,...walk.me);v.me={x,y,row:2,skin:Figures.resolve('我')};
     host.innerHTML='<section class="sg-walk" role="application" aria-label="'+esc(title)+'"><canvas></canvas><div class="sg-place">'+esc(title)+'</div><p class="sg-goal"><i></i><b>'+esc(walk.goal||'四处看看')+'</b></p><p class="sg-hint" role="status"></p><div class="sg-talk"></div></section>';
     const el=v.el=host.querySelector('canvas');
     el.onclick=ev=>{if(!v.cam)return;const r=el.getBoundingClientRect();tap(v,(ev.clientX-r.left)/v.k+v.cam.x,(ev.clientY-r.top)/v.k+v.cam.y)};
     v.talkbox=host.querySelector('.sg-talk');v.talkbox.onclick=ev=>{ev.stopPropagation();next(v)};
     addEventListener('keydown',down,true);addEventListener('keyup',up,true);addEventListener('blur',clear);
     requestAnimationFrame(tick);
   });
 }
 function stop(){if(!now)return;removeEventListener('keydown',down,true);removeEventListener('keyup',up,true);removeEventListener('blur',clear);now=null}
 const clear=()=>now?.keys.clear();
 const dirs={arrowup:'u',w:'u',arrowdown:'d',s:'d',arrowleft:'l',a:'l',arrowright:'r',d:'r'};
 function down(ev){
   const v=now;if(!v||ev.ctrlKey||ev.metaKey||ev.altKey||document.querySelector('dialog[open]'))return;
   const k=ev.key.toLowerCase(),d=dirs[k];
   if(d||k==='e'||k===' '||k==='enter'){ev.preventDefault();ev.stopImmediatePropagation()}else return;
   if(v.talk){if(!d&&!ev.repeat)next(v);return}
   if(d){v.keys.add(d);v.path=[];v.aim=null;return}
   if(!ev.repeat){const q=near(v);if(q)talk(v,q)}
 }
 function up(ev){const d=dirs[ev.key.toLowerCase()];if(d)now?.keys.delete(d)}
 function tap(v,x,y){
   if(v.talk)return next(v);
   const q=v.spots.find(q=>q.skin?Math.abs(q.x-x)<18&&y>q.y-52&&y<q.y+12:hypot(q.x-x,q.y-y)<18||q.ax&&Math.abs(q.ax-x)<22&&y>q.ay-46&&y<q.ay+10)
     ||v.spots.find(q=>q.boat&&x>331&&x<537&&y>62&&y<127);
   if(q&&near(v)===q)return talk(v,q);
   route(v,q?q.x:x,q?q.y:y,q);
 }
 // 点到哪儿走到哪儿：先在格子上找路，再走直线
 function route(v,x,y,q){
   const at=(x,y)=>[floor((x-OX)/TW),floor((y-OY)/TH)],goal=at(...settle(v,x,y)),from=at(v.me.x,v.me.y),key=p=>p.join(),seen=new Map([[key(from),null]]),list=[from];
   while(list.length){const p=list.shift();if(key(p)===key(goal))break;
     for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]]){const n=[p[0]+i,p[1]+j];if(seen.has(key(n))||(v.rows[n[1]]||'')[n[0]]!=='.')continue;seen.set(key(n),p);list.push(n)}}
   if(!seen.has(key(goal)))return;
   const path=[];for(let p=goal;p;p=seen.get(key(p)))path.unshift(mid(...p));path.shift();
   if(!q&&open(v,x,y)){path.pop();path.push([x,y])}
   v.path=path;v.aim=q||null;
 }
 function talk(v,q){
   v.keys.clear();v.path=[];v.aim=null;
   const ok=ready(v,q),miss=!ok&&v.spots.find(o=>q.need.includes(o.id)&&!v.done.has(o.id));
   v.talk={q,ok,line:0,lines:ok?v.done.has(q.id)&&q.again||q.lines:[q.wait||'还差一步：先去找'+(miss?.name||miss?.who||'别人')+'。']};
   if(q.who){const dx=v.me.x-q.x,dy=v.me.y-q.y;q.row=row(dx,dy);v.me.row=row(-dx,-dy)}
   say(v,true);
 }
 function say(v,fresh){
   const t=v.talk,raw=t.lines[t.line],[who,text]=Array.isArray(raw)?raw:['',raw],same=v.voice===who&&!fresh;v.voice=who;
   v.talkbox.innerHTML='<div class="sg-dialog'+(who?'':' sg-narr')+'">'+(who?'<img class="sg-bust" alt="" src="'+Figures.bust(who)+'">':'')+'<div class="sg-words">'+(who?'<h2>'+esc(who==='我'?lifepath.info(s)?.hero.name||'沈渡':who)+'</h2>':'')+'<div class="line">'+esc(text)+'</div><div class="sg-foot"><button>继续　›</button></div></div></div>'+SagaBook.holdMark();
   Speech.speak(v.talkbox.firstChild,v.talkbox.querySelector('.line'),who,!same);
 }
 // 长按 C：这个人的话一次说完
 function dash(){const v=now;if(!v?.talk)return false;const t=v.talk;while(now===v&&v.talk===t){Speech.finish();next(v)}return true}
 function next(v){
   if(Speech.talking())return;
   const t=v.talk;if(++t.line<t.lines.length)return say(v);
   v.talk=null;v.voice=null;v.talkbox.innerHTML='';
   if(!t.ok)return;
   v.done.add(t.q.id);v.taught=true;v.save([...v.done]);v.talked(t.q);
   if(t.q.end||!v.spots.some(q=>q.end)&&v.spots.every(q=>v.done.has(q.id))){const ok=v.ok,end={me:v.me,spots:v.spots,cam:{...v.cam,w:v.el.clientWidth/v.k,h:v.el.clientHeight/v.k}};stop();ok(end)}
 }
 const row=(dx,dy)=>{const a=Math.atan2(dy,dx);return [2,1,0,7,6,5,4,3][(round(a/(Math.PI/4))+8)%8]};
 function step(v,dt){
   const m=v.me;let dx=0,dy=0;v.walking=false;if(v.talk)return;
   if(v.keys.size){dx=v.keys.has('r')-v.keys.has('l');dy=v.keys.has('d')-v.keys.has('u')}
   else if(v.path.length){
     const [x,y]=v.path[0];dx=x-m.x;dy=y-m.y;
     if(hypot(dx,dy)<3){v.path.shift();if(!v.path.length&&v.aim&&near(v)===v.aim)talk(v,v.aim);return}
   }
   if(v.aim&&hypot(v.aim.x-m.x,(v.aim.y-m.y)*1.3)<30)return talk(v,v.aim);
   const n=hypot(dx,dy);if(!n)return;
   const d=min(dt*.092,v.path.length?n:9),X=m.x+dx/n*d,Y=m.y+dy/n*d*(v.keys.size?.8:1),ox=m.x,oy=m.y;
   if(v.path.length||fits(v,X,Y)){m.x=X;m.y=Y}else if(fits(v,X,m.y))m.x=X;else if(fits(v,m.x,Y))m.y=Y;
   m.row=row(dx,dy);v.walking=m.x!==ox||m.y!==oy;v.went+=hypot(m.x-ox,m.y-oy);
 }
 function tick(t){
   const v=now;if(!v)return;
   if(!v.el.isConnected)return stop();
   const gone=min(300,t-(v.last||t)),dt=min(50,gone);v.last=t;for(let left=gone;left>0;left-=50){step(v,min(50,left));if(now!==v)return}
   const el=v.el,dpr=min(2,devicePixelRatio||1),W=el.clientWidth,H=el.clientHeight;
   if(el.width!==round(W*dpr)||el.height!==round(H*dpr)){el.width=round(W*dpr);el.height=round(H*dpr)}
   v.z+=(1-v.z)*min(1,dt/420);if(v.z<1.004)v.z=1;
   const k=v.k=max(W/SW,H/SH)*v.z,c=el.getContext('2d'),w=W/k,h=H/k;
   const to={x:max(0,min(SW-w,v.me.x-w/2)),y:max(0,min(SH-h,v.me.y-h/2))},f=min(1,dt/130);
   v.cam=v.cam?{x:max(0,min(SW-w,v.cam.x+(to.x-v.cam.x)*f)),y:max(0,min(SH-h,v.cam.y+(to.y-v.cam.y)*f))}:to;
   const by=v.talk?null:near(v),glow=q=>v.talk||q.skin?0:q===by?.9:wanted(v,q)?.5:0;
   for(const q of v.spots)if(q.skin){if(q===by&&!q.sly||v.talk?.q===q){q.act=null;q.moving=false;q.row=row(v.me.x-q.x,v.me.y-q.y)}else SagaLife.step(q,dt,{blocked:(x,y)=>!open(v,x,y)||hypot(x-v.me.x,(y-v.me.y)*1.6)<20})}
   c.setTransform(dpr*k,0,0,dpr*k,0,0);c.imageSmoothingEnabled=false;c.fillStyle='#14161a';c.fillRect(0,0,w,h);c.translate(-v.cam.x,-v.cam.y);
   const bob=SagaScenery.sway(t);
   SagaScenery.back(c,v.site,t,{night:/night|storm/.test(v.mood),glow:max(0,...v.spots.filter(q=>q.boat).map(glow))});
   for(const q of v.spots)if(q.art)SagaScenery.thing(c,q.art,q.ax,q.ay+(q.float?bob:0),glow(q));
   SagaStage.sky(c,v.mood,v.site,SW,SH);
   for(const a of [...v.spots,v.me].sort((p,q)=>p.y-q.y)){
     if(!a.skin)continue;
     c.save();c.translate(round(a.x),round(a.y));if(a.act==null||!Figures.work(c,a.skin,a.row,a.act))Figures.dock(c,a.skin,a.row,t,a===v.me?v.walking:a.moving,null,a);c.restore();
   }
   SagaStage.flakes(c,v.mood,t,SW,SH);
   // 记号和名字按屏幕大小写，不跟着像素放大
   c.setTransform(dpr,0,0,dpr,0,0);c.textAlign='center';c.lineJoin='round';
   const big=max(14,min(20,H*.024)),put=(text,x,y,size,col)=>{c.font='600 '+size+'px "Noto Serif SC","Source Han Serif SC","Songti SC",SimSun,serif';c.lineWidth=size*.26;c.strokeStyle='#16110fe6';c.strokeText(text,x,y);c.fillStyle=col;c.fillText(text,x,y)};
   for(const q of v.spots){
     const px=q.ax||q.x,py=q.art?q.ay-46:q.y-(q.skin?q.act>=17&&q.act!==19&&q.act!==20?42:54:16),x=(px-v.cam.x)*k,y=(py-v.cam.y)*k,name=q.name||q.who||'',on=wanted(v,q)&&!v.talk;
     if(on&&(q.end||!q.skin)&&(x<0||x>W||y<0||y>H)){   // 要紧的在画面外：边上给个箭头
       const ex=max(34,min(W-34,x)),ey=max(H*.16,min(H-40,y)),a=Math.atan2(y-ey,x-ex);
       c.save();c.translate(ex,ey);c.rotate(a);c.fillStyle='#f5b544';c.strokeStyle='#16110f';c.lineWidth=3;c.beginPath();c.moveTo(13,0);c.lineTo(-7,-9);c.lineTo(-7,9);c.closePath();c.stroke();c.fill();c.restore();put(name,ex+(x<0?big*1.6:x>W?-big*1.6:0),ey+(y>H?-big:big*1.7),big*.8,'#efe4cd');continue}
     if(q===by){   // 走近了：一块牌子写清楚按什么、做什么
       const say=q.skin?'和'+name+'说话':q.verb||'看看'+name;c.font='600 '+big+'px "Noto Serif SC","Source Han Serif SC","Songti SC",SimSun,serif';const w=c.measureText(say).width+big*2.7,h=big*1.8,l=max(6,min(W-w-6,x-w/2)),top=y-h+big*.3;
       c.fillStyle='#17140fe8';c.fillRect(l,top,w,h);c.strokeStyle='#d9a64a';c.lineWidth=1.5;c.strokeRect(l+.5,top+.5,w-1,h-1);
       c.fillStyle='#f5b544';c.fillRect(l+big*.4,top+big*.35,big*1.1,big*1.1);c.fillStyle='#1b150c';c.textAlign='center';c.fillText('E',l+big*.95,top+big*1.26);c.fillStyle='#fff0c4';c.textAlign='left';c.fillText(say,l+big*1.9,top+big*1.26);c.textAlign='center';
     }else if(ready(v,q)&&(!q.skin||q.end||hypot(q.x-v.me.x,q.y-v.me.y)<150)){put(name,x,y,big*.86,on?'#ffe9b8':'#efe4cd');if(on&&!q.skin)put('▼',x,y-big*1.25,big*1.3,'#f5b544')}
   }
   const hint=v.taught||v.talk?'':v.went<50?'按住 W A S D 或方向键走路，也可以直接点地面':by?'按 E 说话，也可以直接点人':'走到人身边，就能跟他说话';
   if(hint!==v.hint){v.hint=hint;const el=v.host.querySelector('.sg-hint');el.textContent=hint;el.hidden=!hint}
   requestAnimationFrame(tick);
 }
 return {start,stop,dash,view:()=>now};
})();
globalThis.SagaWalk=SagaWalk;
