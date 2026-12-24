'use strict';
//…
const Trails=(()=>{
 const W=960,H=540,clamp=(n,l,h)=>Math.min(h,Math.max(l,n));
 const unit={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]};
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const events={
   willow:['卖花婆婆','plum','…','用柳条扎紧','…','…'],
   bamboo:['采笋人','jade','…','…','…','…'],
   pine:['负薪客','old','…','沿路堆起石标','…','…'],
   woods:['行脚僧','old','…','俯身查看桥底','…','…'],
   stairs:['背药少年','indigo','…','循香寻药','…','…'],
   stream:['修船匠','ochre','…','折枝钩住提梁','…','…'],
   rice:['赶集姑娘','jade','…','挽袖补秧','…','…'],
   letter:['驿卒','indigo','…','分头找信','…','…'],
   lute:['卖唱姑娘','plum','…','借丝线续弦','…','…'],
   axle:['车夫','ochre','…','垫石推车','…','…'],
   needle:['补鞋匠','old','…','…','…','…'],
   fan:['游学书生','jade','…','撮指吹哨','…','…'],
   herbs:['铃医','jade','…','帮忙编篓','…','…']
 };
 const help={
   willow:'托住扁担',bamboo:'引开小獐',pine:'搬来山石',woods:'扶稳桥板',stairs:'…',stream:'拉住竹篮',rice:'拢起浮秧',
   letter:'拾起散信',lute:'替她按弦',axle:'抬起车辕',needle:'拨开草丛',fan:'拦下商队',herbs:'削好竹篾'
 };
 const pools={
   willow:['willow','stream','bamboo'],bamboo:['bamboo','stairs'],pine:['pine','stairs'],woods:['woods','bamboo','stream'],
   stairs:['stairs','pine'],stream:['stream','bamboo'],rice:['rice','willow']
 };
 //…
 function roll(w,key,random=Math.random){
   const seen=w.roadHistory??={};
   const block=new Set([seen[key],seen.last]);
   const options=[...pools[key],...pools[key],'letter','lute','axle','needle','fan','herbs'].filter(k=>!block.has(k));
   const kind=random()<.24?null:options[Math.floor(random()*options.length)];
   if(kind)seen[key]=seen.last=kind;
   return {key,kind,at:.32+random()*.36,time:w.time}
 }
 function traveler(p,w,say){
   const v=w.people[p.person],route=RiverTime.routine(w,v);
   const line=route.site==='road'?route.action:'正要动身呢。';
   if(v.tie?.last?.路谈===RiverTime.day(w))return say(p,line+'　…');
   say(p,line,'打个招呼',()=>{
     RiverTime.bonds.remember(w,v,'路谈','…',1,0);
     persist();say(p,'…')
   })
 }
 function finish(w,e,player){
   if(e.done)return;
   e.done=true;
   const [name,,,,result]=events[e.kind],v=w.people[e.helper];
   const who=v?(player?'你和':'')+v.name:'你';
   RiverTime.log(w,'路遇',who+'帮了'+name+'，'+help[e.kind]+'。',v);
   if(v&&player)RiverTime.bonds.remember(w,v,'同行相助','一道帮了'+name+'。',2,1);
   let reward='';
   if(player){
     const record=w.trailTales??={};
     if(!record[e.kind]){record[e.kind]=true;w.fame++;reward='　〔声望 +1〕'}
   }
   persist();
   return result+reward
 }
 function leave(w){
   const e=w.passage;
   if(!e)return;
   delete w.passage;
   if(!e.done&&e.helper!=null)finish(w,e,false)
 }
 function event(p,w,say){
   if(p.person!=null&&!p.assisting)return traveler(p,w,say);
   const e=w.passage;
   if(!e?.kind||e.key!==p.trail)return;
   const [name,,text,action,,after]=events[e.kind],v=w.people[e.helper];
   if(e.done)return say({name},after);
   const joint=v?'　'+v.name+'…'+help[e.kind]+'。':'';
   say({name},text+joint,v?'一起帮忙':action,()=>{
     if(e.done||e!==w.passage)return;
     const result=finish(w,e,true);
     say({name},result+(v?'　'+v.name+'…':''))
   })
 }
 function line(nodes){
   const path=[];
   for(let i=1;i<nodes.length;i++){
     const [x,y]=nodes[i-1],[u,v]=nodes[i],n=Math.ceil(Math.hypot(u-x,v-y)/3);
     for(let j=0;j<n;j++)path.push([x+(u-x)*j/n,y+(v-y)*j/n])
   }
   path.push(nodes.at(-1));return path
 }
 function closest(path,p){
   let d=Infinity,index=0;
   for(let i=0;i<path.length;i++){
     const [x,y]=path[i],v=(x-p.x)**2+(y-p.y)**2;
     if(v<d){d=v;index=i}
   }
   return {d:Math.sqrt(d),index}
 }
 function make(id,gate){
   const [a,b,key,radius,nodes]=routes.find(([a,b])=>a===id&&b===gate.to||b===id&&a===gate.to);
   const reverse=id===b,other=Valley.plots[gate.to].exits.find(e=>e.to===id);
   const pts=nodes.map(([x,y])=>[x*2,y*2]);
   if(reverse)pts.reverse();
   const [dx,dy]=unit[gate.dir],[ex,ey]=unit[other.dir];
   const edge=(g,ax,ay)=>[ax?ax<0?0:W:g.x,ay?ay<0?0:H:g.y];
   const [x,y]=edge(gate,dx,dy),[u,v]=edge(other,ex,ey);
   const ox=x-pts[0][0],oy=y-pts[0][1];
   const px=ox+pts.at(-1)[0]-u,py=oy+pts.at(-1)[1]-v;
   const road=line([[gate.x,gate.y],...pts.map(([i,j])=>[i+ox,j+oy]),[px+other.x,py+other.y]]);
   return {gate,key,radius,road,ox,oy,px,py,dx,dy,ex,ey,x,y,u,v,other,reverse}
 }
 const routes=[
  ['dock','town','willow',24,[[480,145],[410,144],[312,147],[264,144],[239,135],[231,116],[230,50],[231,0]]],
  ['town','herb','bamboo',46,[[238,270],[238,210],[203,147],[212,99],[245,49],[238,0]]],
  ['herb','hall','pine',24,[[68,270],[65,180],[71,123],[87,103],[133,96],[292,96],[384,98],[410,116],[416,164],[415,270]]],
  ['town','bridge','woods',18,[[0,123],[57,122],[125,132],[192,125],[270,127],[305,127],[370,131],[480,124]]],
  ['bridge','hall','stairs',28,[[234,270],[235,213],[236,120],[235,44],[236,0]]],
  ['bridge','mill','stream',32,[[244,0],[275,70],[260,103],[201,143],[205,172],[262,217],[271,270]]],
  ['mill','field','rice',33,[[234,0],[229,62],[244,103],[214,146],[233,193],[217,270]]]
 ];
 const images=new Map();
 function load(key){
   if(!images.has(key)){
     const im=new Image();im.src=District.background(key);images.set(key,im)
   }
   return images.get(key)
 }
 function create(id,ground,world,w){
   const all=Valley.plots[id].exits.map(g=>make(id,g));
   const layer=document.createElement('div');
   layer.className='trail-land';world.prepend(layer);
   const borders=document.createElement('div');
   borders.className='trail-borders';world.querySelector('.roam-actors').before(borders);
   //…
   function verge(r,far){
     const x=far?r.u+r.px:r.x,y=far?r.v+r.py:r.y;
     const dx=far?r.ex:r.dx,dy=far?r.ey:r.dy,vertical=!!dy;
     const site=far?r.gate.to:id;
     const seed=[...site+r.key].reduce((a,ch)=>a*31+ch.charCodeAt(0)>>>0,1);
     let state=seed;
     const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
     const span=vertical?1040:600,depth=94;
     const edge=document.createElement('canvas');
     edge.width=vertical?span:depth;edge.height=vertical?depth:span;
     edge.style.left=(x-edge.width/2)/W*100+'%';edge.style.top=(y-edge.height/2)/H*100+'%';
     edge.style.width=edge.width/W*100+'%';edge.style.height=edge.height/H*100+'%';
     borders.append(edge);
     const g=edge.getContext('2d');
     const town=load(site),road=load(r.key);
     Promise.all([town.decode(),road.decode()]).then(()=>{
       if(!edge.isConnected)return;
       const roadX=r.ox-x,roadY=r.oy-y,cityX=(far?r.px:0)-x,cityY=(far?r.py:0)-y;
       //…
       const draw=(im,left,top,mirror)=>{
         g.save();g.translate(edge.width/2,edge.height/2);
         if(mirror)g.scale(dx?-1:1,dy?-1:1);
         g.drawImage(im,left,top,W,H);g.restore()
       };
       draw(town,cityX,cityY,false);draw(town,cityX,cityY,true);
       const mask=document.createElement('canvas');
       mask.width=edge.width;mask.height=edge.height;
       const m=mask.getContext('2d');
       for(let i=0;i<span;i+=2){
         const u=i-span/2, lane=Math.abs(u)<40;
         const bend=(lane?2:9)*Math.sin(i*.051+seed)+(lane?1:5)*Math.cos(i*.14);
         const spread=lane?35:14;
         for(let j=0;j<depth;j+=2){
           const z=(j-depth/2)*(dx||dy)-bend+(rand()-.5)*5;
           m.globalAlpha=clamp(.5+z/(2*spread),0,1);
           m.fillRect(vertical?i:j,vertical?j:i,2,2)
         }
       }
       g.save();g.globalCompositeOperation='destination-out';g.drawImage(mask,0,0);g.restore();
       g.save();g.globalCompositeOperation='destination-over';
       draw(road,roadX,roadY,false);draw(road,roadX,roadY,true);g.restore();
     }).catch(()=>{edge.hidden=true});
     const kinds={dock:[3,0,5,3],town:[4,5,3,0],herb:[3,5,6,4],bridge:[0,5,3,1],mill:[1,5,2,3],field:[1,0,5,3],hall:[8,7,6,7]};
     for(const side of [-1,1]){
       let distance=vertical?34:37;
       for(let i=0;distance<(vertical?490:255);i++){
         const piece=document.createElement('i');
         const kind=site==='bridge'&&vertical&&side<0?[5,0,1,5][i%4]:kinds[site][(i+(side===1?2:0)+seed)%4];
         const size=vertical?110+rand()*70:90+rand()*42;
         const pos=side*(distance+(vertical?size*.42:24));
         const along=(rand()-.5)*28;
         const left=x+(vertical?pos:along)-size/2;
         const base=y+(vertical?along+25:pos+24);
         piece.style.cssText='width:'+size/W*100+'%;height:'+size*.667/H*100+'%;left:'+left/W*100+'%;top:'+(base-size*.6)/H*100+'%;background-position:'+kind%3*50+'% '+Math.floor(kind/3)*50+'%;transform:scaleX('+(side<0?-1:1)+')';
         borders.append(piece);distance+=size*(vertical?.78:.34)
       }
     }
   }
   const ink=document.createElement('canvas');
   ink.className='trail-ink';world.after(ink);
   const c=ink.getContext('2d');
   const buttons=[];
   function makeButton(){
     const b=document.createElement('button');
     b.className='trail-meet';world.after(b);buttons.push(b);return b
   }
   let shown,active,focus,camX,camY;
   function tile(key,x,y){
     const el=document.createElement('div');
     el.style.cssText='left:'+x/W*100+'%;top:'+y/H*100+'%;background-image:url('+District.background(key)+')';
     return el
   }
   function locate(p){
     if(ground.free(p.x,p.y))return null;
     for(const r of all){
       if(p.x<r.ox-48||p.x>r.ox+W+48||p.y<r.oy-48||p.y>r.oy+H+48)continue;
       const here=closest(r.road,p);
       const limit=Math.min(r.radius,16+.45*Math.min(here.index,r.road.length-1-here.index));
       if(here.d<=limit)return r
     }
   }
   function path(actor,target){
     const a=locate(actor),b=locate(target);
     if(a&&!b&&!ground.free(target.x,target.y)&&!target.to){
       const start=closest(a.road,actor).index,end=closest(a.road,target).index;
       return start>end?a.road.slice(end,start):a.road.slice(start,end+1).reverse()
     }
     if(a&&a===b){
       const start=closest(a.road,actor).index,end=closest(a.road,target).index;
       return [[target.x,target.y],...(start>end?a.road.slice(end,start):a.road.slice(start,end).reverse())]
     }
     const part=a?a.road.slice(0,closest(a.road,actor).index):[];
     const end=b?[[target.x,target.y],...b.road.slice(0,closest(b.road,target).index).reverse()]:[];
     return [...end,...ground.path(a?.gate||actor,b?.gate||target),...part]
   }
   function onward(actor,gate){
     const r=all.find(r=>r.gate.to===gate.to);
     const at=locate(actor)===r?closest(r.road,actor).index:0;
     return [...r.road.slice(at).reverse(),...(at?[]:path(actor,r.gate))]
   }
   //…
   function camera(actor,vw,vh){
     active=locate(actor);
     let r=active;
     if(!r)r=all.filter(t=>dist(t.gate,actor)<180).sort((a,b)=>dist(a.gate,actor)-dist(b.gate,actor))[0];
     if(r!==shown){
       people.clear();
       shown=r;layer.replaceChildren();borders.replaceChildren();
       if(r){
         const road=tile(r.key,r.ox,r.oy);
         road.className=r.dx?'wide':'tall';
         layer.append(road,tile(r.gate.to,r.px,r.py))
         verge(r,false);verge(r,true)
       }
     }
     const x=actor.x-vw/2,y=actor.y-vh*.56;
     let left=clamp(x,0,W-vw),top=clamp(y,0,H-vh);
     if(r){
       const f=closest(r.road,actor).index/(r.road.length-1);
       const far=active&&f>.5,dx=far?r.ex:r.dx,dy=far?r.ey:r.dy;
       const tx=far?r.px:0,ty=far?r.py:0;
       const d=dist(actor,far?{x:tx+r.other.x,y:ty+r.other.y}:r.gate);
       const weight=active?1:clamp(1-(d-40)/140,0,1);
       borders.style.opacity=Math.min(1,weight*3);
       const blend=active?clamp((d-25)/125,0,1):0;
       //…
       const cx=clamp(x,tx,tx+W-vw);
       const cy=clamp(y,ty,ty+H-vh);
       const roadX=clamp(x,r.ox,r.ox+W-vw),roadY=clamp(y,r.oy,r.oy+H-vh);
       const ax=dx?x:cx+(roadX-cx)*blend,ay=dy?y:cy+(roadY-cy)*blend;
       left+=(ax-left)*weight;top+=(ay-top)*weight;
     }
     camX=left;camY=top;
     return [left,top]
   }
   function arrived(actor){
     const r=locate(actor);
     if(!r)return;
     const d=(actor.x-r.px-r.u)*r.ex+(actor.y-r.py-r.v)*r.ey;
     if(d<=-5&&closest(r.road,actor).index>r.road.length*.8){
       r.landing??=Valley.terrain(Valley.plots[r.gate.to]);
       if(r.landing.free(actor.x-r.px,actor.y-r.py))return r
     }
   }
   function sign(c,p){
     const [dx,dy]=unit[p.dir];
     const x=Math.round(p.x-dx*16+(dy?28:0)),y=Math.round(p.y-dy*26-(dx?19:0));
     c.save();c.translate(x,y);
     c.fillStyle='#251b195f';c.fillRect(-6,0,14,2);
     c.fillStyle='#372923';c.fillRect(-3,-31,6,32);
     c.fillStyle='#957450';c.fillRect(-2,-30,3,30);
     c.translate(0,-21);c.fillStyle='#453020';c.fillRect(-15,-7,30,14);
     c.fillStyle='#a27a50';c.fillRect(-14,-6,28,11);
     c.fillStyle='#c29a66';c.fillRect(-14,-6,28,2);
     c.rotate(Math.atan2(dy,dx));c.strokeStyle='#fff0bc';c.lineWidth=1.7;
     c.beginPath();c.moveTo(-4,0);c.lineTo(4,0);c.moveTo(0,-4);c.lineTo(4,0);c.lineTo(0,4);c.stroke();c.restore();
     p.sign=[x,y-21]
   }
   const people=new Map();
   function place(p,r,f,offset){
     const index=Math.round(clamp(f,0,1)*(r.road.length-1));
     const [x,y]=r.road[index],[u,v]=r.road[Math.min(index+1,r.road.length-1)];
     const length=Math.hypot(u-x,v-y)||1;
     const nx=x-(v-y)*offset/length,ny=y+(u-x)*offset/length;
     p.walking=p.x!=null&&Math.hypot(nx-p.x,ny-p.y)>.2;
     if(p.walking)p.row=(Math.round(Math.atan2(nx-p.x,ny-p.y)*4/Math.PI)+8)%8;
     p.x=nx;p.y=ny;p.f=f
   }
   function cast(r,actor,goal,dt){
     if(!active&&w.passage?.key===r.key&&dist(r.gate,actor)>52)leave(w);
     if(active&&(!w.passage||w.passage.key!==r.key||w.time-w.passage.time>8)){
       leave(w);
       w.passage=roll(w,r.key);persist()
     }
     const e=w.passage?.key===r.key?w.passage:null;
     const awake=w.time%96>=24&&w.time%96<88;
     const present=new Set();
     function get(key,init){
       present.add(key);
       if(!people.has(key))people.set(key,{...init,trail:r.key,row:0});
       return people.get(key)
     }
     let npc;
     if(e?.kind&&awake){
       const [name,skin]=events[e.kind];
       npc=get('event:'+e.kind,{name,skin});
       place(npc,r,r.reverse?1-e.at:e.at,-12);
       npc.row=actor.x<npc.x?6:2
     }
     if(r.tick!==w.time){
       r.tick=w.time;
       r.party=RiverTime.travelers(w,id,r.gate.to).map(({id:person,progress},i)=>{
         const journey=RiverTime.routine(w,w.people[person]);
         const direction=journey.from===id?1:-1;
         return {person,direction,start:progress-direction*(w.elapsed||0)/24000,slot:i}
       });
     }
     for(const {person,direction,start,slot} of r.party){
       const v=w.people[person];
       const skin=Figures.look(v.name,RiverTime.age(w,v));
       const q=get(person,{person,name:v.name,skin});
       const delta=1/r.road.length;
       const offset=(slot%3)*10-10;
       let target=clamp(start+direction*(w.elapsed||0)/24000+.5*offset*delta,.004,.996);
       if(goal===q)target=q.f;
       q.assisting=false;
       if(npc&&!e.done&&goal!==q){
         if(e.helper==null&&Math.abs(target-npc.f)<23*delta){
           e.helper=person;e.wait=0;persist()
         }
         if(e.helper===person){
           q.assisting=true;target=npc.f-direction*4*delta;
           if(!w.still)e.wait+=dt;
           if(e.wait>=6500){
             finish(w,e,false);toast(v.name+'帮了'+npc.name+'，继续赶路了。')
           }
         }
       }
       const step=dt*.033*delta;
       const f=q.f==null?target:clamp(target,q.f-step,q.f+step);
       place(q,r,f,q.assisting?12:offset);
       if(q.assisting)q.row=q.x<npc.x?2:6
     }
     if(npc&&e.helper!=null&&!e.done&&!present.has(e.helper))finish(w,e,false);
     if(goal?.trail===r.key&&goal.person!=null)present.add(goal.person);
     for(const [key,p] of people)if(!present.has(key)||p.trail!==r.key)people.delete(key);
     return [...people.values()]
   }
   function paint(actor,vw,vh,k,t,walking,goal,sprite,dt,aim){
     const q=k*(window.devicePixelRatio||1),iw=Math.round(vw*q),ih=Math.round(vh*q);
     if(ink.width!==iw||ink.height!==ih){ink.width=iw;ink.height=ih;c.imageSmoothingEnabled=false}
     c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,iw,ih);c.setTransform(q,0,0,q,0,0);focus=null;
     const r=shown;
     if(!r){buttons.forEach(b=>b.hidden=true);people.clear();leave(w);return}
     const group=cast(r,actor,goal,dt);
     c.save();c.translate(-camX,-camY);
     if(active||actor.y<48||actor.x<18||actor.x>W-18){
       c.strokeStyle='#fff4bb';c.beginPath();c.ellipse(actor.x,actor.y,15,5,0,0,7);c.stroke();
       group.push(actor)
     }
     let count=0;
     for(const p of group.sort((a,b)=>a.y-b.y)){
       if(p===actor){sprite(c,actor,t,walking,s.running);continue}
       sprite(c,p,t,p.walking);
       const d=dist(actor,p);
       if(d<43&&(!focus||d<dist(focus,actor)))focus=p;
       if(d>215||p.person!=null&&!p.assisting&&d>68)continue;
       const b=buttons[count++]||makeButton();
       b.hidden=false;b.textContent=p.assisting?'相助中':d<68?p.name:'○';
       b.setAttribute('aria-label',p.name);b.dataset.traveler=r.key;
       b.classList.toggle('passing',p.person!=null);
       b.style.left=(p.x-camX)*k+'px';b.style.top=(p.y-camY-(p.assisting?70:51))*k+'px';
       b.onclick=()=>aim(p,p)
     }
     c.restore();
     for(let i=count;i<buttons.length;i++)buttons[i].hidden=true
   }
   function map(actor,aim,interact){
     const r=active,board=document.createElement('dialog');
     board.className='district panorama';
     board.innerHTML='<div class="district-chart"></div><button class="chart-back">收起 V</button><div class="chart-places"></div>';
     world.parentNode.append(board);
     const chart=board.firstElementChild;
     chart.style.backgroundImage='url('+District.background(r.key)+')';
     const controller=new AbortController();
     function close(){controller.abort();board.close();board.remove()}
     board.querySelector('.chart-back').onclick=close;
     board.oncancel=e=>{e.preventDefault();close()};
     window.addEventListener('keydown',e=>{
       e.stopImmediatePropagation();
       if(['v','escape'].includes(e.key.toLowerCase())){e.preventDefault();if(!e.repeat)close()}
     },{capture:true,signal:controller.signal});
     function mark(name,x,y,fn){
       const b=document.createElement('button');
       b.textContent=name;b.style.left=clamp((x-r.ox)/W*100,10,89)+'%';
       b.style.top=clamp((y-r.oy)/H*100,9,91)+'%';
       if(fn){
         const link=document.createElement('button');link.textContent=name;
         link.onclick=b.onclick=e=>{e.stopPropagation();close();fn()};
         board.lastElementChild.append(link);
       }else b.style.pointerEvents='none';
       chart.append(b)
     }
     mark('◎',actor.x,actor.y);
     mark('回'+names[id],r.x,r.y,()=>aim(r.gate));
     mark('往'+names[r.gate.to],r.u+r.px,r.v+r.py,()=>interact(r.gate));
     for(const p of people.values())mark(p.name,p.x,p.y-36,()=>aim(p,p));
     chart.onclick=e=>{
       const rect=chart.getBoundingClientRect();
       close();aim({x:r.ox+W*(e.clientX-rect.left)/rect.width,y:r.oy+H*(e.clientY-rect.top)/rect.height})
     };
     board.showModal();board.focus()
   }
   return {map,sign,locate,path,onward,arrived,camera,paint,pin:(x,y)=>{camX=x;camY=y},
     free:(x,y)=>ground.free(x,y)||!!locate({x,y}),
     get active(){return active},get near(){return focus},get walkers(){return [...people.values()]},get visible(){return !!shown}}
 }
 return {create,event,roll,leave}
})();
