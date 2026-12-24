'use strict';
const chapterPractice=(()=>{
  function sync(state,flag){
    if(!state.practice) state.practice=SpringPractice.create(state);
    else SpringPractice.sync(state.practice,state);
    const reward={skill:'回澜劲',cure:'合息篇',mill:'分流式'}[flag];
    if(reward)toast('新功法《'+reward+'》 · 探索时按 R 去练');
  }
  function open(state){
    sync(state);
    let leaving=false;   //…
    const dialog=document.createElement('dialog');
    dialog.setAttribute('aria-label','春息谱');
    dialog.style.cssText='padding:0;border:0;margin:0;width:100vw;max-width:none;height:100dvh;max-height:none;background:#183d39';
    document.body.append(dialog);
    const host=document.createElement('div');
    dialog.append(host);
    const book=SpringBook.mount(host,state.practice,{
      site:state.loc,
      close:()=>dialog.close(),
      clock:()=>{
        const w=state.world;
        if(!w)return '';
        if(w.snow?.end)return '…';
        const due=w.tasks.find(t=>t.end===w.time+1);
        return RiverTime.date(w.time).hour+' · 耗一刻'+(due?'，本轮后「'+due.title+'」到期':'');
      },
      //…
      fight:globalThis.SagaCombatView&&state.world?async name=>{
        const w=state.world;
        Saga.setup(w);leaving=true;dialog.close();
        const p=name&&Saga.T.lookup(w,name);
        const r=await SagaBook.fight(w,{foe:p?p.id:'dummy',level:Saga.get('combat').levelOf(w),spar:true,drill:!p,trial:!!p,title:p?'切磋':'木人桩',site:state.loc});
        closeBook();dialog.showModal();leaving=false;
        return r!=='quit';
      }:null,
      save:()=>{persist();if(!saveOK)throw new Error('存档失败')},
      sound:()=>note(74,1,.05)
    });
    dialog.addEventListener('keydown',event=>event.stopPropagation());
    dialog.addEventListener('cancel',event=>{event.preventDefault();book.dismiss()});
    dialog.addEventListener('close',()=>{
      if(leaving||dialog.open)return;
      dialog.remove();
      if(screen==='map')render();
    });
    dialog.showModal();
  }
  function moves(e){
    return [
      ['渡','对手 −'+e.ferry+'　真气 +1'],
      ['守','抵消来势　真气 +1'],
      ['涌','对手 −'+e.surge+'　耗气 2'],
      ['回澜','反弹来势'+(e.reflect?' +'+e.reflect:'')+'　耗气 1'],
      ['青芽散','回复 '+e.heal+'　限一次']
    ];
  }
  return {sync,open,moves};
})();
