'use strict';
//…
(function(root){
function createTravel(T,roads){
 const graph={dock:['town'],town:['dock','herb','bridge'],herb:['town','hall'],hall:['herb','bridge'],bridge:['town','hall','mill'],mill:['bridge','field'],field:['mill']};
 const routes=new Map();
 function route(a,b){
   const key=a+'>'+b;
   if(routes.has(key))return routes.get(key);
   const queue=[[a]],seen=new Set([a]);
   for(const path of queue){
     const last=path.at(-1);
     if(last===b){routes.set(key,path);return path}
     for(const next of graph[last])if(!seen.has(next)){seen.add(next);queue.push(path.concat(next))}
   }
 }
 function mission(w,p){
   if(!w.snow||w.snow.end||!w.calendar)return;
   const f=w.snow,h=f.help,t=w.time;
   const moves={
     丁潮生:[[68,['dock','town','bridge'],h.started?'报信':'送树'],[80,['bridge','hall'],'上山送契']],
     关红绡:h.started?[]:[[68,['dock','town'],'核对船印']],
     祁照:h.bridge?[]:[[80,['bridge','hall'],'携契上山']]
   };
   for(const [start,path,label] of moves[p.name]||[]){
     const arrival=start+2*(path.length-1);
     if(t<start||t>=arrival)continue;
     const leg=Math.floor((t-start)/2),from=path[leg],to=path[leg+1],destination=path.at(-1);
     return {site:'road',from,to,arrival,destination,progress:(t-start+Math.min(11999,w.elapsed||0)/12000)/2-leg,
       action:T.sites[from]+'往'+T.sites[to]+' · '+label+'，约'+T.date(arrival).hour+'到'+T.sites[destination]}
   }
 }
 function agenda(w,p){
   if(!w.calendar||T.age(w,p)<16||!graph[p.home])return;
   const day=T.day(w),h=w.time%T.DAY,n=p.id;
   if(h<30||h>=80)return;
   const job=roads[p.job][1],home=p.home;
   const moment=h+Math.min(11999,Math.max(0,w.elapsed||0))/12000;
   function travel(path,start,duration,purpose){
     const step=Math.floor((h-start)/duration);
     const destination=path.at(-1),from=path[step],to=path[step+1];
     const arrival=day*T.DAY+start+(path.length-1)*duration;
     const progress=(moment-start)/duration-step;
     return {site:'road',from,to,progress,arrival,destination,
       action:T.sites[from]+'往'+T.sites[to]+' · '+purpose+'，约'+T.date(arrival).hour+'到'+T.sites[destination]}
   }
   const path=route(home,job),length=path.length-1;
   const start=Math.max(36,40-length*2-(n+day)%2);
   const close=78-2*length+(n+day)%3;
   if(h<start)return;
   if(h<start+length*2)return travel(path,start,2,'出门做工');
   if(h<40)return {site:job,action:'开门备工'};
   if(h>=close+2*length)return {site:home,action:'收拾行囊'};
   if(h>=close)return travel(route(job,home),close,2,'收工回家');
   const market=T.fair(w,true);
   //…
   if(market?.inDays===0&&market.hosts.includes(p.name)&&h<64){
     const trip=route(job,market.site),leave=64-(trip.length-1)*2;
     if(h>=leave)return travel(trip,leave,2,'赶赴'+market.title)
   }
   const breakTime=n%3===day%3;
   if(h<56&&breakTime)return;
   const period=h<56?0:1;
   const seed=n*17+day*19+period*7;
   const depart=period?56+seed%7:Math.max(start+length*2,40+seed%9);
   const choices=graph[job],other=choices[(Math.floor(seed/5)+day)%choices.length];
   const purpose=['替人送信','访友','采买','找人问艺'][seed%4];
   if(h>=depart&&h<depart+2)return travel([job,other],depart,2,purpose);
   if(h>=depart+2&&h<depart+4)return {site:other,action:purpose};
   if(h>=depart+4&&h<depart+6)return travel([other,job],depart+4,2,'回去做工');
   if(h>=72)return {site:job,action:'收拾行装'}
 }
 function travelers(w,a,b){
   if(!graph[a]?.includes(b))return [];
   const group=[];
   for(const person of w.people){
     const r=T.routine(w,person);
     if(r.site!=='road')continue;
     if(r.from===a&&r.to===b)group.push({id:person.id,progress:r.progress});
     else if(r.from===b&&r.to===a)group.push({id:person.id,progress:1-r.progress});
   }
   return group
 }
 return {agenda,travelers,mission}
}
if(typeof module==='object')module.exports=createTravel;
else root.createTravel=createTravel
})(globalThis);
