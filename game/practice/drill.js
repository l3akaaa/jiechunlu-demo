//…
window.PracticeScene=(()=>{
  'use strict';
  const root=new URL('../',document.currentScript.src);
  // Foot position and camera width on each district map, in fractions of the original.
  const courts={
    dock:[.397,.502,.64],town:[.49,.515,.60],herb:[.48,.473,.57],
    hall:[.50,.56,.60],bridge:[.50,.474,.58],field:[.36,.58,.315],mill:[.56,.56,.61]
  };
  const hues={tide:'#84eeed',step:'#fce8ae',wave:'#77deff',sprout:'#aff595',snow:'#d2eeff',sluice:'#ffd37c',boat:'#9cf0da'};
  const {PI,sin,cos}=Math,tau=PI*2;
  const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>x*x*(3-2*x);
  const kind=b=>Object.keys(SpringPractice.books).find(k=>SpringPractice.books[k].name===b.name)
    || (b.art===2?'sprout':b.heart?(/雪|霜/.test(b.name)?'snow':'tide'):b.art===3?'sluice':/步|飞|轻|纵|身法/.test(b.name)?'step':'wave');
  const motions={
    step:[9,5,9],wave:[2,8,2],sluice:[6,8,6],boat:[8,6,2],
    sprout:[10,1],snow:[1,10],tide:[1,1]
  };
  const strike={step:5,wave:2,sluice:8,boat:2,tide:2,sprout:8,snow:8};
  // Keyframes: time, atlas row, extension, distance towards partner, height above floor.
  function solo(k,heart){
    const [a,b,c]=motions[k];
    if(heart)return [[0,0,0],[.17,0,1],[.36,a,1],[.51,a,0],[.69,b,1],[.84,b,0],[1,0,0]];
    const step=k==='step',split=k==='sluice',x=step?-54:-24;
    return [[0,7,1,x],[.09,7,0,x],[.2,4,1,x-12],[.32,a,1,step?6:0,step?25:0],
      [.4,0,0,step?20:0],[.48,split?7:3,1,step?16:-10],[.56,b,1,step?48:12,step?12:0],
      [.65,0,0,step?38:0],[.72,4,1,step?30:-15],[.83,c,1,step?-17:18,step?31:0],
      [.92,0,0,x],[1,7,1,x]];
  }
  function spar(k,heart,right){
    const attack=strike[k],jump=attack===5?10:0;
    const intro=heart?[[0,0,0,-108],[.068,0,1,-108],[.122,k==='sprout'?10:1,1,-108],[.16,1,0,-108],[.205,0,0,-108]]:
      [[0,7,1,-108],[.09,7,0,-108],[.154,k==='sluice'?6:9,1,-99],[.205,0,0,-108]];
    function exchange(t,attacking){
      return attacking?[[t-.1,4,1,-117],[t-.055,9,1,-79,9],[t,attack,1,-33,jump],
        [t+.022,attack,1,-33,jump],[t+.092,0,0,-86]]:
        [[t-.1,0,0,-95],[t-.03,3,.64,-63],[t,3,1,-54],
          [t+.028,3,1,-68],[t+.092,0,0,-101]];
    }
    return [...intro,...exchange(.31,!right),...exchange(.545,right),
      [.69,k==='boat'||k==='sluice'?6:4,1,-110],[.744,9,1,-74,7],
      [.79,2,1,-50],[.824,2,1,-50],[.91,0,0,-105],[1,7,1,-105]];
  }
  function sample(frames,t){
    const i=frames.findIndex((p,i)=>i&&p[0]>=t);
    const [ta,a,pa,x=0,y=0]=frames[i-1],[tb,b,pb,X=0,Y=0]=frames[i];
    const u=ease(clamp((t-ta)/(tb-ta)));
    // Adjacent rows all share a neutral pose, either seated or standing.
    let row=a,amount=pa+(pb-pa)*u;
    if(a===0&&pa===1&&(b===1||b===10)){
      row=b;amount=pb*u;
    }else if((a===1||a===10)&&pa===0&&b===0){
      row=0;amount=1-u;
    }else if(a!==b){
      const weight=pa*(1-u)-pb*u;
      row=weight>=0?a:b;amount=Math.abs(weight);
    }
    return {row,frame:Math.round(amount*6),x:x+(X-x)*u,y:y+(Y-y)*u};
  }
  function ellipse(c,x,y,w,h,ink,fill=false){
    c.beginPath();c.ellipse(x,y,w,h,0,0,tau);
    if(fill){c.fillStyle=ink;c.fill()}else{c.strokeStyle=ink;c.stroke()}
  }
  function glow(c,x,y,size,hue){
    const g=c.createRadialGradient(x,y,0,x,y,size);
    g.addColorStop(0,'#fffde7');g.addColorStop(.17,hue);g.addColorStop(1,hue+'00');
    c.fillStyle=g;c.fillRect(x-size,y-size,2*size,2*size);
  }
  //…
  function figure(c,actor,p,t,reduced){
    const {row,frame,x,y}=p,{sheet,hue,k,force}=actor;
    const seated=(row===0&&frame>=5)||row===1||row===10;
    c.save();c.translate(x,0);
    ellipse(c,0,0,43,8,'#1a1c1d52',true);
    ellipse(c,0,-1,27,5,'#1a13184d',true);
    c.translate(0,-y);
    c.drawImage(sheet,frame*192,row*200,192,200,-96,-183,192,200);
    if(!reduced&&seated){
      const breath=.5-.5*cos((t-.16)*tau*3);
      c.globalAlpha=.18+breath*.34;
      glow(c,0,-33,(7+breath*5)*force,hue);
      if(k==='snow'||k==='sprout'){
        for(let i=0;i<3;i++){
          const u=(t*2+i/3)%1;
          c.globalAlpha=sin(u*PI)*.48;
          ellipse(c,(i%2?1:-1)*(32+8*sin(u*PI+i)),k==='snow'?u*75-82:-u*60-12,1.4,k==='snow'?1.4:3,hue,true)
        }
      }
    }else if(!reduced&&[2,3,5,6,8].includes(row)&&frame>3){
      const lift=row===5?65:row===8?85:row===6?80:84;
      const reach=({2:68,3:31,5:66,6:56,8:52})[row]*frame/6;
      c.globalAlpha=(frame-3)*.16;
      c.lineCap='round';c.strokeStyle=hue;c.lineWidth=1.6*force;
      c.beginPath();c.moveTo(reach,-lift);
      c.quadraticCurveTo(reach+6,-lift+8,reach-19*force,-lift+14);c.stroke();
      if(k==='wave'&&row===2)ellipse(c,reach+4,-lift,3,10*force,hue)
    }
    c.restore();
  }
  function burst(c,x,y,u,{hue,force}){
    if(u<0||u>1)return;
    c.save();c.translate(x,y);c.globalAlpha=.72*(1-u);
    glow(c,0,0,10*force,hue);
    for(let i=0;i<4;i++){
      c.rotate(2.4);c.fillStyle=i%2?hue:'#ffefb9';
      c.fillRect(5+u*(11+i*2),0,7*force*(1-u),1.5)
    }
    c.restore();
  }
  function paint(canvas,bg,court,actors,t,reduced){
    const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
    const duo=actors.length===2,scale=Math.min(w/(duo?424:329),h/442);
    const [fx,fy,span]=court;
    const bw=Math.max(w/span,h*.69*bg.width/(fy*bg.height))*(1+.036*t),bh=bw*bg.height/bg.width;
    const foot=h*.68;
    c.drawImage(bg,Math.max(w-bw,Math.min(0,w*.5-bw*fx)),Math.max(h-bh,Math.min(0,foot-bh*fy)),bw,bh);
    const shade=c.createRadialGradient(w*.5,h*.53,0,w*.5,h*.53,Math.max(w,h)*.63);
    shade.addColorStop(0,'#2718160a');shade.addColorStop(1,'#071c25ad');
    c.fillStyle=shade;c.fillRect(0,0,w,h);
    c.save();c.translate(w*.5,foot);c.scale(scale,scale);
    for(const [i,actor] of actors.entries()){
      c.save();if(i)c.scale(-1,1);
      const frames=actor.frames;
      const p=sample(frames,t);
      figure(c,actor,p,t,reduced);c.restore();
    }
    if(duo&&!reduced)for(const [moment,x,i] of [[.31,20,0],[.545,-20,1],[.79,0,0]])
      burst(c,x,-76,(t-moment)/.045,actors[i]);
    c.restore();
  }
  function load(path){
    const img=new Image();img.src=new URL(path,root);
    return img.decode().then(()=>img);
  }
  let active=false;
  function play(site,team){
    if(active)return Promise.resolve(false);
    active=true;
    const duo=team.length===2,reduced=Motion.matches;
    const actors=team.map(({skin,name,book,rank=0},i)=>{
      const k=kind(book),heart=book.heart||k==='sprout';
      const force=(k==='tide'||k==='step'?.8:1)+Math.min(3,Math.max(0,rank))*.09;
      return {skin,name,book,k,heart,force,hue:hues[k],frames:duo?spar(k,heart,i):solo(k,heart)};
    });
    const place=Object.hasOwn(courts,site)?site:({north:'hall',capital:'town',port:'dock'})[site]||'dock';
    const label=typeof RiverLives!=='undefined'?RiverLives.sites[site]||'演武场':'白蘋渡';
    const dialog=document.createElement('dialog');
    dialog.className='practice-action';
    dialog.setAttribute('aria-label',duo?'同修切磋':'独自修炼');
    dialog.style.cssText='position:fixed;inset:0;background:#112b29;padding:0;margin:0;border:0;width:100%;height:100%;max-width:none;max-height:none;overflow:hidden';
    const host=document.createElement('div');
    const ui=host.attachShadow({mode:'open'});
    ui.innerHTML=`<style>
      :host{position:absolute;inset:0;display:grid;place-items:center;color:#fff3ce;text-align:center;font:16px KaiTi,JCLKai,STKaiti,serif;letter-spacing:.08em}
      canvas,.veil{position:absolute;inset:0;width:100%;height:100%}
      .veil{background:linear-gradient(#0c201ff2,transparent 32%,transparent 72%,#081d1ee6)}
      header,footer{position:absolute;left:3%;right:3%;text-shadow:0 2px 5px #151a1c}
      header{top:5%}footer{bottom:5%}
      .titles{display:flex;justify-content:center;gap:clamp(14px,9vw,130px)}
      b{display:block;font-size:clamp(24px,min(6vw,5vh),44px);font-weight:500;letter-spacing:.16em}
      small{color:#f7deaa;line-height:1.9;font-size:clamp(14px,2.2vh,19px);letter-spacing:.16em}
      .line{display:flex;align-items:center;justify-content:center;gap:4vw;margin-top:8px}
      button{color:#ffe5af;background:#132e2bd9;border:1px solid #c5ae7b88;border-radius:6px;font:16px serif;padding:8px 14px;cursor:pointer;min-height:40px}
      button:hover,button:focus-visible{background:#80442f}
      .bar{width:min(42vw,410px);height:4px;background:#ffefcc45;border-radius:6px}
      i{display:block;background:#ffe4a1;box-shadow:0 0 9px #ffc86e;height:100%;transform-origin:left;transform:scaleX(0)}
      @media(max-height:480px){header{top:2%}footer{bottom:2%}.line{margin-top:0}button{padding:4px 10px;min-height:34px}}
    </style><canvas></canvas><div class="veil"></div><header><div class="titles"></div></header>
      <footer><span role="status">起势</span><div class="line"><button class="leave" title="本轮不结算">中止</button>
      <div class="bar"><i></i></div><button class="speed" autofocus>1×</button></div></footer>`;
    const el=selector=>ui.querySelector(selector);
    for(const a of actors){
      const line=document.createElement('div'),name=document.createElement('small'),title=document.createElement('b');
      name.textContent=a.name;title.textContent=a.book.name;
      line.append(name,title);el('.titles').append(line);
    }
    const canvas=el('canvas'),progress=el('i'),status=el('span'),speed=el('.speed');
    let rate=1;
    speed.setAttribute('aria-label','切换演武速度');
    speed.onclick=()=>{rate=rate===1?2:1;speed.textContent=rate+'×'};
    dialog.append(host);document.body.append(dialog);
    return new Promise(resolve=>{
      let ended=false,raf=0,last=null,elapsed=0;
      const duration=reduced?850:duo?5900:4600;
      function end(done){
        if(ended)return;
        ended=true;cancelAnimationFrame(raf);
        document.removeEventListener('visibilitychange',reset);
        dialog.close();dialog.remove();active=false;resolve(done);
      }
      function reset(){last=null}
      dialog.oncancel=e=>{e.preventDefault();end(false)};
      dialog.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();end(false)}};
      dialog.onclick=e=>e.stopPropagation();
      el('.leave').onclick=()=>end(false);
      dialog.onclose=()=>end(false);
      dialog.showModal();
      document.addEventListener('visibilitychange',reset);
      Promise.all([load('assets/district/'+place+'.png'),...actors.map(a=>load('figures/'+a.skin+'-drill.png'))]).then(([bg,...sheets])=>{
        if(ended)return;
        actors.forEach((a,i)=>a.sheet=sheets[i]);
        let previous=-1;
        function tick(now){
          if(!dialog.isConnected||!dialog.open)return end(false);
          if(last!=null&&!document.hidden)elapsed+=Math.min(100,now-last)*rate;
          last=now;
          const u=clamp(elapsed/duration);
          const t=reduced?(duo ? .31 : actors[0].heart ? .36 : .56):u;
          const ratio=Math.min(2,devicePixelRatio,1920/Math.max(1,dialog.clientWidth));
          const w=Math.round(dialog.clientWidth*ratio),h=Math.round(dialog.clientHeight*ratio);
          if(w&&h&&(previous!==t||w!==canvas.width||h!==canvas.height)){
            if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h}
            paint(canvas,bg,courts[place],actors,t,reduced);previous=t;
          }
          const phase=duo?t<.2?'起势':t<.43?'过招':t<.66?'反击':t<.9?'对掌':'收功':
            t<.17?'起势':t>.85?'收功':actors[0].heart?'调息':'演练';
          const line=label+'　·　'+phase;
          if(status.textContent!==line)status.textContent=line;
          progress.style.transform='scaleX('+u+')';
          if(u>=1)return end(true);
          raf=requestAnimationFrame(tick);
        }
        raf=requestAnimationFrame(tick);
      }).catch(()=>{
        if(ended)return;
        status.textContent='…';
        speed.hidden=true;el('.leave').textContent='返回';
      });
    });
  }
  return {play};
})();
