'use strict';
// 试玩版：第一章演完就停在结尾页。另管出错记录、卡住时的提示和「复制」。这个文件要最先载入，后面谁出错才记得到。
globalThis.Demo=(()=>{
  // 开关只有这一处，三选一：
  //   'dev'   自己开发用。默认是试玩版，网址后面加 ?full 能玩到后面的内容
  //   'demo'  发给朋友的包用这个。永远停在第一章，?full 和 ?preview 都不管用
  //   'all'   以后出全本用。没有结尾页，一路演到底
  const MODE='demo';
  const VERSION='0.1 · 2026-12-24';   // 每次发出去前改一下。标题页右下角和问题记录里都用它
  const on=MODE==='demo'||MODE==='dev'&&!new URLSearchParams(location.search).has('full');
  const LOG='jiechunlu-log',MAX=20;
  const get=fn=>{try{return fn()}catch{}};

  // —— 卡住了没有 ——
  // 出过错以后才留心：玩家连着动手三次，不是又出错就是画面一点没变，才算卡住。能接着玩的小错不打扰。
  let hurt=0,fails=0,changes=0,bad=0,since=0,told=false,broke=false,ready=false;
  new MutationObserver(list=>{if(list.some(m=>!m.target.closest?.('#toast')))changes++}).observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true});
  const story=()=>get(()=>{const c=WorldBook.current().saga.core.scene;return c&&c.at+c.line})+'|'+get(()=>screen)+'|'+get(()=>modal);
  // 走路和打架画在画布上，得问它们自己
  const picture=()=>changes+'|'+story()+'|'+get(()=>{const m=SagaWalk.view().me;return m.x+','+m.y})+'|'+get(()=>{const v=SagaCombatView.view();return v.A.events.length+v.A.now+v.cam.x});
  const acting=()=>get(()=>SagaStage.busy())||get(()=>SagaCombatView.view().busy)||!!document.querySelector('.sg-veil.on');
  function tried(e){
    if(!hurt||!e.isTrusted||e.repeat||document.querySelector('dialog[open]'))return;
    if(e.type==='keydown'&&(e.altKey||e.ctrlKey||e.metaKey||['Shift','Control','Alt','Meta','Tab'].includes(e.key)))return;
    const t=performance.now(),f=fails,was=picture(),at=story();
    setTimeout(()=>{
      const failed=fails>f&&story()===at,dead=picture()===was;
      if(!hurt)return;
      if(!failed&&!dead){bad=0;hurt--;return}   // 有反应，能玩
      if(!bad++)since=t;
      if(bad>=3&&t-since>=(acting()?12000:1200))stuck();   // 正演着戏，多等一会儿
    },700);
  }
  for(const k of ['pointerdown','keydown'])addEventListener(k,tried,true);
  function stuck(){
    if(told||document.getElementById('demo-sheet'))return;
    told=true;bad=0;
    const d=sheet('游戏卡住了','<div class="demo-stuck" tabindex="-1">对不起，这里出了毛病。'+(get(()=>!!saved&&saveOK)?'进度存着，回标题就能接着玩。':'回标题重新开一下试试。')+'<br>麻烦点「复制问题记录」，发给作者，好修掉它。</div>','再试试');
    d.querySelector('footer').insertAdjacentHTML('beforeend','<button type="button" data-d="log">复制问题记录</button><button type="button" data-d="home" class="st-done">回标题</button>');
    d.querySelector('.demo-stuck').focus();   // 焦点别落在按钮上，正乱按着空格会一下关掉
    d.querySelector('[data-d=home]').onclick=()=>location.reload();   // 重开一页最干净，哪怕标题也坏了
    d.querySelector('[data-d=log]').onclick=async()=>{const ok=await copy(report(),()=>d.querySelector('article'));d.querySelector('.demo-say').textContent=ok?'复制好了，发给作者就行。':HAND};
    d.addEventListener('close',()=>{told=false;hurt=0});
  }
  // 一打开就坏了：有脚本没载入，或者没跑完。标题看着好好的，点下去也玩不成
  addEventListener('load',()=>{ready=true;if(broke)stuck()});

  // —— 出错记录：只存在这台电脑上，不外发 ——
  // 网址和本机路径只留文件名，路径里常带着用户名
  const clean=t=>String(t??'')
    .replace(/(?:file|https?|blob|chrome-extension|moz-extension|safari-web-extension):\/\/[^\s'"()]*/gi,u=>{
      const spot=u.match(/(?::\d+){1,2}$/)?.[0]||'';
      return (u.slice(0,u.length-spot.length).split(/[?#]/)[0].split('/').pop()||'index.html')+spot})
    .replace(/[A-Za-z]:(?:\\(?:[^\\/\n:*?"<>|]+\\)*|\/(?:[^\\/\n:*?"<>|]+\/)*)/g,'')
    .replace(/\/(?:Users|home|Volumes|private|var|tmp)\/(?:[^/\n:'"]+\/)*/g,'');
  const read=()=>{const x=get(()=>JSON.parse(localStorage.getItem(LOG)));return Array.isArray(x)?x.filter(r=>r&&typeof r.msg==='string').slice(-MAX):[]};
  const where=()=>get(()=>{const c=WorldBook.current().saga.core.scene;return screen!=='title'&&c&&c.id+':'+c.at+':'+c.line})||get(()=>modal||screen)||'刚打开';
  function log(msg,stack=''){
    const text=clean(msg).slice(0,300),core=text.replace(/^Uncaught /,'');
    const row={t:Date.now(),msg:text,stack:clean(stack).split('\n').map(x=>x.trim()).filter(x=>x&&!x.includes(core)).slice(0,5).join('\n').slice(0,600),
      at:where(),size:innerWidth+'×'+innerHeight,ver:VERSION,ua:navigator.userAgent.slice(0,300),n:1};
    hurt=3;
    const all=read(),i=all.findIndex(r=>r.msg===row.msg&&r.at===row.at);   // 同一个错反复出，只加次数，别把别的挤掉
    if(i>=0)row.n=(+all.splice(i,1)[0].n||1)+1;
    all.push(row);
    try{localStorage.setItem(LOG,JSON.stringify(all.slice(-MAX)))}catch{}
  }
  addEventListener('error',e=>{
    const el=e.target,keep=hurt;
    if(el&&el!==window&&el.tagName){log('没载入 '+(el.src||el.href||el.tagName));if(el.tagName!=='SCRIPT')hurt=keep;else broke||=!ready;return}   // 少张图不耽误玩
    if(/ResizeObserver loop/.test(e.message)||/extension:/.test(e.filename))return;   // 浏览器自己的杂音，和插件的错
    fails++;broke||=!ready;
    log(e.message||e.error,(e.error?.stack||'')||(e.filename?e.filename+':'+e.lineno+':'+e.colno:''));
  },true);
  addEventListener('unhandledrejection',e=>{fails++;log(e.reason?.message||e.reason||'没说原因',e.reason?.stack)});
  const day=t=>{const d=new Date(t);return d.getMonth()+1+'月'+d.getDate()+'日 '+[d.getHours(),d.getMinutes()].map(n=>String(n).padStart(2,'0')).join(':')};
  function report(){
    const all=read(),ua=navigator.userAgent;
    return ['借春录 问题记录','版本 '+VERSION+'，画面 '+innerWidth+'×'+innerHeight,ua,'',
      ...all.length?all.reverse().map((r,i)=>i+1+'. '+day(r.t)+'　'+r.at+'　'+r.size+'　'+r.ver+(r.n>1?'　共 '+r.n+' 次':'')+'\n'+r.msg+(r.stack?'\n'+r.stack:'')+(r.ua!==ua?'\n'+r.ua:'')):['没记到出错。']].join('\n');
  }

  // —— 复制：不行就把字摆出来选好，让人自己按 ——
  // host() 给出放字的地方，用到才叫它
  async function copy(text,host){
    try{await navigator.clipboard.writeText(text);return true}catch{}
    const box=host(),t=document.createElement('textarea');
    box.querySelector('.demo-hand')?.remove();
    t.className='demo-hand';t.readOnly=true;t.value=text;t.setAttribute('aria-label','要复制的字');
    box.append(t);t.focus();t.select();t.setSelectionRange(0,text.length);t.scrollTop=0;t.scrollIntoView({block:'nearest'});
    if(!get(()=>document.execCommand('copy')))return false;
    t.remove();return true;
  }
  const HAND='没复制成。字已经选好了，按 Ctrl+C，苹果电脑按 Command+C。手机上长按，点「复制」。';

  // —— 结尾页 ——
  const past=c=>!!(c.seen?.['opening:master']||c.seen?.['prologue:start']);   // 早就演到后头去的旧存档，不拦
  const tail=()=>Saga.scripts.get('opening').nodes.end1.lines.length-1;
  // 存档是不是正停在第一章末尾
  const stopped=game=>on&&!!get(()=>{const c=game.years.saga.core,q=c.scene;return q.id==='opening'&&q.at==='end1'&&q.line>=tail()&&!past(c)});
  const b=(cmd,label,cls='')=>'<button type="button" class="'+cls+'" data-act="demo:'+cmd+'">'+label+'</button>';
  function end(){
    Speech.finish();SagaWalk.stop();SagaStage.reset();Figures.dress(null);
    // 停在末尾那一句。以后去掉开关，或用 ?full 打开，能从这里接着演
    const c=get(()=>s.years.saga.core);
    if(c&&!past(c)&&(!c.scene||c.scene.id==='opening')){c.scene={id:'opening',at:'end1',line:tail()};persist()}
    closeBook();title();
    $('tools').innerHTML='';
    view.innerHTML='<section class="demo-end"><h2>第一章　三短一长　完</h2><p>先演到这里。后面的故事还在做。</p><p>谢谢你来玩。</p>'+
      '<nav>'+b('tell','给作者提意见','brush')+b('again','再玩一次','sub')+b('home','回到标题','sub')+b('log','复制问题记录','demo-log')+'</nav></section><div class="demo-veil"></div>';
  }
  // 提意见：写好自己发给作者，游戏不往外送任何东西
  const said={quit:'',lost:'',more:''};
  function sheet(title,body,back='回去'){
    document.getElementById('demo-sheet')?.remove();
    const d=document.createElement('dialog');d.id='demo-sheet';d.setAttribute('aria-label',title);
    d.innerHTML='<article><h2>'+title+'</h2>'+body+'<p class="demo-say" role="status"></p><footer><button type="button" data-d="close">'+back+'</button></footer></article>';
    d.onclose=()=>d.remove();
    d.addEventListener('keydown',e=>e.stopPropagation());
    d.addEventListener('click',e=>{e.stopPropagation();if(e.target.closest('[data-d=close]'))d.close()});
    document.body.append(d);d.showModal();
    return d;
  }
  const words=()=>['借春录 第一章 玩过的意见','版本 '+VERSION,'',
    '哪里不想玩了：',said.quit.trim()||'（没写）','','哪里没看懂：',said.lost.trim()||'（没写）','','想不想知道后面的事：',said.more||'（没选）'].join('\n');
  function tell(){
    const area=(k,label)=>'<label>'+label+'<textarea name="'+k+'" rows="3" maxlength="1000"></textarea></label>';
    const d=sheet('给作者提意见','<div class="demo-ask">'+area('quit','哪里不想玩了？')+area('lost','哪里没看懂？')+'</div>'+
      '<fieldset><legend>想不想知道后面的事？</legend>'+['想','一般','不想'].map(x=>'<label><input type="radio" name="more" value="'+x+'">'+x+'</label>').join('')+'</fieldset>');
    const say=d.querySelector('.demo-say');
    say.textContent='写完点「复制」，再自己发给作者。游戏不会往外发东西。';
    d.querySelector('footer').insertAdjacentHTML('beforeend','<button type="button" data-d="copy" class="st-done">复制</button>');
    for(const t of d.querySelectorAll('textarea'))t.value=said[t.name];
    for(const r of d.querySelectorAll('[type=radio]'))r.checked=r.value===said.more;
    d.addEventListener('input',e=>{if(e.target.name in said)said[e.target.name]=e.target.value});
    d.querySelector('[data-d=copy]').onclick=async()=>{
      const ok=await copy(words(),()=>d.querySelector('article'));
      say.textContent=ok?'复制好了，发给作者就行。':HAND;
    };
  }
  async function act(cmd){
    if(cmd==='tell')return tell();
    if(cmd==='again')return NewGame.open(NewGame.begin);
    if(cmd==='home')return title();
    if(cmd==='log'){
      let d;const ok=await copy(report(),()=>(d=sheet('问题记录','')).querySelector('article'));
      if(ok){d?.close();toast('复制好了，发给作者就行')}else d.querySelector('.demo-say').textContent=HAND;
    }
  }
  return {on,sealed:MODE==='demo',VERSION,HAND,end,act,stopped,report,copy,log,clean,day,get ended(){return !!document.querySelector('.demo-end')}};
})();
