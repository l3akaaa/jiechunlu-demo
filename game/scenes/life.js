'use strict';
//…
const RiverLife=(()=>{
 const T=RiverTime;
 const face=['down','right','right','right','up','left','left','left'];
 const angle=(dx,dy)=>(Math.round(Math.atan2(dx,dy)*4/Math.PI)+8)%8;
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const jobs={
   dock:['看潮','收缆','补船','检货'],town:['抄书','分茶','核账','汲水'],
   bridge:['翻拳谱','临帖','撑伞','晨练吐纳'],herb:['拣药','培土','采露'],
   field:['插秧','巡田','疏渠','汲水'],hall:['扫阶','抄经','焚香','晨练吐纳'],mill:['修水轮','搬粮','看闸']
 };
 function job(w,id,p,index){
   if(p.name==='茶娘')return '斟茶';
   if(p.name==='老船户')return '收缆';
   if(p.name==='糖画师傅')return '熬糖';
   if(p.visitor!=null){
     const duty=T.snow.duty(w,w.people[p.visitor]);
     if(duty)return duty.action;
     const r=T.routine(w,w.people[p.visitor]).action;
     if(r.includes(' · ')&&T.fair(w)?.title===r.split(' · ')[0])return T.fair(w).title;
     if(!r.includes(' · '))return r;
   }
   const choices=jobs[id];
   return choices[index%choices.length]
 }
 //…
 function populate(w,id,plot,points,seek){
   const meet=T.fair(w);
   const slots=[plot.main.slice(1,3),...plot.visitors];
   const out=points.filter(p=>p.visitor==null);
   const party=w.people.filter(p=>T.alive(p)&&T.age(w,p)>=16&&T.routine(w,p).site===id&&!T.routine(w,p).room&&T.routine(w,p).action!=='歇宿');
   const score=p=>T.snow.duty(w,p)?-200:w.watch.includes(p.id)?-100-w.watch.indexOf(p.id):meet?.hosts.includes(p.name)?-10+meet.hosts.indexOf(p.name):(p.id+T.day(w)*17)%w.people.length;
   party.sort((a,b)=>score(a)-score(b));
   const snow=w.snow,live=snow&&!snow.end;
   if(live&&['mill','field'].includes(id)){
     const [name,x,y,skin]=plot.main;
     out.push({name,x,y,skin,storySite:true,main:true});
     slots.shift()
   }
   if(id==='dock'){
     const [name,x,y]=plot.main;
     out.push({name,x,y,boatStory:true});
     slots[0]=[plot.spawn[0]-28,plot.spawn[1]+4];
   }
   if(plot.width>640)for(const d of plot.doors||[])slots.push([d.x+42,d.y+20]);
   const wanted=party.findIndex(p=>p.id===seek);
   if(wanted>=slots.length)party[slots.length-1]=party[wanted];
   for(let i=0;i<Math.min(party.length,slots.length);i++){
     const p=party[i],[x,y]=slots[i];
     const skin=Figures.look(p.name,T.age(w,p));
     const voice=Jianghu.sects.flatMap(j=>j.people).find(n=>n.name===p.name)?.voice;
     const line=meet?.hosts.includes(p.name)?(T.bonds.gathering[p.name]?.[0]||meet.line):voice||'今日在此'+T.routine(w,p).action+'。一起走走？';
     const duty=T.snow.duty(w,p);
     const r=T.routine(w,p),door=plot.doors.find(d=>d.door===(r.enter||r.leave));
     const depart=r.leave&&door&&w.time%8===0?{x:door.x,y:door.y}:null;
     out.push({name:p.name,x,y,visitor:p.id,skin,part:!!duty,depart,enter:r.enter&&door,slot:r.slot,line:duty?'我在'+duty.action+'。'+snow.log.at(-1).text:line});
   }
   return out
 }
 function plan(p,job,i,path,targets){
   const home=[p.x,p.y];
   let rest=450+(i*1167)%3400,stage=0,route=[],greet=0;
   if(p.steps){route=p.steps;rest=0;delete p.steps}
   p.job=job;
   p.walking=false;
   p.face=p.face||face[p.row];
   return (ms,actor,goal)=>{
     if(p.waiting){
       p.waiting=Math.max(0,p.waiting-ms);
       if(p.waiting&&goal!==p)return;
       p.waiting=0
     }
     const close=distance(actor,p)<32&&!route.length;
     //…
     if(close)greet+=ms;else greet=0;
     if(goal===p||close&&greet<18000||p.button?.matches(':hover,:focus-visible')){
       p.walking=false;
       if(close){p.row=angle(actor.x-p.x,actor.y-p.y);p.face=face[p.row]}
       return
     }
     if(rest>0){rest-=ms;return}
     if(!route.length){
       const [x,y]=[...targets,home][stage++%(targets.length+1)];
       route=path(p,{x,y});
     }
     let left=ms*(.028+i%3*.005);
     while(left>0&&route.length){
       const [x,y]=route.at(-1),dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy);
       if(d)p.row=angle(dx,dy);
       if(d<=left){p.x=x;p.y=y;route.pop()}
       else{p.x+=dx/d*left;p.y+=dy/d*left}
       left-=d;
     }
     p.walking=!!route.length;
     if(!p.walking){rest=3100+(stage*873+i*2017)%4700;p.row=p.x>home[0]?7:1}
     p.face=face[p.row];
   }
 }
 function crowd(w,id,points,ground,spawn){
   const actors=points.filter(p=>p.skin);
   const occupied=points.filter(p=>!p.skin);
   const departures=new Map();
   const plans=actors.map((p,i)=>{
     //…
     let best=Infinity,anchor;
     for(const dx of [0,-48,48,-84,84]){
       const [x,y]=ground.path(spawn,{x:p.x+dx,y:p.y})[0]||[spawn.x,spawn.y];
       const d=Math.hypot(x-p.x,y-p.y)+ (occupied.some(q=>Math.abs(x-q.x)<35&&Math.abs(y-q.y)<32)?180:0)
         +(Math.hypot(x-spawn.x,y-spawn.y)<22?220:0);
       if(d<best){best=d;anchor={x,y}}
       if(best<10)break
     }
     Object.assign(p,anchor);occupied.push(p);
     const sign=i%2?-1:1;
     const routes=Valley.plots[id].routes||[];
     const index=p.name==='茶娘'?0:p.name==='老船户'?1:p.name==='糖画师傅'?1:i;
     const stops=routes[index%routes.length]||[[p.x+sign*54,p.y+22],[p.x-sign*32,p.y-22]];
     const task=job(w,id,p,index);
     //…
     const offset=Math.floor(index/routes.length)||0;
     if(p.enter){
       const steps=ground.path(p,p.enter);
       return (ms,actor,goal)=>{
         if(p.inside||goal===p){p.walking=false;return}
         let left=ms*.058;
         while(steps.length&&left>0){
           const [x,y]=steps.at(-1),dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy);
           if(d)p.row=angle(dx,dy);
           if(d<=left){p.x=x;p.y=y;steps.pop()}
           else{p.x+=dx/d*left;p.y+=dy/d*left}
           left-=d;
         }
         p.walking=steps.length>0;
         if(!p.walking){
           (w.arrivals??={})[p.visitor]=p.slot;
           p.inside=true;p.button?.remove();persist()
         }
       }
     }
     if(p.depart){
       const dest={x:p.x,y:p.y};
       Object.assign(p,p.depart);
       p.steps=ground.path(p,dest);
       const key=p.x+','+p.y;
       p.waiting=departures.get(key)||0;
       departures.set(key,p.waiting+1650);
     }
     const visits=offset?stops.map(([x,y])=>[x+offset*28,y+12]):stops;
     return plan(p,task,i,ground.path,visits);
   });
   return (ms,actor,goal)=>plans.forEach(step=>step(ms,actor,goal))
 }
 function dock(locations,pathTo){
   const plans=locations.filter(p=>p.npc).map((p,i)=>{
     p.home??=[p.x,p.y];
     [p.x,p.y]=p.home;
     const path=(a,b)=>pathTo(a,b,false).map(q=>[q.x,q.y]);
     const step=plan(p,p.npc==='tea'?'斟茶':'收缆',i,path,p.npc==='tea'?[[174,154],[124,151]]:[[262,144],[305,152]]);
     return (dt,actor,goal)=>{step(dt,actor,goal);p.label=p.y-50}
   });
   return {tick:(...args)=>plans.forEach(step=>step(...args)),paint(c,p,t){
     dockPixels.person(c,p.npc,Math.round(p.x),Math.round(p.y),p.face,t,p.walking,p.style,p);work(c,p,t)
   }}
 }
 function work(c,p,t){
   if(p.walking||!p.job)return;
   const beat=Math.round(2*Math.sin(t*.005+p.x));
   c.save();c.translate(Math.round(p.x),Math.round(p.y));
   if(p.face==='left')c.scale(-1,1);
   //…
   if(p.job!=='放水灯')c.translate(-3,0);
   const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
   const wood='#795132',reed='#d1a25a',leaf='#59763e',light='#fff2c2';
   switch(p.job){
    case '放水灯':
     box(3,-21,7,1,wood);box(9,-20,1,3,wood);box(7,-17,5,1,'#4a3a2c');box(6,-16,7,6,'#a8583c');box(8,-15,3,4,'#e3c288');box(7,-10,5,1,'#4a3a2c');break;
    case '收缆':
     for(let i=0;i<3;i++){c.strokeStyle=i===2?reed:wood;c.lineWidth=2;c.beginPath();c.ellipse(12,-9+i+beat,5,7,.4,0,7);c.stroke()}break;
    case '分春茶':case '斟茶':case '分茶':case '熬糖':case '与家人围炉':
     box(6,-13,12,2,wood);box(8,-16,8,3,'#b7cfba');box(7,-17,10,1,light);
     box(11+beat,-22+beat,2,4,'#fffcdebd');box(13-beat,-26+beat,2,2,'#fffcde91');break;
    case '插秧':case '拣药':
     box(5,-10+beat,12,6,wood);box(4,-11+beat,14,2,reed);
     for(let i=0;i<3;i++){box(6+i*4,-16+beat-i,2,5+i,leaf);box(5+i*4,-16+beat-i,3,2,'#bbcf76')}break;
    case '汲水':case '采露':case '搬粮':
     box(7,-15+beat,2,7,wood);box(16,-15+beat,2,7,wood);
     box(6,-10+beat,13,9,wood);box(7,-10+beat,11,3,p.job==='搬粮'?light:'#73b3ae');
     box(8,-6+beat,1,5,reed);box(12,-6+beat,1,5,reed);break;
    case '看潮':case '巡田':case '看闸':
     box(10,-31+beat,2,32,wood);box(10,-27+beat,2,3,reed);
     box(6,-18+beat,7,3,light);break;
    case '焚香':
     box(8,-28,1,14,wood);box(8,-29,1,2,'#f8a361');box(7+beat,-33,2,3,'#fff6e2ab');break;
    case '扫阶':case '修水轮':case '补船':case '疏渠':case '培土':
     c.translate(9,-15);c.rotate(-.45+beat*.14);box(-1,-7,2,19,wood);box(-4,11,9,5,p.job==='扫阶'?reed:'#54544b');break;
    case '晨练吐纳':
     box(7+beat,-22+beat,2,2,'#d9f2d7');box(11,-28+beat,1,2,light);break;
    case '整理行囊':case '检货':
     box(4,-11,13,9,'#516c76');box(10,-11,2,9,reed);box(8,-13+beat,5,2,reed);break;
    default:
     box(3,-17+beat,14,9,wood);box(4,-17+beat,12,7,light);box(9,-17+beat,1,7,reed);box(12,-16+beat,1,5,wood);
   }
   c.restore()
 }
 //…
 const crafts={
   dock:['平安绳','学打绳结','…','…'],
   town:['酒令笺','抄写酒令','…','…'],
   herb:['白芷香囊','缝个香囊','…','…'],
   bridge:['竹哨','削一管竹哨','…','…'],
   hall:['松针签','编松针书签','…','…'],
   mill:['小水轮','做个小水轮','…','…'],
   field:['草雀','扎只草雀','…','…']
 };
 const held=w=>Object.keys(w.handmade||{}).filter(id=>w.handmade[id].held);
 function make(w,id){
   const [name,,line]=crafts[id];
   w.handmade??={};
   if(w.handmade[id]?.held||w.handmade[id]?.day===T.day(w))return '…';
   w.handmade[id]={day:T.day(w),held:true};
   T.log(w,'行迹','在'+T.sites[id]+'亲手做了'+name+'。');
   T.advance(w,4);
   return line+'　〔收好'+name+'〕';
 }
 function present(w,v,id){
   const b=v.tie,r=T.routine(w,v);
   if(!w.handmade?.[id]?.held||r.site!==w.place||r.action==='歇宿')return '…';
   if(b?.last.薄礼===T.day(w))return '…';
   const [name,,,reply]=crafts[id],favorite=RiverLives.roads[v.job][1]===id;
   w.handmade[id].held=false;
   const text=favorite?reply:'这'+name+'…';
   T.bonds.remember(w,v,'薄礼',text,favorite?3:1,0);
   T.log(w,'交游','把在'+T.sites[id]+'做的'+name+'送给了'+v.name+'。',v);
   T.advance(w,1);
   return text
 }
 function pocket(w){
   const items=held(w);
   return '<details><summary>行囊 · 手作 '+items.length+'　拾遗 '+Object.keys(w.memories||{}).length+'/7</summary><p>'+
     (items.length?items.map(id=>crafts[id][0]).join('、')+'…':'…')+'</p>'+
     Object.values(w.memories||{}).map(m=>'<p><b>'+m.name+'</b>　'+m.text+'</p>').join('')+'</details>'
 }
 return {dock,crowd,work,populate,crafts,held,make,present,pocket}
})();
