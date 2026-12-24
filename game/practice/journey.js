//…
(function(root){
  'use strict';
  const C=typeof module==='object'?require('./core.js'):root.SpringPractice;
  const library=new Map(Object.values(C.books).map(b=>[b.name,b]));
  function book(name){
    if(!library.has(name)){
      const heart=/诀|吐纳|定息|归元|禅|坐忘|心法|经|引魂|内功/.test(name);
      const art=/药|草|芽|医|针|春生|生春/.test(name)?2:/阵|九宫|量春|推演|机关|图|分流/.test(name)?3:
        heart||/音|调|曲|声|引|心/.test(name)?0:1;
      library.set(name,{name,heart,art});
    }
    return library.get(name);
  }
  //…
  function make(p,known=false){
    let seed=p.id||0;
    for(const ch of p.name||'')seed=(Math.imul(seed,31)+ch.charCodeAt(0))>>>0;
    const cast=Object.values(C.people).find(h=>h.name===p.name);
    const apt=cast?.apt.slice()||[0,1,2,3].map(n=>4+((seed>>>(n*7))%7));
    return {apt,xp:Object.fromEntries(p.arts.map(a=>[a,known?24:0])),level:0};
  }
  function begin(w,chapter){
    const cast=C.castFor(chapter.origin?.id);
    const start=chapter.practice||C.create(chapter);
    for(const [id,student] of Object.entries(start.roster)){
      const target=id==='shen'?w:w.people.find(p=>p.name===cast[id].name);
      if(!target)continue;
      if(id==='qi'&&chapter.sect){target.lessons=make(target);continue}
      const l=target.lessons=make(target,true);
      l.apt=cast[id].apt.slice();
      l.level=student.cultivation;
      for(const [k,xp] of Object.entries(student.xp)){
        const name=C.books[k].name;
        if(id!=='shen'&&!xp&&!target.arts.includes(name))continue;
        if(!target.arts.includes(name))target.arts.push(name);
        l.xp[name]=xp;
      }
    }
  }
  function summary(p){
    const l=p.lessons||make(p,true);
    const tech=[0,0,0,0];
    let heart=0, entered=0;
    for(const name of p.arts){
      const b=book(name),xp=l.xp[name]||0;
      if(b.heart)heart=Math.max(heart,C.tier(xp));
      if(xp>=24)entered++;
      tech[b.art]+=Math.floor(xp/(b.heart?6:4));
    }
    const active=p.arts.includes(l.focus)&&l.xp[l.focus]!==100?l.focus:
      p.arts.find(name=>l.xp[name]!==100);
    return {l,tech,heart,entered,active};
  }
  function canTeach(p,student){
    const l=p.lessons||make(p,true);
    return p.arts.find(a=>l.xp[a]>=24&&!student.arts.includes(a));
  }
  function practice(p,paired=false){
    const {l,tech,heart,active}=summary(p);
    if(!active)return null;
    const b=book(active);
    const g=C.lesson(b,l.xp[active]||0,l.apt[b.art],heart,tech[b.art],l.level,paired?5:3);
    l.xp[active]=g.after;l.level+=g.cultivation;
    p.lessons=l;
    return {name:active,...g};
  }
  function choose(p,i){
    const name=p.arts[i];
    if(!name)return false;
    const l=p.lessons||make(p,true);
    if(l.xp[name]===100)return false;
    l.focus=name;p.lessons=l;return true;
  }
  function describe(g){
    return g?'《'+g.name+'》+'+g.gain+'，内力 +'+g.cultivation+'，'+C.arts[book(g.name).art]+' +'+g.tech+
      (C.tier(g.after)>C.tier(g.xp)?'，已至'+C.grades[C.tier(g.after)]:''):'';
  }
  function preview(p,paired=false){
    const {l}=summary(p);
    return practice({arts:p.arts,lessons:{...l,xp:{...l.xp}}},paired);
  }
  function panel(p,button,nearby=[]){
    const {l,tech,active}=summary(p);
    const stats=C.arts.map((a,i)=>`<span>${a} <b>${tech[i]}</b></span>`).join('');
    const rank=C.tier(l.level,C.steps);
    const stage=`<b>${C.stages[rank]}</b>　内力 ${l.level}${rank<3?' / '+C.steps[rank+1]:''}`;
    const list=p.arts.map((name,i)=>{
      const b=book(name),x=l.xp[name]||0;
      const line=`<span><strong>${name}</strong><small>${x?C.grades[C.tier(x)]:'未练'} · ${x}%</small></span>
        <span class="jp-bar"><i style="width:${x}%"></i></span>
        <small>${b.heart?'心法':'功法'} · ${C.arts[b.art]}资质 ${l.apt[b.art]}</small>`;
      return !button||x===100?'<div class="jp-item">'+line+'</div>':
        button('course:'+i,line,'jp-item'+(active===name?' rw-primary':''));
    }).join('');
    const summaryLine=`<div class="jp-stats"><span>${stage}</span>${stats}</div>`;
    if(!button)return summaryLine+'<div class="jp-grid">'+list+'</div>';
    const next=preview(p),pair=preview(p,true);
    const people=nearby.map(friend=>{
      const g=preview(friend,true);
      return button('meet:'+friend.id,`<strong>${friend.name}</strong>
        <small>${g?g.name+' +'+g.gain:'陪练'}</small><span>同修 ›</span>`,'jp-friend');
    }).join('');
    const goal=next?C.marks[C.tier(next.xp)+1]:0;
    return `<section class="jp">
      <div class="jp-top"><h3>春息谱</h3><span>${stage}</span></div>
      <div class="jp-grid">${list}</div>
      ${next?`<div class="jp-action"><div><b>${active}　${next.xp} → ${next.after}</b>
        <small>修为 +${next.cultivation}　${C.arts[book(active).art]} +${next.tech}　${next.after>=goal?'本轮'+C.grades[C.tier(goal)]:'距'+C.grades[C.tier(goal)]+'还差 '+(goal-next.xp)}</small></div>
        ${button('solo','独修 · 一刻','rw-primary')}</div>`:'<p>…</p>'}
      <details class="jp-pair"><summary>同修 · 四刻　附近 ${nearby.length} 人</summary>
        ${pair&&people?'<p>你的'+pair.name+' +'+pair.gain+'　修为 +'+pair.cultivation+'　'+C.arts[book(pair.name).art]+' +'+pair.tech+'</p>':''}
        <div class="jp-grid">${people||button('people:here','…›','rw-link')}</div>
        ${people?'':'<small>…</small>'}
      </details>
      <details><summary>…</summary><div class="jp-stats">${stats}</div>
      <p>练到 24 入门，60 纯熟，100…</p></details>
      </section>`;
  }
  const api={book,make,begin,summary,canTeach,practice,preview,choose,describe,panel};
  if(typeof module==='object')module.exports=api;
  else root.JourneyPractice=api;
})(globalThis);
