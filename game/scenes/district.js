'use strict';
const District=(()=>{
 const background=id=>'assets/scene/'+id+'.png';
 const width=480,height=270;
 //…
 const rooms={
   tea:['渡口茶舍','homes',0,[52,142,218,142,219,130,374,130,407,139,402,204,420,236,145,239,142,157,53,156],
    ['阿满','jade','斟茶','…'],
    ['青瓷盏',149,149,'…'],
    ['姜茶炉',394,142,'…']],
   wine:['灯市酒楼','homes',1,[45,159,106,155,109,141,169,129,405,129,411,143,311,153,311,241,21,241],
    ['跑堂小六','ochre','斟茶','…'],
    ['春酿',216,138,'…'],
    ['长条凳',307,207,'…']],
   rice:['灯市米铺','homes',2,[130,150,209,135,328,133,352,171,429,184,449,239,65,239,110,192],
    ['量米伯','old','抄账','…'],
    ['新米篓',121,187,'…'],
    ['赊账簿',341,155,'…']],
   herbal:['百草庐药堂','homes',3,[69,145,334,140,349,174,424,184,447,239,26,237],
    ['药童半夏','jade','拣药','…'],
    ['百眼柜',185,144,'…'],
    ['石药臼',363,179,'…']],
   pavilion:['听雨亭','work',0,[152,131,367,131,363,194,389,238,60,239,147,199],
    ['弈客','indigo','抄谱','…'],
    ['旧棋局',157,174,'…'],
    ['临水书案',358,176,'…']],
   workshop:['旧碓房','work',1,[110,194,133,152,185,124,364,136,382,186,420,239,63,239,65,222],
    ['鲁师傅','old','修水轮','…'],
    ['石磨',116,192,'…'],
    ['木匠台',378,185,'…']],
   farm:['南畦田舍','work',2,[45,154,150,143,153,123,285,126,347,145,369,176,393,194,431,225,419,240,139,239,120,195],
    ['桂嫂','plum','与家人围炉','…'],
    ['土灶',120,158,'…'],
    ['樟木箱',389,196,'…']],
   shrine:['栖霞观正殿','work',3,[96,143,373,143,393,182,434,216,448,240,40,240,45,184],
    ['小道童','indigo','扫阶','…'],
    ['祈愿牌',89,168,'…'],
    ['藏经架',390,180,'…']],
   umbrella:['桥西伞铺','lanes',0,[109,145,167,123,339,129,354,179,382,220,395,239,75,239],
    ['撑伞匠','ochre','修水轮','…'],
    ['朱伞',117,172,'…'],
    ['修伞案',348,165,'…']],
   fish:['桥西渔家','lanes',1,[75,202,139,171,151,126,301,126,355,159,409,181,408,239,75,239],
    ['鱼姑','jade','收缆','…'],
    ['青布被',150,165,'…'],
    ['鱼网',339,160,'…']],
   books:['桥东书坊','lanes',2,[137,126,369,129,381,182,409,238,121,238,154,193],
    ['装订匠','indigo','抄书','…'],
    ['线装书',154,171,'…'],
    ['卷轴筒',369,172,'…']],
   cloth:['桥东布庄','lanes',3,[152,128,355,127,352,199,392,240,82,239,146,180],
    ['绣娘','plum','整理行囊','…'],
    ['织机',151,167,'…'],
    ['裁衣台',347,190,'…']]
 };
 //…
 const errands=[
   ['tea','farm','姜茶','…','…'],
   ['rice','workshop','新米','…','…'],
   ['umbrella','pavilion','朱伞','…','…'],
   ['fish','wine','鲜鱼','…','…'],
   ['books','shrine','旧经','…','…'],
   ['cloth','herbal','布囊','…','…']
 ];
 const arrows={a:[-1,0],d:[1,0],w:[0,-1],s:[0,1],arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1]};
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const angle=(dx,dy)=>(Math.round(Math.atan2(dx,dy)*4/Math.PI)+8)%8;
 function open(id,seek){
   if(!rooms[id]||document.querySelector('dialog[open]'))return;
   const [title,sheet,index,boundary,[name,skin,job,words],...items]=rooms[id];
   const ground=Valley.terrain({width,height,floor:[boundary]});
   const actor={x:236,y:226,row:4};
   const local={name,skin,job,x:230,y:155,face:'left',walking:false};
   const spots=items.map(([name,x,y,line])=>({name,x,y,line}));
   const exit={x:238,y:236,name:'出门'};
   const w=s.inYears?s.years:s.world;
   const sleep=w.time%96>=88||w.time%96<24;
   const guests=w.people.filter(p=>RiverTime.age(w,p)>=16&&RiverTime.routine(w,p).room===id);
   const priority=p=>p.id===seek?-2:w.watch.includes(p.id)?-1:p.id;
   guests.sort((a,b)=>priority(a)-priority(b));
   const visitors=sleep?[]:guests.slice(0,2).map((p,i)=>{
     const [x,y]=ground.path(actor,{x:i?298:181,y:198})[0]||[235,190];
     const skin=Figures.look(p.name,RiverTime.age(w,p));
     return {name:p.name,guest:p.id,skin,x,y,face:i?'left':'right',job:'斟茶'}
   });
   const residents=sleep?[]:[local,...visitors];
   const targets=[...residents,...spots,exit];
   const bag=w.neighbours??={};
   const dialog=document.createElement('dialog');
   dialog.className='district';dialog.dataset.room=id;
   dialog.setAttribute('aria-label',title);
   dialog.innerHTML='<div class="house"><div class="house-floor"><canvas width="480" height="270"></canvas></div>'+
    '<div class="house-head"><strong>'+title+'</strong><button class="house-list">捎带</button></div>'+
    '<button class="house-back">出门 <kbd>Esc</kbd></button><button class="house-action" hidden></button>'+
    '<div class="house-talk" role="status" hidden></div></div>';
   document.getElementById('stage').append(dialog);
   const find=sel=>dialog.querySelector(sel);
   const scene=find('.house-floor'),talk=find('.house-talk'),action=find('.house-action');
   if(sleep){
     scene.classList.add('house-night');
     const sign=document.createElement('p');
     sign.className='sleep-note';sign.textContent=[name,...guests.slice(0,2).map(p=>p.name)].join('、')+(guests.length>2?'等人':'')+'…';
     scene.append(sign)
   }
   const c=find('canvas').getContext('2d');
   c.imageSmoothingEnabled=false;
   scene.style.backgroundImage='url('+background(sheet)+')';
   scene.style.backgroundPosition=(index%2?'100%':'0')+' '+(index<2?'0':'100%');
   const controller=new AbortController(),signal=controller.signal;
   const quiet=Motion.matches;
   const keys=new Set();
   let goal=null,route=[],walking=false,near=null,wait=900,round=0,steps=[],last=performance.now();
   const refresh=()=>find('.house-list').textContent='捎带 · '+Object.values(bag).filter(n=>n===1).length;
   function stop(){keys.clear();route=[];goal=null;walking=false}
   function leave(){
     stop();controller.abort();dialog.close();dialog.remove();
   }
   function say(heading,text,label,callback){
     stop();talk.replaceChildren();action.hidden=true;
     const b=document.createElement('b'),msg=document.createElement('span');
     b.textContent=heading;msg.textContent=text;talk.append(b,msg);
     if(label){
       const take=document.createElement('button');take.textContent=label;take.className='house-take';
       take.onclick=callback;talk.append(take)
     }
     const close=document.createElement('button');close.textContent=label?'再想想':'收起';
     close.onclick=()=>talk.hidden=true;talk.append(close);talk.hidden=false;Speech.speak(talk,msg,heading);
   }
   function chat(){
     const [from,to,item,offer,thanks]=errands.find(([a,b])=>a===id||b===id);
     const dest=rooms[to][0]+'的'+rooms[to][4][0],sender=rooms[from][0]+'的'+rooms[from][4][0];
     if(bag[from]===2)return say(name,words+'　上次的'+item+'，多谢你了。');
     if(!bag[from]&&id===from)return say(name,words+'\n'+offer,'捎上'+item,()=>{
       bag[from]=1;RiverTime.log(w,'邻里','替'+sender+'捎'+item+'给'+dest+'。');persist();refresh();
       say(name,'…'+dest+'。')
     });
     if(!bag[from])return say(name,words+'　…'+sender+'取'+item+'。');
     if(id===from)return say(name,'那份'+item+'…'+dest+'就成。');
     say(name,words+'\n你带来的'+item+'…','交出'+item,()=>{
       if(bag[from]!==1)return;
       bag[from]=2;w.fame++;RiverTime.log(w,'邻里','把'+item+'交给'+dest+'…');
       persist();refresh();note(79,1,.07);say(name,thanks+'　〔声望 +1〕')
     });
   }
   function interact(p){
     stop();
     if(p===exit)return leave();
     actor.row=p===local?angle(p.x-actor.x,p.y-actor.y):4;
     if(p.guest!=null){
       const v=w.people[p.guest];p.face=actor.x<p.x?'left':'right';
       const greet=w.time%96>=80?'…':'…';
       return say(p.name,greet,'闲谈 · 两刻',()=>{
         const result=RiverTime.bonds.act(w,v,'chat');
         if(result.ok)persist();
         say(p.name,result.text,'查看交情',()=>{leave();act('world:person:'+v.id)});
         if(result.ok&&RiverTime.routine(w,v).room!==id){p.gone=true;p.button.hidden=true;p.choice.hidden=true}
       })
     }
     if(p===local){p.face=actor.x<p.x?'left':'right';chat()}
     else say(p.name,p.line)
   }
   function aim(p,target){
     stop();talk.hidden=true;
     if(p.gone)return;
     if(target&&distance(actor,p)<29)return interact(target);
     route=ground.path(actor,p);goal=target;
     if(quiet&&route.length){[actor.x,actor.y]=route[0];route=[]}
   }
   find('.house-back').onclick=leave;
   find('.house-list').onclick=()=>{
     const list=errands.filter(([a])=>bag[a]===1).map(([a,b,item])=>item+' → '+rooms[b][0]+' · '+rooms[b][4][0]);
     say('行囊',list.join('\n')||'…')
   };
   action.onclick=()=>{if(near)interact(near)};
   scene.onclick=e=>{
     if(!talk.hidden){talk.hidden=true;return}
     const r=scene.getBoundingClientRect();
     const p={x:(e.clientX-r.left)*width/r.width,y:(e.clientY-r.top)*height/r.height};
     const picked=targets.find(t=>!t.gone&&Math.abs(t.x-p.x)<22&&p.y<t.y+5&&p.y>t.y-53);
     aim(picked||p,picked);
   };
   for(const p of targets){
     const button=p.button=document.createElement('button');
     button.className='house-mark '+(p===local?'resident':p.guest!=null?'guest':p===exit?'threshold':'object');
     if(p.guest!=null)button.dataset.guest=p.guest;
     button.dataset.item=p.name;button.title=p.name;button.setAttribute('aria-label',p.name);
     button.textContent=p.guest!=null?p.name:p===local?name:p===exit?'﹀':'○';
     button.onclick=e=>{e.stopPropagation();aim(p,p)};
     scene.append(button)
   }
   const choices=document.createElement('div');
   choices.className='house-choices';
   for(const p of [...residents,...spots]){
     const b=p.choice=document.createElement('button');
     b.textContent=p.guest!=null?'和'+p.name+'说话':p===local?name+' · '+job:'查看'+p.name;
     b.onclick=()=>aim(p,p);
     choices.append(b)
   }
   find('.house').append(choices);
   dialog.oncancel=e=>{e.preventDefault();if(!talk.hidden)talk.hidden=true;else leave()};
   window.addEventListener('keydown',e=>{
     if(e.altKey||e.metaKey||e.ctrlKey)return;
     e.stopImmediatePropagation();
     const key=e.key.toLowerCase();
     if(key==='tab'||(['enter',' '].includes(key)&&e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible')))return;
     e.preventDefault();
     if(e.repeat)return;
     if(key==='shift')return Speech.toggleRun();
     if(['e','enter',' '].includes(key)&&Speech.talking())return;
     if(key==='escape'){if(!talk.hidden)talk.hidden=true;else leave()}
     else if(arrows[key]){goal=null;route=[];keys.add(key);talk.hidden=true}
     else if(['e','enter',' '].includes(key)){if(!talk.hidden)talk.hidden=true;else if(near)interact(near)}
   },{capture:true,signal});
   window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()),{signal});
   window.addEventListener('blur',()=>keys.clear(),{signal});
   function follow(p,path,left){
     while(path.length&&left>0){
       const [x,y]=path.at(-1),dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy);
       if(d>0){
         p.row=angle(dx,dy);
         p.face=['down','right','right','right','up','left','left','left'][p.row];
         p.x+=dx*Math.min(1,left/d);p.y+=dy*Math.min(1,left/d);
       }
       if(left>=d)path.pop();left-=d;
     }
   }
   function move(dt){
     let x=0,y=0;
     for(const key of keys){x+=arrows[key][0];y+=arrows[key][1]}
     walking=!!(x||y||route.length);
     if(x||y){
       actor.row=angle(x,y);
       const n=dt*(s.running?.19:.12)/Math.hypot(x,y);
       if(ground.free(actor.x+x*n,actor.y))actor.x+=x*n;
       if(ground.free(actor.x,actor.y+y*n))actor.y+=y*n;
     }else if(goal&&distance(actor,goal)<(goal===local?30:13))interact(goal);
     else if(route.length)follow(actor,route,dt*(s.running?.23:.162));
     else if(goal){if(distance(actor,goal)<32)interact(goal);else stop()}
     local.walking=false;
     if(sleep||!talk.hidden||quiet||goal===local||distance(actor,local)<32||local.button.matches(':hover,:focus-visible'))return;
     if(wait>0){wait-=dt;return}
     if(!steps.length){
       const p=spots[round++%spots.length];
       steps=ground.path(local,{x:p.x+(p.x<240?42:-42),y:p.y+16});
     }
     follow(local,steps,dt*.04);local.walking=steps.length>0;
     if(!local.walking){wait=3800;local.face=local.x<240?'left':'right'}
   }
   function paint(p,t){
     if(p!==actor){
       dockPixels.person(c,p.skin,p.x,p.y,p.face,t,p.walking,p.style,p);
       RiverLife.work(c,p,t);
     }else{
       const x=Math.round(p.x),y=Math.round(p.y);
       c.strokeStyle='#ffedb2';c.beginPath();c.ellipse(x,y,14,4,0,0,7);c.stroke();
       dockPixels.person(c,s.origin?.id||'boat',x,y,p.row,t,walking,null,p,s.running)
     }
   }
   function frame(now){
     if(!dialog.open||!dialog.isConnected){controller.abort();return}
     for(let left=Math.min(300,now-last);left>0&&talk.hidden&&!document.hidden&&dialog.open;left-=50)move(Math.min(50,left));
     last=now;
     c.clearRect(0,0,width,height);
     if(route.length){c.strokeStyle='#fff4ca';c.beginPath();c.ellipse(...route[0],6,3,0,0,7);c.stroke()}
     for(const p of [actor,...residents].sort((a,b)=>a.y-b.y))if(!p.gone)paint(p,quiet?0:now);
     near=null;
     for(const p of targets){
       if(p.gone)continue;
       const d=distance(actor,p);
       if(d<(p===exit?8:35)&&(!near||d<distance(actor,near)))near=p;
       const b=p.button;
       b.style.left=100*p.x/width+'%';b.style.top=100*(p.y-(p===local?53:p===exit?-15:50))/height+'%';
       if(p.line)b.textContent=d<52||b.matches(':hover,:focus-visible')?p.name:'○';
       if(p===local)b.dataset.moving=p.walking?'yes':'no';
     }
     action.hidden=!talk.hidden||!near;
     if(near)action.textContent='E　'+near.name;
     requestAnimationFrame(frame)
   }
   refresh();dialog.showModal();dialog.focus();frame(last);
   const wanted=visitors.find(p=>p.guest===seek);
   if(wanted)aim(wanted,wanted);
 }
 function overview(root,id,points,actor,aim){
   const plot=Valley.plots[id],board=document.createElement('dialog');
   board.className='district panorama';
   board.setAttribute('aria-label',names[id]+'全景');
   board.innerHTML='<div class="district-chart"><canvas width="960" height="540"></canvas></div>'+
     '<div class="chart-caption"><b>'+names[id]+'</b>　…</div><button class="chart-back">收起 <kbd>V</kbd></button>';
   root.append(board);
   const chart=board.firstElementChild;
   const places=document.createElement('div');
   places.className='chart-places';board.append(places);
   chart.style.backgroundImage='url('+background(id)+')';
   const c=chart.firstElementChild.getContext('2d');
   c.drawImage(root.querySelector('.roam-actors'),0,0);
   c.beginPath();c.ellipse(actor.x,actor.y,20,7,0,0,7);
   c.lineWidth=3;c.strokeStyle='#ffce76';c.stroke();
   const controller=new AbortController();
   function close(){
     controller.abort();board.close();board.remove()
   }
   const pct=(n,span,margin)=>Math.min(100-margin,Math.max(margin,n*100/span))+'%';
   for(const p of points){
     if(p.skin&&!p.main)continue;
     const b=document.createElement('button');
     b.className=p.to?'chart-gate':p.door?'chart-door':p.main||p.boatStory?'chart-story':'chart-dot';
     b.setAttribute('aria-label',p.name);b.title=p.name;
     b.textContent=p.to?'往'+p.name:p.door||p.main||p.boatStory?p.name:'○';
     if(p.door)b.dataset.home=p.door;
     b.style.left=pct(p.x,plot.width,5);
     b.style.top=pct(p.y-(p.to?0:p.skin||p.boatStory||p.main?65:27),plot.height,5);
     b.onclick=e=>{e.stopPropagation();close();aim(p,p)};
     chart.append(b)
     if(!p.sight&&!p.relic){
       const link=document.createElement('button');
       link.textContent=b.textContent;link.onclick=()=>b.click();places.append(link)
     }
   }
   chart.onclick=e=>{
     const r=chart.getBoundingClientRect();
     const x=(e.clientX-r.left)*plot.width/r.width,y=(e.clientY-r.top)*plot.height/r.height;
     const target=points.find(p=>p.skin&&Math.abs(p.x-x)<20&&y>p.y-46&&y<p.y+4);
     close();aim(target||{x,y},target)
   };
   board.querySelector('.chart-back').onclick=close;
   board.oncancel=e=>{e.preventDefault();close()};
   window.addEventListener('keydown',e=>{
     if(e.ctrlKey||e.metaKey||e.altKey)return;
     e.stopImmediatePropagation();
     if(e.key==='Escape'||e.key.toLowerCase()==='v'){e.preventDefault();if(!e.repeat)close()}
   },{capture:true,signal:controller.signal});
   board.showModal();board.focus()
 }
 return {background,open,rooms,overview}
})();
