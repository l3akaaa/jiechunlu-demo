'use strict';
// 新的一局：难度 → 继承（二周目起）→ 序章。主角只有沈渡一个。
const NewGame=(()=>{
  function open(finish){
    let step='mode',mode='normal';const id='boat',take=new Set;
    const dialog=document.createElement('dialog');
    dialog.id='choose-life';dialog.className='newgame';dialog.setAttribute('aria-label','新的一局');
    dialog.onclose=()=>dialog.remove();
    dialog.addEventListener('keydown',ev=>{ev.stopPropagation();
      const n=+ev.key;if(n)dialog.querySelectorAll('[data-pick]')[n-1]?.click();
      if(['ArrowLeft','ArrowRight'].includes(ev.key)){const all=[...dialog.querySelectorAll('[data-pick]')],i=all.findIndex(x=>x.classList.contains('on'));all[(i+(ev.key==='ArrowLeft'?-1:1)+all.length)%all.length]?.click()}
    });
    const b=(cmd,label,cls='',more='')=>'<button type="button" data-b="'+cmd+'" class="'+cls+'" '+more+'>'+label+'</button>';
    function draw(){
      const bank=Legacy.read();let body='',go='';
      if(step==='mode'){
        body='<h1>难度</h1><div class="ng-modes">'+Object.entries(Legacy.modes).map(([k,m])=>{const ok=Legacy.unlocked(k);
          return b(k,'<b>'+m.name+'</b><span>'+m.text+'</span>'+(ok?'':'<i>二周目</i>'),k===mode?'on':'',ok?'data-pick':'disabled')}).join('')+'</div>'+'<p class="ng-note">随时能改。</p>';
        go=b('back','返回标题','ng-back')+b('go',bank.last?'选继承':'开始','ng-go');
      }else{
        const goods=Legacy.goods(bank),used=goods.filter(g=>take.has(g.id)).reduce((n,g)=>n+g.cost,0),left=bank.points-used;
        body='<h1>带走什么</h1><p class="ng-bank">第'+(bank.runs+1)+'世　还能分 <b>'+left+'</b> / '+bank.points+' 分　<small>分数不会花掉，下一世还能重分</small></p><div class="ng-goods">'+
          goods.map(g=>b('take:'+g.id,'<em>'+g.kind+'</em><b>'+g.name+'</b><span>'+g.text+'</span><i>'+g.cost+'</i>',take.has(g.id)?'on':'',take.has(g.id)||g.cost<=left?'':'disabled')).join('')+'</div>';
        go=b('back','改难度','ng-back')+b('go','再入江湖','ng-go');
      }
      dialog.innerHTML='<section>'+body+'<footer>'+go+'</footer></section>';
      dialog.querySelector('.on,.ng-go')?.focus({preventScroll:true});
    }
    dialog.onclick=ev=>{
      ev.stopPropagation();
      const cmd=ev.target.closest('[data-b]:not(:disabled)')?.dataset.b;
      if(!cmd)return;
      if(Legacy.modes[cmd])mode=cmd;
      else if(cmd.startsWith('take:')){const k=cmd.slice(5);take.has(k)?take.delete(k):take.add(k)}
      else if(cmd==='back'){if(step==='mode')return dialog.close();step='mode'}
      else if(cmd==='go'){
        if(step==='mode'&&Legacy.read().last)step='bag';
        else{dialog.close();return finish({id,mode,take:[...take]})}
      }
      draw();
    };
    document.body.append(dialog);draw();dialog.showModal();
  }
  function begin({id,mode,take}){
    start({id,wander:true});
    const w=WorldBook.current();
    Legacy.begin(w,{id,mode,take});
    persist();
    SagaBook.play('opening');
  }
  // 终局之后的结算页
  function results(w,after){
    const name=lifepath.info(s)?.hero.name||'沈渡',x=Legacy.record(w,name);
    if(!x)return after();
    persist();
    const dialog=document.createElement('dialog');dialog.className='newgame ng-end';dialog.setAttribute('aria-label','这一世');
    dialog.onclose=()=>dialog.remove();
    dialog.addEventListener('cancel',ev=>ev.preventDefault());
    dialog.addEventListener('keydown',ev=>ev.stopPropagation());
    dialog.innerHTML='<section><h1>'+x.grade+'</h1><p class="ng-bank">'+name+' · '+x.mode+'</p><table class="lg-score">'+x.rows.map(([k,n])=>'<tr><td>'+k+'</td><td>'+n+'</td></tr>').join('')+
      '<tr><td>难度</td><td>× '+x.rate+'</td></tr><tr class="lg-sum"><td>总分</td><td>'+x.total+'</td></tr></table>'+(x.runs===1?'<p class="ng-note">极难已开启。</p>':'')+
      '<footer><button type="button" data-b="stay" class="ng-back">留在这一世</button><button type="button" data-b="again" class="ng-go">带着本事再来一世</button></footer></section>';
    dialog.onclick=ev=>{ev.stopPropagation();const c=ev.target.closest('[data-b]')?.dataset.b;if(!c)return;dialog.close();c==='again'?open(begin):after()};
    document.body.append(dialog);dialog.showModal();
  }
  return {open,begin,results};
})();
