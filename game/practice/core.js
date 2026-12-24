/*…*/
(function (root) {
  'use strict';
  const people = {
    shen: {name:'沈渡', role:'白蘋渡 · 船工', face:0, gift:'一篙知水', apt:[7,9,5,7],
      line:'…'},
    guan: {name:'关红绡', role:'横江帮 · 帮主', face:1, gift:'踏浪无痕', apt:[6,10,4,6],
      line:'…'},
    du: {name:'杜青禾', role:'百草庐 · 庐主', face:2, gift:'草木知心', apt:[8,4,10,6],
      line:'…'},
    qi: {name:'祁照', role:'…', face:3, gift:'雪落分明', apt:[9,5,6,10],
      line:'…'}
  };
  const arts = ['行气','身法','医术','阵法'];
  const grades = ['得传','入门','纯熟','圆满'];
  const marks = [0,24,60,100];
  const steps = [0,40,100,180];
  const stages = ['初定','凝神','贯气','周天'];
  const books = {
    tide:{name:'听潮诀', heart:true, art:0, source:'白蘋渡船歌',
      text:'…'},
    step:{name:'过船步', art:1, source:'渡口旧传',
      text:'…'},
    wave:{name:'回澜劲', art:1, teacher:'guan', source:'…',
      text:'…'},
    sprout:{name:'合息篇', heart:true, art:2, teacher:'du', source:'…',
      text:'…'},
    snow:{name:'照雪诀', heart:true, art:0, teacher:'qi', source:'…',
      text:'…'},
    sluice:{name:'分流式', art:3, source:'…',
      text:'…'},
    boat:{name:'同舟引', art:3, source:'…',
      text:'…'}
  };
  const heroes = Object.keys(people);
  function castFor(origin){
    const legacy={
      demon:{name:'沈无咎', role:'…', gift:'旧念回潮', apt:[10,7,4,7],face:4,
        line:'…'},
      paper:{name:'沈小满', role:'…', gift:'折纸成阵', apt:[5,6,8,9],face:5,
        line:'…'}
    };
    return Object.hasOwn(legacy,origin)?{...people,shen:legacy[origin]}:people;
  }
  const tier = (v, thresholds=marks) => thresholds.filter(n => n<=v).length-1;
  const pairKey = (a,b) => [a,b].sort().join('|');
  const bond = (s,a,b) => s.bonds[pairKey(a,b)] || 0;
  const known = (p,id) => Object.hasOwn(p.xp,id);
  const ofKind = (p,heart) => Math.max(0,...Object.keys(p.xp)
    .filter(id => !!books[id].heart === heart).map(id => tier(p.xp[id])));
  function record(s,msg){
    s.log.unshift({turn:s.turn,msg});
    s.log.length=Math.min(40,s.log.length);
  }
  function create(flags) {
    const s={version:1, turn:0, debt:0, roster:{}, bonds:{}, log:[], chapter:!!flags,
      origin:flags?.origin?.id || flags?.origin || 'boat'};
    for(const id of heroes){
      const xp={tide:0,step:0};
      if(id==='guan') xp.wave=32;
      if(id==='du') xp.sprout=32;
      if(id==='qi') xp.snow=32;
      s.roster[id]={xp, cultivation:id==='shen'?0:20, active:false};
    }
    if(!flags) s.roster.qi.xp.sluice=24;
    sync(s,flags);
    return s;
  }
  //…
  function grant(s,id,key) {
    const p=s.roster[id];
    if(!p || !Object.hasOwn(books,key) || known(p,key)) return false;
    p.xp[key]=0;
    record(s,castFor(s.origin)[id].name+'得传《'+books[key].name+'》，尚待修习。');
    return true;
  }
  function sync(s,f){
    const gates={shen:true,guan:f?.town||f?.skill,du:f?.herb||f?.cure,qi:f?.bridge};
    for(const id of heroes) s.roster[id].active=!s.chapter||!!gates[id];
    if(f?.skill) grant(s,'shen','wave');
    if(f?.cure) grant(s,'shen','sprout');
    if(f?.mill) grant(s,'shen','sluice');
  }
  const skill = (p,art) => Object.keys(p.xp).reduce((total,k)=>
    total+(books[k].art===art ? Math.floor(p.xp[k]/(books[k].heart?6:4)) : 0),0);
  function study(s,id,key){
    if(!s.roster[id]?.active || !Object.hasOwn(books,key) || known(s.roster[id],key)) return {};
    const book=books[key];
    if(key==='boat'){
      const a=s.roster[id];
      const matches=heroes.filter(j=>j!==id && s.roster[j].active && bond(s,id,j)>=4);
      const mate=matches.find(j=>[true,false].some(heart=>
        ofKind(a,heart)>=2 && ofKind(s.roster[j],!heart)>=2));
      return {mate, ready:!!mate&&!s.debt, hint:s.debt?'先还清春债。':!matches.length?
        '…':'…'};
    }
    //…
    if(s.chapter && id==='shen' && ['wave','sprout','sluice'].includes(key)) return {hint:book.source};
    const teachers=heroes.filter(j=>j!==id && s.roster[j].active && s.roster[j].xp[key]>=24)
      .sort((a,b)=>bond(s,id,b)-bond(s,id,a));
    const mate=teachers[0];
    return {mate,ready:!!mate && bond(s,id,mate)>=2,
      hint:mate?'与'+castFor(s.origin)[mate].name+'同修至默契 2（现有 '+bond(s,id,mate)+'）。':
        s.chapter ? book.source : '…'};
  }
  function learn(s,id,key){
    const info=study(s,id,key);
    if(!info.ready) return false;
    grant(s,id,key);
    if(key==='boat') grant(s,info.mate,key);
    const cast=castFor(s.origin);
    record(s,cast[id].name+(key==='boat'?'与':'向')+cast[info.mate].name+
      (key==='boat'?'合创':'请教')+'《'+books[key].name+'》，从头练起。');
    return true;
  }
  //…
  function lesson(book,xp,aptitude,heartTier,artSkill,level,synergy,borrow=false){
    const base=6+aptitude;
    const heart=book.heart?0:heartTier*2;
    const technique=Math.min(3,Math.floor(artSkill/10));
    const stage=tier(level,steps);
    const speed=(base+heart+technique+stage+synergy)*(borrow?2:1);
    const gain=Math.min(speed,100-xp);
    const after=xp+gain;
    //…
    const ratio=book.heart?0.75:0.3, divisor=book.heart?6:4;
    const cultivation=Math.floor(after*ratio)-Math.floor(xp*ratio);
    const tech=Math.floor(after/divisor)-Math.floor(xp/divisor);
    return {xp,after,gain,aptitude,base,heart,technique,stage,synergy,speed,cultivation,tech};
  }
  function preview(s,plan,cast=castFor(s.origin)){
    const {id,key,mate,other,borrow}=plan;
    const rows=mate?[[id,key],[mate,other]]:[[id,key]];
    if(mate===id || rows.some(([i,k])=>!s.roster[i]?.active || !known(s.roster[i],k)))
      return {error:'…'};
    if(borrow && s.debt>=3) return {error:'…'};
    const single=!mate;
    const complementary=!single && !!books[key].heart!==!!books[other].heart;
    const together=!single && key===other;
    const rapport=single?0:bond(s,id,mate);
    const mode=single?'独修':complementary?'合息':together?'同门相授':'切磋';
    const gains=rows.map(([i,k],n)=>{
      const p=s.roster[i], book=books[k], xp=p.xp[k];
      const aptitude=cast[i].apt[book.art];
      const help=single?3:complementary?4:together&&s.roster[rows[1-n][0]].xp[k]>xp?7:2;
      const synergy=help+(rapport>=4?2:0);
      return {id:i,key:k,...lesson(book,xp,aptitude,ofKind(p,true),skill(p,book.art),p.cultivation,synergy,borrow)};
    });
    const repay=!borrow && s.debt>0 && (complementary||single&&books[key].heart);
    if(!repay && gains.every(g=>g.xp===100)) return {error:'…'};
    return {mode,gains,rapport,debt:borrow?1:repay?-1:0};
  }
  function train(s,plan,cast=castFor(s.origin)){
    const result=preview(s,plan,cast);
    if(result.error) return result;
    s.turn++;
    s.debt+=result.debt;
    if(plan.mate) s.bonds[pairKey(plan.id,plan.mate)]=Math.min(6,result.rapport+1);
    const lines=[];
    for(const g of result.gains){
      const p=s.roster[g.id], b=books[g.key];
      p.xp[g.key]=g.after;
      p.cultivation+=g.cultivation;
      const rank=tier(p.cultivation,steps);
      const milestone=tier(g.after)>tier(g.xp)?' · '+grades[tier(g.after)]:'';
      const up=rank>g.stage?' · 修至'+stages[rank]:'';
      lines.push(cast[g.id].name+'《'+b.name+'》'+(g.gain?
        '+'+g.gain+milestone+'，修为 +'+g.cultivation+'，'+arts[b.art]+' +'+g.tech+up:'已圆满，陪练'));
    }
    if(result.debt) lines.push(result.debt>0?'…':'…');
    if(plan.mate && result.rapport===1) lines.push('…');
    if(plan.mate && result.rapport===3) lines.push('…');
    result.message=lines.join('　');
    record(s,result.message);
    return result;
  }
  function effects(s){
    const p=s?.roster.shen;
    const trained=p && !s.debt;
    return {
      hp:36+(p?tier(p.cultivation,steps)*2-2*s.debt:0),
      qi:1+Number(s?.origin==='demon')+Number(!!trained && ofKind(p,true)>=2),
      ferry:p && skill(p,1)>=10 ? 7 : 6,
      surge:p && skill(p,3)>=10 ? 18 : 16,
      heal:p && skill(p,2)>=8 ? 20 : 16,
      reflect:p?.xp.wave>=24 ? 2 : 0,
      guard:trained && p.xp.boat>=24 ? 1 : 0
    };
  }
  //…
  function roundsToGrade(s,plan){
    const test={...s,log:[],bonds:{...s.bonds},roster:{}};
    for(const id of heroes){
      const p=s.roster[id];
      test.roster[id]={...p,xp:{...p.xp}};
    }
    const xp=test.roster[plan.id].xp;
    const goal=marks[tier(xp[plan.key])+1];
    if(!goal)return 0;
    let n=0;
    while(xp[plan.key]<goal){
      const r=train(test,{...plan,borrow:n===0&&plan.borrow});
      if(r.error||!r.gains[0].gain)return 0;
      n++;
    }
    return n;
  }
  const api={people,castFor,effects,lesson,heroes,books,arts,grades,marks,stages,steps,tier,bond,known,skill,ofKind,roundsToGrade,
    create,sync,grant,study,learn,preview,train};
  if(typeof module==='object') module.exports=api;
  else root.SpringPractice=api;
})(globalThis);
