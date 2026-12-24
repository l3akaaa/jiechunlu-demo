'use strict';
// 设置：声音、画面、语言、存档分页放。音量和明暗存在 jiechunlu-settings，语言由 lang/lang.js 自己存。
// 别处要音量就问 Settings.volume('music'|'sfx')，已经乘过主音量，0 就是不出声。
// 存档进出文件。读进来的先从头查一遍，换之前把眼下这份另存一格，换错了能换回来。
const SaveFile=(()=>{
  const LEGACY='jiechunlu-legacy',slot=()=>key+'.before';
  const parse=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
  const now=()=>({game:'jiechunlu',v:1,at:Date.now(),save:saved,legacy:parse(LEGACY)});   // legacy 是几世攒下的分数
  const kept=()=>{const x=parse(slot());return x?.save?x:null};
  function send(box){
    if(typeof screen==='string'&&screen!=='title')persist();
    if(!saved)return false;
    const a=document.createElement('a'),d=new Date,url=URL.createObjectURL(new Blob([JSON.stringify(now())],{type:'application/json'}));
    a.href=url;a.download='借春录存档-'+[d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('-')+'.json';
    box.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
    return true;
  }
  const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x),num=Number.isFinite;
  // 逐项看过，再拿副本往后推一天。缺胳膊少腿的，这一步会露馅
  function sound(g){
    if(!obj(g)||!Object.hasOwn(names,g.loc)||typeof g.node!=='string'||!Number.isInteger(g.line)||g.line<0)return false;
    if(g.origin!=null&&!['boat','demon','paper'].includes(g.origin.id))return false;
    if(g.inYears&&!g.years)return false;
    if(!['map','bells','end','fightQ','fightG'].includes(g.node)&&!Array.isArray(lifepath.page(g)?.[g.line]))return false;
    const w=g.years||g.world;
    if(w==null)return true;   // 刚开头的老存档还没有年表
    if(!obj(w)||!num(w.time)||!num(w.seed)||!Object.hasOwn(RiverTime.sites,w.place)||!obj(w.groups)||!['people','events','tasks','arts'].every(k=>Array.isArray(w[k])))return false;
    if(!w.people.length||!w.people.every((p,i)=>obj(p)&&p.id===i&&typeof p.name==='string'))return false;
    if(!w.calendar)RiverTime.calendar(w);
    RiverTime.bonds.setup(w);
    const c=Saga.setup(w),q=c.scene;
    if(!Array.isArray(c.queue)||!obj(c.flags)||!obj(c.seen))return false;
    if(q&&(!Saga.lines(w,q.id,q.at)||!Number.isInteger(q.line)||q.line<0))return false;
    RiverTime.advance(w,97);
    return num(w.time);
  }
  const bank=x=>x==null||obj(x)&&num(x.runs)&&num(x.points)&&(x.last==null||obj(x.last)&&Array.isArray(x.last.arts)&&x.last.arts.every(a=>typeof a?.name==='string'&&num(a.xp)));
  async function look(file){
    const no=why=>({why:why+'现在的进度没动。'});
    if(file.size>2e7)return no('这个文件太大，不是这个游戏的存档。');
    let x,text;
    try{text=await file.text();x=JSON.parse(text)}catch{return no('这个文件读不出来，不是存档，或者已经坏了。')}
    if(!obj(x)||x.game!=='jiechunlu')return no('这不是《借春录》的存档。');
    if(!(x.v<=1))return no('这份存档是新版本导出的，先换成新版游戏再读。');
    try{
      // 存档里从来没有尖括号。有就是被人动过手脚，会混进网页里
      if(/[<>]/.test(JSON.stringify(x))||!num(x.at)||!bank(x.legacy)||!sound(JSON.parse(text).save))throw 0;
    }catch{return no('这份存档坏了，读不了。')}
    return {pack:x};
  }
  // 要么全换好，要么一样都不动。exact：连没有的也照样还原
  function swap(pack,exact){
    if(typeof screen==='string'&&screen!=='title')persist();
    const keys=[slot(),key,LEGACY],old=keys.map(k=>localStorage.getItem(k)),before=now();
    try{
      if(before.save)localStorage.setItem(keys[0],JSON.stringify(before));
      localStorage.setItem(key,JSON.stringify(pack.save));
      if(pack.legacy)localStorage.setItem(LEGACY,JSON.stringify(pack.legacy));else if(exact)localStorage.removeItem(LEGACY);
    }catch{
      for(const k of keys)localStorage.removeItem(k);
      keys.forEach((k,i)=>{if(old[i]!=null)localStorage.setItem(k,old[i])});
      return false;
    }
    saved=JSON.parse(JSON.stringify(pack.save));s=JSON.parse(JSON.stringify(pack.save));   // 重开页面之前，别让后台再把旧的写回去
    try{sessionStorage.setItem(slot(),'1')}catch{}
    return true;
  }
  addEventListener('load',()=>{try{if(sessionStorage.getItem(slot())){sessionStorage.removeItem(slot());toast('存档换好了')}}catch{}});
  return {send,look,kept,sound,take:p=>swap(p,false),back:()=>{const x=kept();return !!x&&swap(x,true)}};
})();
const Settings=(()=>{
  const KEY='jiechunlu-settings',base={all:100,music:70,sfx:80,bright:100},data={...base};
  const span={all:[0,100],music:[0,100],sfx:[0,100],bright:[50,150]};
  const fit=(k,v)=>Math.min(span[k][1],Math.max(span[k][0],Math.round(+v)));
  try{const old=JSON.parse(localStorage.getItem(KEY))||{};for(const k in base)if(Number.isFinite(old[k]))data[k]=fit(k,old[k])}catch{}
  let tab='sound',box=null,gone=false;
  const volume=k=>gone?0:(data.all*data[k]/1e4)**1.6;   // 耳朵听响度不是直线，压一压才匀
  function light(){const r=document.documentElement;r.style.setProperty('--bright',data.bright/100);r.classList.toggle('lit',data.bright!==100)}
  function set(k,v){
    if(!(k in base)||!Number.isFinite(+v))return;
    data[k]=fit(k,v);
    if(k==='bright')light();else globalThis.Bgm?.sync();
    try{localStorage.setItem(KEY,JSON.stringify(data))}catch{}
  }
  light();

  const tabs={sound:'声音',screen:'画面',language:'语言',save:'存档'};
  const slide=(k,name,note)=>'<label class="st-row"><span>'+name+'<small>'+note+'</small></span><input type="range" name="'+k+'" aria-label="'+name+'" min="'+span[k][0]+'" max="'+span[k][1]+'" step="1" value="'+data[k]+'"><output>'+data[k]+'</output></label>';
  const pick=(cmd,on,name,note='')=>'<button type="button" data-st="'+cmd+'" aria-pressed="'+!!on+'">'+name+(note?'<small>'+note+'</small>':'')+'</button>';
  const pages={
    sound:()=>slide('all','主音量','所有声音一起变')+slide('music','音乐','竹笛、琵琶这些配乐')+slide('sfx','音效','刀剑、拳脚、点击声'),
    screen:()=>slide('bright','明暗','看不清就调亮一点')+
      '<div class="st-row"><span>窗口</span><div class="st-picks">'+pick('window',!document.fullscreenElement,'窗口')+pick('full',!!document.fullscreenElement,'全屏')+'</div></div>'+
      '<div class="st-row"><span>动作<small>怕晃眼就关掉</small></span><div class="st-picks">'+pick('move',!Motion.matches,'照常')+pick('calm',Motion.matches,'少动')+'</div></div>',
    language:()=>'<div class="st-langs">'+pick('zh:plain',Lang.now!=='en'&&Lang.style!=='old','中文 · 白话','现在的说法，一看就懂')+pick('zh:old',Lang.now!=='en'&&Lang.style==='old','中文 · 古风','时辰、岁时、江湖旧话')+pick('en',Lang.now==='en','English','')+'</div>',
    save:()=>{
      const row=(name,note,...more)=>'<div class="st-row"><span>'+name+'<small>'+note+'</small></span><div class="st-picks">'+more.map(([cmd,label])=>'<button type="button" data-st="'+cmd+'">'+label+'</button>').join('')+'</div></div>';
      const old=SaveFile.kept();
      return (asked?'':row('存档簿','自己存几份，随时读回来',['book','打开']))+(asked?row('换成这份存档？',when(asked.at)+'导出的',['take','换上'],['drop','算了']):
        row('导出存档','换电脑也能接着玩',['export','导出'])+row('读入存档','选一个以前导出的文件',['open','选文件']))+
        (old&&!asked?row('原来的存档',when(old.at)+'换下来的',['back','换回来']):'')+
        '<input type="file" accept=".json,application/json" hidden><div class="st-low"><p class="st-say" role="status">'+note+'</p><button type="button" data-st="log">复制问题记录</button></div>';
    }
  };
  let asked=null,note='';   // asked 是查过没问题、等着点头的那份存档
  const when=t=>Demo.day(t)+' ';
  const tell=(text,focus)=>{note=text;if(box)draw(focus);else toast(text)};
  const playing=()=>typeof screen==='string'&&screen!=='title';
  function draw(focus){
    if(!box)return;
    box.innerHTML='<article><header><h1>设置</h1><nav role="tablist">'+Object.entries(tabs).map(([k,n])=>'<button type="button" role="tab" data-st="tab:'+k+'" aria-selected="'+(k===tab)+'">'+n+'</button>').join('')+'</nav></header>'+
      '<section>'+pages[tab]()+'</section><footer>'+(['language','save'].includes(tab)?'':pick('reset',false,'恢复默认').replace(' aria-pressed="false"',''))+
      (playing()?'<button type="button" data-st="home">存档并回标题</button>':'')+'<button type="button" data-st="close" class="st-done">好了</button></footer></article>';
    (focus&&box.querySelector('[data-st="'+focus+'"]')||box.querySelector('[aria-selected=true]')).focus({preventScroll:true});
  }
  function open(){
    if(box?.open)return;
    asked=null;note='';
    box=document.createElement('dialog');box.id='settings';box.setAttribute('aria-label','设置');
    const own=box;
    own.onclose=()=>{if(own.open)return;own.remove();if(box===own)box=null};
    own.addEventListener('keydown',e=>{e.stopPropagation();
      if(e.target.getAttribute?.('role')==='tab'&&['ArrowLeft','ArrowRight'].includes(e.key)){const all=Object.keys(tabs);tab=all[(all.indexOf(tab)+(e.key==='ArrowLeft'?-1:1)+all.length)%all.length];asked=null;note='';draw()}});
    own.addEventListener('input',e=>{const t=e.target;if(t.type!=='range')return;set(t.name,t.value);t.nextElementSibling.textContent=data[t.name]});
    own.addEventListener('change',async e=>{
      if(e.target.type==='file'){const f=e.target.files[0];if(!f)return;const r=await SaveFile.look(f);if(!box)return;tab='save';asked=r.pack||null;return tell(r.why||'现在的进度会先留一份，随时能换回来。',asked?'take':'open')}
      if(['all','sfx'].includes(e.target.name))globalThis.CombatFx?.sound?.hit?.(false,'拳')});   // 松手响一下，听听够不够
    own.addEventListener('click',e=>{e.stopPropagation();
      if(e.target===own)return own.close();
      const cmd=e.target.closest('[data-st]')?.dataset.st;if(cmd)void run(cmd)});
    document.body.append(own);own.showModal();draw();
  }
  async function run(cmd){
    if(cmd==='close')return box.close();
    if(cmd.startsWith('tab:')){tab=cmd.slice(4);asked=null;note='';return draw()}
    if(cmd==='reset'){for(const k of tab==='sound'?['all','music','sfx']:['bright'])set(k,base[k]);if(tab==='screen')Motion.set(false);return draw(cmd)}
    if(cmd==='calm'||cmd==='move'){Motion.set(cmd==='calm');return draw(cmd)}
    if(cmd==='full'||cmd==='window'){
      try{if(cmd==='full'&&!document.fullscreenElement){await document.documentElement.requestFullscreen();await navigator.keyboard?.lock?.(['Escape']).catch(()=>{})}   // 全屏里 Esc 也归游戏用，长按才退全屏
        else if(cmd==='window'&&document.fullscreenElement)await document.exitFullscreen()}
      catch{toast('这个浏览器不让切全屏')}
      return draw(cmd);
    }
    if(cmd==='zh:plain'||cmd==='zh:old'){await Lang.setStyle(cmd.slice(3));if(Lang.now==='en')await Lang.set('zh');return draw(cmd)}
    if(cmd==='en'){await Lang.set('en');return draw(cmd)}
    if(cmd==='book'){box.close();return Saves.open()}
    if(cmd==='export')return tell(SaveFile.send(box)?'存成文件了，在浏览器的下载里找。':'还没有存档，先玩一会儿再来。',cmd);
    if(cmd==='open'){box.querySelector('[type=file]').click();return}
    if(cmd==='drop'){asked=null;return tell('没动，还是原来的进度。','open')}
    if(cmd==='take'||cmd==='back'){
      const ok=cmd==='take'?SaveFile.take(asked):SaveFile.back();asked=null;
      if(!ok)return tell('浏览器存不下了，没换成，原来的进度没动。','open');
      gone=true;return location.reload();
    }
    if(cmd==='log'){
      const ok=await Demo.copy(Demo.report(),()=>box.querySelector('section'));
      box.querySelector('.st-say').textContent=ok?'复制好了，发给作者就行。':Demo.HAND;
      return;
    }
    if(cmd==='home'){
      persist();
      if(!saveOK){box.close();return toast('浏览器不让存档，回标题会丢进度')}
      if(modal)return location.reload();   // 戏演到一半、架打到一半，重开一页最干净；下回从这一幕接着来
      box.close();title();
    }
  }
  // 全屏会盖到弹窗上头，切完把弹窗重新提到最前
  document.addEventListener('fullscreenchange',()=>{if(!box?.open)return;box.close();box.showModal();draw(document.fullscreenElement?'full':'window')});

  // 隐退江湖：装成程序时直接关窗；网页关不掉自己，就留一句话
  function quit(){
    if(playing())persist();
    gone=true;globalThis.Bgm?.sync();
    const bye=document.createElement('dialog');bye.id='farewell';bye.setAttribute('aria-label','隐退江湖');
    bye.innerHTML='<p>江湖路远，后会有期。</p><small>'+(saved&&saveOK?'进度存好了，关掉这个页面就行。':'关掉这个页面就行。')+'</small><button type="button">再回江湖</button>';
    bye.addEventListener('keydown',e=>e.stopPropagation());
    bye.onclose=()=>{bye.remove();gone=false;globalThis.Bgm?.sync()};
    bye.onclick=e=>{e.stopPropagation();if(e.target.closest('button'))bye.close()};
    document.body.append(bye);bye.showModal();
    setTimeout(()=>{if(bye.isConnected)window.close()},1600);
  }
  return {open,quit,set,volume,get values(){return {...data}},get isOpen(){return !!box?.open}};
})();
globalThis.Settings=Settings;   // 配乐是这样找它的
