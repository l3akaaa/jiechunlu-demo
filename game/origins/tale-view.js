// Shares the book's buttons, scrolling and keyboard focus with 门派志.
function personalBook(game,readOnly){
  const {inspect,decide,rank,sign,kinds}=OriginEvents;
  const byId=Jianghu.byId;
  let active,confirming;
  const changes=o=>Object.entries(o.change).map(([id,n])=>byId[id].name+' '+sign(n)).join('　');
  const relation=(v,id)=>rank(v.points[id])+' '+sign(v.points[id]);
  const link=(id,label)=>'<button data-go="'+id+'">'+(label||byId[id].name)+'</button>';
  function tie(id){
    const v=inspect(game);
    return `<section class="jh-bio"><h4>${v.name}与${byId[id].name}<span>${relation(v,id)}</span></h4>
      <p>${v.route.ties[id][1]}</p><small>${v.history[id].join('　')}</small>
      <div class="jh-done"><button data-mode="tales">身世奇遇 · ${v.hint} ›</button></div></section>`;
  }
  function list(){
    const v=inspect(game);
    return `<h4>${v.name}的门派交情</h4><p>…</p>
      <div class="jh-edges">${Object.keys(v.points).map(id=>`<div class="jh-line"><b class="${v.points[id]<0?'bad':''}">${relation(v,id)}</b>
       ${link(id)}<p>${v.route.ties[id][1]}</p><small>${v.history[id].join('　')}</small></div>`).join('')}</div>`;
  }
  function aid(v){
    const [id,key]=v.route.public;
    const end=byId[id].endings.find(e=>e.key===key);
    const ally=v.route.ally;
    return `<div class="jh-line"><b>第三条路</b>${v.extra?'已有援手':'尚缺援手'}
      <p>${link(ally)}交情达 3（现为 ${sign(v.points[ally])}）…（${v.proof?'已办':'未办'}）。</p>
      <p>也可在${link(id)}门派志中选「${end.action}」${v.backing?'，此事已成。':'。'}</p></div>`;
  }
  function episode(v,k){
    const e=v.episodes[k],chosen=v.done[k];
    if(!chosen&&v.locks[k])return '<h3>尚待机缘</h3><p>'+v.locks[k]+'。</p>';
    const lines=e.lines.map(t=>'<p>'+t+'</p>').join('');
    const evidence=k==='end'?[v.done.start,v.done.second,v.done.past,v.done.side].filter(Boolean).map(o=>o.token).join('、'):'';
    let tail='';
    if(chosen){
      const next=v.ready[0];
      tail=`<section class="jh-result"><small>你选了「${chosen.label}」</small><h3>${chosen.title}</h3>
        <p>${chosen.text}</p><small>${changes(chosen)}<br>${chosen.person}…${chosen.token?'　所得 · '+chosen.token:''}</small>
        ${next?`<button data-episode="${next}">下一桩　${v.episodes[next].title} ›</button>`:`<p>${v.hint}</p>`}</section>`;
    }else if(readOnly){
      tail='<blockquote>…</blockquote>';
    }else if(confirming!=null){
      const o=e.options[confirming];
      tail=`<section class="jh-result"><h3>${o.label}</h3><p>${changes(o)}</p>
        <p>…</p><div><button data-rethink>再想想</button><button data-commit="${confirming}">就这么办 ›</button></div></section>`;
    }else{
      tail=`<section class="jh-options"><h4>你怎么做</h4>${e.options.map((o,i)=>
        i===2&&!v.extra?'':`<button data-intent="${i}"><span>${'一二缘'[i]}</span>${o.label}<b>›</b></button>`).join('')}</section>
        ${k==='end'?aid(v):''}`;
    }
    const retro=v.done.end&&!chosen?'追记当晚 · ':'';
    return `<small>${retro}${e.place}　·　${link(e.sect)}</small><h3>${e.title}</h3>${lines}
      ${evidence?'<p><b>收集的凭据</b>　'+evidence+'</p>':''}${tail}`;
  }
  function html(){
    const v=inspect(game);
    if(!active)active=v.ready[0]||(v.done.end?'end':'start');
    const count=Object.keys(v.done).length;
    const entries=Object.entries(v.episodes).map(([k,e])=>{
      const hide=!v.done.start&&k==='side';
      const tip=v.done[k]?'已记 · '+v.done[k].title:v.locks[k]||'可赴';
      return `<button data-episode="${k}" aria-pressed="${active===k}"><span>${kinds[k]}</span>
        <div>${hide?'途中奇遇':e.title}<br><small>${tip}</small></div><b>${active===k?'●':'›'}</b></button>`;
    }).join('');
    return `<section class="jh-ledger oe">
      <small>${v.name}　／　身世奇遇　${count} / 5</small><h2>${v.route.title}</h2>
      <div class="jh-cols"><article>${episode(v,active)}</article>
        <div class="jh-side"><div class="jh-options"><h4>行踪与线索</h4>${entries}</div>
        <h4>各派交情</h4><div class="jh-done">${Object.keys(v.points).map(id=>link(id,byId[id].name+' '+sign(v.points[id]))).join('')}</div>
        <small>…</small></div></div>
      </section>`;
  }
  function handle(d,save,render){
    let anchor;
    if(d.episode){active=d.episode;confirming=null}
    else if(d.intent!=null){confirming=Number(d.intent);anchor='.oe .jh-result'}
    else if('rethink' in d){confirming=null;anchor='.oe article .jh-options'}
    else if(d.commit!=null){
      if(readOnly||confirming!==Number(d.commit))return true;
      if(decide(game,active,confirming,RiverTime))save();
      confirming=null;anchor='.oe .jh-result';
    }else{
      if(d.go||d.mode)confirming=null;
      return false;
    }
    render(anchor);
    return true;
  }
  return {html,handle,tie,list};
}
