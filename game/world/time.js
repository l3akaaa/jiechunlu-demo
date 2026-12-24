// 一日九十六刻。所有变动只依赖存档与经过的刻数，快进逐日结算同一批事件。
(function(root){
'use strict';
const {sites,lives,roads}=typeof module==='object'?require('./lives.js'):root.RiverLives;
const practice=typeof module==='object'?require('../practice/journey.js'):root.JourneyPractice;
const DAY=96, YEAR=360, START=64;
const hours='子丑寅卯辰巳午未申酉戌亥';
const day=w=>Math.floor(w.time/DAY);
const age=(w,p)=>Math.floor(((p.death??day(w))-p.born)/YEAR);
const alive=p=>p && p.death==null;
function date(time){
  const days=Math.floor(time/DAY)+63, d=((days%YEAR)+YEAR)%YEAR, m=Math.floor(d/30);
  const tick=(time%DAY+DAY)%DAY;
  return {year:24+Math.floor(days/YEAR),month:m+1,day:d%30+1,season:'春夏秋冬'[Math.floor(m/3)],
    hour:hours[Math.floor(tick/8)]+'时'+(tick%8+1)+'刻'};
}
function stamp(time,full=false){
  const d=date(time);
  return '景和'+(d.year>0?d.year:'前'+(1-d.year))+'年 · '+d.season+' '+d.month+'月'+d.day+'日'+(full?' '+d.hour:'');
}
function roll(w,n){
  w.seed=(Math.imul(1664525,w.seed)+1013904223)>>>0;
  return Math.floor(w.seed/4294967296*n);
}
function log(w,kind,text,...actors){
  w.events.push({t:w.time,kind,text,ids:actors.filter(Boolean).map(p=>p.id)});
}
function lookup(w,name){return w.people.find(p=>p.name===name)}
function group(w,id,name,site,art,head){
  w.groups[id]={id,name,site,art,head,started:day(w)};
}
function person(w,name,years,home,role,sect,art){
  const id=w.people.length, spec=lives[name],job=spec?roads.findIndex(r=>r[1]===spec[1]):roll(w,roads.length);
  const born=-years*YEAR-roll(w,YEAR)+day(w);
  const p={id,name,home,role,sect,born,until:born+Math.max(years+2,72+roll(w,17))*YEAR,
    arts:art?[art]:[],job,next:day(w)+24+roll(w,90),round:0,merit:0,progress:roll(w,40),
    parents:[],children:[],favor:0};
  p.lessons=practice.make(p,true);
  w.people.push(p);
  return p;
}
function create(sects=[],seed=1){
  const w={version:1,seed,time:START,people:[],groups:{},events:[],tasks:[],serial:0,
    fame:0,arts:[],place:'dock',watch:[]};
  for(const [id,name,site,art,hero,role] of [
    ['river','横江帮','dock','回澜劲','关红绡','帮主'],
    ['grass','百草庐','herb','合息篇','杜青禾','庐主'],
    ['snow','栖霞观','hall','照雪诀','祁照','守阵人']]){
    if(sects.some(g=>g.name===name))continue;
    const p=person(w,hero,lives[hero][0],site,role,id,art);
    group(w,id,name,site,art,p.id);
  }
  for(const sect of sects){
    group(w,sect.id,sect.name,sect.site,sect.art,w.people.length);
    sect.people.forEach(({name,role},i)=>{
      const y=lives[name]?.[0]??[55,51,46,22][i]??30;
      const p=person(w,name,y,sect.site,role,sect.id,sect.art);
      if(role.startsWith('故')){
        p.death=-6;
        w.groups[sect.id].head=null;
        w.events.push({t:-6*DAY,kind:'故去',text:name+'已故，遗命待启。',ids:[p.id]});
      }
    });
  }
  for(const [a,b] of [['陶砚','陶九斤'],['陆千帆','陆三省'],['莫问津','罗燕娘']]){
    const father=lookup(w,a),kid=lookup(w,b);
    if(father&&kid){father.children.push(kid.id);kid.parents.push(father.id)}
  }
  person(w,'丁潮生',72,'dock','挑水人',lookup(w,'关红绡').sect,'听潮诀');
  person(w,'阿豆',9,'town','学童',null);
  log(w,'岁时','清明前夜，霜落青溪。渡口最后一班船靠岸。');
  post(w,lookup(w,'关红绡'),'渡口留灯','dock','替夜渡的船家把引路灯挂上桅杆。',16);
  api.bonds.setup(w);
  return w;
}
// 每旬三场乡会。按日历和人物身份赴约，缺席不阻塞往后的日程。
const fairs=[
 {date:4,site:'dock',title:'放水灯',hosts:['关红绡','丁潮生','季冬'],job:'在芦苇荡放灯',line:'丁伯说，渡船走得慢，河灯也得慢慢放。你帮我看着，别让它们挤在一处。',end:'最后一盏水灯漂过沙洲，船户收了缆。'},
 {date:5,site:'town',title:'换书市',hosts:['陶九斤','宋见微','叶小蝉'],job:'摆摊换旧书',line:'一页家传的歌谣，换一页异乡的。头一回来的，空着手也能挑本喜欢的。',end:'书摊收了，卖馄饨的捡到一页写满歌诀的纸。'},
 {date:8,site:'herb',title:'分春茶',hosts:['杜青禾','罗燕娘','阿秤'],job:'给邻里分茶',line:'有人爱喝第一泡，我爱第三泡。那时候最忙的活都干完了，能坐下来聊两句。',end:'陶釜里的茶分尽了，庐前晾起一排粗瓷碗。'}
];
function fair(w,next=false){
 const d=date(w.time).day,h=w.time%DAY;
 for(let i=0;i<=(next?10:0);i++){
   const f=fairs.find(f=>f.date===(d+i)%10);
   if(f&&(i||h<80)&&(next||h>=64))return {...f,inDays:i,active:!i&&h>=64};
 }
}
const houses={dock:['tea'],town:['wine','rice'],bridge:['pavilion','umbrella','fish','books','cloth'],mill:['workshop'],herb:['herbal'],hall:['shrine'],field:['farm']};
function house(p,site){
  const doors=houses[site];
  return doors?.[p.id%doors.length]
}
function routine(w,p){
  if(!alive(p))return {site:p.home,action:'已故'};
  if(p.rank!=null)return {site:'north',action:api.bonds.rank(p)+' · 安置边民，照看粮道'};
  if(p.away)return {site:p.away.site,action:'远游 · '+stamp(p.away.until*DAY)+' 归来'};
  const duty=api.snow.duty(w,p);
  if(duty)return journeys.mission(w,p)||duty;
  const h=Math.floor(w.time%DAY/8),a=age(w,p),r=roads[p.job];
  if(h<3||h===11)return {site:p.home,action:'歇宿',room:house(p,p.home)};
  if(a<6)return {site:p.home,action:'在家玩耍'};
  if(a<16)return {site:h<8?'town':p.home,action:h<8?'在学堂读书':'跟长辈学艺'};
  const meet=w.calendar&&fair(w);
  if(meet&&meet.hosts.includes(p.name))return {site:meet.site,action:meet.title+' · '+meet.job};
  const trip=journeys.agenda(w,p);
  if(trip)return trip;
  const hour=w.time%DAY;
  const stop=h===6&&p.id%3===day(w)%3;
  if(h===10||stop){
    const site=stop?r[1]:p.home,door=house(p,site),slot=day(w)*DAY+8*h;
    if(door&&hour%8<4&&w.arrivals?.[p.id]!==slot)return {site,action:stop?'进屋歇脚':'收工回家',enter:door,slot};
    return {site,action:stop?'歇脚饮茶':p.spouse!=null?'与家人围炉':'收拾行装',room:door};
  }
  if(h===3||h===4)return {site:p.home,action:'晨练吐纳',leave:hour<28?house(p,p.home):null};
  if(hour>=56&&hour<60&&p.id%3===day(w)%3)return {site:r[1],action:r[0]+' · '+r[2],leave:house(p,r[1])};
  if(h>=9)return {site:p.home,action:p.spouse!=null?'与家人围炉':'整理行囊'};
  return {site:r[1],action:r[0]+' · '+r[2]};
}
function goal(w,p){
  if(!alive(p))return '终年 '+age(w,p)+' 岁';
  if(age(w,p)<16)return '十六岁出师，随长辈行走江湖';
  const due=p.due||w.people[p.spouse]?.due;
  if(due)return '迎接新生儿 · '+stamp(due*DAY);
  if(p.court!=null)return '与'+w.people[p.court].name+'相约成亲 · '+stamp((p.wedding||w.people[p.court].wedding)*DAY);
  if(p.sweetheart!=null)return '给'+w.people[p.sweetheart].name+'写一封信';
  if(p.rank!=null)return p.rank===3?'让北岭百姓安居过冬':'守好北岭粮道，等候下一次考功';
  if(p.ambition&&!p.founded)return '自立门户 · 声望 '+p.merit+'/8，功法 '+p.arts.length+'/3';
  return !p.round&&lives[p.name]?lives[p.name][2]:roads[p.job][2];
}
function post(w,p,title,site,detail,length){
  const q={id:++w.serial,owner:p.id,title,detail,site,end:w.time+length,status:'open'};
  w.tasks.push(q);
  return q;
}
function close(w,q,status,reason){
  const p=w.people[q.owner];
  const accepted=q.status==='taken';
  if(status==='expired'&&q.status==='taken')api.bonds.missed(w,p,q.title);
  q.status=status;
  log(w,'委托',p.name+'的「'+q.title+'」'+reason,p);
  if(accepted)w.events.at(-1).accepted=true;
}
function expire(w){
  for(const q of w.tasks){
    const lost=!alive(w.people[q.owner])||q.other!=null&&!alive(w.people[q.other]);
    if(lost||w.time>=q.end){
      if(lost)q.status='cancelled';
      close(w,q,'expired',lost?'随故人而去。':'已过期，来信撤下。');
    }
  }
  w.tasks=w.tasks.filter(q=>q.status!=='expired');
}
function task(w,id,finish=false){
  const q=w.tasks.find(x=>x.id===id);
  if(!q||w.time>=q.end)return false;
  const p=w.people[q.owner];
  if(!alive(p))return false;
  if(!finish){
    if(q.status!=='open')return false;
    q.status='taken';
    return true;
  }
  if(q.status!=='taken'||q.site!==w.place)return false;
  p.favor+=2;p.merit+=2;w.fame+=2;
  api.bonds.helped(w,p,q.title,q.reply,true);
  close(w,q,'done','办妥了。交情与江湖声望各增二，助其修行四十分。');
  if(q.other!=null){
    const partner=w.people[q.other];
    p.witness=true;
    api.bonds.remember(w,partner,'喜帖','你替我挂上了桥边那对红灯笼。',2,2);
  }
  if(q.school){
    const g=w.groups[q.school];
    if(!w.arts.includes(g.art)){
      w.arts.push(g.art);
      log(w,'传承',p.name+'谢你帮忙开山，赠你一卷《'+g.art+'》。',p);
    }
  }
  train(w,p,40);
  w.tasks=w.tasks.filter(x=>x!==q);
  advance(w,1);
  return true;
}
const letters=[
 ['药圃缺手','捎来三篓干草，趁日落前给幼苗盖上。'],
 ['渡头系缆','帮船工把散开的竹排重新系紧。'],
 ['桥上论艺','给桥上的后生演一趟入门功夫。'],
 ['石阶扫雪','把通往西廊的石阶清扫出来。'],
 ['巡看水渠','沿着田埂去找漏水的豁口。'],
 ['水轮求木','把新刨好的木楔送到水车旁。'],
 ['灯下校书','给新印的书页核一遍字。']
];
function sendLetter(w,p){
  const [title,detail]=letters[p.job];
  post(w,p,title,roads[p.job][1],detail,(8+roll(w,12))*DAY);
}
function newName(w,family){
  const pick=s=>s[roll(w,s.length)];
  let name;
  do{name=(family||pick('闻许何萧孟应江易唐裴谢夏周白燕秦楚温黎林'))+pick('长行清沐云知晚松竹月临明南山秋怀照溪如问')+pick('舟水溪棠远心风禾川晴石庭然岚归桐歌雨雪宁')}
  while(lookup(w,name));
  return name;
}
function arrive(w){
  const first=!lookup(w,'温行舟');
  const p=person(w,first?'温行舟':newName(w),18+roll(w,10),'dock','游侠',null,'过船步');
  p.arrived=day(w);
  p.ambition=first||roll(w,4)===0;
  log(w,'入世',p.name+'搭粮船来到白蘋渡，打算'+(p.ambition?'在青溪开宗立派。':roads[p.job][2]+'。'),p);
  return p;
}
function found(w,p,site=roads[p.job][1],name){
  if(!alive(p)||p.founded||w.groups[p.sect]?.head===p.id)return;
  const art=p.arts.slice().reverse().find(x=>p.lessons?.xp[x]>=24);
  if(!art)return;
  const id='new'+p.id;
  const title=name||p.name.slice(1)+['堂','门','社','帮'][roll(w,4)];
  const unique=Object.values(w.groups).some(g=>g.name===title)?p.name+'门':title;
  group(w,id,unique,site,art,p.id);
  p.sect=id;p.role='开山掌门';p.home=site;p.founded=true;
  log(w,'门派',p.name+'在'+sites[site]+'创立'+unique+'，以《'+art+'》传世。',p);
  const q=post(w,p,unique+'开山礼',site,'替新门派挂匾迎客。礼成可获传承卷《'+w.groups[id].art+'》。',30*DAY);
  q.school=id;
}
function inherit(w,g){
  const next=w.people.filter(p=>alive(p)&&p.sect===g.id&&age(w,p)>=16)
    .sort((a,b)=>b.merit-a.merit||b.arts.length-a.arts.length)[0];
  g.head=next?.id??null;
  if(next){
    next.role='继任掌门';next.ambition=false;
    log(w,'门派',next.name+'接过'+g.name+'的印信。',next);
  }else log(w,'门派',g.name+'暂时无人执掌，山门封存。');
}
function join(w,p){
  const options=Object.values(w.groups).filter(g=>g.head!=null&&alive(w.people[g.head])&&
    g.head!==p.spouse&&g.head!==p.court&&g.head!==p.sweetheart&&g.head!==p.id);
  if(!options.length)return;
  const local=options.filter(g=>g.site===roads[p.job][1]);
  const pool=local.length?local:options,g=pool[roll(w,pool.length)];
  const mentor=w.people[g.head];
  p.mentor=mentor.id;
  p.sect=g.id;p.role='入门弟子';p.home=g.site;
  if(!p.arts.includes(g.art))p.arts.push(g.art);
  mentor.merit++;
  log(w,'门派',p.name+'拜入'+g.name+'，跟随'+mentor.name+'修习《'+g.art+'》。',p,mentor);
}
function pass(w,p){
  p.death=day(w);
  if(w.love===p.id){delete w.love;log(w,'情缘','旧日红线仍在，你送别了'+p.name+'。',p)}
  if(w.teacher===p.id)delete w.teacher;
  if(p.sweetheart!=null){
    const lover=w.people[p.sweetheart];
    delete lover.sweetheart;delete p.sweetheart;
    log(w,'情缘',lover.name+'在灯下重读了'+p.name+'寄来的最后一封信。',lover,p);
  }
  log(w,'故去',p.name+'在'+sites[p.home]+'寿终，享年'+age(w,p)+'岁。',p);
  const partner=w.people[p.spouse??p.court];
  if(alive(partner)){
    delete partner.court;delete partner.spouse;delete partner.due;delete partner.witness;delete partner.wedding;
    if(p.spouse!=null)partner.widowed=p.id;
    log(w,'家事',partner.name+'送别'+p.name+'，在河上放了一盏长明灯。',partner);
  }
  delete p.due;delete p.court;delete p.wedding;
  for(const id of p.children){
    const child=w.people[id];
    if(alive(child)){
      const art=p.arts.find(x=>!child.arts.includes(x));
      if(art){child.arts.push(art);log(w,'传承',child.name+'继承家中遗卷《'+art+'》。',child)}
    }
  }
  const g=w.groups[p.sect];
  if(g?.head===p.id)inherit(w,g);
}
function promise(w,a,b){
  if(!api.bonds.canCourt(w,a,b))return;
  delete a.sweetheart;delete b.sweetheart;
  a.court=b.id;b.court=a.id;a.wedding=day(w)+60;
  log(w,'家事',a.name+'与'+b.name+'交换信物，约好两月后成亲。',a,b);
  const q=post(w,a,'桥头喜帖 · '+b.name,'bridge','赶在婚期前，为'+a.name+'与'+b.name+'挂一对喜灯。两人都会记得这份心意。',a.wedding*DAY-w.time);
  q.other=b.id;
}
function family(w,p){
  const d=day(w);
  if(p.court!=null&&p.wedding===d){
    const b=w.people[p.court];
    if(!alive(b))return;
    delete b.court;delete p.court;delete p.wedding;p.spouse=b.id;b.spouse=p.id;
    log(w,'家事',p.name+'与'+b.name+'在听潮桥结为伴侣，'+(p.witness?'在你挂的喜灯下合饮交杯酒。':'合饮交杯酒。'),p,b);
    delete p.witness;
    if(Math.max(age(w,p),age(w,b))<40&&w.people.filter(alive).length<80)p.due=d+300;
  }
  if(p.due===d){
    delete p.due;
    const b=w.people[p.spouse];
    if(!alive(b))return;
    const c=person(w,newName(w,p.name[0]),0,p.home,'幼童',null);
    c.born=d;c.until=d+(72+roll(w,17))*YEAR;c.parents=[p.id,b.id];
    p.children.push(c.id);b.children.push(c.id);
    log(w,'降生',p.name+'与'+b.name+'的孩子降生，取名'+c.name+'。',p,b,c);
  }
}
function train(w,p,points,paired=false){
  const lesson=practice.practice(p,paired);
  if(lesson && (paired||lesson.xp<24&&lesson.after>=24||lesson.after===100))
    log(w,'修行',p.name+'修习'+practice.describe(lesson)+'。',p);
  const spec=lives[p.name],r=roads[p.job];
  p.progress+=points;
  if(p.progress>=100){
    const art=[spec?.[3],w.groups[p.sect]?.art,r[4],...roads.map(x=>x[4])].find(x=>x&&!p.arts.includes(x));
    p.progress-=100;
    if(art){
      p.arts.push(art);
      log(w,'修行',p.name+'新得《'+art+'》，尚待修习。',p);
    }else p.mastery=(p.mastery||0)+1;
  }
  if(p.ambition&&p.merit>=8&&p.arts.length>=3)found(w,p);
}
function visit(w,id,learn){
  const p=w.people[id];
  if(!alive(p)||age(w,p)<16||routine(w,p).site!==w.place||routine(w,p).action==='歇宿')return false;
  const art=practice.canTeach(p,w);
  if(learn){
    if(!art||p.favor<2)return false;
    w.lessons??=practice.make(w,true);
    w.arts.push(art);w.fame++;
    log(w,'传承',p.name+'与你在'+sites[w.place]+'拆招，传了你一卷《'+art+'》。',p);
  }else{
    if(p.met===day(w))return false;
    p.met=day(w);p.favor++;p.merit++;
    api.bonds.remember(w,p,'同修','在'+sites[w.place]+'一起拆招练功。',0,1);
    const gain=20+Math.min(20,2*practice.summary(w).entered);
    const mine=practice.practice(w,true);
    log(w,'行迹',p.name+'与你同修，交情增一，研习新卷进度增加'+gain+'。'+(mine?'你修习'+practice.describe(mine)+'。':''),p);
    train(w,p,gain,true);
  }
  advance(w,4);
  return true;
}
function project(w,p){
  const spec=lives[p.name],r=roads[p.job],first=!p.round;
  if(p.rank!=null){
    if(p.round%5===0)log(w,'行迹',p.name+'在北岭安置了一批返乡的百姓。',p);
  }else if(first&&spec)log(w,'行迹',p.name+' · '+spec[2]+'。',p);
  else if(p.round%5===0)log(w,'行迹',p.name+'在'+sites[r[1]]+r[3]+'。',p);
  p.round++;p.merit++;train(w,p,28+roll(w,24));
  if(!p.sect&&!p.ambition&&p.round>=2)join(w,p);
  p.job=(p.job+1+roll(w,roads.length-1))%roads.length;
  p.next=day(w)+45+roll(w,90);
}
// 百年之后保留家谱、传承、门派兴替及亲自接下的委托，收起重复的日常行迹。
function archive(w){
  const cutoff=w.time-30*YEAR*DAY;
  const keep=new Set(['家事','降生','成长','故去','入世','门派','传承','情缘','师承','仕途','回信','三月雪','主线','支线','盟仇','世界线','境界']);
  w.events=w.events.filter(e=>e.t>=cutoff||e.accepted||keep.has(e.kind)||
    e.ids.some(id=>w.watch.includes(id))||e.kind==='修行'&&e.text.includes('圆满'));
  w.archivedBefore=cutoff;
  for(const [key,edge] of Object.entries(w.links)){
    if(edge.n<3&&!alive(w.people[edge.a])&&!alive(w.people[edge.b]))delete w.links[key];
  }
}
function dawn(w){
  const d=day(w);
  if(d%YEAR===0&&w.events.length>20000)archive(w);
  for(const p of w.people)if(alive(p)&&d>=p.until)pass(w,p);
  expire(w);
  for(const p of w.people){
    if(!alive(p))continue;
    family(w,p);
    if(d-p.born===6*YEAR){
      p.role='学童';log(w,'成长',p.name+'开蒙，进灯市学堂读书。',p);
    }
    if(d-p.born===16*YEAR){
      p.role='后生';p.ambition=roll(w,4)===0;
      log(w,'成长',p.name+'年满十六，辞别学堂，开始独自行走江湖。',p);
      if(!p.sect&&!p.ambition)join(w,p);
    }
    if(age(w,p)>=16&&d>=p.next&&!p.away)project(w,p);
  }
  if(d===1&&w.groups.lu?.head===null)inherit(w,w.groups.lu);
  if(d%180===3){
    if(w.people.filter(alive).length<60||d%1080===3)arrive(w);
  }
  api.bonds.dawn(w);
  const today=date(w.time);
  if(today.day===1&&today.month%3===1){
    const [title,site,detail]={
      春:['春耕借力','field','帮乡亲疏通融雪的沟渠，让第一茬稻芽见水。'],
      夏:['汛期抢渡','dock','赶在涨水前，把堤外的学童接到渡口。'],
      秋:['秋社论艺','bridge','搭起桥头的竹擂，给新弟子一个献艺的地方。'],
      冬:['围炉送炭','hall','替山脚下的乡亲送三筐炭上山。']
    }[today.season];
    const actor=w.people.find(p=>alive(p)&&p.home===site&&age(w,p)>=16);
    if(actor){
      log(w,'岁时',sites[site]+'传来「'+title+'」的消息，七日后散场。',actor);
      post(w,actor,title,site,detail,7*DAY);
    }
  }
  if(d%15===1){
    const pool=w.people.filter(p=>alive(p)&&age(w,p)>=16&&!w.tasks.some(q=>q.owner===p.id));
    if(pool.length)sendLetter(w,pool[roll(w,pool.length)]);
  }
  for(const step of api.daily)step(w);
}
function advance(w,ticks){
  if(!Number.isSafeInteger(ticks)||ticks<0)throw Error('时长须为非负整数');
  const target=w.time+ticks;
  // 期限可能落在半日中间。快进也要在同一刻销信，避免失约被记到次日。
  while(w.time<target){
    const midnight=(day(w)+1)*DAY;
    const gather=w.calendar&&fair(w,true);
    const bell=gather&&!gather.inDays?midnight-DAY+(gather.active?80:64):Infinity;
    const event=api.snow.next(w);
    let next=Math.min(midnight,target,bell,event);
    for(const q of w.tasks)if(q.end>w.time&&q.end<next)next=q.end;
    w.time=next;
    if(next===event)api.snow.tick(w);
    if(next===bell)ring(w,gather);
    if(next===midnight)dawn(w);
    else expire(w);
  }
}
function ring(w,f){
 const hosts=f.hosts.map(n=>lookup(w,n)).filter(p=>alive(p)&&!p.away&&p.rank==null);
 log(w,'岁时',sites[f.site]+' · '+f.title+'。'+(f.active?f.end:(hosts.length?hosts.map(p=>p.name).join('、')+'已到。':'乡亲们摆好了长凳。')), ...hosts);
}
function calendar(w){
 if(w.calendar)return;
 w.calendar=true;
 const f=fair(w);
 if(f)ring(w,{...f,active:false});
}
const api={daily:[],fair,calendar,create,advance,day,age,alive,lookup,routine,goal,date,stamp,task,visit,log,post,promise,found,DAY,YEAR,sites};
api.snow=(typeof module==='object'?require('./snow.js'):root.createSnow)(api);
const journeys=(typeof module==='object'?require('./travel.js'):root.createTravel)(api,roads);
api.travelers=journeys.travelers;
api.where=(w,p)=>{const r=routine(w,p);return r.site==='road'?'在路上':sites[r.site]};
api.bonds=(typeof module==='object'?require('./bonds.js'):root.createRiverBonds)(api);
if(typeof module==='object')module.exports=api;
else root.RiverTime=api;
})(globalThis);
