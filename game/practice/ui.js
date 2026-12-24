window.SpringBook=(()=>{
  'use strict';
  const C=SpringPractice;
  const css=new URL('practice.css',document.currentScript.src).href;
  const {heroes,books,arts,grades,tier,steps,stages,marks,skill,bond,known}=C;
  const keys=Object.keys(books);
  const where={guan:'灯市',du:'百草庐',qi:'听潮桥'};
  const focus={tide:'提升修为',step:'增强「渡」',wave:'增强「回澜」',sprout:'增强青芽散',snow:'提升修为',sluice:'增强「涌」',boat:'抵御伤害'};
  const paths={
    info:'M12 11v6 M12 7v.5 M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0',
    note:'M4 4q4-2 8 1 4-3 8-1v15q-4-2-8 1-4-3-8-1z M12 5v15',
    back:'M10 5l-7 7 7 7 M3 12h12q6 0 6 7',
    lock:'M5 10h14v11H5z M8 10V7a4 4 0 1 1 8 0v3 M12 14v3',
    plus:'M12 4v16 M4 12h16',check:'M4 12l5 5L20 6', next:'M8 5l7 7-7 7',
    tide:'M3 8q4-4 9 0t9 0 M3 13q4-4 9 0t9 0 M3 18q4-4 9 0t9 0',
    leaf:'M4 21Q9 11 17 8 M6 17Q1 6 21 3q0 18-14 15',
    step:'M2 9h11a3 3 0 1 0-3-3 M4 13h14a3 3 0 1 0-2-5 M2 17h9a2 2 0 1 1-2 2',
    circle:'M12 2l10 10-10 10L2 12z M12 7l5 5-5 5-5-5z M12 2v5 M12 17v5 M2 12h5 M17 12h5',
    solo:'M12 3v6 M9 6h6 M12 10q-6 11-10 5 2 7 10 6 8 1 10-6-4 6-10-5z M5 11l1 2 M19 11l-1 2',
    clock:'M12 6v6l4 2 M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0',
    star:'M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z',
    close:'M5 5l14 14 M5 19L19 5'
  };
  const icon=name=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[name]}"/></svg>`;
  const glyph=b=>icon(['tide','step','leaf','circle'][b.art]);
  const bar=value=>`<span class="bar"><i style="width:${Math.min(100,value)}%"></i></span>`;
  const btn=(act,label,cls='',selected=null,disabled=false,attr='')=>
    `<button type="button" data-cmd="${act}" class="${cls}" ${selected===null?'':'aria-pressed="'+selected+'"'} ${disabled?'disabled':''} ${attr}>${label}</button>`;
  const head=(n,label,extra='')=>`<div class="heading"><i>${n}</i><h2>${label}</h2>${extra}</div>`;
  function mount(host,s,{save,close,sound,clock,site='dock',fight}={}){
    const shadow=host.attachShadow({mode:'open'});
    shadow.innerHTML=`<link rel="stylesheet" href="${css}"><div class="wrap"></div>`;
    const wrap=shadow.querySelector('.wrap');
    const cast=C.castFor(s.origin);
    const face=i=>`<span aria-hidden="true" class="face f${cast[i].face}"></span>`;
    const active=heroes.filter(i=>s.roster[i].active);
    const first=i=>Object.keys(s.roster[i].xp).find(k=>s.roster[i].xp[k]<100)||'tide';
    const plan={id:'shen',key:first('shen'),mate:active[1]||'',other:'',borrow:false};
    if(s.last && active.includes(s.last.id) && known(s.roster[s.last.id],s.last.key) &&
        (!s.last.mate||active.includes(s.last.mate)&&s.last.id!==s.last.mate))
      Object.assign(plan,s.last,{borrow:false});
    function match(){
      const p=s.roster[plan.mate];
      plan.other=p && (Object.keys(p.xp).reverse().find(k=>p.xp[k]<100 && !!books[k].heart!==!!books[plan.key].heart)||first(plan.mate));
    }
    if(!plan.mate||!known(s.roster[plan.mate],plan.other))match();
    let tab='',warning='',notice='',selected='',timer,returnFocus;
    function remember(){
      s.last={...plan,borrow:false};
      try{save?.()}catch{warning='…'}
    }
    function roster(i,p,h){
      const rank=tier(p.cultivation,steps),end=steps[rank+1],best=h.apt.indexOf(Math.max(...h.apt));
      const avatars=heroes.map(j=>{
        const has=s.roster[j].active;
        return btn(has?'hero-'+j:'find-'+j,face(j)+(has?'':'<i>'+icon('lock')+'</i>'),'avatar',j===i,false,
          'aria-label="'+(has?'选择':'结识')+cast[j].name+'" title="'+cast[j].name+(has?'':' · '+where[j])+'"');
      }).join('');
      return `<section class="profile">${head(1,'选角色',btn('stats','属性'+icon('next'),'link'))}
        <div class="portrait">${face(i)}<div class="identity"><h3>${h.name}</h3><span>${icon('star')} 擅长${arts[best]}</span></div></div>
        <div class="roster">${avatars}</div>
        <div class="level"><div class="between"><b>${stages[rank]}</b><span>修为 ${p.cultivation}${end?' / '+end:''}</span></div>
          ${bar(end?100*(p.cultivation-steps[rank])/(end-steps[rank]):100)}</div></section>`;
    }
    function bookIcon(b){
      return `<span class="cover a${b.art}">${glyph(b)}</span>`;
    }
    function library(i,p,k){
      const mine=keys.filter(x=>known(p,x));
      const ready=keys.filter(x=>!known(p,x)&&C.study(s,i,x).ready);
      const cards=mine.map(x=>{
        const b=books[x],xp=p.xp[x];
        return btn('book-'+x,bookIcon(b)+`<span class="name"><b>${b.name}</b>
          <small>${b.heart?'心法':'功法'} · ${i==='shen'?focus[x]:'练'+arts[b.art]}</small></span>
          <span class="rank">${xp?grades[tier(xp)]:'未练'}${bar(xp)}</span>
          ${x===k?'<i class="tick">'+icon('check')+'</i>':''}`,'book',x===k);
      }).join('');
      const available=ready.map(x=>btn('book-'+x,icon('plus')+books[x].name+' · '+(x==='boat'?'可合创':'可请教')+icon('next'),'offer')).join('');
      return `<section class="library">${head(2,'选功法',btn('more','全部 '+mine.length+'/'+keys.length+icon('next'),'link'))}
        <div class="books">${cards}</div>
        <div class="offers">${available}${!available&&mine.length<keys.length?
          btn('sources',icon('note')+'…'+icon('next'),'more'):''}</div></section>`;
    }
    function ring(g){
      if(!g)return '';
      const rank=tier(g.xp),end=marks[rank+1]||100,start=rank===3?0:marks[rank];
      const pct=v=>Math.min(100,100*(v-start)/(end-start));
      const target=rank===3?'已圆满':grades[rank+1];
      const rounds=C.roundsToGrade(s,plan);
      const label=rank===3?'可陪练':rounds===1?'本轮'+target:'再练 '+rounds+' 轮'+target;
      return `<div class="target"><div class="dial" aria-hidden="true"><svg viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="43"/><circle cx="50" cy="50" r="43" pathLength="100" stroke-dasharray="${pct(g.after)} 100"/>
        <circle cx="50" cy="50" r="43" pathLength="100" stroke-dasharray="${pct(g.xp)} 100"/></svg>
        <span>${glyph(books[g.key])}</span></div>
        <div><small>${books[g.key].name} · ${g.xp}/${end}</small><h3>${label}</h3></div></div>`;
    }
    function yieldRow(g,duo){
      return `<div class="gain">${duo?'<span>'+cast[g.id].name+'</span>':''}
        ${g.gain?'<span>修为 <b>+'+g.cultivation+'</b></span><span>'+arts[books[g.key].art]+' <b>+'+g.tech+'</b></span>':'<span>已圆满 · 陪练</span>'}</div>`;
    }
    function session(i,k,m){
      const r=C.preview(s,plan,cast),full=!!r.error, gains=r.gains||[];
      const other=heroes.filter(j=>j!==i);
      const mates=other.map(j=>{
        const has=s.roster[j].active;
        return btn('mate-'+j,face(j)+'<span>'+(has?cast[j].name:where[j])+'</span>','mate',m===j,!has);
      }).join('');
      const note=m?'默契 '+bond(s,i,m)+'/6':'';
      const partner=m?`<div class="companion"><label>${cast[m].name}练<select aria-label="…">
        ${Object.keys(s.roster[m].xp).map(x=>`<option value="${x}" ${plan.other===x?'selected':''}>${books[x].name} · ${s.roster[m].xp[x]}%</option>`).join('')}</select></label>
        <small>${note}</small></div>`:active.length===1?btn('friends',icon('lock')+'…'+icon('next'),'hint'):'';
      const next=keys.find(x=>known(s.roster[i],x)&&s.roster[i].xp[x]<100);
      const action=full?(next?btn('switch','换练'+books[next].name,'primary'):btn('catalog','查看其他功法','primary')):
        btn('train',(fight?m?'跟'+cast[m].name+'打一场':'打一场木人桩':m?'同修一轮':'独修一轮')+icon('next'),'primary');
      const debtText=plan.borrow?'春债 +1 · 气势上限 −2':r.debt<0?'本轮还春 1 缕':s.debt?'春债 '+s.debt+'/3 · 如何还春？':'';
      const time=clock?.()||'';
      return `<section class="session">${head(3,'选练法',btn('detail','收益详情'+icon('next'),'link'))}
        <div class="partners">${btn('mate-',icon('solo')+'<span>独修</span>','mate',!m)}${mates}</div>
        ${partner}<div class="forecast">
        ${full?'<b class="done">功法已圆满</b>':ring(gains[0])+'<div class="gains">'+gains.map(g=>yieldRow(g,!!m)).join('')+'</div>'}
        </div>
        <div class="finish"><div class="toggles"><label class="borrow"><input type="checkbox" ${plan.borrow?'checked':''} ${s.debt>=3||full?'disabled':''}>借春加速 <b>×2</b></label>
        ${btn('debt',debtText||icon('info'),'debt'+(plan.borrow?' red':''),null,false,'aria-label="…"')}</div>
        ${action}
        ${time?'<div class="clock">'+icon('clock')+time+'</div>':''}</div></section>`;
    }
    function stats(i,p,h){
      const e=C.effects(s);
      return `<div class="who">${face(i)}<div><b>${h.name} · ${h.role}</b><p>天赋　${h.gift}</p></div></div>
      <div class="chart"><small>技艺</small><small>…</small><small>造诣</small>
        ${arts.map((a,j)=>`<b>${a}</b><span>${bar(h.apt[j]*10)}${h.apt[j]}</span><b>${skill(p,j)}</b>`).join('')}</div>
      ${i==='shen'?`<h4>斗法</h4><div class="perks">
        ${[['气势上限',e.hp],['起手真气',e.qi],['渡',e.ferry],['涌',e.surge],['回澜加成','+'+e.reflect],['青芽散',e.heal],['同舟减伤',e.guard]].map(([a,v])=>'<span>'+a+' <b>'+v+'</b></span>').join('')}</div>
        <details><summary>…</summary><p>修为满 40、100、180，各加 2…</p><p>身法 10 增强渡，阵法 10 增强涌，医术 8…2…1 点。</p></details>`:''}
      <p class="quote">「${h.line}」</p>`;
    }
    function friends(i){
      return heroes.filter(j=>j!==i).map(j=>{
        const has=s.roster[j].active;
        const source={guan:'…',du:'…',qi:'…'};
        return `<div class="who">${face(j)}<div><b>${cast[j].name}</b><p>${has?'默契 '+bond(s,i,j)+' / 6':source[j]}</p></div>
          ${has?btn('mate-'+j,'同修','plain'):icon('lock')}</div>`;
      }).join('');
    }
    function allBooks(i,p){
      return keys.filter(x=>tab!=='sources'||!known(p,x)).map(x=>{
        const has=known(p,x), info=C.study(s,i,x);
        const label=has?(p.xp[x]===100?'圆满':'选练'):info.ready?(x==='boat'?'合创':'请教'):'获取';
        return btn('choose-'+x,bookIcon(books[x])+'<span><b>'+books[x].name+'</b><small>'+
          (has?focus[x]+' · '+p.xp[x]+'/100':x==='boat'?'两人合创':info.mate?'向'+cast[info.mate].name+'请教':books[x].source.split(' · ')[0])+
          '</small></span><em>'+label+icon('next')+'</em>','catalog');
      }).join('');
    }
    function learn(i,k){
      const info=C.study(s,i,k),make=k==='boat',b=books[k];
      const cond=(yes,text)=>`<div class="condition ${yes?'met':''}">${icon(yes?'check':'circle')}${text}</div>`;
      let hint=info.ready?'已满足条件':info.hint;
      if(make){
        const friends=active.filter(j=>j!==i);
        const j=info.mate||friends.sort((a,b)=>bond(s,i,b)-bond(s,i,a))[0];
        const rapport=j?bond(s,i,j):0;
        hint=cond(rapport>=4,(j?'与'+cast[j].name:'与同一人')+'同修 · 默契 '+rapport+'/4')+
          cond(!!info.mate,'…')+cond(!s.debt,'还清春债');
      }
      return `<div class="who">${bookIcon(b)}<div><b>${b.name}</b><p>${focus[k]}</p></div></div>
        <div class="hintbox">${hint}</div>
        ${info.ready?btn('learn',make?'与'+cast[info.mate].name+'合创':'向'+cast[info.mate].name+'请教','primary'):
          info.mate&&!make?btn('invite','邀'+cast[info.mate].name+'同修','primary'):btn('back','返回修炼','primary')}
        ${btn('catalog','查看全部功法','plain') }`;
    }
    function reference(){
      const {id:i,key:k}=plan,p=s.roster[i],h=cast[i],r=C.preview(s,plan,cast);
      const titles={stats:'角色属性',friends:'结识同伴',more:'全部功法',sources:'寻找新功法',learn:'获取功法',log:'修行札记',help:'怎么玩',debt:'借春与还春',detail:'本轮收益'};
      const pages={
        stats:()=>stats(i,p,h),friends:()=>friends(i),more:()=>allBooks(i,p),sources:()=>allBooks(i,p),learn:()=>learn(i,selected),
        log:()=>s.log.length?s.log.map(l=>`<p class="entry"><b>第 ${l.turn} 轮</b>${l.msg}</p>`).join(''):'<p>…</p>',
        help:()=>`<div class="how">${head(1,'…')}${head(2,'…')}${head(3,'…')}</div>
          <p>…</p>
          <details><summary>进度与天赋</summary><p>24 入门，60 纯熟，100…+2，取最高一卷。</p></details>
          <details><summary>…</summary><p>独修进度 +3…+4…+7。其余同修 +2。</p><p>…+1。满 2 可请教，满 4 后再同修各 +2…</p></details>
          <details><summary>时间与存档</summary><p>${s.chapter?'…':'…'}</p></details>`,
        debt:()=>`<h4>春债 ${s.debt} / 3</h4><p>…2 点气势上限。</p>
          <p>…</p>
          <h4>怎样还春？</h4><p>…</p>
          ${s.debt?btn('repay','改为独修心法','primary'):''}`,
        detail:()=>`<h4>${r.mode||'已圆满'}</h4>${(r.gains||[]).map(g=>`<div class="calculation">
          <b>${cast[g.id].name} · ${books[g.key].name}　${g.xp} → ${g.after}</b>
          ${yieldRow(g,false)}
          <details><summary>速度怎么算？</summary><p>基础 6　资质 +${g.aptitude}　心法 +${g.heart}　造诣 +${g.technique}　修为 +${g.stage}　练法 +${g.synergy}${plan.borrow?'　借春 ×2':''}</p></details></div>`).join('')}
          <p class="quote">${books[k].text}</p>`
      };
      return `<div class="shade"><section class="sheet" role="dialog" aria-modal="true" aria-label="${titles[tab]}">
        <div class="between"><h3>${titles[tab]}</h3>${btn('dismiss',icon('close'),'plain',null,false,'aria-label="返回修炼"')}</div>
        ${pages[tab]()}</section></div>`;
    }
    function render(){
      const {id:i,key:k,mate:m}=plan,p=s.roster[i],h=cast[i];
      const focused=shadow.activeElement,prev=focused?.dataset.cmd;
      const y=wrap.scrollTop,bookY=wrap.querySelector('.books')?.scrollTop||0;
      wrap.innerHTML=`<div class="scene" ${tab?'inert':''}><header>
        <div class="title"><i>借春</i><h1>春息谱</h1></div>
        <nav>${btn('help',icon('info')+'玩法','nav')+btn('log',icon('note')+'札记','nav')+(close?btn('close',icon('back')+'返回','nav exit'):'')}</nav></header>
        <main class="paper">${roster(i,p,h)}${library(i,p,k)}${session(i,k,m)}</main></div>
        <div class="notice" role="status">${warning||notice}</div>${tab?reference():''}`;
      wrap.scrollTop=y;
      const list=wrap.querySelector('.books');
      list.scrollTop=bookY;
      const choice=list.querySelector('.book[aria-pressed=true]');
      if(choice && (choice.offsetTop<list.scrollTop||choice.offsetTop+choice.offsetHeight>list.scrollTop+list.clientHeight))
        list.scrollTop=choice.offsetTop;
      if(choice&&choice.offsetLeft+choice.offsetWidth>list.clientWidth)
        list.scrollLeft=choice.offsetLeft;
      const focus=name=>shadow.querySelector('[data-cmd="'+name+'"]')?.focus({preventScroll:true});
      if(tab){returnFocus=returnFocus||prev;focus('dismiss')}
      else if(returnFocus){focus(returnFocus);returnFocus=''}
      else if(prev)focus(prev);
      else if(focused?.matches('select,input'))shadow.querySelector(focused.localName)?.focus({preventScroll:true});
    }
    function dismiss(){
      if(tab){tab='';render()}else close?.();
    }
    function flash(text){
      notice=text;
      clearTimeout(timer);
      timer=setTimeout(()=>{notice='';const el=wrap.querySelector('.notice');if(el&&!warning)el.textContent=''},2600);
    }
    function selectBook(key){
      if(known(s.roster[plan.id],key)){
        plan.key=key;tab='';plan.borrow=false;
        if(plan.mate&&s.roster[plan.mate].xp[plan.other]===100)match();
      }else{selected=key;tab='learn'}
    }
    wrap.addEventListener('keydown',e=>{
      e.stopPropagation();
      if(e.key==='Escape'){e.preventDefault();dismiss()}
    });
    wrap.addEventListener('change',e=>{
      if(e.target.matches('select'))plan.other=e.target.value;
      if(e.target.matches('input'))plan.borrow=e.target.checked;
      notice='';render();
    });
    wrap.addEventListener('click',async e=>{
      e.stopPropagation();
      if(e.target.matches('.shade'))return dismiss();
      const action=e.target.closest('button')?.dataset.cmd;
      if(!action)return;
      const [a,id]=action.split('-');
      notice='';
      if(a==='close')return close?.();
      if(a==='dismiss'||a==='back')return dismiss();
      if(a==='hero'&&plan.id!==id){
        if(id===plan.mate)plan.mate=plan.id;
        plan.id=id;plan.key=first(id);plan.borrow=false;match();
      }
      if(a==='book'||a==='choose')selectBook(id);
      if(a==='switch')selectBook(first(plan.id));
      if(a==='mate'){tab='';plan.mate=id;match()}
      if(a==='repay'){plan.mate='';selectBook(Object.keys(s.roster[plan.id].xp).find(x=>books[x].heart&&s.roster[plan.id].xp[x]<100)||'tide');match()}
      if(a==='invite'){
        plan.mate=C.study(s,plan.id,selected).mate;
        plan.key=first(plan.id);match();tab='';
      }
      if(['help','log','stats','friends','detail','more','sources','debt'].includes(a))tab=a;
      if(a==='catalog')tab='more';
      if(a==='find')tab='friends';
      if(a==='learn'&&C.learn(s,plan.id,selected)){
        selectBook(selected);match();remember();flash('已得《'+books[selected].name+'》 · 可开始修炼');
      }
      if(a==='train'){
        const round={...plan},preview=C.preview(s,round,cast);
        if(preview.error)return;
        const team=preview.gains.map(({id,key,xp})=>({
          skin:id==='shen'?s.origin||'boat':id,name:cast[id].name,book:books[key],rank:tier(xp)
        }));
        //…
        if(!await (fight?fight(plan.mate&&cast[plan.mate].name):PracticeScene.play(site,team))||!host.isConnected)return;
        const old=C.effects(s);
        const result=C.train(s,round,cast);
        if(result.error)return;
        const g=result.gains[0],b=books[g.key],now=C.effects(s);
        const level=tier(g.after)>tier(g.xp)?grades[tier(g.after)]:'+'+g.gain;
        const extra=[['hp','气势上限'],['qi','起手真气'],['guard','同舟减伤'],['reflect','回澜'],['ferry','渡'],['surge','涌'],['heal','青芽散']]
          .find(([key])=>now[key]>old[key]);
        const bonus=extra?extra[1]+' +'+(now[extra[0]]-old[extra[0]]):result.debt>0?'春债 +1':result.debt<0?'春债 −1':'';
        flash((g.gain?b.name+' '+level+'　修为 +'+g.cultivation+'　'+arts[b.art]+' +'+g.tech:cast[plan.mate].name+'练功 +'+result.gains[1].gain)+(bonus?'　'+bonus:''));
        plan.borrow=false;remember();sound?.();
      }
      render();
    });
    render();
    return {dismiss};
  }
  return {mount};
})();
