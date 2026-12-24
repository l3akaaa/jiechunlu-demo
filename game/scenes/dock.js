'use strict';
//…dialogue / advance 负责。
const whiteReedDock=(()=>{
  const W=640,H=360,step=4,cols=W/step;
  const motion=Motion;

  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
  const locations=[
    {name:'乌篷船',x:480,y:164,label:76,action:'进舱',main:true},
    {name:'茶娘',x:136,y:132,label:82,npc:'tea',face:'right'},
    {name:'老船户',x:286,y:120,label:70,npc:'old',face:'left'},
    {name:'茶舍',x:82,y:136,label:70,door:'tea'},
    {name:'桃树',x:184,y:116,label:42,hidden:true,
      text:'…'},
    {name:'西街',x:24,y:176,label:146,hidden:true,
      text:'…'}
  ];
  //…
  function chat(s,id){
    const state=s.dockTea;
    if(id==='tea'){
      if(state==='served')return '…';
      if(state==='carried')return '…';
      s.dockTea='carried';
      return (state==='asked'?'…':'…')+'…';
    }
    if(state==='carried'){
      s.dockTea='served';
      return '…';
    }
    if(state==='served')return '…';
    s.dockTea='asked';
    return '…';
  }
  //…
  function free(x,y,inside){
    if(inside)return x>=116&&x<=528&&y>=176&&y<=272;
    if(x<8||y<100||y>276)return false;
    if(x>312&&y>=164&&y<=192&&x<=540)return true;
    if(x>316||x>240&&y>248||x>208&&y>264)return false;
    if(x<84&&(y<156||y>212)||x<164&&y<132||x>264&&y<108)return false;
    return !locations.some(p=>p.npc&&Math.abs(p.x-x)<14&&Math.abs(p.y-y)<8);
  }
  // Flood from the feet, then choose the reachable cell closest to the tap.
  // A tap on the water stops at the bank. Paths cannot jump between disconnected areas.
  function pathTo(actor,target,inside){
    const start=Math.round(actor.y/step)*cols+Math.round(actor.x/step);
    const prev=new Int32Array(cols*H/step).fill(-1),q=[start];
    prev[start]=start;
    let best=start,min=Infinity;
    for(let n=0;n<q.length;n++){
      const cur=q[n],x=cur%cols*step,y=Math.floor(cur/cols)*step;
      const score=(target.x-x)**2+(target.y-y)**2;
      if(score<min){best=cur;min=score}
      if(score<4)break;
      for(const [dx,dy] of [[1,0],[-1,0],[0,-1],[0,1],[1,1],[-1,1],[1,-1],[-1,-1]]){
        const next=cur+dx+cols*dy;
        if(prev[next]!==-1||!free(x+dx*step,y+dy*step,inside))continue;
        if(dx&&dy&&(!free(x+dx*step,y,inside)||!free(x,y+dy*step,inside)))continue;
        q.push(next);prev[next]=cur;
      }
    }
    const path=[];
    for(let i=best;i!==start;i=prev[i])path.push({x:i%cols*step,y:Math.floor(i/cols)*step});
    return path;
  }
  function weather(c,t,inside){
    if(inside||motion.matches)return;
    //…
    for(let i=0;i<9;i++){
      const a=Math.sin(t*.0011+i*2.4);if(a<.1)continue;
      const x=395+i*83%210,y=251+i*47%91;
      c.fillStyle='rgba(210,229,219,'+(a*.26).toFixed(2)+')';
      c.fillRect(x,y,6+i%4,1);
      c.fillRect(x-4,y+2,3,1);
    }
  }
  function slip(back){
    return '<div class="dock-slip">'+(back?'…<br>船、药、工三家，<br>…':
      '送栖霞观。<br>…<br>脚钱已付。')+
      '<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M5 31Q4 11 31 5Q30 29 5 31Z M3 33L26 10M11 25L12 17M16 20L23 19"/></svg></div>';
  }
  function show(s,scene,view){
    const intro=s.node==='intro', first=intro&&s.line===0;
    const indoorStory=intro||s.node==='letter'||s.node==='originMemory'&&s.origin?.id==='paper';
    let inside=indoorStory&&!first, roaming=first, path=[],arrival=null, nearby,walk=false;
    const actor={x:inside?284:368,y:inside?196:180,dir:'right',row:inside?3:1};
    const hero=s.origin?.id||'boat';
    const locals=RiverLife.dock(locations,pathTo);
    scene.className='ferry';scene.style.transform='';
    view.querySelector('.place').remove();
    view.insertAdjacentHTML('afterbegin',
      '<section class="dock-map"><div class="dock-world"><canvas width="640" height="360" aria-hidden="true"></canvas><div class="dock-markers"></div></div>'+
      '<div class="dock-place">白蘋渡<small></small></div>'+
      '<div class="dock-ui"><div class="dock-talk" role="status" hidden></div>'+
      '<div class="dock-guide"><span>WASD 行走　 E 交互</span><span>…</span></div>'+
      '<button class="dock-action"></button></div></section>');
    const root=view.querySelector('.dock-map'),world=root.querySelector('.dock-world');
    const canvas=world.querySelector('canvas'),c=canvas.getContext('2d');
    const markers=root.querySelector('.dock-markers'),talk=root.querySelector('.dock-talk'),action=root.querySelector('.dock-action');
    const foot=view.querySelector('.foot');
    foot.insertAdjacentHTML('afterbegin','<button class="dock-roam">四处走走</button>');
    if(intro&&(s.line===3||s.line===5))view.insertAdjacentHTML('beforeend',slip(s.line===5));
    const next=foot.querySelector('.next');
    if(next&&intro)next.textContent=({0:'查看桃树',2:'拆开送货单',4:'翻到背面'}[s.line]||'继续')+'　›';
    const keys=new Set();
    const points=[
      {name:intro?'霜桃':'针线包',main:true,x:320,y:180,label:78,action:'查看'},
      {name:'下船',x:156,y:208,label:162,action:'回渡头',leave:true}
    ];
    const targets=()=>inside?points:locations;
    function stop(){path=[];arrival=null;keys.clear();walk=false;talk.hidden=true}
    function layout(){
      root.classList.toggle('roaming',roaming);
      world.classList.toggle('indoors',inside);
      root.querySelector('small').textContent=inside?'船舱':'青溪镇';
      markers.replaceChildren();
      if(!roaming)return;
      targets().forEach(p=>{
        if(p.hidden)return;
        const b=document.createElement('button');
        b.className='dock-label'+(p.main?' quest':'');
        b.dataset.who=p.npc||'';
        if(p.door)b.dataset.door=p.door;
        b.style.left=p.x/W*100+'%';b.style.top=p.label/H*100+'%';
        b.setAttribute('aria-label',p.name);
        b.textContent=p.door?'门':p.action==='进舱'?'舱':p.name;
        b.onclick=e=>{e.stopPropagation();go(p)};
        markers.append(b);
      });
      updateAction();
    }
    function updateAction(){
      const prevTarget=nearby;
      nearby=targets().filter(p=>distance(actor,p)<(p.main?46:32)).sort((a,b)=>distance(actor,a)-distance(actor,b))[0];
      if(nearby!==prevTarget)for(const label of markers.children)
        label.classList.toggle('near',!!nearby?.npc&&nearby.npc===label.dataset.who);
      const p=nearby||targets()[0];
      const label=!talk.hidden?'收起对话':p.main?(p.action==='进舱'?'进船舱':'查看'+p.name):p.leave?p.action:p.door?'进入'+p.name:p.npc?'交谈 · '+p.name:'查看'+p.name;
      if(action.textContent!==label)action.textContent=label;
    }
    function story(){
      stop();roaming=false;inside=indoorStory;
      Object.assign(actor,inside?{x:284,y:196,dir:'right',row:3}:{x:448,y:180,dir:'right',row:1});
      layout();
      document.activeElement?.blur();
    }
    function interact(p){
      stop();
      if(p.door)return District.open(p.door);
      if(p.text||p.npc){
        const before=s.dockTea;
        const words=p.npc?chat(s,p.npc):p.text;
        if(s.dockTea!==before)persist();
        talk.innerHTML='<b>'+p.name+'</b><span>'+words+'</span>';
        talk.hidden=false;Speech.speak(talk,talk.querySelector('span'),p.name);
        actor.dir=p.x>actor.x?'right':'left';
        actor.row=p.x>actor.x?2:6;
      }else if(p.leave){
        inside=false;Object.assign(actor,{x:460,y:176,dir:'left',row:7});layout();
      }else if(!inside&&indoorStory&&!first){
        inside=true;Object.assign(actor,{x:180,y:212,dir:'right',row:1});layout();
      }else story();
    }
    function go(p){
      stop();
      if(distance(actor,p)<32||motion.matches){
        if(p.npc||p.hidden)Object.assign(actor,{x:p.x+(p.x<200?20:-20),y:p.y});
        interact(p);return;
      }
      path=pathTo(actor,p,inside);arrival=p;
    }
    foot.firstElementChild.onclick=e=>{
      e.stopPropagation();e.currentTarget.blur();roaming=true;inside=false;stop();
      Object.assign(actor,{x:444,y:180,dir:'left',row:7});layout();
    };
    action.onclick=e=>{
      e.stopPropagation();
      if(!talk.hidden)talk.hidden=true;
      else go(nearby||targets()[0]);
    };
    talk.onclick=()=>talk.hidden=true;
    world.onclick=e=>{
      if(!roaming)return;
      const rect=world.getBoundingClientRect();
      const target={x:(e.clientX-rect.left)*W/rect.width,y:(e.clientY-rect.top)*H/rect.height};
      let p=targets().find(p=>Math.abs(p.x-target.x)<23&&target.y>p.label-12&&target.y<=p.y+6);
      if(!inside&&target.x>388&&target.x<618&&target.y>74&&target.y<150)p=locations[0];
      if(inside&&target.x<135)p=points[1];
      if(p)return go(p);
      stop();path=pathTo(actor,target,inside);
    };
    const arrows={a:[-1,0],d:[1,0],w:[0,-1],s:[0,1],arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1]};
    const controller=new AbortController(),signal=controller.signal;
    const blocked=()=>!document.getElementById('overlay').hidden||document.querySelector('dialog[open]');
    document.addEventListener('keydown',e=>{
      if(!root.isConnected||!roaming||blocked()||e.altKey||e.ctrlKey||e.metaKey)return;
      const key=e.key.toLowerCase();
      if(!arrows[key]&&!['e',' ','enter','escape','shift'].includes(key))return;
      if((key===' '||key==='enter')&&e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible'))return;
      e.preventDefault();e.stopImmediatePropagation();
      if(e.repeat)return;
      if(key==='shift')return Speech.toggleRun();
      if(key!=='escape'&&!arrows[key]&&Speech.talking())return;
      if(arrows[key]){path=[];arrival=null;talk.hidden=true;keys.add(key)}
      else if(!talk.hidden)talk.hidden=true;
      else if(key==='escape'&&first)stop();
      else if(key==='e')go(nearby||targets()[0]);
      else story();
    },{capture:true,signal});
    document.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()),{signal});
    window.addEventListener('blur',()=>keys.clear(),{signal});
    function move(dt){
      let dx=0,dy=0;
      for(const key of keys){dx+=arrows[key][0];dy+=arrows[key][1]}
      let amount=dt*(s.running?.19:.117);
      walk=false;
      if(dx||dy){
        const scale=amount/Math.hypot(dx,dy);
        if(free(actor.x+dx*scale,actor.y,inside)){actor.x+=dx*scale;walk=true}
        if(free(actor.x,actor.y+dy*scale,inside)){actor.y+=dy*scale;walk=true}
      }else{
        while(path.length&&amount>0){
          const p=path.at(-1),length=distance(actor,p);
          dx=p.x-actor.x;dy=p.y-actor.y;
          if(length<=amount){actor.x=p.x;actor.y=p.y;path.pop()}
          else{actor.x+=dx/length*amount;actor.y+=dy/length*amount}
          walk=true;amount-=length;
        }
        if(!path.length&&arrival){interact(arrival);return}
      }
      if(walk){
        actor.dir=Math.abs(dx)>=Math.abs(dy)?dx<0?'left':'right':dy<0?'up':'down';
        actor.row=(Math.round(Math.atan2(dx,dy)*4/Math.PI)+8)%8;
      }
      updateAction();
    }
    let prev=performance.now(),offset;
    function draw(now){
      if(!root.isConnected){controller.abort();return}
      const paused=blocked();
      if(roaming&&!paused){
        const dt=Math.min(36,now-prev);
        if(first&&!inside&&talk.hidden&&!document.hidden){
          const w=WorldBook.current();
          if(w&&!w.still){
            w.elapsed=(w.elapsed||0)+Math.min(500,Math.max(0,now-prev));
            if(w.elapsed>=12000){
              w.elapsed%=12000;RiverTime.advance(w,1);persist();
              if(w.time>=68&&!s.started){
                WorldBook.free();toast('…');return
              }
            }
          }
        }
        if(!inside&&talk.hidden&&!motion.matches){
          locals.tick(dt,actor,arrival);
          for(const label of markers.children){
            if(!label.dataset.who)continue;
            const p=locations.find(p=>p.npc===label.dataset.who);
            label.style.left=p.x/W*100+'%';label.style.top=p.label/H*100+'%';
          }
        }
        for(let left=Math.min(300,now-prev);left>0&&root.isConnected&&!blocked();left-=36)move(Math.min(36,left));
      }
      prev=now;
      const t=motion.matches?0:now;
      const width=world.offsetWidth,space=root.clientWidth,dpr=window.devicePixelRatio||1,grain=width*dpr/W;
      //…
      if(canvas.width!==Math.round(W*grain)){canvas.width=Math.round(W*grain);canvas.height=Math.round(H*grain)}
      c.setTransform(grain,0,0,grain,0,0);c.imageSmoothingEnabled=false;
      //…
      const lead=inside?0:Math.min(space*.25,Math.max(0,(actor.x-310)*width/W));
      const at=Math.round(actor.x*grain),want=clamp(actor.x/W*width+lead-space*.5,0,Math.max(0,width-space));
      const pan=want>0&&want<width-space?(at-Math.round((actor.x/W*width-want)*dpr))/dpr:Math.round(want);
      if(offset!==pan){world.style.transform='translateX('+-pan+'px)';offset=pan}
      c.clearRect(0,0,W,H);weather(c,t,inside);
      if(inside)dockPixels.clue(c,320,148,intro);
      else for(const p of locations)if(p.npc)locals.paint(c,p,t);
      if(path.length){
        const p=path[0];c.strokeStyle='#fff1ac';c.beginPath();c.ellipse(p.x,p.y,6,3,0,0,7);c.stroke();
      }
      dockPixels.person(c,hero,actor.x,actor.y,actor.row,t,walk&&!paused,null,actor,s.running);
      requestAnimationFrame(draw);
    }
    layout();draw(prev);
  }
  return {show,chat};
})();
