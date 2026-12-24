'use strict';
//…
(function(root){
function createSnow(T){
 const names={land:'欠一季秋',sect:'人间白首',share:'同舟渡雪'};
 const effects={
  land:'…',
  sect:'…',
  share:'…'
 };
 const steps=[68,72,76,80,84,88,92,96];
 const next=w=>!w.snow||w.snow.end?Infinity:steps[w.snow.step]??Infinity;
 function report(w,text,...names){
   T.log(w,'三月雪',text,...names.map(n=>T.lookup(w,n)));
   w.snow.log.push({t:w.time,text});
 }
 function init(w,s={}){
   if(w.snow)return;
   const f=w.snow={step:0,log:[],help:{}};
   for(const key of ['started','letter','town','herb','mill','rice','cure','bridge','vote','peace','win'])if(s[key])f.help[key]=true;
   const old=Object.keys(names).find(k=>s[k]||names[k]===w.origin);
   if(w.time>=96||old){
     f.end=old||'past';
     f.log.push({t:96,text:old?effects[old]:'…'});
     return
   }
   f.log.push({t:64,text:'…'});
   //…
   const now=w.time;
   while(next(w)<=now){w.time=next(w);tick(w)}
   w.time=now
 }
 function decide(w,choice){
   const f=w.snow;
   if(!f||f.end)return;
   const h=f.help;
   f.end=choice||(h.vote||h.cure||h.rice&&f.test?'share':h.expose?'sect':'land');
   const qi=T.lookup(w,'祁照'),guan=T.lookup(w,'关红绡');
   const why=choice?'…':f.end==='share'?'…':f.end==='sect'?'…':'…';
   report(w,why+effects[f.end],'祁照','关红绡','杜青禾');
   if(f.end==='share'){
     qi.merit+=4;guan.merit+=4;
     T.post(w,guan,'替守寒眼','mill','…',7*T.DAY);
   }else if(f.end==='sect'){
     qi.arts=[];qi.lessons=null;qi.progress=0;qi.next=T.YEAR;qi.role='散功守阵人';
     T.post(w,qi,'山门停课','hall','…',30*T.DAY);
   }else{
     guan.job=4;guan.next=31;
     T.post(w,guan,'赈济南畦','field','…',30*T.DAY);
   }
 }
 function tick(w){
   const f=w.snow,h=f.help;
   f.step++;
   switch(w.time){
    case 68:
      report(w,h.started?'…':'…','丁潮生');break;
    case 72:
      report(w,h.town?'…':'…','关红绡');break;
    case 76:
      report(w,h.herb?'…':'…','杜青禾');break;
    case 80:
      f.open=true;
      report(w,h.bridge?'…':'…','祁照');break;
    case 84:
      report(w,h.mill?'…':'…','武婆婆');break;
    case 88:
      f.test=!!(h.rice||h.cure);
      report(w,f.test?'…':'…','杜青禾');break;
    case 92:
      report(w,h.vote||h.cure||f.test?'…':h.expose?'…':'…','关红绡','祁照');break;
    case 96:decide(w,f.choice);break
   }
 }
 function mark(w,key){
   const f=w.snow;
   if(!f||f.end||f.help[key])return;
   f.help[key]=true;
   const deeds={
     started:'…',town:'…',herb:'…',bridge:'…',mill:'…',rice:'…',cure:'…',vote:'…',expose:'…'
   };
   if(deeds[key])report(w,deeds[key])
 }
 function duty(w,p){
   const f=w.snow;
   if(!f||f.end)return;
   const t=w.time;
   switch(p.name){
     case '丁潮生':return t<68?null:{site:t<80?'bridge':'hall',action:f.help.started?'替送树人报信':'护送桃树'};
     case '关红绡':return t<68&&!f.help.started?null:{site:t>=92&&(f.help.cure||f.test||f.help.vote)?'hall':'town',action:t<72?'核对船印':t<92?'召集船户':'清点人手'};
     case '杜青禾':return {site:'herb',action:t<76?'核验药印':'试救稻芽'};
     case '武婆婆':return {site:'mill',action:t<84?'修水轮':'看守水闸'};
     case '祁照':return {site:t>=80||f.help.bridge?'hall':'bridge',action:t>=80||f.help.bridge?'守阵待印':'等候两印'};
   }
 }
 function hint(w){
   const f=w.snow;
   if(!f||f.end)return '';
   const h=f.help;
   if(h.bridge)return '…';
   if(f.open)return w.time<82?'…':'…';
   if(!h.started&&w.time<68)return '…';
   if(h.rice&&!h.cure)return '…';
   if(h.herb&&!h.cure)return '…';
   if((h.town||w.time>=72)&&(h.herb||w.time>=76)||h.mill&&(h.town||h.herb))return '…';
   return '…'
 }
 return {init,next,tick,mark,decide,duty,hint,names,effects}
}
if(typeof module==='object')module.exports=createSnow;
else root.createSnow=createSnow;
})(globalThis);
