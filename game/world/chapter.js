'use strict';
//…
const WorldBook=(()=>{
 const T=RiverTime,D=T.DAY,Y=T.YEAR;
 const names=T.sites;
 const sects=()=>Jianghu.sects;
 const current=()=>s.years||s.world;
 function init(){
   if(!current()){
     s.world=T.create(sects(),Math.floor(Math.random()*4294967296));
     s.world.turn=s.practice?.turn||0;
   }
   const w=current();
   if(!s.years)w.place=s.loc;
   if(!w.calendar)T.calendar(w);
   T.bonds.setup(w);
   T.snow.init(w,s);
   if(!w.snow.end)T.bonds.chapter(w,s);
   if(s.years)w.lessons??=JourneyPractice.make(w,true);
 }
 function spend(n){
   const w=current();
   const pending=w.tasks;
   T.advance(w,n);
   const expired=pending.find(q=>q.status==='expired');
   if(expired)toast('「'+expired.title+'…');
 }
 function sync(){
   init();
   const w=current(),practice=s.practice;
   if(!practice)return;
   if(practice.turn>w.turn){
     spend(practice.turn-w.turn);
     w.turn=practice.turn;
   }
   for(const [id,student] of Object.entries(practice.roster)){
     const p=id==='shen'?null:T.lookup(w,SpringPractice.people[id].name);
     const list=p?p.arts:w.arts;
     for(const [key,xp] of Object.entries(student.xp)){
       const art=SpringPractice.books[key]?.name;
       if(art&&xp>=24&&!list.includes(art)){
         list.push(art);
         T.log(w,'修行',(p?.name||'你')+'…'+art+'》练至入门。',p);
       }
     }
   }
 }
 function arrived(where,cost){
   init();spend(cost);current().place=where;
 }
 function noteStory(flag){
   if(!flag)return;
   init();
   T.snow.mark(current(),flag);
   const event={
     town:['关红绡','…'],herb:['杜青禾','…'],
     bridge:['祁照','…'],vote:['关红绡','…'],
     skill:['关红绡','…'],cure:['杜青禾','…'],peace:['祁照','与你一同执印']
   }[flag];
   if(!event)return;
   init();
   const p=T.lookup(current(),event[0]);
   p.favor++;T.log(current(),'行迹',event[0]+event[1]+'。',p);
 }
 function adopt(){
   init();
   if(!s.years){
     const w=s.years=s.world;
     delete s.world;
     w.origin='自在江湖';
     T.calendar(w);
     JourneyPractice.begin(w,s);
     if(!s.origin?.wander)applyPicks(w);
   }
   s.inYears=true;s.liveScene=false;s.node='map';s.line=0;
   s.years.onFoot=!!Valley.plots[s.years.place];
 }
 function free(){adopt();save();render()}
 function engage(node){
   const w=current();
   if(w.snow.end)return toast('…');
   s.loc=w.place;s.liveScene=!!s.years;
   jump(node)
 }
 function ending(key){
   const w=current();
   w.snow.choice=key;
   if(w.time<D)T.advance(w,D-w.time);
   adopt();
   save();render();act('world:snow');
 }
 function snowPage(w){
   const f=w.snow,last=f.end?(T.snow.names[f.end]||'旧契已结'):'…'+(D-w.time)+' 刻';
   const clues=f.end?'…':
     '…';
   return '<h3>…　'+last+'</h3><p>'+clues+'</p>'+
     (f.end?'':'<p>'+T.snow.hint(w)+'</p>')+
     '<div class="rw-actions">'+b('time','看岁时')+b('tasks','看委托')+btn('close','继续行走','rw-primary')+'</div>'+
     f.log.slice().reverse().map(e=>'<p><b>'+T.date(e.t).hour+'</b>　'+e.text+'</p>').join('')
 }
 function applyPicks(w){
   const picks=Jianghu.resolve(s.jianghu?.picks||s.jianghu);
   Jianghu.seedLetters(T,w,picks);
   OriginEvents.travel(T,w,s);
   for(const sect of sects()){
     const end=sect.endings.find(e=>e.key===picks[sect.id]);
     if(!end)continue;
     const members=w.people.filter(p=>p.sect===sect.id);
     T.log(w,'门派',sect.name+' · '+end.title+'。',...members);
     T.bonds.sideStory(w,sect.id,end);
     for(const p of members)if(T.alive(p))p.merit+=2;
   }
   if(picks.gai==='door')T.found(w,T.lookup(w,'鲍春雷'),'bridge','七灶帮');
   if(picks.lu==='open'||picks.lu==='boat'){
     const p=T.lookup(w,picks.lu==='boat'?'范采莲':'陆三省');
     w.groups.lu.head=p.id;p.role='帮主';
   }
   if(picks.chi==='pair'){
     for(const [name,art] of [['陶九斤','流云十三势'],['宋见微','续势拳']]){
       const p=T.lookup(w,name);
       if(!p.arts.includes(art))p.arts.push(art);
     }
   }
   if(picks.wu==='vow')T.promise(w,T.lookup(w,'柳折雪'),T.lookup(w,'桑寄云'));
 }
 const clock=()=>{
   init();
   const w=current(),d=T.date(w.time);
   return btn('world','<b>岁时录</b><span>'+(s.inYears?d.year+'年 '+d.month+'月'+d.day+'日':'清明前夕')+' · '+d.hour+'</span>','maphead river-clock');
 };
 //…
 function quest(w=s.years){
   if(!w)return null;
   if(w.snow&&!w.snow.end){
     const h=w.snow.help;
     if(!h.started)return {site:'dock',who:'',text:'…'};
     const n=proofCount(h),site=h.win||h.bridge?'hall':n>=2?'bridge':!h.town?'town':!h.herb?'herb':'mill';
     return {site,who:{town:'关红绡',herb:'杜青禾',bridge:'祁照',hall:'祁照'}[site]||'',text:objective(h)};
   }
   const m=Saga.setup(w)&&Saga.get('mainline'),x=m?.next?.(w),q=x&&m.stage(w);
   return q?.site?{site:q.site,who:'',text:(q.site===w.place?'':'去'+(T.sites[q.site]||'')+'。')+q.goal,go:'saga:mainline:go'}:null;
 }
 //…
 function questBar(w=s.years){
   const q=quest(w);if(!q)return '';
   const here=q.site===w.place;
   return '<div class="quest" role="status"><b>目标</b><span>'+q.text+'</span>'+(!here?btn(Valley.plots[q.site]?'world:go:'+q.site:'saga:atlas:view:'+q.site,'带我去','quest-go'):q.go?btn(q.go,'开始','quest-go'):'')+'</div>';
 }
 function yearsMap(seek){
   const w=s.years,d=T.date(w.time);
   T.calendar(w);
   screen='years';
   scene.className='valley season-'+d.season;
   scene.style.transform='';
   $('tools').innerHTML=btn('saga','侠客行 · G','round jh-show')+tool('home','…');
   if(w.onFoot&&Valley.plots[w.place])return Roam.mount(true,seek);
   const [x,y]=locs[w.place]||({north:[54,8],capital:[96,42],port:[5,86]})[w.place]||[50,50];
   const aimed=quest(w)?.site;
   view.innerHTML=clock()+questBar(w)+'<div class="atlas">'+Object.keys(pins).map(id=>{
     const [a,b]=pins[id],active=w.tasks.some(q=>q.site===id);
     return '<button data-act="world:go:'+id+'" style="left:'+a+'%;top:'+b+'%" class="pin '+(active?'active':'')+(aimed===id?' pin-goal':'')+'">'+names[id]+'</button>';
   }).join('')+'<div id="walker"'+(T.bonds.far[w.place]?' hidden':'')+' style="left:'+x+'%;top:'+y+'%">'+face(0)+'</div></div>'+
   '<div class="river-dock">'+(Valley.plots[w.place]?btn('exploreYears','下地行走'):btn('saga:atlas:view:'+w.place,'摊开舆图'))+btn('world:people:here',names[w.place]+' · 访友')+btn('world:tasks','委托 '+w.tasks.length)+btn('world','推移岁月')+btn('world:snow','三月雪 · 进展')+'</div>'+
   '<aside class="rw-town"><h3>'+d.season+'日 · 青溪来信</h3>'+w.events.filter(e=>mainKinds.includes(e.kind)||e.kind==='岁时').slice(-3).reverse().map(e=>
     btn(e.ids.length?'world:person:'+e.ids[0]:'world:news','<b>'+e.kind+'</b>'+e.text)).join('')+'</aside>';
 }
 function save(){
   persist();
   if(!saveOK)toast('…');
 }
 const b=(action,text,cls='')=>btn('world:'+action,text,cls);
 const who=(w,i)=>b('person:'+i,w.people[i].name,'rw-link');
 const contacts=riverContacts(T,b,who);
 const tabs={time:'岁时',people:'人物',contacts:'交游',groups:'门派',tasks:'委托',news:'大事记'};
 const steps=[[8,'一时辰'],[D,'一日'],[30*D,'一月'],[90*D,'一季'],[Y*D,'一年'],[5*Y*D,'五年'],[10*Y*D,'十年']];
 const mainKinds=['三月雪','家事','降生','故去','入世','成长','门派','传承','情缘','回信','生辰','师承','仕途','主线','支线','盟仇','世界线','境界'];
 const place=(w,p)=>T.where(w,p);
 function events(w,rows,page=0,n=24,person){
   const pageRows=rows.slice(page*n,page*n+n);
   return (pageRows.map(e=>{
     const id=e.ids.find(i=>i!==person);
     const text='<time>'+T.stamp(e.t,e.t<D)+'</time><span><b>'+e.kind+'</b>'+e.text+'</span>';
     return id==null?'<div class="rw-event">'+text+'</div>':b('person:'+id,text,'rw-event rw-jump');
   }).join('')||'<p>尚无记载。</p>')+(n===24?pages(page,rows.length):'');
 }
 function pages(page,count){
   if(count<=24)return '';
   return '<div class="rw-actions">'+(page?b('page:'+(page-1),'‹ 上一页'):'')+
     (page+1)+' / '+Math.ceil(count/24)+(count>(page+1)*24?b('page:'+(page+1),'下一页 ›'):'')+'</div>';
 }
 function overview(w){
   const living=w.people.filter(T.alive).length;
   const urgent=w.tasks.slice().sort((a,b)=>a.end-b.end)[0];
   const latest=w.events.filter(e=>mainKinds.includes(e.kind)||e.kind==='岁时'||e.kind==='修行').reverse();
   const next=urgent?b('tasks','「'+urgent.title+'」尚余 '+remain(urgent.end-w.time)+' ›','rw-link'):'暂无急件';
   const f=s.inYears&&T.fair(w,true);
   const invitation=f?'<p>'+(f.inDays?f.inDays+'日后':f.active?'正在举行':'今日')+' · 申时至戌时　'+b('go:'+f.site,names[f.site]+' · '+f.title,'rw-link')+'　'+f.hosts.filter(n=>{const p=T.lookup(w,n);return T.alive(p)&&!p.away&&p.rank==null}).join('、')+'</p>':'';
   return '<div class="rw-actions">'+b('snow','三月雪 · '+(w.snow.end?T.snow.names[w.snow.end]||'已结':'子时换契　剩 '+(96-w.time)+' 刻'),'rw-primary')+'</div>'+invitation+
     '<h3>光阴流转</h3><div class="rw-actions">'+b('pace',w.still?'恢复走时':'暂停走时')+
     b('skip:'+((24-w.time%96+96)%96||96),'歇到卯时')+
     (s.inYears?steps.map(([n,label])=>b('skip:'+n,label)).join(''):b('life','自由行走')+b('begin','歇到次晨')+b('skip:8','歇一时辰'))+
     '</div><p>…</p>'+
     '<div class="rw-facts">在世 '+living+'　故去 '+(w.people.length-living)+'　声望 '+w.fame+'　'+next+'</div>'+
     '<div class="rw-actions rc-summary">'+b('contacts','…','rw-link')+w.people.filter(p=>T.alive(p)&&(p.tie?.invite||!T.bonds.birthday(w,p).left&&T.age(w,p))).map(p=>b('person:'+p.id,p.name+(p.tie?.invite?'等你回信':'今日生辰'))).join('')+'</div>'+
     (s.inYears?b('study','…','rw-primary'):w.arts.length?'<p>已入门 · '+w.arts.join('、')+'</p>':'')+
     (s.inYears?RiverLife.pocket(w):'')+'<h3>江湖近闻</h3>'+events(w,latest,0,6)+b('news','翻阅大事记 ›','rw-link');
 }
 const remain=t=>t>=D?Math.floor(t/D)+'日'+(t%D?t%D+'刻':''):t+'刻';
 function tasks(w){
   return '<h3>限时委托</h3><p>…</p>'+
     (w.tasks.map(q=>'<section class="rw-letter"><h4>'+q.title+'　'+who(w,q.owner)+'</h4>'+q.detail+
      '<p>'+names[q.site]+'　·　剩 '+remain(q.end-w.time)+'　·　'+T.stamp(q.end,true)+' 截止</p>'+
      (q.status==='open'?b('take:'+q.id,'接下委托','rw-primary'):w.place===q.site?
        b('finish:'+q.id,'…','rw-primary'):b('go:'+q.site,'前往'+names[q.site]))+'</section>').join('')||'<p>…</p>')+b('news:委托','…›','rw-link');
 }
 function people(w,filter,page){
   const list=w.people.filter(p=>query?p.name.includes(query)||w.groups[p.sect]?.name.includes(query):filter==='dead'?!T.alive(p):filter==='watch'?w.watch.includes(p.id):
     filter==='here'?T.alive(p)&&T.routine(w,p).site===w.place:filter==='new'?p.arrived!=null||p.born>0:
     filter&&w.groups[filter]?p.sect===filter:T.alive(p));
   return '<div class="rw-actions">'+Object.entries({all:'在世',here:'此地',new:'新面孔',watch:'牵挂',dead:'故人'}).map(([id,label])=>b('people:'+id,label,(filter||'all')===id?'rw-primary':'')).join('')+'</div>'+
    '<form class="rw-search"><input aria-label="人名或门派" placeholder="…" maxlength="24"><button type="submit">查找</button></form>'+
    '<h3>'+(query?'查询结果':w.groups[filter]?.name||'人物行踪')+' · '+list.length+' 人</h3><div class="rw-grid">'+list.slice(page*24,page*24+24).map(p=>{
      const r=T.routine(w,p);
      return b('person:'+p.id,'<strong>'+(w.watch.includes(p.id)?'· ':'')+p.name+'</strong>　'+T.age(w,p)+' 岁<small>'+(T.alive(p)?place(w,p)+' · '+r.action.split(' · ')[0]:'已故')+'</small>'+(p.tie?'<small>'+contacts.title(w,p)+'</small>':''),'rw-entry');
    }).join('')+'</div>'+pages(page,list.length);
 }
 function profile(w,p,page){
   const live=T.alive(p),r=T.routine(w,p),a=T.age(w,p);
   const family=[['双亲',p.parents],['伴侣',[p.spouse??p.widowed]],['婚约',[p.court]],['子女',p.children]]
     .filter(([,ids])=>ids[0]!=null).map(([label,ids])=>label+' '+ids.map(id=>who(w,id)).join('、')).join('　');
   const skill=JourneyPractice.canTeach(p,w);
   const here=w.place===r.site;
   const personEvents=w.events.filter(e=>e.ids.includes(p.id)).reverse();
   const bio=sects().find(x=>x.id===p.sect)?.people.find(x=>x.name===p.name);
   const train=s.inYears&&live&&a>=16&&here&&r.action!=='歇宿';
   const pending=skill&&p.favor<2?'交情 '+p.favor+'/2 可请教':'';
   const actions=train?'<div class="rw-actions jp-training">'+
     (w.saga?.combat?.spar?.[p.id]===T.day(w)?'今天切磋过了':'<button class="rw-primary" data-act="saga:combat:spar:'+p.id+'">切磋一场</button>')+
     (skill&&p.favor>=2?b('learn:'+p.id,'请教《'+skill+'》 · 四刻'):pending)+'</div>':'';
   return '<div class="rw-actions jp-top">'+b('back','‹ 返回','rw-link')+(train&&Valley.plots[r.site]?b('seek:'+p.id,'走去找'+p.name,'rw-link'):'')+b('watch:'+p.id,w.watch.includes(p.id)?'取消牵挂':'记为牵挂','rw-link')+'</div>'+
     '<h3 class="rw-name">'+p.name+'　'+a+' 岁 <small>'+(w.groups[p.sect]?.name||'青溪镇')+' · '+p.role+(p.rank!=null?' · '+T.bonds.rank(p):p.retired?' · 曾任'+p.retired:'')+'</small></h3>'+
     (live?'<div class="jp-location">'+place(w,p)+(r.room?' · '+District.rooms[r.room][0]:'')+' · '+r.action+'</div>':'')+
     contacts.profile(w,p,s.inYears,actions)+
     '<details class="jp-fold"><summary id="rw-abilities" data-act="world:abilities:'+p.id+'">功法与修为 · '+p.arts.length+' 卷</summary>'+
     '<p>声望 '+p.merit+(live&&a>=16?'　研习新卷 '+p.progress+' / 100':'')+'</p>'+
     (s.inYears&&a>=16?JourneyPractice.panel(p):'<p>'+ (p.arts.join('、')||'尚未得传')+'</p>')+'</details>'+
     (family?'<details class="jp-fold"><summary id="rw-kin" data-act="world:kin:'+p.id+'">亲眷</summary><p>'+family+'</p></details>':'')+
     '<details class="jp-fold"><summary>心愿与旧事</summary><p>'+T.goal(w,p)+'</p>'+
     (bio?'<b>'+bio.voice+'</b><p>'+bio.detail+'</p>':'')+'</details>'+
     '<details class="jp-fold"><summary id="rw-life" data-act="world:life:'+p.id+'">生平纪事 · '+personEvents.length+'</summary>'+events(w,personEvents,page,24,p.id)+((page+1)*24>=personEvents.length?'<p>'+T.stamp(p.born*D)+'　出生</p>':'')+'</details>';
 }
 function groups(w){
   const personal=s.inYears?w.personalTies:OriginEvents.inspect(s)?.points;
   const edges=Jianghu.relations(s.inYears?w.jianghu?.picks:s.jianghu?.picks);
   return '<h3>山门兴替</h3>'+Object.values(w.groups).reverse().map(g=>{
     const members=w.people.filter(p=>T.alive(p)&&p.sect===g.id);
     const ties=edges.filter(e=>e.a===g.id||e.b===g.id).map(e=>{
       const other=Jianghu.byId[e.a===g.id?e.b:e.a];
       return '<p>'+b('people:'+other.id,other.name+' · '+e.kind,'rw-link')+'　'+e.note+'</p>';
     });
     return '<section class="rw-letter"><h4>'+b('people:'+g.id,g.name+' ›','rw-link')+'　'+names[g.site]+' · '+members.length+' 人</h4>'+
         (personal?.[g.id]!=null?'<p>与你的交情 · '+OriginEvents.rank(personal[g.id])+' '+OriginEvents.sign(personal[g.id])+'</p>':'')+
         (g.head==null?'山门封存':'执掌 '+who(w,g.head))+'　传承《'+g.art+'》'+(g.started?'　'+T.stamp(g.started*D)+' 开山':'')+
       (ties.length?'<details><summary>旧日盟仇 · '+ties.length+' 桩</summary>'+ties.join('')+'</details>':'')+'</section>';
   }).join('');
 }
 function news(w,f,page){
   const rows=w.events.filter(e=>!f||f==='全部'||(f==='牵挂'?e.ids.some(id=>w.watch.includes(id)):f==='家事'?['家事','降生','成长','入世','故去'].includes(e.kind):e.kind===f)).reverse();
   return '<div class="rw-actions">'+['全部','牵挂','家事','门派','修行','传承','委托','邻里','行迹','岁时','交游','情缘','生辰','师承','仕途','远行','回信','主线','支线','盟仇','世界线','境界'].map(k=>b('news:'+k,k,(f||'全部')===k?'rw-primary':'')).join('')+'</div>'+events(w,rows,page);
 }
 let tab,filter,page,history,notice='',query='';
 function draw(){
   const w=current();
   const body=tab==='snow'?snowPage(w):tab==='time'?overview(w):tab==='contacts'?contacts.overview(w,s.inYears):tab==='tasks'?tasks(w):tab==='groups'?groups(w):tab==='people'?people(w,filter,page):
      tab==='person'?profile(w,w.people[+filter],page):news(w,filter,page);
   modal='world';overlay.hidden=false;
   overlay.innerHTML='<article class="river-book" role="dialog" aria-label="岁时录"><header><strong>岁时录</strong><span>'+T.stamp(w.time,true)+'　'+names[w.place]+'</span>'+tool('close','合上')+'</header>'+
    '<nav>'+Object.entries(tabs).map(([id,label])=>b(id,label+(id==='tasks'?' '+w.tasks.length:''),(tab==='person'?'people':tab)===id?'rw-chosen':'')).join('')+'</nav>'+
    '<div class="rw-paper">'+(notice?'<div class="rw-notice" role="status">'+notice+'</div>':'')+body+'</div></article>';
   if(tab==='news'&&w.archivedBefore){
     overlay.querySelector('.rw-paper').insertAdjacentHTML('afterbegin','<p>'+T.stamp(w.archivedBefore)+'…</p>');
   }
   if(tab==='people'){
     const form=overlay.querySelector('.rw-search'),input=form.querySelector('input');
     input.value=query;
     input.onkeydown=e=>{if(e.key!=='Escape')e.stopPropagation()};
     form.onsubmit=e=>{e.preventDefault();query=input.value.trim();switchTab('people')};
   }
 }
 function switchTab(id='time',value='',number=0){
   tab=id;filter=value;page=number;draw();
 }
 function refresh(){
   save();
   if(s.inYears)yearsMap();
   else if(screen==='map')render();
 }
 function skip(n){
   const w=current(),start=w.time;
   T.advance(w,n);
   if(!s.years&&w.snow.end)adopt();
   const recent=w.events.filter(e=>e.t>start);
   const count=k=>recent.filter(e=>e.kind===k).length;
   const moments=recent.filter(e=>e.ids.some(id=>w.watch.includes(id))&&mainKinds.includes(e.kind));
   const keyEvents=recent.filter(e=>['降生','故去','入世'].includes(e.kind)||e.kind==='门派'&&e.text.includes('创立')||e.kind==='家事'&&e.text.includes('结为伴侣'));
   const highlights=[...new Set([...moments.reverse(),...keyEvents.reverse()])].slice(0,3);
   const duration=steps.find(([t])=>t===n)?.[1]||remain(n);
   notice='过去'+duration+'　入世 '+count('入世')+'　成婚 '+recent.filter(e=>e.kind==='家事'&&e.text.includes('结为伴侣')).length+'　降生 '+count('降生')+'　故去 '+count('故去')+'　过期 '+count('委托')+
     (highlights.length?'<div class="rw-moments">'+events(w,highlights,0,3)+'</div>':'');
   refresh();
   if(tab==='person')return draw();
   switchTab();
 }
 async function act(action){
   const [,cmd,v]=action.split(':'),i=+v;
   init();
   const w=current();
   notice='';
   if(modal!=='world')history=[];
   if(!cmd||Object.hasOwn(tabs,cmd)){history=[];query='';return switchTab(cmd,v)}
   if(['life','abilities','kin'].includes(cmd)&&v!=null){
     const el=$('rw-'+cmd);
     if(el){el.parentElement.open=true;el.scrollIntoView({block:'start'})}
     return;
   }
   if(cmd==='page'){page=i;draw();if(tab==='person'){$('rw-life').parentElement.open=true;$('rw-life').scrollIntoView()}return}
   if(cmd==='person'){history.push(modal==='world'?[tab,filter,page]:['people']);return switchTab(cmd,v)}
   if(cmd==='bond'&&tab==='person'&&+filter===i){
     const result=T.bonds.act(w,w.people[i],action.split(':')[3],Infinity);
     notice=result.text;
     if(result.ok)refresh();
     return draw();
   }
   if(cmd==='back')return switchTab(...(history.pop()||['people']));
   if(cmd==='snow'||cmd==='return')return switchTab('snow');
   if(cmd==='begin'||cmd==='replace'){
     if(cmd==='begin'&&w.tasks.some(q=>q.status==='taken'&&q.end<=128)){
       notice='…'+b('replace','仍然歇到次晨','rw-primary');return draw()
     }
     adopt();w.onFoot=false;return skip(Math.max(0,128-w.time))
   }
   if(cmd==='life'||cmd==='resume'){closeBook();return free()}
   if(cmd==='pace'){w.still=!w.still;refresh();return draw()}
   if(cmd==='go'){
     if(!names[v]||v==='road')return;
     if(!s.inYears){
       if(screen!=='map'){
         notice='…';
         return draw();
       }
       closeBook();if(!view.querySelector('.atlas'))showAtlas();return walk(v);
     }
     //…
     if(T.bonds.far[v]||T.bonds.far[w.place])return SagaBook.open('atlas',v);
     const ticks=travel(w.place,v);
     T.advance(w,ticks);w.place=v;
     notice='已至'+names[v]+'，行路耗时'+ticks+'刻。';
     if(modal!=='world'&&Valley.plots[v]){w.onFoot=true;refresh();return toast(notice)}   //…
     if(modal!=='world'){refresh();return switchTab(w.tasks.some(q=>q.site===v)?'tasks':'people','here')}
   }
   if(cmd==='skip'){
     const missed=w.tasks.filter(q=>q.status==='taken'&&q.end<=w.time+i);
     if(missed.length){
       notice='将错过「'+missed.map(q=>q.title).join('」「')+'」。'+b('confirm:'+i,'仍然度过'+remain(i),'rw-primary');
       return draw();
     }
     return skip(i);
   }
   if(cmd==='confirm')return skip(i);
   if(s.inYears&&cmd==='study')return SagaBook.open('hero');   //…
   if(cmd==='seek'&&s.inYears){
     w.onFoot=true;closeBook();save();if(!Roam.seek(i))return yearsMap(i);return
   }
   if(cmd==='watch')w.watch=w.watch.includes(i)?w.watch.filter(x=>x!==i):w.watch.concat(i);
   if(cmd==='take'||cmd==='finish'){
     if(T.task(w,i,cmd==='finish'))notice=cmd==='take'?'…':'…';
   }
   if(cmd==='learn'&&T.visit(w,i,true))
     notice='你学会了《'+w.arts.at(-1)+'》！声望 +1…　'+b('study','去找人试招 ›','rw-link');
   refresh();draw();
 }
 //…
 const miles={dock:5,herb:5,town:4,bridge:3,hall:5,mill:4,field:4};
 function travel(from,to){
   if(from===to)return 0;
   if(T.bonds.far[from]||T.bonds.far[to])return D;
   function length(site,prev){
     if(site===to)return 1;
     for(const [a,b] of road){
       const next=site===a?b:site===b?a:null;
       if(next&&next!==prev){
         const rest=length(next,site);
         if(rest)return rest+(b==='herb'||b==='field'||a==='fork'?miles[b]:miles[a]);
       }
     }
   }
   return Math.ceil(length(from)/10);
 }
 return {current,adopt,engage,ending,free,init,sync,spend,arrived,noteStory,clock,yearsMap,act,travel,quest,questBar};
})();
