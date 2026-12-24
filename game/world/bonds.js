//…
(function(root){
'use strict';
function createBonds(T){
 const {day,age,alive,lookup,log,sites,DAY,YEAR}=T;
 const gifts=['桂花糕','旧游记','平安结','一罐春茶'];
 const traits=[
   ['爽直','替人出力','…'],
   ['慢热','静坐谈心','…'],
   ['好奇','结伴出游','…'],
   ['重诺','说到做到','…']
 ];
 const customs={关红绡:0,杜青禾:3,祁照:1,陶九斤:2,阿豆:2};
 const trait=p=>customs[p.name]??(p.name.charCodeAt(0)+p.id)%traits.length;
 const favorite=p=>(p.name.charCodeAt(p.name.length-1)+trait(p))%gifts.length;
 const tales={
   关红绡:['六个空座','mill','…','…'],
   杜青禾:['稻种分七家','field','…','…'],
   祁照:['缺了一笔','bridge','…','…'],
   陶九斤:['空下的长凳','bridge','…','…'],
   阿豆:['竹篓花灯','town','…','…'],
   丁潮生:['第七盏灯','dock','…','…']
 };
 const errands=[
   ['雨前收药','herb','…','…'],
   ['异乡书','dock','…','…'],
   ['桥边旧约','bridge','…','…'],
   ['石阶苔深','hall','…','…'],
   ['归田','field','…','…'],
   ['水车又响','mill','…','…'],
   ['灯下认字','town','…','…']
 ];
 function request(p){
   const n=p.tie?.requests||0;
   if(p.rank!=null)return ['关外家书','north','…','…'];
   if(p.away)return ['远客捎书',p.away.site,'…','…'];
   return (!n&&tales[p.name])||errands[(p.job+n)%errands.length];
 }
 function blank(){return {trust:0,days:0,kinds:[],help:0,mem:[],last:{},requests:0}}
 function birthday(w,p){
   const left=((p.born-day(w))%YEAR+YEAR)%YEAR;
   const d=T.date((day(w)+left)*DAY);
   return {left,label:d.month+'月'+d.day+'日'};
 }
 function standing(p){
   const b=p.tie||blank();
   if(b.hurt)return '有芥蒂';
   if(b.help&&b.days>=5&&b.kinds.length>=3&&b.trust>=12&&p.favor>=12&&b.recent-b.first>=7)return '挚友';
   if(b.days>=3&&b.trust>=5&&b.kinds.length>=2&&p.favor>=5)return '朋友';
   return b.days?'相识':p.favor?'点头之交':'初见';
 }
 function remember(w,p,kind,text,favor,trust){
   const b=p.tie??=blank(),d=day(w),before=standing(p);
   p.favor=Math.max(0,Math.min(100,p.favor+favor));
   b.trust=Math.max(0,Math.min(100,b.trust+trust));
   if(trust>0){
     b.first??=d;
     if(b.recent!==d)b.days++;
     b.recent=d;
     if(!b.kinds.includes(kind))b.kinds.push(kind);
   }
   b.last[kind]=d;
   b.mem.push({t:w.time,kind,text});
   //…
   if(b.mem.length>36){
     const i=b.mem.findIndex(m=>['闲谈','薄礼','同行','谈心','同修'].includes(m.kind));
     b.mem.splice(i<0?0:i,1);
   }
   if(before!==standing(p)&&['朋友','挚友'].includes(standing(p)))
     log(w,'交游',p.name+'与你成了'+standing(p)+'。',p);
   return text;
 }
 function helped(w,p,title,reply,credited=false){
   if(!alive(p))return;
   const b=p.tie??=blank();
   b.help++;b.hurt=false;b.deed=title;
   b.reply=reply||'「'+title+'…';
   (b.letters??=[]).push({due:day(w)+2,title,reply:b.reply});
   return remember(w,p,'守约',credited?'替我办妥了「'+title+'」。':'「'+title+'」'+reply,credited?0:3,trait(p)===3?5:4);
 }
 function missed(w,p,title){
   if(!alive(p))return;
   const b=p.tie??=blank();
   b.hurt=true;delete b.invite;
   remember(w,p,'失约','答应的「'+title+'…',-2,-4);
 }
 const chapterDeeds={
   skill:['关红绡','灯市切磋','…'],
   vote:['关红绡','…','…'],
   cure:['杜青禾','霜里救稻芽','…'],
   peace:['祁照','一起守阵','…'],
   mill:['武婆婆','叩响水碓三铃','…']
 };
 function chapter(w,s){
   const seen=w.deeds??={};
   function once(key,name,title,reply){
     const p=lookup(w,name);
     if(!alive(p)||seen[key])return;
     seen[key]=true;
     if(key==='skill'||key==='ding'){
       remember(w,p,'旧事',reply,1,2);
     }else helped(w,p,title,reply);
   }
   if(s.origin&&!s.origin.wander)once('origin','阿豆','渡口救人','…');
   if(s.origin?.id==='demon'&&s.origin.choice===1)once('ding','丁潮生','商量救人','…');
   for(const [key,data] of Object.entries(chapterDeeds))if(s[key])once(key,...data);
 }
 //…
 const witnesses={
   chi:{go:'陶九斤',stay:'陶九斤',pair:'宋见微'},
   gai:{kin:'鲍春雷',door:'钱万贯',meet:'韩婶'},
   shao:{lay:'慧岸',lamp:'慧岸',truth:'净瓷'},
   wu:{teach:'宋见微',keep:'顾抱朴',vow:'桑寄云'},
   emei:{wait:'柳折雪',home:'柳折雪',book:'叶小蝉'},
   river:{back:'江跛子',north:'关小楼',fleet:'关红绡'},
   grass:{hear:'杜青禾',bloom:'罗燕娘',song:'阿秤'},
   snow:{page:'祁照',stay:'祁照',audit:'祝玄素'},
   lu:{open:'陆三省',boat:'范采莲',pot:'韩婶'},
   ting:{own:'豆蔻',box:'葛不言',live:'陶九斤'},
   ye:{kneel:'灯儿',sink:'晏无明',shoe:'殷婆'},
   tai:{city:'季衡',south:'尹长缨',home:'季冬'}
 };
 function sideStory(w,id,end){
   const p=lookup(w,witnesses[id]?.[end.key]);
   if(alive(p))helped(w,p,end.title,'…'+end.action+'」。');
 }
 const requests=[
   ['…','陪着核账','替我接管粮账','…','…'],
   ['…','先听完再说','…','…','…'],
   ['…','陪我探路','坚持走熟路','…','…'],
   ['…','一起守信','拆开看看','…','…']
 ];
 function confidence(p){
   if(!close(p)||p.tie?.answered)return null;
   return requests[trait(p)];
 }
 const close=p=>['朋友','挚友'].includes(standing(p));
 const free=(p,partner)=>p.spouse==null&&p.court==null&&(p.sweetheart==null||p.sweetheart===partner?.id);
 function barrier(w,p){
   if(age(w,p)<18)return '尚未成年';
   if(w.teacher===p.id)return '已有师徒之谊';
   if(!free(p)||w.love!=null&&w.love!==p.id)return '已有心上人';
   if(p.tie?.hurt)return '…';
   return '';
 }
 function hint(w,p){
   const b=p.tie||blank();
   if(!alive(p))return '…';
   if(b.hurt)return '…';
   if(!close(p))return '…';
   if(!b.help)return '…';
   if(standing(p)!=='挚友')return '…';
   if(w.love===p.id)return '…';
   if(barrier(w,p))return barrier(w,p)+'。';
   if(!b.answered)return '…';
   if(!b.dates)return '…';
   return b.invite?'…':'…';
 }
 //…
 const gathering={
   关红绡:['…','扶稳河灯','…'],
   丁潮生:['…','帮忙数灯','…'],
   季冬:['…','陪他试试','…'],
   陶九斤:['…','帮忙揭书','…'],
   宋见微:['…','帮忙校书','…'],
   叶小蝉:['…','哼支小调','…'],
   杜青禾:['…','闻香辨茶','…'],
   罗燕娘:['…','帮忙分茶','…'],
   阿秤:['…','一起分茶','…']
 };
 function act(w,p,key,limit=Infinity){
   if(!alive(p))return {ok:false,text:'故人已去。'};
   const fail=text=>({ok:false,text});
   const r=T.routine(w,p);
   if(age(w,p)<6)return fail('…');
   if(!['ask','accept','decline'].includes(key)&&(w.place!==r.site||r.action==='歇宿'))
     return fail('等人在'+sites[r.destination||r.site]+'…');
   const ticks={ask:0,birthday:4,talk:4,walk:12,date:10}[key]??(key.startsWith('gift')?1:2);
   if(w.time+ticks>limit)return fail('…');
   const b=p.tie??=blank(),d=day(w),type=trait(p),today=birthday(w,p).left===0;
   const done=text=>{T.advance(w,ticks);return {ok:true,text}};
   const wait=(k,n=1)=>Math.max(0,(b.last[k]??-999)+n-d);
   if(key==='ask'){
     if(w.tasks.some(q=>q.owner===p.id))return fail('…');
     if(wait('求助',10))return fail('…'+wait('求助',10)+'日再来。');
     const [title,site,detail,reply]=request(p);
     const q=T.post(w,p,title,site,detail,7*DAY);q.reply=reply;
     T.task(w,q.id);b.requests++;b.last['求助']=d;
     return done('「'+title+'…'+sites[site]+'。');
   }
   if(key==='birthday'){
     if(!today||!age(w,p)||wait('生辰'))return fail('…');
     return done(remember(w,p,'生辰','…',3,2));
   }
   if(/^gift[0-3]$/.test(key)){
     if(wait('薄礼'))return fail('…');
     const i=Number(key.slice(-1));
     b.given??={};
     const same=d-(b.given[i]??-7)<7;
     const n=same?0:wait('薄礼',3)?1:i===favorite(p)?3:1;
     if(!same)b.given[i]=d;
     return done(remember(w,p,'薄礼',same?'上次的'+gifts[i]+'…':'收下了'+gifts[i]+'。'+(i===favorite(p)?'正合我心意！':'多谢。'),n,0));
   }
   if(key==='fair'){
     const f=w.calendar&&T.fair(w);
     if(!f?.hosts.includes(p.name)||r.site!==f.site||!gathering[p.name])return fail('…');
     if(wait('乡会'))return fail('…');
     const [,title,reply]=gathering[p.name];
     log(w,'交游',sites[r.site]+' · '+f.title+'，你和'+p.name+'一起'+title.replace('帮忙','')+'。',p);
     return done(remember(w,p,'乡会',reply,2,2));
   }
   if(key==='chat'){
     if(wait('闲谈'))return fail('…');
     const topics=[traits[type][2]+' 我喜欢'+gifts[favorite(p)]+'。',b.reply,
       p.mentor!=null?'师父'+w.people[p.mentor].name+'…':'',
       b.answered==='listen'?requests[type][3]:'',
       today?'…':'',
       '…'+T.goal(w,p)+'。'].filter(Boolean);
     const text=topics[(b.chats||0)%topics.length];
     b.chats=(b.chats||0)+1;
     return done(remember(w,p,'闲谈',text,1,1));
   }
   if(key==='listen'||key==='ignore'){
     const scene=confidence(p);
     if(!scene)return fail('…');
     b.answered=key;
     if(key==='ignore')b.hurt=true;
     return done(key==='listen'?remember(w,p,'知心',scene[3],2,3):remember(w,p,'芥蒂',scene[4],-2,-3));
   }
   if(key==='walk'||key==='talk'){
     const talk=key==='talk',k=talk?'谈心':'同行';
     if(!b.days)return fail('…');
     if(wait(k,3))return fail('过'+wait(k,3)+'日再约吧。');
     const text=talk?(b.reply||'…'+T.goal(w,p)+'。'):
       '在'+sites[r.site]+'…';
     return done(remember(w,p,k,text,2,type===(talk?1:2)?3:2));
   }
   if(key==='date'||key==='accept'){
     const why=barrier(w,p);
     if(why)return fail(why+'。');
     if(standing(p)!=='挚友'&&w.love!==p.id)return fail('…');
     if(key==='date'){
       if(!b.answered)return fail('…');
       if(wait('相约',5))return fail('过'+wait('相约',5)+'日再邀约吧。');
       b.dates=(b.dates||0)+1;
       return done(remember(w,p,'相约',b.dates%2?'…':'…',2,1));
     }
     if(!b.invite||w.love!=null)return fail('…');
     delete b.invite;w.love=p.id;w.since=d;
     for(const q of w.people)if(q!==p&&q.tie){delete q.tie.invite;delete q.tie.dates}
     log(w,'情缘',p.name+'…',p);
     return done(remember(w,p,'情缘','…',3,2));
   }
   if(key==='decline'&&b.invite){
     delete b.invite;delete b.dates;
     return done(remember(w,p,'知己','…',0,0));
   }
   if(key==='master'||key==='join'){
     if(!close(p)||!b.help)return fail('…');
     const g=w.groups[p.sect];
     if(key==='join'){
       if(w.affiliation||!g||!alive(w.people[g.head])||age(w,p)<16)return fail('…');
       w.affiliation=g.id;log(w,'门派',p.name+'…'+g.name+'。',p);
       if(!w.arts.includes(g.art))w.arts.push(g.art);
       return done(remember(w,p,'入门','…'+g.name+'的人了。',1,1));
     }
     if(w.teacher!=null||w.love===p.id||b.dates||age(w,p)<18||!p.arts.length)return fail('…');
     w.teacher=p.id;
     const art=p.arts.find(a=>!w.arts.includes(a))||p.arts[0];
     if(!w.arts.includes(art))w.arts.push(art);
     log(w,'师承','你拜'+p.name+'为师，得传《'+art+'》。',p);
     return done(remember(w,p,'拜师','…'+art+'》的第一式。',1,2));
   }
   return fail('暂无此事。');
 }

 //…
 const pairKey=(a,b)=>a.id<b.id?a.id+'-'+b.id:b.id+'-'+a.id;
 const stories=[['陶九斤','宋见微',60],['陆满仓','温行舟',180]];
 function setup(w){
   if(w.links)return;
   w.links={};
   for(const [student,teacher] of [['祁照','闻松年'],['杜青禾','莫问津'],['陶九斤','陶砚'],['慧岸','妙觉'],['陆三省','韩婶'],['季衡','左连城']]){
     const p=lookup(w,student),m=lookup(w,teacher);
     if(p&&m)p.mentor=m.id;
   }
 }
 function kin(w,p){
   const ids=new Set([p.id]);
   for(const id of ids)for(const i of w.people[id].parents)ids.add(i);
   return ids;
 }
 function canCourt(w,a,b){
   if(![a,b].every(p=>alive(p)&&free(p,p===a?b:a)&&p.widowed==null&&age(w,p)>=18&&w.love!==p.id&&
       !(p.tie?.dates&&day(w)-p.tie.last['相约']<30)))return false;
   if(a.mentor===b.id||b.mentor===a.id||a.name[0]===b.name[0])return false;
   const family=kin(w,a);
   return !Array.from(kin(w,b)).some(i=>family.has(i));
 }
 function meet(w,a,b,where){
   const key=pairKey(a,b),e=w.links[key]??={a:a.id,b:b.id,n:0};
   if(e.last===day(w))return;
   if(e.n>=3&&day(w)-e.last>=YEAR){
     log(w,'交游',a.name+'与'+b.name+'…'+e.where+'的旧事。',a,b);
   }
   e.last=day(w);e.n++;e.where=where;
   if(e.n===3||e.n===8)log(w,'交游',a.name+'与'+b.name+where+
      (e.n===3?'…':'…'),a,b);
   if(e.n===5&&a.sect===b.sect&&a.sect){
     const [young,old]=a.born>b.born?[a,b]:[b,a];
     if(young.mentor==null&&young.born-old.born>=10*YEAR&&old.arts.length&&
        ![young.spouse,young.court,young.sweetheart].includes(old.id)&&w.groups[young.sect]?.head!==young.id){
       young.mentor=old.id;old.merit++;
       const art=old.arts.find(x=>!young.arts.includes(x));
       if(art)young.arts.push(art);
       log(w,'师承',young.name+'…'+old.name+'为师。',young,old);
     }
   }
   return e;
 }
 function fallInLove(w,a,b){
   if(!canCourt(w,a,b)||a.sweetheart!=null)return;
   a.sweetheart=b.id;b.sweetheart=a.id;
   w.links[pairKey(a,b)].since=day(w);
   log(w,'情缘',a.name+'与'+b.name+'…',a,b);
 }
 function birthdayVisit(w,p){
   const friends=Object.values(w.links).filter(e=>e.n>=3&&(e.a===p.id||e.b===p.id))
     .sort((a,b)=>b.n-a.n||b.last-a.last);
   const guest=[p.spouse,p.court,p.sweetheart,...friends.map(e=>e.a===p.id?e.b:e.a)]
     .map(id=>w.people[id]).find(alive);
   if(!guest)return;
   const local=T.routine(w,p).site===T.routine(w,guest).site;
   meet(w,p,guest,local?'同吃长寿面':'互寄生辰贺信');
   log(w,'生辰',guest.name+(local?'为'+p.name+'…':'给远方的'+p.name+'…'),p,guest);
 }
 function socialize(w,d){
   const active=w.people.filter(p=>alive(p)&&age(w,p)>=6);
   const reserved=new Set();
   for(const [x,y,when] of stories){
     const a=lookup(w,x),b=lookup(w,y);
     if(d>when||!alive(a)||!alive(b))continue;
     reserved.add(a.id);reserved.add(b.id);
     meet(w,a,b,x==='陶九斤'?'在桥头补拳谱':'互寄航路图');
     if(d===when-30)fallInLove(w,a,b);
     if(d===when)T.promise(w,a,b);
   }
   for(const a of active){
     if(a.sweetheart==null||a.id>a.sweetheart||reserved.has(a.id))continue;
     const b=w.people[a.sweetheart],e=w.links[pairKey(a,b)];
     if(!alive(b)||!e)continue;
     meet(w,a,b,'互通家书');
     if(d-e.since>=60)T.promise(w,a,b);
   }
   //…
   const round=d/10;
   for(const a of active){
     if((a.id+round)%3)continue;
     const pool=active.filter(b=>a!==b&&(a.rank!=null||b.rank!=null||a.away||b.away?T.routine(w,a).site===T.routine(w,b).site:
       a.job===b.job||a.home===b.home)&&Math.abs(age(w,a)-age(w,b))<=24);
     if(!pool.length)continue;
     const b=pool[(a.id+Math.floor(round/9))%pool.length];
     const e=meet(w,a,b,a.away||a.rank!=null?'在'+sites[T.routine(w,a).site]+'结伴':a.home===b.home?'在'+sites[a.home]+'往来':'一道办事');
     if(!e||e.n<5||reserved.has(a.id)||reserved.has(b.id)||!canCourt(w,a,b))continue;
     if(Math.abs(age(w,a)-age(w,b))>12||a.sect==='shao'||b.sect==='shao')continue;
     if(e.n>=(trait(a)===trait(b)?5:8))fallInLove(w,a,b);
   }
 }
 const ranks=['戍卒','队正','校尉','守关将军'];
 const far={north:'北岭关',capital:'京师',port:'东海港'};
 Object.assign(sites,far);
 function career(w,p,d){
   if(p.away&&d>=p.away.until){
     log(w,'远行',p.name+'自'+sites[p.away.site]+'…',p);
     delete p.away;p.merit++;
   }
   const years=age(w,p);
   if(years<18||p.due||p.court!=null)return;
   if(p.rank!=null){
     if(years>=60){
       p.retired=ranks[p.rank];delete p.rank;delete p.review;
       log(w,'仕途',p.name+'卸下'+p.retired+'之职，回到'+sites[p.home]+'教后辈识字。',p);
       return;
     }
     if(d>=p.review&&p.rank<3&&p.merit>=2*(p.rank+1)){
       p.rank++;p.review=d+180;
       log(w,'仕途',p.name+'…'+ranks[p.rank]+'。',p);
     }
     return;
   }
   if((d+p.id*13)%180!==0||p.away)return;
   //…
   const willing=p.name==='关小楼'||p.visitedNorth&&p.job===1&&p.merit>=3;
   if(willing&&years<40&&w.groups[p.sect]?.head!==p.id&&!p.ambition&&p.sect!=='shao'){
     p.rank=0;p.review=d+180;
     log(w,'仕途',p.name+'…',p);
   }else if((p.id+Math.floor((d+p.id*13)/180))%3===0){
     const site=Object.keys(far)[(p.job+p.id+p.round)%3];
     if(site==='north')p.visitedNorth=true;
     p.away={site,until:d+21};
     log(w,'远行',p.name+'动身前往'+sites[site]+({north:'探亲送衣',capital:'访书问学',port:'随船看潮'})[site]+'，约三周后归。',p);
   }
 }
 function dawn(w){
   setup(w);
   const d=day(w);
   for(const p of w.people){
     if(!alive(p))continue;
     career(w,p,d);
     const birthday=(d-p.born)%YEAR===0;
     if(birthday&&age(w,p)>=6)birthdayVisit(w,p);
     const b=p.tie;
     if(!b)continue;
     if(w.love===p.id&&(d-w.since)%YEAR===0){
       log(w,'情缘',p.name+'与你相伴满'+(d-w.since)/YEAR+'…',p);
       remember(w,p,'周年','…',2,1);
     }
     while(b.letters?.length&&b.letters[0].due<=d){
       const m=b.letters.shift();
       if(b.hurt)continue;
       log(w,'回信',p.name+'…'+m.title+'」。'+m.reply,p);
       remember(w,p,'回信',m.reply,1,0);
     }
     if(b.dates&&w.love!==p.id){
       const gap=d-b.last['相约'];
       if(gap>=30||barrier(w,p)){delete b.invite;delete b.dates}
       else if(!b.invite&&gap>=2+trait(p)){
         b.invite=true;
         log(w,'情缘',p.name+'…',p);
         remember(w,p,'心意','「'+b.deed+'…',0,0);
       }
     }
     if(birthday&&b.days)log(w,'生辰','今日是'+p.name+'的生辰。',p);
   }
   if(d%10===0)socialize(w,d);
 }
 function connections(w,p){
   const out=[];
   function add(id,label){if(id!=null&&w.people[id])out.push({id,label})}
   for(const id of p.parents)add(id,'长亲');
   for(const id of p.children)add(id,'子女');
   add(p.mentor,'师父');
   add(p.sweetheart,'恋人');
   for(const q of w.people)if(q.mentor===p.id)add(q.id,'弟子');
   add(p.spouse??p.court??p.widowed,p.court!=null?'定亲':'伴侣');
   for(const e of Object.values(w.links||{})){
     if(e.n<3||e.a!==p.id&&e.b!==p.id)continue;
     add(e.a===p.id?e.b:e.a,day(w)-e.last>=YEAR?'故交':e.n>=8?'挚友':'朋友');
   }
   return out;
 }
 return {setup,dawn,canCourt,rank:p=>ranks[p.rank],far,connections,chapter,sideStory,confidence,remember,helped,missed,
   birthday,standing,hint,act,gathering,barrier,request,gifts,profile:p=>traits[trait(p)]};
}
if(typeof module==='object')module.exports=createBonds;
else root.createRiverBonds=createBonds;
})(globalThis);
