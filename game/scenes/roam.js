'use strict';
const Roam=(()=>{
 const arrows={a:[-1,0],d:[1,0],w:[0,-1],s:[0,1],arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1]};
 const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const angle=(dx,dy)=>(Math.round(Math.atan2(dx,dy)*4/Math.PI)+8)%8;
 const row={down:0,right:2,up:4,left:6};
 const background=id=>typeof District!=='undefined'?District.background(id):'assets/district/'+id+'.png';

 let seekHere=()=>false;
 const shortHint={dock:'…',town:'…',herb:'…',bridge:'…',mill:'…',field:'问老农借稻芽',hall:'…'};
 function hint(id){
   if(id==='dock'&&!s.town&&!s.herb)return shortHint.dock;
   if(id==='herb'&&s.herb&&!s.cure&&!s.rice)return '…';
   if(id==='bridge'&&!s.bridge&&proofCount(s)<2)return '…';
   if(id==='hall'&&!s.bridge)return '…';
   if(id==='field'&&!s.herb)return '…';
   if(id==='field'&&!s.rice)return shortHint.field;
   if(id==='town'&&s.bridge&&!s.vote&&s.cure&&s.mill)return '…';
   if(id==='field'&&s.rice&&!s.cure)return '…';
   if(id==='herb'&&s.rice&&!s.cure)return '…';
   if(id==='hall'&&s.win)return '…';
   if(!s[id]&&id!=='dock'&&id!=='field')return shortHint[id];
   return objective(s);
 }
 function sprite(c,p,t,walking,running){
   dockPixels.person(c,p.skin,p.x,p.y,p.row,t,walking,p.style,p,running)
 }
 let held=[],walkIn=null;
 function enter(id,from,boat=false,arrival){
   const w=s.inYears?s.years:s.world;
   Trails.leave(w);
   const old=w.place;
   const plot=Valley.plots[id];
   const gate=plot.exits.find(p=>p.to===from);
   const [x,y]=arrival|| (boat?plot.boatArrival:gate?.arrive||plot.spawn);
   if(s.inYears){
     RiverTime.advance(w,boat?1:WorldBook.travel(old,id));w.place=id;w.onFoot=true;
   }else{
     WorldBook.arrived(id,boat?1:WorldBook.travel(s.loc,id));
     s.loc=id;
   }
   w.foot={id,x,y,large:!!plot.width,row:gate?(row[gate.dir]+4)%8:0};
   persist();render()
 }
 function atlas(){
   if(s.inYears){s.years.onFoot=false;persist();return WorldBook.yearsMap()}
   if(view.querySelector('.atlas'))showMap();else showAtlas()
 }
 function mount(years=false,seek){
   WorldBook.init();
   const w=years?s.years:s.world,id=w.place,plot=Valley.plots[id];
   if(years)RiverTime.calendar(w);
   const width=plot.width||640,height=plot.height||360;
   const base=Valley.points(id,years,w),ground=Valley.terrain(plot,[]);
   let points=years?RiverLife.populate(w,id,plot,base,seek):base;
   const [x,y]=plot.spawn;
   const foot=w.foot?.id===id&&(!plot.width||w.foot.large)&&ground.free(w.foot.x,w.foot.y)?w.foot:{id,x,y,row:0};
   const actor={...foot,skin:s.origin?.id||'boat'};
   const exits=points.filter(p=>p.to);
   function activity(){
     if(w.snow&&!w.snow.end)return RiverTime.snow.hint(w);
     const f=RiverTime.fair(w,true),h=w.time%96;
     if(h<24||h>=88)return '…';
     return (f.active?'此刻':f.inDays?f.inDays+'日后':'今日申时')+' · '+names[f.site]+f.title;
   }
   const mainText=years?activity():hint(id);
   view.innerHTML='<section class="roam" data-site="'+id+'"><div class="roam-world"><div class="roam-land" style="background-image:url('+background(id)+')"></div><canvas class="roam-actors" width="'+width+'" height="'+height+'"></canvas></div>'+
     '<div class="roam-labels"></div><div class="roam-talk" hidden></div>'+
     '<button class="roam-action"></button></section>'+WorldBook.clock()+(years?WorldBook.questBar(w):'')+
     '<div class="task"><b>'+names[id]+'</b><span>'+mainText+'</span></div>'+
     btn('atlas','山河图 <kbd>M</kbd>','roam-map')+
     (years?btn('world:people:here','访友','journal practice-map'):btn('practice','修炼','journal practice-map'));
   const root=view.querySelector('.roam'),world=root.querySelector('.roam-world');
   const c=world.querySelector('canvas').getContext('2d');
   c.imageSmoothingEnabled=false;
   const labels=root.querySelector('.roam-labels'),talk=root.querySelector('.roam-talk'),use=root.querySelector('.roam-action');
   const controller=new AbortController(),signal=controller.signal;
   const trails=Trails.create(id,ground,world,w);
   if(w.foot?.id===id&&w.foot.large&&trails.locate(w.foot))Object.assign(actor,w.foot);
   const keys=new Set(held),quiet=Motion.matches;
   held=[];
   let walking=false,route=[],goal=null,near=null,panX=0,panY=0,k=1,grain=1,last=performance.now(),dirty=false,saveAt=0;
   if(walkIn){
     const [x,y]=walkIn;walkIn=null;
     route=ground.path(actor,{x,y})
   }
   let moveResidents,seenTime=-1;
   const locked=()=>!root.isConnected||busy||modal||document.querySelector('dialog[open]');
   function save(){
     if(!dirty)return;
     w.foot={id,x:actor.x,y:actor.y,row:actor.row,large:!!plot.width};dirty=false;
     persist();saveAt=performance.now()
   }
   function stop(){
     route=[];goal=null;keys.clear();walking=false;
   }
   function say(p,text,option,callback){
     stop();
     if(w.time!==seenTime)view.querySelector('.river-clock').outerHTML=WorldBook.clock();
     talk.innerHTML='<b>'+p.name+'</b><span>'+text+'</span><div>'+(option?'<button>'+option+'</button>':'')+'<button>告辞</button></div>';
     talk.hidden=false;
     if(p.skin)talk.dataset.skin=p.skin;else delete talk.dataset.skin;
     Speech.speak(talk,talk.querySelector('span'),p.name,!talk.dataset.speaker||talk.dataset.speaker!==p.name);
     talk.dataset.speaker=p.name;
     talk.querySelector('button:last-child').onclick=()=>talk.hidden=true;
     if(option)talk.querySelector('button').onclick=()=>{talk.hidden=true;callback()};
   }
   function visitPerson(p,reply){
     const v=w.people[p.visitor],tie=RiverTime.bonds.standing(v);
     say(p,reply||p.line,'…',()=>act('world:person:'+p.visitor));
     talk.querySelector('b').textContent=p.name+'　·　'+tie+'　'+(reply?'':p.job);
     const buttons=talk.querySelector('div');
     const f=w.snow;
     if(years&&f&&!f.end){
       function story(label,node){
         const b=document.createElement('button');
         b.dataset.story=node;b.textContent=label;
         b.onclick=()=>{talk.hidden=true;WorldBook.engage(node)};
         buttons.prepend(b)
       }
       if(p.name==='关红绡'){
         if(id==='town'&&!s.town)story('…',s.started?'town':'witness');
         if(id==='dock'&&!s.started&&w.time<68)story('问桃树','ferryNews');
         if(id==='town'&&(f.open||s.mill||s.bridge)&&!f.help.expose)story('公开丹塔账目','expose');
         if(id==='town'&&s.cure&&!s.vote)story('召集乡亲帮忙','rally')
       }
       if(p.name==='杜青禾')story(s.rice&&!s.cure?'…':'…',s.rice&&!s.cure?'cure':s.herb?'herbAgain':s.started?'herb':'doctor');
       if(p.name==='祁照'){
         if(id==='bridge')story('看当年的约',proofCount(s)+(w.time>=72&&!s.town?1:0)+(w.time>=76&&!s.herb?1:0)>=2?(s.started?'bridge':'writ'):'early');
         if(id==='hall')story('跟祁照打一场',s.win?'verdict':s.heard?'returnHall':s.started?'hall':'lateHall')
       }
       if(p.name==='丁潮生'&&f.step>0&&!s.started)story('接过桃树','handover');
     }
     const actions=[['chat','闲谈 · 两刻'],['walk','同行 · 十二刻']];
     if(years&&RiverTime.fair(w)?.hosts.includes(v.name)&&v.tie?.last.乡会!==RiverTime.day(w)){
       actions.unshift(['fair',RiverTime.bonds.gathering[v.name][1]+' · 两刻']);
     }
     if(years&&RiverLife.held(w).length&&v.tie?.last.薄礼!==RiverTime.day(w)){
       const offer=document.createElement('button');
       offer.textContent='赠手作';offer.dataset.offer='open';
       offer.onclick=()=>{
         say(p,'想送哪一件？','再聊几句',()=>visitPerson(p));
         for(const site of RiverLife.held(w)){
           const choice=document.createElement('button');
           choice.dataset.offer=site;choice.textContent=RiverLife.crafts[site][0];
           choice.onclick=()=>{
             const text=RiverLife.present(w,v,site);persist();
             if(RiverTime.routine(w,v).site===id&&RiverTime.routine(w,v).action!=='歇宿')visitPerson(p,text);
             else say(p,text+'　（'+p.name+'已告辞。）');
           };
           talk.querySelector('div').prepend(choice)
         }
       };
       buttons.insertBefore(offer,buttons.lastChild)
     }
     for(const [key,label] of actions){
       if(key==='walk'&&!v.tie?.days)continue;
       const b=document.createElement('button');
       b.dataset.social=key;b.textContent=label;
       b.onclick=()=>{
         const result=RiverTime.bonds.act(w,v,key,years?Infinity:95);
         if(result.ok)persist();
         const r=RiverTime.routine(w,v);
         if(r.site!==id||r.action==='歇宿')return say(p,result.text+'　（'+v.name+'已告辞。）');
         visitPerson(p,result.text)
       };
       buttons.insertBefore(b,buttons.lastChild)
     }
   }
   function interact(p){
     if(!p||locked()||!talk.hidden)return;
     stop();
     actor.row=angle(p.x-actor.x,p.y-actor.y);
     if(p.skin)p.row=(actor.row+4)%8;
     dirty=true;save();
     if(p.door){const guest=p.seek;delete p.seek;return District.open(p.door,guest)}
     if(p.sight)return say(p,p.line);
     if(p.boatStory){
       if(w.snow.end)return say(p,w.snow.log.at(-1).text,'查看当夜进展',()=>act('world:snow'));
       if(s.started)return WorldBook.engage(visit(s,'dock'));
       if(w.time>=68)return say(p,'…'+(w.time<80?'听潮桥':'栖霞观')+'了。','查看进展',()=>act('world:snow'));
       return say(p,'…','进舱看送货单',()=>WorldBook.engage('intro'))
     }
     if(p.trail)return Trails.event(p,w,say);
     if(p.to){
       if(p.boat)return enter(p.to,id,true);
       route=trails.onward(actor,p);return
     }
     if(p.storySite)return WorldBook.engage(id==='field'?(s.rice?'fieldAgain':'field'):w.time>=84?'millAgain':visit(s,id));
     if(p.main){
       if(id==='field'&&!s.herb)return say(p,'…');
       return jump(visit(s,id))
     }
     if(p.relic){
       w.memories??={};
       const fresh=!w.memories[id];
       w.memories[id]={name:p.name,text:p.line};
       const count=Object.keys(w.memories).length;
       if(fresh){
         note(81,1.3,.08);
         if(count===7){
           w.fame+=3;
           RiverTime.log(w,'行迹','…');
         }
         persist()
       }
       const noteText=p.line+'　〔沿河拾遗 '+count+'/7'+(count===7?' · 七地已齐':'')+'〕';
       if(!years)return say(p,noteText);
       const [item,verb]=RiverLife.crafts[id],made=w.handmade?.[id];
       if(made?.held)return say(p,noteText+'　行囊里还留着'+item+'。');
       if(made?.day===RiverTime.day(w))return say(p,noteText+'　…'+item+'。');
       return say(p,noteText,verb+' · 四刻',()=>{
         const text=RiverLife.make(w,id);persist();say(p,text);
       })
     }
     if(p.visitor!=null)return visitPerson(p);
     if(id==='dock'&&!years){
       const text=whiteReedDock.chat(s,p.skin);persist();
       if(p.skin==='old'&&s.dockTea==='served')return say(p,text,'乘船到百草庐',()=>enter('herb',id,true));
       return say(p,text)
     }
     say(p,p.line)
   }
   const radius=p=>p.to?32:p.skin?39:36;
   function aim(target,point=null){
     if(locked()||!talk.hidden)return;
     sound();
     stop();document.activeElement?.blur();
     if(point&&dist(actor,point)<radius(point))return interact(point);
     route=trails.path(actor,target);goal=point;
     if(point&&route.length===0){goal=null;toast('…')}
   }
   function label(p){
     p.row=p.x>width/2?7:1;
     const b=p.button=document.createElement('button');
     b.className=p.to?'roam-exit':p.skin?'roam-name':'roam-item';
     if(p.main)b.classList.add('roam-main');
     b.dataset.point=p.name;
     if(p.to)b.dataset.gate=p.to;
     if(p.door)b.dataset.door=p.door;
     if(p.sight)b.dataset.sight=p.name;
     if(p.boatStory)b.classList.add('roam-memory');
     if(p.part)b.classList.add('story-person');
     if(p.visitor!=null)b.dataset.visitor=p.visitor;
     if(p.relic)b.dataset.relic=id;
     b.setAttribute('aria-label',p.name);
     b.innerHTML=p.to?(p.boat?'舟':''):p.door?'门':p.boatStory||p.main&&!p.skin?'●':p.relic||p.sight?'○':(p.main?'<i>·</i> ':'')+p.name;
     b.onclick=()=>aim(p,p);
     labels.append(b);
   }
   function residents(){
     moveResidents=RiverLife.crowd(w,id,points,ground,actor);
     for(const p of points)if(p.skin){
       p.button.title=p.name+' · '+p.job;
       p.button.dataset.job=p.job;
       if(p.visitor!=null&&w.watch.includes(p.visitor))p.button.classList.add('tracked');
     }
   }
   points.forEach(label);
   residents();
   //…
   let asked='';
   function mark(){
     if(!years)return;
     const q=WorldBook.quest(w),key=JSON.stringify(q);
     if(key!==asked){asked=key;const old=view.querySelector('.quest'),box=document.createElement('div');box.innerHTML=WorldBook.questBar(w);if(old)old.replaceWith(...box.childNodes)}
     for(const p of points)p.button?.classList.toggle('quest-who',!!q&&q.site===id&&(q.who?p.name===q.who:!!(p.storySite||p.boatStory&&!s.started)));
   }
   function clockTick(dt){
     mark();
     //…
     if(!w.still&&!document.hidden&&!(w.snow&&!w.snow.end&&w.snow.help.started)){
       w.elapsed=(w.elapsed||0)+dt;
       if(w.elapsed>=12000){
         w.elapsed%=12000;
         const count=w.events.length;
         RiverTime.advance(w,1);persist();
         const news=w.events.slice(count).find(e=>e.kind==='三月雪'||e.ids.some(i=>w.watch.includes(i))||e.kind==='委托'&&e.accepted);
         if(news)toast(news.text);
       }
     }
     if(w.time!==seenTime){
       const h=w.time%96;
       view.querySelector('.river-clock').outerHTML=WorldBook.clock();
       if(!years&&w.snow.end){WorldBook.free();return}
       if(years){
         view.querySelector('.task span').textContent=activity();
         root.dataset.light=h<24||h>=88?'night':h>=72?'dusk':h<32?'dawn':'day';
         if(seenTime>=0){
           const f=RiverTime.fair(w);
           if(h===64&&f)toast(names[f.site]+' · '+f.title+'开始了');
           if(h===88)toast('…T…');
           if(w.snow.end)for(const p of points.filter(p=>p.storySite))p.button.remove();
           if(w.snow.end)points=points.filter(p=>!p.storySite);
           const list=RiverLife.populate(w,id,plot,base).filter(p=>p.skin);
           const prior=points.filter(p=>p.skin);
           for(const p of list){
             const old=prior.find(q=>q.visitor===p.visitor);
             if(old)Object.assign(p,{x:old.x,y:old.y});
             if(old&&goal===old)goal=p
           }
           if(goal?.skin&&!goal.trail&&!list.includes(goal)){goal=null;route=[];toast('…')}
           for(const p of prior)p.button.remove();
           points=points.filter(p=>!p.skin).concat(list);
           list.forEach(label);
           residents();
         }
       }
       seenTime=w.time;
     }
   }
   clockTick(0);
   const chart=document.createElement('button');
   chart.className='local-chart';
   chart.textContent='全景 · V';
   chart.title='…(V)';
   view.querySelector('.task b').replaceChildren(chart);
   chart.onclick=()=>{
     if(locked()||!talk.hidden)return;
     stop();save();
     if(trails.active)return trails.map(actor,aim,interact);
     District.overview(root,id,points,actor,aim);
     const caption=root.querySelector('.chart-caption');
     if(caption&&root.clientWidth>=800)caption.append('　·　'+view.querySelector('.task span').textContent)
   };
   use.onclick=()=>near&&interact(near);
   world.onclick=e=>{
     if(!talk.hidden){talk.hidden=true;return}
     const rect=world.getBoundingClientRect();
     const u=(e.clientX-rect.left)/k,v=(e.clientY-rect.top)/k;
     const target=[...points,...trails.walkers].filter(p=>p&&!p.waiting&&!p.to&&Math.abs(p.x-u)<=19&&v>p.y-(p.skin?49:22)&&v<=p.y+9).sort((a,b)=>b.y-a.y)[0];
     if(target)aim(target,target);
     else aim({x:u,y:v})
   };
   function input(e){
     if(locked()||e.altKey||e.ctrlKey||e.metaKey)return;
     const key=e.key.toLowerCase();
     if(key==='v'&&!e.repeat){e.preventDefault();chart.click();return}
     if(!arrows[key]&&!['e','enter',' ','escape','shift','m'].includes(key))return;
     if([' ','enter'].includes(key)&&e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible'))return;
     e.preventDefault();e.stopImmediatePropagation();
     if(e.repeat)return;
     if(key==='shift')return Speech.toggleRun();
     if(['e','enter',' '].includes(key)&&Speech.talking())return;
     if(!talk.hidden){talk.hidden=true;return}
     if(key==='m'){save();return atlas()}
     if(arrows[key]){sound();route=[];goal=null;keys.add(key);return}
     if(key==='escape'){stop();return Settings.open()}
     if(near)interact(near);else toast('…E 互动')
   }
   document.addEventListener('keydown',input,{capture:true,signal});
   document.addEventListener('keyup',e=>{const key=e.key.toLowerCase();keys.delete(key)},{signal});
   const pause=()=>{if(root.isConnected){stop();save()}};
   window.addEventListener('blur',pause,{signal});
   window.addEventListener('pagehide',pause,{signal});
   document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()},{signal});
   document.addEventListener('click',e=>{if(root.isConnected&&!root.contains(e.target))pause()},{capture:true,signal});
   function tick(dt){
     let dx=0,dy=0;
     for(const key of keys){dx+=arrows[key][0];dy+=arrows[key][1]}
     walking=false;
     let left=dt*(s.running ? .185 : .116);
     if(dx||dy){
       const length=Math.hypot(dx,dy);
       while(left>0){
         const h=Math.min(2,left)/length;
         if(trails.free(actor.x+dx*h,actor.y)){actor.x+=dx*h;walking=true}
         if(trails.free(actor.x,actor.y+dy*h)){actor.y+=dy*h;walking=true}
         left-=2
       }
     }else if(route.length){
       while(route.length&&left>0){
         const [tx,ty]=route.at(-1);
         dx=tx-actor.x;dy=ty-actor.y;
         const d=Math.hypot(dx,dy);
         if(d<=left){actor.x=tx;actor.y=ty;route.pop()}
         else{actor.x+=dx/d*left;actor.y+=dy/d*left}
         walking=true;left-=d
       }
       if(goal&&dist(goal,actor)<(goal.to?14:26)){interact(goal);return}
       if(!route.length&&goal){
         if(dist(goal,actor)<radius(goal)){interact(goal);return}
         goal=null;toast('…')
       }
     }
     const arrival=trails.arrived(actor);
     if(arrival){
       held=[...keys];dirty=false;
       if(!held.length)walkIn=arrival.other.arrive;
       return enter(arrival.gate.to,id,false,[actor.x-arrival.px,actor.y-arrival.py])
     }
     if(walking){actor.row=angle(dx,dy);dirty=true}
     w.foot={id,x:actor.x,y:actor.y,row:actor.row,large:!!plot.width};
     if(dirty&&(!walking||performance.now()-saveAt>900))save()
   }
   function layout(){
     const W=root.clientWidth,H=root.clientHeight;
     //…
     const dpr=window.devicePixelRatio||1;
     k=Math.max(W/width,H/height,Math.max(1,Math.round(Math.max(W/640,H/380)*dpr))/dpr);
     const ww=Math.round(width*k*dpr)/dpr,hh=Math.round(height*k*dpr)/dpr;
     const camera=trails.camera(actor,W/k,H/k);
     //…
     grain=k*dpr;
     const pin=(at,cam)=>(Math.round(at*grain)-Math.round((at-cam)*grain))/dpr;
     panX=pin(actor.x,camera[0]);panY=pin(actor.y,camera[1]);trails.pin(panX/k,panY/k);
     if(c.canvas.width!==Math.round(width*grain)){c.canvas.width=Math.round(width*grain);c.canvas.height=Math.round(height*grain);c.imageSmoothingEnabled=false}
     c.setTransform(grain,0,0,grain,0,0);
     root.dataset.trail=trails.active?.key||'';
     root.dataset.stride=walking?'yes':'no';
     const hour=w.time%96;
     root.dataset.light=hour<20||hour>=80?'night':hour<30?'dawn':hour>=68?'dusk':'day';
     root.style.setProperty('--px',Math.round(actor.x*k-panX)+'px');root.style.setProperty('--py',Math.round((actor.y-24)*k-panY)+'px');
     world.style.width=ww+'px';world.style.height=hh+'px';world.style.transform='translate('+-panX+'px,'+-panY+'px)';
     near=trails.near;
     const edges=[];
     for(const p of points){
       const d=dist(actor,p),b=p.button;
       if(p.waiting){b.hidden=true;b.dataset.queued='true';continue}
       if(b.dataset.queued){b.hidden=false;delete b.dataset.queued}
       if(d<radius(p)&&(!near||dist(near,actor)>d))near=p;
       if(p.to||p.door){
         const [x,y]=p.sign||[p.x,p.y-(p.door?24:0)];
         b.hidden=false;b.style.left=x*k-panX+'px';b.style.top=y*k-panY+'px';
         continue
       }
       if(trails.active){b.hidden=true;continue}
       b.hidden=false;
       const left=p.x*k-panX,top=(p.y-(p.skin?62:p.to?0:14))*k-panY;
       const margin=Math.max(54,W*.054);
       const tracked=p.main||p.relic||p.button.classList.contains('tracked')||(!years&&id==='dock'&&p.skin&&(p.skin==='tea'||p.skin==='old'));
       const off=tracked&&(left<margin||left>W-margin||top<0||top>H);
       if(!tracked&&!p.to)b.hidden=left<-20||left>W+20||top<-(p.skin?44*k:0)||top>H+5;
       if(b.hidden)continue;
       if(p.skin&&b.dataset.moving!==(p.walking?'yes':'no'))b.dataset.moving=p.walking?'yes':'no';
       b.classList.toggle('offscreen',!!off);
       let offset=p.to?clamp(top,H*.195,H*.76):clamp(top,H*.145,H*.85);
       const bx=p.to||tracked?clamp(left,margin,W-margin):left;
       if(tracked||p.to||p.door||p.skin){
         const rowGap=Math.max(36,H*.092);
         const free=y=>edges.every(([ex,ey])=>Math.abs(bx-ex)>margin*1.75||Math.abs(y-ey)>=rowGap-1);
         if(!free(offset)){
           for(let i=1;i<9;i++){
             const y=offset+Math.ceil(i/2)*(i%2?1:-1)*rowGap;
             if(y>H*.14&&y<H*.84&&free(y)){offset=y;break}
           }
         }
       }
       if(p.to||tracked||p.door)edges.push([bx,offset]);
       b.style.left=bx+'px';
       b.style.top=offset+'px';
       b.classList.toggle('near',d<radius(p));
       b.classList.toggle('found',!!(p.relic&&w.memories?.[id]));
       if(p.relic||p.sight)b.title=p.name;
     }
     use.hidden=!talk.hidden||!near;
     if(near){
       const msg=near.to?(near.boat?'乘舟':'沿路走'):near.door?'推门':(near.skin?'交谈':'查看')+' · '+near.name;
       if(use.dataset.msg!==msg){use.dataset.msg=msg;use.innerHTML='<kbd>E</kbd> '+msg}
     }
   }
   function draw(now){
     if(!root.isConnected){controller.abort();return}
     if(locked()||!talk.hidden){if(walking||keys.size||route.length)stop()}
     else if(!document.hidden){
       const dt=Math.max(0,now-last);
       clockTick(Math.min(500,dt));
       if(!root.isConnected){controller.abort();return}
       moveResidents(Math.min(80,dt),actor,goal);
       if(points.some(p=>p.inside))points=points.filter(p=>!p.inside);
       for(let left=Math.min(300,dt);left>0&&root.isConnected&&!locked()&&talk.hidden;left-=50)tick(Math.min(50,left));   //…
     }
     const elapsed=Math.min(80,now-last);
     last=now;
     if(!root.isConnected){controller.abort();return}
     layout();
     c.clearRect(panX/k-8,panY/k-8,root.clientWidth/k+16,root.clientHeight/k+16);
     const t=quiet?0:now;
     //…
     for(const [x,y] of (typeof WaterGlints!=='undefined'&&WaterGlints[id])||[]){
       const a=Math.sin(t*.0016+x*.37+y*.71);
       if(a<.25)continue;
       const l=2+Math.round(a*5);
       c.fillStyle='rgba(214,240,236,'+(a*.42).toFixed(2)+')';c.fillRect(x-(l>>1),y,l,1);
     }
     if(route.length){
       c.strokeStyle='#fff5cd';c.lineWidth=1.4;c.beginPath();c.ellipse(...route[0],8,4,0,0,7);c.stroke()
     }
     for(const p of exits)if(!p.boat)trails.sign(c,p);
     trails.paint(actor,root.clientWidth/k,root.clientHeight/k,k,t,walking,goal,sprite,locked()||!talk.hidden||document.hidden?0:elapsed,aim);
     for(const p of [...points.filter(p=>p.skin&&!p.waiting),actor].sort((a,b)=>a.y-b.y)){
       if(p===actor){
         if(trails.active||trails.visible&&(actor.y<48||actor.x<18||actor.x>width-18))continue;
         c.lineWidth=1.25;c.strokeStyle='#fff4bb';c.beginPath();c.ellipse(actor.x,actor.y,15,5,0,0,7);c.stroke()
       }
       sprite(c,p,t,p===actor?walking:p.walking,p===actor&&s.running);
       if(p!==actor)RiverLife.work(c,p,t)
     }
     if(!quiet){
       c.fillStyle=id==='hall'?'#fefeffcb':'#ffdcc99c';
       for(let n=1;n<=(id==='hall'?58:['dock','herb'].includes(id)?2:0);n++){
         const f=(n*151+t*(.014+n%4*.006))%height;
         c.fillRect((n*183+15*Math.sin(t*.001+n)+f*.35)%width,f,2,1+n%2)
       }
     }
     requestAnimationFrame(draw)
   }
   seekHere=i=>{
     if(!root.isConnected||!years||locked())return false;
     const room=RiverTime.routine(w,w.people[i]).room;
     const target=room?points.find(p=>p.door===room):points.find(p=>p.visitor===i);
     if(target&&room)target.seek=i;
     if(!target)return false;
     talk.hidden=true;
     aim(target,target);
     return true
   };
   draw(last);
   if(seek!=null){
     if(!seekHere(seek))toast('…')
   }
 }
 return {mount,enter,atlas,background,seek:i=>seekHere(i)}
})();
