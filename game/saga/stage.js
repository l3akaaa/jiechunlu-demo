'use strict';
// 剧情里的人站到场景上来：谁开口谁进场，说话时蹦一下，喊起来晃一下。
// 走动（walk.js）和对白是同一块地、同一副尺寸，人在哪儿停下就从哪儿接着演。
const SagaStage=(()=>{
  const W=557,H=314,{min,max,round,sin,abs,hypot}=Math;
  // 各处能站人的地面：脚底在哪一行，前后错开多少，从左到右几个位置。shore：只有左边是岸，来去都走左边，走 lane 这一行。
  const grounds={dock:{y:166,z:5,slots:[342,404,295,456],shore:true,lane:176},bridge:{y:150,z:5},canal:{y:190},gorge:{y:183}};
  // 天色。白天不画；夜里压一层蓝，灯下留一团黄；寒潮夜和冬天再落雪。x、y 是场景图上的比例。
  const lamps={dock:[[.212,.165]],town:[[.31,.36],[.69,.36]],north:[],bridge:[]};
  function snowfall(c,mood,t,W,H,much=1){
    if(mood!=='storm'&&mood!=='winter')return;
    c.fillStyle='rgba(236,244,250,.85)';const n=round((mood==='storm'?90:46)*much),v=Motion.matches?0:t*(mood==='storm'?.06:.022);
    for(let i=0;i<n;i++){const a=(i*97.13)%1,z=.5+(i%5)*.22,x=((i*61.7+v*(mood==='storm'?1.7:.3)*z+Math.sin(v*.03+i)*6)%(W+20)+W+20)%(W+20)-10,y=(i*37.9+v*z)%(H+8)-4;c.fillRect(Math.round(x),Math.round(y),z>1?2:1,z>1?2:1)}
  }
  const ease={night:0,snow:0,cold:0,warm:0},want={'':[0,0,0,0],night:[1,0,0,0],storm:[1,1,0,0],winter:[0,.5,1,0],dawn:[0,0,0,1],dusk:[.3,0,0,1.6],thaw:[.24,.3,.8,0]};
  let mood='',place='',ground={},slots=[352,415,295,472];
  let key='',canvas=null,actors=new Map,voice='',at=0,live=false,shake=0,mark='',fresh=false,cam=null,big=null,sailed=false;
  let fleet=false,aim=false;
  let tweens=[],speed=1,busy=false,run=0,focus=null,props=[],puffs=[];
  // m：天色；cut：隔了一段时间的新场面，先到的人直接站好。其余时候接着上一刻演。
  function keep(k,old,m='',{site=k.split(':').pop(),cut=k!==key||!canvas,ship=false,boats=false}={}){
    fleet=boats;aim=false;
    if(cut){
      key=k;actors=new Map;ground=grounds[site]||{};slots=ground.slots||[352,415,295,472];voice='';fresh=true;cam=null;big=null;sailed=false;still();props=[];puffs=[];
      const q=want[m]||want[''];ease.night=q[0];ease.snow=q[1];ease.cold=q[2];ease.warm=q[3];
      add('我');
    }
    mood=m;place=site;key=k;
    if(ship&&!big&&!sailed)big={x:SagaScenery.berth[0],y:SagaScenery.berth[1],v:0,gone:false};
    if(!canvas){canvas=document.createElement('canvas');canvas.className='sg-stage'}
    return canvas;
  }
  const others=()=>[...actors.values()].filter(a=>!a.mine);
  function add(who,spot){
    const mine=who==='我',id=Figures.resolve(Saga.get('side')?.face?.(who)||who);
    if(!mine&&!spot&&others().filter(a=>!a.extra).length>=slots.length)return;
    const free=slots.findIndex(x=>[...actors.values()].every(a=>abs((a.path.at(-1)||[a.x])[0]-x)>=30)),n=mine?-1:free<0?0:free;
    const x=mine?224:slots[n],y=(ground.y||180)+round((mine?0:[0,5,-5,3][n])*(ground.z||5)/5);
    const a={who,id,mine,n,x,y,row:mine?1:7,path:[],extra:!!spot};
    if(spot){a.x=spot.x;a.y=spot.y;if(spot.row!=null)a.row=spot.row}
    else if(!mine&&!fresh&&!Motion.matches){   // 从画面外走进来
      const edge=cam?cam.x:0,wide=cam?.w||W;
      if(ground.shore){a.x=max(-20,edge-24);a.y=ground.lane;a.path=[[max(a.x,x-26),ground.lane],[x,y]]}
      else{a.x=min(W+24,edge+wide+24);a.path=[[x,y]]}
      a.side=ground.shore?-1:1;
    }
    actors.set(who,a);
  }
  // 走动场景里站着的人，先在对白里露面，免得切过去才冒出来
  function extras(list){for(const q of list)if(q.who&&!actors.has(q.who)){add(q.who,{x:q.x,y:q.y,row:q.row??1});const a=actors.get(q.who);if(a)a.life=q.life}}
  // 走动结束，各人停在哪儿就算哪儿
  function settle(list,view){if(view)cam={...view};for(const q of list){const a=actors.get(q.who);if(a){a.x=q.x;a.y=q.y;a.row=q.row??a.row;a.path=[]}else add(q.who,q);if(q.hold!=null)actors.get(q.who).hold=q.hold;if(q.life){const b=actors.get(q.who);b.life=q.life;b.doing=q.doing}}fresh=false}
  const where=who=>{const a=actors.get(who);return a&&[a.x,a.y]};
  const view=()=>cam&&canvas?.clientWidth?{x:cam.x,y:cam.y,z:canvas.clientWidth/cam.w/max(canvas.clientWidth/W,canvas.clientHeight/H)}:null;
  function reset(){still();key='';actors=new Map;canvas=null;cam=null;big=null}
  function say(who,text){
    if(actors.get(who)?.gone)actors.delete(who);
    if(who&&!actors.has(who)&&!/留音|手记|之声/.test(who))add(who);   // 遗音、书信只有声音
    if(actors.has(who))actors.get(who).extra=false;
    voice=who;at=performance.now();
    mark=who?/？！|！？/.test(text)?'?!':/！/.test(text)?'!':/^……|……$/.test(text)?'…':/？$/.test(text)?'?':'':'';
    shake=/！/.test(text)?1:0;
    if(who&&who!=='我'||!who)fresh=false;
    if(!live){live=true;requestAnimationFrame(tick)}
  }
  // 开幕就在场的人，直接站好；之后来的都得自己走进来
  function seat(list){for(const who of list)if(!actors.has(who))add(who);if(list.length)fresh=false}
  function meet(who){if(others().every(a=>a.extra)&&!actors.has(who)&&!/留音|手记|之声/.test(who))add(who)}
  // 该走的人自己走下场，走出画面才算完。渡口只往岸上走。
  function leave(who){
    const a=actors.get(who);if(!a||a.mine||a.gone)return;
    a.gone=true;if(voice===who)voice='';
    if(Motion.matches)return actors.delete(who);
    const left=ground.shore||a.side<0;
    a.fast=1.35;a.path=ground.shore&&a.x>280?[[a.x-14,ground.lane],[-30,ground.lane]]:[[left?-30:W+30,a.y]];
  }
  // 撑大船走：下到栈桥边，跨上船头，船离岸，灯越来越远
  function sail(who){
    if(sailed)return;if(big&&!actors.has(who))add(who);
    const a=actors.get(who);if(!a||!big||a.boards)return;
    sailed=true;a.boards=1;a.path=[[420,172],[430,178]];
  }
  // 空船漂回来
  function drift(){if(!big)big={x:W+30,y:158,v:-.022,stop:396}}
  // 天色和雪都不许跳：按当前深浅往目标慢慢挪，大约五六秒变完。走动、交手也用这一套。
  // —— 演动作 —— 一拍一拍地来：[谁, 做什么, 对谁或去哪儿]。一拍里几个人一起动，就再套一层。
  function still(){run++;tweens=[];busy=false;speed=1;focus=null;for(const a of actors.values())a.arrive=null}
  const over=(ms,f)=>new Promise(ok=>{if(Motion.matches||!ms){f(1);return ok()}tweens.push({ms,t:0,f,ok})});
  const rowOf=(dx,dy)=>[2,1,0,7,6,5,4,3][(round(Math.atan2(dy,dx)/(Math.PI/4))+8)%8];
  const sheets=new Map,fightSheet=id=>{if(!sheets.has(id)){const i=new Image;i.src=new URL('figures/'+id+'-fight.png',document.baseURI).href;sheets.set(id,i)}return sheets.get(id)};
  const sfx=()=>speed>9?null:globalThis.CombatFx?.sound;   // 跳过去的那段不出声
  const walkTo=(a,x,y,fast=1)=>new Promise(ok=>{a.path=[[x,y]];a.fast=fast;a.pose=null;a.hold=null;a.arrive=()=>{a.fast=1;ok()}});
  const turn=(a,b)=>{if(b)a.row=rowOf(b.x-a.x,(b.y-a.y)*.6)};
  const puff=(x,y,kind='dust')=>puffs.push({x,y,kind,t:0});
  async function knock(a,from,far=12,ms=170){   // 挨一下，往后退
    const s=a.x>=from.x?1:-1,x=a.x;a.pose=20;turn(a,from);a.flash=1;
    await over(ms,u=>{a.x=x+s*far*(1-(1-u)**2);if(u>.4)a.flash=0});if(!a.down)a.pose=null;
  }
  async function fall(a,s=a.row>4?1:-1){
    a.down=true;a.pose=20;await over(330,u=>{a.spin=s*1.5*u*u;a.lift=sin(u*Math.PI)*9;if(u===1)a.lift=0});
    puff(a.x+s*20,a.y);sfx()?.drop?.();shake=1;at=performance.now();
  }
  const moves={
    go:(a,x,y,fast)=>walkTo(a,...near(a,x,y),fast||1),run:(a,x,y)=>walkTo(a,...near(a,x,y),1.9),
    face:(a,b)=>{turn(a,actors.get(b))},look:(a,row)=>{a.row=a.hold=row},async back(a,b,n=36){b=actors.get(b);if(!b)return;await walkTo(a,b.x+(a.x>=b.x?n:-n),b.y+3);turn(a,b)},wait:(a,ms)=>over(ms,()=>{}),
    off:a=>{const s=ground.shore||a.x<(cam?.x||0)+(cam?.w||W)/2?-1:1;a.gone=true;return walkTo(a,s<0?-30:W+30,ground.shore?ground.lane:a.y,1.7)},
    async strike(a,b,[p0,p1],{far=12,arm='拳',big=false,reach=27,down=false}={}){
      b=actors.get(b);if(!b)return;const s=b.x>=a.x?1:-1;
      if(abs(b.x-a.x)>reach+8||abs(b.y-a.y)>7)await walkTo(a,b.x-s*reach,b.y+(a.y>b.y?2:-2),1.7);
      turn(a,b);a.pose=p0;await over(130,()=>{});a.pose=p1;sfx()?.swing?.(arm,big);const x=a.x;
      await over(70,u=>{a.x=x+s*7*u});sfx()?.hit?.(big,arm);puff((a.x+b.x)/2+s*6,b.y-24,'hit');shake=1;at=performance.now();
      await Promise.all([down?(knock(b,a,far,120),fall(b,s)):knock(b,a,far),over(150,()=>{}).then(()=>over(120,u=>{a.x=x+s*7*(1-u)})).then(()=>{a.pose=null})]);
    },
    push:(a,b,o)=>moves.strike(a,b,[13,15],{far:18,...o}),punch:(a,b,o)=>moves.strike(a,b,[13,14],o),kick:(a,b,o)=>moves.strike(a,b,[13,16],{far:16,...o}),
    // 抬手要推，停在那儿
    async reach(a,b){b=actors.get(b);if(!b)return;const s=b.x>=a.x?1:-1;if(abs(b.x-a.x)>36)await walkTo(a,b.x-s*28,b.y,1.6);turn(a,b);turn(b,a);a.pose=13;await over(200,()=>{})},
    // 推空了：那人往旁边让半步，自己栽过去
    async miss(a,b){
      if(a.pose!==13)await moves.reach(a,b);b=actors.get(b);if(!b)return;const s=b.x>=a.x?1:-1;a.pose=15;sfx()?.swing?.('拳');const x=a.x,y=b.y;b.pose=12;
      await Promise.all([over(170,u=>{b.y=y-11*u}),over(260,u=>{a.x=x+s*34*u})]);b.pose=null;turn(b,a);await fall(a,s);
    },
    fall:(a,s)=>fall(a,s),
    async up(a){if(!a.down&&!a.spin)return;const s0=a.spin||0;await over(420,u=>{a.spin=s0*(1-u);if(u>.5)a.pose=21});a.spin=0;a.down=false;await over(160,()=>{});a.pose=null},
    // 蜷起来护着怀里的东西
    async curl(a){const s0=a.spin||0;await over(300,u=>{a.spin=s0*(1-u*.35)});a.pose=19;a.down=true},
    async sweep(a,...who){   // 一篙扫开一片
      a.arm='棍';a.pose=10;await over(240,()=>{});a.pose=11;sfx()?.swing?.('棍',true);await over(60,()=>{});sfx()?.hit?.(true,'棍');shake=1;at=performance.now();
      await Promise.all(who.map(n=>actors.get(n)).filter(Boolean).map(b=>{puff(b.x,b.y-24,'hit');return knock(b,a,34,260)}));await over(200,()=>{});a.pose=null;
    },
    // 拿竹篙敲船板：三短一长
    async tap(a){a.arm='棍';for(const long of [0,0,0,1]){a.pose=3;await over(long?330:150,()=>{});a.pose=4;sfx()?.tap?.(long,a.id==='boy'?'boy':'');puff(a.x+(a.row>4?-14:14),a.y);await over(long?620:170,()=>{})}a.pose=null;a.arm=''},
    // 跪下来，用手敲船板。一下比一下慢，敲完头就没抬起来
    kneel(a,row=2){a.low=true;a.knee=21;a.row=a.hold=row},
    async knock(a){moves.kneel(a);await over(500,()=>{});for(const long of [0,0,0,1])await thud(a,long);await over(500,()=>{})},
    async drop(a,n=3,kind='bun'){sfx()?.drop?.();await Promise.all(Array.from({length:n},(_,i)=>{const s=i%2?1:-1,p={kind,x:a.x,y:a.y-20,flat:false},x=a.x+s*(16+i*9),y=a.y+4+i*4;props.push(p);return over(420+i*60,u=>{p.x=a.x+(x-a.x)*u;p.y=a.y-20+(y-a.y+20)*u-sin(u*Math.PI)*16})}))},
    async stomp(a){for(const p of props.filter(p=>!p.flat)){await walkTo(a,p.x-6,p.y,1.4);a.pose=16;await over(150,()=>{});a.pose=null;p.flat=true;sfx()?.hit?.(false,'拳');puff(p.x,p.y);await over(130,()=>{})}}
  };
  const near=(a,x,y)=>{if(typeof x!=='string')return [x,y??a.y];const b=actors.get(x);return b?[b.x+(a.x<b.x?-28:28),b.y]:[a.x,a.y]};
  async function act(list,name=x=>x){
    const id=++run;busy=true;if(speed<9)speed=1;focus=new Set;
    const one=([who,what,...rest])=>{
      who=name(who);if(typeof rest[0]==='string')rest=rest.map(x=>typeof x==='string'?name(x):x);
      if(!actors.has(who)){if(what==='off')return;const [x,y]=typeof rest[0]==='number'?[0,rest[1]??ground.y]:[0,ground.lane||ground.y||180];add(who,{x:ground.shore||rest[0]<W/2?max(-24,(cam?.x||0)-26):min(W+24,(cam?.x||0)+(cam?.w||W)+26),y,row:2});actors.get(who).extra=false}
      const a=actors.get(who);if(a.gone&&what!=='off')a.gone=false;if(what!=='off')focus?.add(a);return moves[what](a,...rest);
    };
    for(const b of list){if(id!==run)return false;if(typeof b==='number')await over(b,()=>{});else await (Array.isArray(b[0])?Promise.all(b.map(one)):one(b))}
    if(id!==run)return false;busy=false;if(speed<9)speed=1;focus=null;return true;
  }
  const hurry=on=>{speed=on?90:1};   // 只有长按 C 跳一段时才快，平时按键不催
  // —— 玩家亲手做的一下 —— raise 举起竹篙等着，beat 敲一下（按多快都当场出声），rest 放下
  async function thud(a,long){a.knee=21;await over(long?620:330,()=>{});a.knee=22;sfx()?.tap?.(long,a.id==='boy'?'boy':'');await over(long?1500:430,()=>{})}
  const raise=who=>{const a=actors.get(who);if(a?.low){a.knee=21;return}if(a){a.arm='棍';a.pose=3}};
  const rest=who=>{const a=actors.get(who);if(a?.low){a.knee=22;return}if(a){a.beats=0;a.pose=null;a.arm=''}};
  function beat(who,long){
    const a=actors.get(who);sfx()?.tap?.(long,a?.id==='boy'?'boy':'');if(!a)return;
    const id=a.beats=(a.beats||0)+1;if(a.low){a.knee=22;return void over(long?1500:300,()=>{}).then(()=>{if(a.beats===id&&!long)a.knee=21})}a.arm='棍';a.pose=4;puff(a.x+(a.row>4?-14:14),a.y);shake=0;
    void over(long?700:170,()=>{}).then(()=>{if(a.beats===id)long?rest(who):raise(who)});
  }
  const slip=on=>{aim=on};   // 该让半步了：脚边亮一圈金光
  let last=0,aired=0,kind='storm';
  function air(m,now){
    const dt=min(60,now-aired||16),q=want[m]||want[''],go=Motion.matches?1:min(1,dt/2400);aired=now;
    ['night','snow','cold','warm'].forEach((n,i)=>{ease[n]+=(q[i]-ease[n])*go});
    if(ease.snow<.06)kind=m==='storm'?'storm':'winter';
  }
  function sky(c,m,site,W,H){air(m,performance.now());paintSky(c,site,W,H,1)}
  function flakes(c,m,t,W,H){if(ease.snow>.02)snowfall(c,kind,t,W,H,ease.snow)}
  function tick(now){
    if(!canvas?.isConnected){live=false;return}
    requestAnimationFrame(tick);
    if(now-last<15)return;   // 高刷新率屏幕上也只画六十帧，省显卡
    const dt=min(50,now-last||16)*speed;last=now;
    for(const w of [...tweens]){w.t+=dt;const u=min(1,w.t/w.ms);w.f(u);if(u===1){tweens.splice(tweens.indexOf(w),1);w.ok()}}
    const dpr=min(2,devicePixelRatio||1),w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
    if(canvas.width!==round(w*dpr)||canvas.height!==round(h*dpr)){canvas.width=round(w*dpr);canvas.height=round(h*dpr)}
    air(mood,now);
    for(const a of [...actors.values()]){
      const p=a.path[0];a.walking=false;
      if(!p){
        if(a.arrive){const ok=a.arrive;a.arrive=null;ok()}
        if(a.gone){actors.delete(a.who);continue}
        if(a.boards===1){a.boards=2;big.v=.004;a.row=2}
        continue;
      }
      const dx=p[0]-a.x,dy=p[1]-a.y,d=hypot(dx,dy),s=dt*.125*(a.fast||1);
      if(d<=s||Motion.matches){a.x=p[0];a.y=p[1];a.path.shift();continue}
      a.x+=dx/d*s;a.y+=dy/d*s;a.walking=true;a.row=abs(dx)>abs(dy)*.8?dx>0?2:6:dy>0?0:4;
    }
    if(big?.v){
      if(big.v>0){big.v=min(.085,big.v+dt*.000022);big.x+=big.v*dt;if(big.x>W+60){for(const a of actors.values())if(a.boards)actors.delete(a.who);big=null}}
      else if(big.x>big.stop)big.x+=big.v*dt*min(1,(big.x-big.stop)/30+.15);
      else big.v=0;
    }
    // 镜头对着说话的两个人，慢慢推近
    const me=actors.get('我'),talk=actors.get(voice)||others().find(a=>!a.gone&&!a.extra)||me;
    const crowd=focus?.size?[...focus].filter(a=>!a.gone):null,mid=crowd?.length&&(max(...crowd.map(a=>a.x))+min(...crowd.map(a=>a.x)))/2;
    const base=max(w/W,h/H),z=mid?1.42:1.26,vw=w/(base*z),vh=h/(base*z),sail_=big?.v>0,cx=sail_?big.x+30:mid?mid:((me?.x||224)+(talk?.x||224))/2,cy=(ground.y||180)+18;
    const to={x:max(0,min(W-vw,cx-vw/2)),y:max(0,min(H-vh,cy-vh/2)),w:vw,h:vh},wide={x:max(0,min(W-w/base,cx-w/base/2)),y:max(0,(H-h/base)/2),w:w/base,h:h/base};
    cam??=fresh||Motion.matches?{...to}:{...wide};
    const f=Motion.matches?1:min(1,dt/520);for(const n of ['x','y','w','h'])cam[n]+=(to[n]-cam[n])*f;
    const k=w/cam.w,c=canvas.getContext('2d');
    c.setTransform(dpr*k,0,0,dpr*k,0,0);c.imageSmoothingEnabled=false;c.translate(-cam.x,-cam.y);
    if(!SagaScenery.back(c,place,now,{night:ease.night>.4}))c.clearRect(0,0,W,H);
    if(fleet)for(const [x,y] of [[300,186],[436,196],[352,222]])SagaScenery.boat(c,x,y,now);
    paintSky(c,place,W,H,1);
    const since=now-at,draw=a=>{
      a.act=a.low?a.knee??21:null;if(a.extra&&a.life&&!a.walking&&!a.path.length&&!a.down&&a.pose==null)SagaLife.step(a,dt,{still:true});else
      if(!a.walking&&!a.path.length&&!a.boards&&a.hold!=null)a.row=a.hold;
      else if(!a.walking&&!a.path.length&&!a.boards&&!busy&&!a.down&&a.pose==null){const o=a.mine?talk===a?others()[0]:talk:me;if(o&&o!==a)a.row=o.x>a.x?1:7}
      const mine=a.who===voice,hop=mine&&!a.walking&&!a.low&&since<260?round(sin(since/260*Math.PI)*5):0;
      const wob=mine&&shake&&since<340&&!Motion.matches?round(sin(since*.09)*2):0;
      const x=a.boards===2&&big?big.x+34:a.x,y=a.boards===2&&big?big.y+49+round(sin(now*.0016+big.x*.02)*1.3):a.y;
      if(a.boards===2&&big){const p=sin(now*.0022);c.strokeStyle='#8a6b45';c.lineWidth=2;c.beginPath();c.moveTo(x+9+p*3,y-44);c.lineTo(x-7-p*9,y+30);c.stroke()}   // 撑篙
      c.save();c.translate(round(x)+wob,round(y)-hop);
      const f=a.pose!=null&&!a.walking&&fightSheet(a.id);
      if(f&&f.complete&&f.naturalWidth){
        if(a.lift)c.translate(0,-a.lift);if(a.spin){c.translate(0,-5);c.rotate(a.spin);c.translate(0,5)}
        const h=a.arm&&typeof FightHolds!=='undefined'&&FightHolds[a.id]?.[a.pose*8+a.row],show=h&&(a.pose<12||a.pose===19),pole=()=>globalThis.SagaCombatView?.weapon(c,a.arm,h,a.id);
        c.translate(-40,-66);if(a.flash)c.filter='brightness(2.2) saturate(.3)';if(show&&!h[4])pole();c.drawImage(f,a.pose*80,a.row*72,80,72,0,0,80,72);if(show&&h[4])pole();c.filter='none';c.translate(40,66);
      }else if(a.act==null||!Figures.work(c,a.id,a.row,a.act))Figures.dock(c,a.id,a.row,now,a.walking,null,a);
      if(mine&&!busy&&mark&&since<1500){
        c.fillStyle='#f6eedb';c.strokeStyle='#23292a';c.lineWidth=2.4;c.font='bold 14px Georgia,serif';c.textAlign='center';
        c.strokeText(mark,15,-46);c.fillText(mark,15,-46);
      }
      c.restore();
    };
    const list=[...actors.values()].sort((p,q)=>p.y-q.y);
    for(const p of props){const x=round(p.x),y=round(p.y);c.fillStyle='#2c3a22';c.fillRect(x-4,y-(p.flat?2:6),9,p.flat?3:7);c.fillStyle='#7da04f';c.fillRect(x-3,y-(p.flat?2:6),7,p.flat?1:5);if(!p.flat){c.fillStyle='#b4cc7c';c.fillRect(x-2,y-6,3,1)}}
    if(aim&&me){const g=.55+.4*sin(now*.007),y=round(me.y)-11;c.fillStyle='rgba(255,205,96,'+(g*.45).toFixed(2)+')';c.strokeStyle='rgba(255,226,150,'+g.toFixed(2)+')';c.lineWidth=1.6;c.beginPath();c.ellipse(round(me.x),y,17,7,0,0,7);c.fill();c.stroke()}
    for(const a of list)if(a.boards!==2)draw(a);
    puffs=puffs.filter(p=>(p.t+=dt)<(p.kind==='hit'?150:380));
    for(const p of puffs){const u=p.t/(p.kind==='hit'?150:380);
      if(p.kind==='hit'){c.fillStyle='rgba(255,246,214,'+(1-u).toFixed(2)+')';for(let i=0;i<8;i++){const g=i*Math.PI/4,r=4+u*13;c.fillRect(round(p.x+Math.cos(g)*r),round(p.y+sin(g)*r*.8),i%2?2:3,i%2?2:3)}}
      else{c.fillStyle='rgba(214,196,164,'+(.55*(1-u)).toFixed(2)+')';for(let i=0;i<7;i++)c.fillRect(round(p.x+(i-3)*5*(.5+u)),round(p.y-abs(sin(i*2.1))*8*u),3,3)}}
    if(big&&place==='dock'){if(big.v>.02)SagaScenery.wake(c,big.x,big.y,now,1);SagaScenery.boat(c,big.x,big.y,now,ease.night>.4);for(const a of list)if(a.boards===2)draw(a)}
    paintSky(c,place,W,H,.34);
    flakes(c,mood,now,W,H);
  }
  // 天色按 ease 里的深浅慢慢变，近景的人再罩一层，免得夜里还亮堂堂的
  function paintSky(c,site,W,H,k){
    const box=(col,a)=>{if(a>.005){c.fillStyle='rgba('+col+','+(a*k).toFixed(3)+')';c.fillRect(0,0,W,H)}};
    box('176,196,216',.3*ease.cold);box('255,164,92',.17*ease.warm);box('10,18,50',.54*ease.night);
    if(k===1&&ease.night>.05)for(const [x,y] of lamps[site]||[]){const r=H*.34,g=c.createRadialGradient(x*W,y*H,0,x*W,y*H,r);g.addColorStop(0,'rgba(255,190,96,'+(.5*ease.night).toFixed(2)+')');g.addColorStop(1,'rgba(255,170,80,0)');c.save();c.globalCompositeOperation='lighter';c.fillStyle=g;c.fillRect(0,0,W,H);c.restore()}
  }
  return {act,hurry,raise,rest,beat,slip,busy:()=>busy,keep,say,meet,seat,leave,sail,drift,extras,settle,where,view,reset,sky,flakes,at:k=>k===key};
})();
