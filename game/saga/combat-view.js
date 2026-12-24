'use strict';
// 交手的画面。规则在 arena.js，这里只管把场景、人、兵器和特效画出来，再接键鼠。
const SagaCombatView=(()=>{
 const X=Arena,C=()=>Saga.get('combat'),Fx=()=>globalThis.CombatFx;
 const esc=t=>String(t??'').replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[ch]);
 const reduced=Motion,{min,max,round,floor,abs,sin,cos,PI,hypot}=Math;
 const TW=30,TH=20,OX=8,OY=7,SW=557,SH=314;                      // 一格多大，格子从哪儿起，场景图多大
 const mid=(x,y)=>[OX+x*TW+TW/2,OY+y*TH+13];
 let now=null;

 // —— 图 ——
 const kin={soldier:'guard',clerk:'official',smuggler:'reed',archer:'pine',elder:'old',beggar:'straw',girl:'girl',lady:'plum',scholar:'indigo',taoist:'slate',echo:'demon'};
 const pics=new Map();
 function pic(file){
   if(!pics.has(file))pics.set(file,new Promise(ok=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=new URL(file,document.baseURI).href}));
   return pics.get(file);
 }
 async function figure(id){
   for(const x of [id,kin[id]||'wrap','boat']){
     const [fight,stride]=await Promise.all([pic('figures/'+x+'-fight.png'),pic('figures/'+x+'-stride.png')]);
     if(fight&&stride)return {id:x,fight,stride,ghost:id==='echo',holds:FightHolds[x]||[]};
   }
 }
 const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x),out=u=>1-(1-u)**3;
 // 各手的起式与发式，对着交手图的横格。
 const family=a=>a==='剑'||a==='刀'?0:a==='枪'||a==='棍'?1:2;
 const ready=u=>[0,7,12][family(u.arm)];
 const poses={thrust:[1,2],chop:[3,4],sweep:[5,6],pthrust:[8,9],psweep:[10,11],punch:[13,14],palm:[13,15],kick:[13,16],throw:[17,18]};
 function motion(u,k){
   const f=u.arm==='镖'?3:family(u.arm);
   return poses[{dash:['thrust','pthrust','kick','throw'],heavy:['sweep','psweep','palm','throw'],wave:['chop','pthrust','palm','throw'],burst:['sweep','psweep','palm','throw']}[k.anim]?.[f]||k.anim]||poses.punch;
 }
 // —— 兵器 —— 一格一格地点，跟小人同一种像素。
 function bar(c,x0,y0,x1,y1,col,w=1){
   const n=max(1,round(max(abs(x1-x0),abs(y1-y0))));c.fillStyle=col;
   for(let i=0;i<=n;i++)c.fillRect(round(x0+(x1-x0)*i/n-(w>>1)),round(y0+(y1-y0)*i/n-(w>>1)),w,w);
 }
 function weapon(c,arm,h,skin){
   const [gx,gy,dx,dy]=h,p=t=>[gx+dx*t,gy+dy*t],seg=(a,b,col,w)=>bar(c,...p(a),...p(b),col,w);
   if(arm==='剑'){seg(-.22,1.28,'#20202a',3);seg(-.2,.06,'#5a3a2a',1);seg(.1,1.24,'#dfe9ea',1);const l=hypot(dx,dy)||1,[x,y]=p(.08);bar(c,x-dy/l*2.4,y+dx/l*2.4,x+dy/l*2.4,y-dx/l*2.4,'#c79a4a',1)}
   else if(arm==='刀'){seg(-.24,1.12,'#1d1c24',4);seg(-.22,.06,'#7a2e26',2);seg(.1,1.08,'#aebcc0',2);seg(.3,1.05,'#f2f7f6',1);seg(.04,.1,'#c79a4a',3)}
   else if(arm==='枪'){seg(-1.05,2,'#241a18',3);seg(-1.02,1.62,'#8a5a34',1);seg(1.56,1.72,'#c8342a',4);seg(1.74,2.02,'#e8f1f0',2)}
   else if(arm==='棍'){const green=skin==='boat';seg(-1.1,1.55,'#241a18',3);seg(-1.08,1.52,green?'#a9a25a':'#9a6a3c',1);for(const t of [-.6,0,.6,1.2])seg(t,t+.03,green?'#6d6a34':'#5e3c22',2)}
 }
 function sprite(c,u,a){
   const f=a.fig;if(!f)return;
   const d=u.dir??0;
   c.save();c.translate(a.x,a.y-(a.lift||0));
   if(a.spin){c.translate(0,-24);c.rotate(a.spin);c.translate(0,24)}
   c.globalAlpha=(a.alpha??1)*(f.ghost?.66:1);
   if(a.flash)c.filter='brightness(2.6) saturate(.25)';else if(u.st.寒滞)c.filter='hue-rotate(150deg) saturate(.7) brightness(1.1)';
   if(a.walk!=null)c.drawImage(f.stride,(1+floor(a.walk*8)%8)*48,d*64,48,64,-24,-61,48,64);
   else{
     const col=a.pose??ready(u),h=f.holds[col*8+d],show=h&&u.arm!=='拳'&&u.arm!=='镖'&&(col<12||col===19);
     c.translate(-40,-66);
     if(show&&!h[4])weapon(c,u.arm,h,f.id);
     c.drawImage(f.fight,col*80,d*72,80,72,0,0,80,72);
     if(show&&h[4])weapon(c,u.arm,h,f.id);
   }
   c.restore();
 }

 // —— 场面 ——
 const A2=v=>v.anim;                                             // 每个人的画面状态：id → {x,y,pose,...}
 function draw(v){
   const {c,k,cam,W,H}=v,t=performance.now(),A=v.A;
   c.setTransform(v.dpr,0,0,v.dpr,0,0);c.imageSmoothingEnabled=false;c.fillStyle='#14161a';c.fillRect(0,0,W,H);
   c.save();c.translate(W/2,v.view/2);c.scale(k*cam.z,k*cam.z);c.translate(-cam.x,-cam.y);
   if(v.bg){if(!SagaScenery.back(c,A.scene,t,{night:/night|storm/.test(v.spec.mood||'')}))c.drawImage(v.bg,0,0,SW,SH);SagaStage.sky(c,v.spec.mood,A.scene,SW,SH)}
   // 地上的格子
   const tile=([x,y],fill,line,pad=1)=>{const a=OX+x*TW+pad,b=OY+y*TH+pad;if(fill){c.fillStyle=fill;c.fillRect(a,b,TW-pad*2,TH-pad*2)}if(line){c.strokeStyle=line;c.lineWidth=.7;c.strokeRect(a+.35,b+.35,TW-pad*2-.7,TH-pad*2-.7)}};
   if(!v.busy&&!A.over&&v.mine){
     if(!v.skill&&v.go)for(const key of v.go.cells.keys())tile(key.split(',').map(Number),'rgba(126,196,190,.2)','rgba(190,235,226,.42)');
     // 教绕背：该站的格子标成金色
     if(X.lesson(A)?.until==='back'){const p=.5+.5*sin(t*.006);for(const q of X.behind(A,X.unit(A,'foe')))if(X.cell(A,...q)==='.')tile(q,'rgba(255,196,60,'+(.3+.3*p)+')','#ffe08a',.5)}
     if(v.skill&&v.span)for(const q of v.span)tile(q,'rgba(244,190,96,.13)','rgba(250,214,140,.4)');
   }
   for(const u of X.live(A))if(u.charge){const p=.5+.5*sin(t*.008);for(const q of u.charge.cells){tile(q,'rgba(196,34,24,'+(.26+.24*p)+')','rgba(255,120,84,.95)',.5);c.save();c.beginPath();const a=OX+q[0]*TW+1,b=OY+q[1]*TH+1;c.rect(a,b,TW-2,TH-2);c.clip();c.strokeStyle='rgba(255,170,120,.35)';c.lineWidth=1.6;c.beginPath();for(let i=-2;i<5;i++){const s=a+i*9+(t*.012)%9;c.moveTo(s,b+TH);c.lineTo(s+TH*.8,b)}c.stroke();c.restore()}}
   // 脚下发红：直着来的亮一圈金，站住就能还手；横扫的不亮，走开
   if(v.risk?.can&&!v.busy&&!v.plan){const u=X.cur(A),p=reduced.matches?.8:.5+.5*sin(t*.007),a=OX+u.x*TW+1.5,b=OY+u.y*TH+1.5,w=TW-3,h=TH-3,l=7;c.fillStyle='rgba(255,226,140,'+(.04+.16*p)+')';c.fillRect(a,b,w,h);c.strokeStyle='#fff0b4';c.lineWidth=1.8;c.beginPath();for(const [x,y,i,j] of [[a,b,1,1],[a+w,b,-1,1],[a,b+h,1,-1],[a+w,b+h,-1,-1]]){c.moveTo(x+i*l,y);c.lineTo(x,y);c.lineTo(x,y+j*l*.8)}c.stroke()}
   const plan=v.plan;
   if(plan&&!v.busy){
     if(plan.path)for(let i=0;i<plan.path.length;i++){const [x,y]=mid(...plan.path[i]),last=i===plan.path.length-1;c.fillStyle=last?'#fff3cf':'rgba(255,243,207,.75)';const r=last?3:1.6;c.beginPath();c.ellipse(x,y-2,r*1.5,r,0,0,7);c.fill()}
     if(plan.f)for(const q of plan.f.cells)tile(q,'rgba(232,96,44,.36)','rgba(255,214,150,.95)',.5);
     if(plan.f?.land&&v.fig0){const [x,y]=mid(...plan.f.land);c.save();c.globalAlpha=.4;sprite(c,X.cur(A),{fig:v.fig0,x,y,alpha:.45});c.restore()}
   }
   // 影子、脚下的圈和朝向
   const list=A.units.map(u=>[u,v.anim[u.id]]).filter(([u,a])=>a&&!a.gone);
   for(const [u,a] of list){
     c.fillStyle='rgba(16,12,20,.38)';c.beginPath();c.ellipse(a.x,a.y-1,11-(a.lift||0)*.06,4.4,0,0,7);c.fill();
     if(a.spin||a.sink)continue;
     const mine=u.side==='me',on=A.now===u.id&&!A.over;
     c.strokeStyle=mine?(on?'#fff0b8':'#8fc8bf'):'#d8523c';c.lineWidth=on?1.5:1;c.beginPath();c.ellipse(a.x,a.y-1,13+(on?sin(t*.006)*.8:0),5.6+(on?sin(t*.006)*.4:0),0,0,7);c.stroke();
     const [i,j]=X.ways[u.dir],l=hypot(i,j),px=a.x+i/l*16,py=a.y-1+j/l*8,qx=-j/l*4,qy=i/l*2.4;
     c.fillStyle=c.strokeStyle;c.beginPath();c.moveTo(px+i/l*4.5,py+j/l*2.6);c.lineTo(px+qx,py+qy);c.lineTo(px-qx,py-qy);c.fill();
   }
   // 前后按脚底排
   for(const [u,a] of list.sort((p,q)=>p[1].y-q[1].y)){
     if(a.sink){c.save();c.beginPath();c.rect(a.x-40,a.y-90,80,90-6);c.clip();sprite(c,u,{...a,lift:-a.sink*56});c.restore();continue}
     for(const g of a.trail||[])sprite(c,u,{...a,...g,trail:null});
     const breath=a.walk==null&&a.pose==null&&!reduced.matches?(sin(t*.0032+a.x)>0?0:.6):0;
     sprite(c,u,{...a,lift:(a.lift||0)-breath});
     if(u.guard){c.strokeStyle='rgba(170,226,232,.8)';c.lineWidth=1.2;const w=X.ways[u.dir],b=Math.atan2(w[1]*.6,w[0]);c.beginPath();c.ellipse(a.x,a.y-22,15,20,0,b-.8,b+.8);c.stroke()}
   }
   for(const s of v.shots)s(c,t);
   SagaStage.flakes(c,v.spec.mood,t,SW,SH);
   c.restore();
   // 头上的气势条与字，按屏幕大小画，不跟着像素放大
   const big=max(12,min(17,H*.02));c.textAlign='center';
   for(const [u,a] of list){
     if(a.spin||a.sink||a.alpha===0)continue;
     const [x,y]=place(v,a.x,a.y-58-(a.lift||0)),w=u.kind==='mob'?34:64,h=6,shown=a.hp??u.hp;
     c.fillStyle='#120e14cc';c.fillRect(x-w/2-1.5,y-1.5,w+3,h+3);c.fillStyle=u.side==='me'?'#5fae9f':'#cf3f2c';c.fillRect(x-w/2,y,w*max(0,shown/u.max),h);
     const hit=plan?.f?.hits.find(q=>q.id===u.id);
     if(hit&&!v.busy){const n=min(u.hp,hit.n);c.fillStyle='#ffe9b0';c.fillRect(x-w/2+w*max(0,(u.hp-n)/u.max),y,w*n/u.max,h);
       tag(c,x,y-9,(hit.kill?'拿下 ':'')+'−'+hit.n+(hit.side===2?'  背击':hit.side===1?'  侧面':hit.held?'  架住':''),big*1.05,hit.kill?'#ffb45e':hit.held?'#a8c4c8':'#fff0c8')}
     else if(u.charge){const n=v.risk?.can&&v.risk.by===u.id&&!v.busy&&!plan?v.risk.n:0;if(n){c.fillStyle='#ffe9b0';c.fillRect(x-w/2+w*max(0,(u.hp-n)/u.max),y,w*min(u.hp,n)/u.max,h)}tag(c,x,y-9,n?'能还他 '+n:'蓄力 · '+u.charge.skill.name,big,n?'#ffe08a':'#ff9a72')}
     else if(u.kind==='boss'&&!v.busy)tag(c,x,y-7,u.name,big*.92,'#f4e6cb');
     if(v.risk&&!v.busy&&!plan&&u.id===A.now)tag(c,x,place(v,a.x,a.y+9)[1]+big,v.risk.can?'站住，还手':v.A.plain||v.risk.spent?'快走开':'横扫，快走开',big*1.05,v.risk.can?'#ffe08a':'#ff9a72');
     const st=[...Object.keys(u.st),u.boost?'借势':'',u.counter?'回敬':'',u.soak?'卸力':''].filter(Boolean);
     if(st.length)tag(c,x,y+h+big*.95,st.join(' '),big*.78,'#bfe0ea');
   }
   for(const s of v.says)if(t<s.till){const a=v.anim[s.id];if(!a)continue;const [x,y]=place(v,a.x,a.y-66);bubble(c,x,y-14,s.text,big*1.12,W)}
 }
 function tag(c,x,y,text,size,col){c.font='600 '+size+'px "Noto Serif SC","Source Han Serif SC","Songti SC",SimSun,serif';c.lineJoin='round';c.lineWidth=size*.28;c.strokeStyle='#120d12e0';c.strokeText(text,x,y);c.fillStyle=col;c.fillText(text,x,y)}
 function bubble(c,x,y,text,size,W){
   c.font=size+'px "Noto Serif SC","Source Han Serif SC","Songti SC",SimSun,serif';const w=min(W-24,c.measureText(text).width+size*1.6),h=size*2;x=min(W-w/2-8,max(w/2+8,x));y=max(h+64,y);
   c.fillStyle='#efe6d2f2';c.fillRect(x-w/2,y-h,w,h);c.fillStyle='#a8322a';c.fillRect(x-w/2,y-h,3,h);c.fillStyle='#efe6d2f2';c.beginPath();c.moveTo(x-6,y);c.lineTo(x+6,y);c.lineTo(x,y+8);c.fill();c.fillStyle='#2b241f';c.fillText(text,x,y-h*.34,w-12)}
 // 场景里的点换成屏幕上的点
 const place=(v,x,y)=>[v.W/2+(x-v.cam.x)*v.k*v.cam.z,v.view/2+(y-v.cam.y)*v.k*v.cam.z];
 const cellAt=(v,px,py)=>{const x=(px-v.W/2)/(v.k*v.cam.z)+v.cam.x,y=(py-v.view/2)/(v.k*v.cam.z)+v.cam.y;return [floor((x-OX)/TW),floor((y-OY)/TH)]};
 function fit(v){
   const el=v.host.querySelector('.cb-scene');if(!el)return;
   v.W=el.clientWidth;v.H=el.clientHeight;v.dpr=min(2,devicePixelRatio||1);el.width=round(v.W*v.dpr);el.height=round(v.H*v.dpr);v.c=el.getContext('2d');
   const hud=v.host.querySelector('.cb-hud')?.offsetHeight||0;v.view=v.H-hud;
   v.k=max(v.W/SW,v.view/SH);if(v.k<1.5)v.k=min(2,max(v.k,1.5));
   v.aim.z=1;clampCam(v,v.aim);Object.assign(v.cam,v.aim);Fx()?.fit();
 }
 function clampCam(v,a){const w=v.W/(v.k*a.z)/2,h=v.view/(v.k*a.z)/2;a.x=w*2>=SW?SW/2:min(SW-w,max(w,a.x));a.y=h*2>=SH?SH/2:min(SH-h,max(h,a.y));return a}
 function look(v,x,y,z=1){v.aim={x,y,z};clampCam(v,v.aim)}
 const watch=(v,u,z=1)=>{const a=v.anim[u.id];if(a)look(v,a.x,a.y-20,z)};
 function loop(v){
   if(now!==v)return;
   const t=performance.now(),dt=min(60,t-(v.last||t));v.last=t;const q=1-Math.exp(-dt*.009);
   for(const k of ['x','y','z'])v.cam[k]+=(v.aim[k]-v.cam[k])*q;
   if(v.c&&v.W)draw(v);requestAnimationFrame(()=>loop(v));
 }
 const still=()=>!now||document.hidden||reduced.matches;
 const frames=(ms,fn)=>new Promise(ok=>{if(still()){fn(1);return ok()}const s=performance.now(),d=ms*(now.slow||1),go=t=>{const u=min(1,max(0,(t-s)/d));if(!now)return ok();fn(u);u<1&&!document.hidden?requestAnimationFrame(go):(u<1&&fn(1),ok())};requestAnimationFrame(go)});
 const pause=ms=>new Promise(ok=>setTimeout(ok,still()?0:ms));

 // —— 演出 ——
 async function walk(v,e){
   const u=X.unit(v.A,e.who),a=v.anim[e.who],p=[e.from,...e.path];Fx().sound.step?.();
   for(let i=1;i<p.length;i++){
     const [x0,y0]=mid(...p[i-1]),[x1,y1]=mid(...p[i]);u.dir=X.dirOf(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);
     await frames(u.side==='me'?92:84,q=>{a.x=x0+(x1-x0)*q;a.y=y0+(y1-y0)*q;a.walk=((i-1)*.5+q*.5)%1});if(!now)return;
     if(i%2)Fx().dust(...place(v,a.x,a.y),v.k*v.cam.z);watch(v,u);
   }
   a.walk=null;
 }
 // 对手一律红；自己人看手里的兵器，绝招才亮出功法的本色
 const hue=(v,u,k)=>Fx().hues[u.side==='foe'?'敌':k?.burst?v.A.b.me.element||'水':u.arm];
 async function strike(v,e){
   v.host.querySelector('.cb').dataset.fight='1';                     // 动手的时候把提示收起来，别挡着人
   const A=v.A,fx=Fx(),u=X.unit(A,e.who),a=v.anim[e.who],k=e.skill,h=hue(v,u,k),last=A.over==='win'&&e.hits.some(q=>q.dead&&X.unit(A,q.id).kind==='boss'),[p0,p1]=motion(u,k),S=()=>v.k*v.cam.z;
   const [sx,sy]=mid(...e.from),[tx,ty]=mid(...e.to),[ax,ay]=mid(...e.aim),far=hypot(ax-sx,ay-sy)||1,ux=(ax-sx)/far,uy=(ay-sy)/far;
   u.dir=X.dirOf(...(e.aim[0]===e.from[0]&&e.aim[1]===e.from[1]?X.ways[e.dir]:[e.aim[0]-e.from[0],e.aim[1]-e.from[1]]));
   const kills=e.kills,heavy=e.heavy||kills>1;
   look(v,(sx+ax)/2,(sy+ay)/2-20,k.burst?1.42:heavy?1.24:1.1);
   if(k.burst){fx.sound.burst();fx.cutin(Figures.bust(v.anim.me.look),h);fx.shout(k.name,{k:h,ms:1600,x:v.W*.82,size:1.25});await pause(1180)}
   else if(u.kind!=='mob'&&(k.cost>0||e.heavy)){const [x,y]=place(v,sx,sy-78);fx.call(x,y,k.name,h)}
   // 起手
   a.pose=p0;fx.sound.swing(u.arm,heavy);
   await frames(heavy?210:u.kind==='mob'?110:130,q=>{a.x=sx-ux*5*q;a.y=sy-uy*3*q});if(!now)return;
   const scr=(x,y)=>place(v,x,y),c0=()=>scr(a.x,a.y-24),dir=ux>=0?1:-1;
   // 发出
   if(k.shape==='突'||k.shape==='跃'){
     a.pose=p1;const n=k.shape==='跃'?230:170;
     await frames(n,q=>{const w=out(q);a.x=sx+(tx-sx)*w;a.y=sy+(ty-sy)*w;a.lift=k.shape==='跃'?sin(q*PI)*46:0;a.trail=[.12,.24,.36].filter(g=>w>g).map((g,i)=>({x:sx+(tx-sx)*(w-g),y:sy+(ty-sy)*(w-g),alpha:.34-.1*i,lift:a.lift}))});
     a.trail=null;a.lift=0;if(k.shape==='跃'){u.dir=e.dir;fx.dust(...scr(a.x,a.y),S()*1.6)}
   }else if(k.shot){
     a.pose=p1;const [mx,my]=[a.x+ux*12,a.y-26],line=k.shape==='线',ends=line?[mid(...e.cells.at(-1))]:k.shape==='团'?e.cells.map(q=>mid(...q)):[[ax,ay]];
     const w=Math.max(80,hypot(ends[0][0]-mx,ends[0][1]-my)*.85),t0=performance.now(),shot=(c,t)=>{const q=min(1,(t-t0)/w);ends.forEach(([x,y],i)=>{const X0=mx+(x-mx)*q,Y0=my+(y-22-my)*q-(k.shape==='团'?sin(q*PI)*14:0),an=Math.atan2(y-22-my,x-mx);c.save();c.translate(X0,Y0);c.rotate(an);c.globalAlpha=.5;c.fillStyle=h[1];c.fillRect(-22,-.5,20,1);c.globalAlpha=1;c.fillStyle='#1b1a22';c.fillRect(-4,-2,8,4);c.fillStyle='#eef6f4';c.fillRect(-3,-1,6,2);c.restore()})};
     v.shots.push(shot);await pause(w);v.shots.splice(v.shots.indexOf(shot),1);
   }else{
     a.pose=p1;const push=k.wave||k.shape==='线'&&k.far>2?6:k.shape==='圈'?0:12;
     await frames(55,q=>{a.x=sx+(-5+(push+5)*q)*ux;a.y=sy+(-3+(push*.6+3)*q)*uy});
   }
   if(!now)return;
   // 兵器各有各的光
   const [cx,cy]=c0(),z=S(),end=mid(...e.cells.at(-1)),[ex,ey]=scr(end[0],end[1]-22);
   if(k.shape==='圈'){const r=(k.far*30+12)*z;fx.spin(cx,cy+10*z,r,h,k.burst?520:340);fx.ring(cx,cy+16*z,r*1.05,h);if(k.burst){fx.rift(h);fx.rays(cx,cy,h);fx.ring(cx,cy+16*z,r*1.7,h,90);fx.ring(cx,cy+16*z,r*2.3,h,190);fx.drift(A.b.me.element,cx,cy,50);fx.spin(cx,cy+10*z,r*.65,h,420,90)}if(k.anim==='psweep')fx.dust(cx,cy+22*z,z*2)}
   else if(k.shape==='扇'){const r=(k.far*26+16)*z;fx.slash(cx+ux*14*z,cy+uy*10*z+6*z,dir,r,h,{a:Math.atan2(uy*.7,ux)-1.5*dir,sweep:3,wide:u.arm==='刀'?.4:u.arm==='剑'?.2:.26});if(k.art)fx.slash(cx+ux*14*z,cy+uy*10*z,-dir,r*.85,h,{wait:80,a:Math.atan2(uy*.7,ux)+1.5*dir,sweep:3})}
   else if(k.wave){fx.thrust(cx+ux*14*z,cy+uy*10*z,ex,ey,h,16*z,300);fx.slash(ex,ey,dir,40*z,h)}
   else if(k.shape==='线'&&!k.shot)fx.thrust(cx+ux*16*z,cy+uy*10*z,ex,ey,h,(u.arm==='枪'?7:5)*z,230);
   else if(k.shape==='突'){const [qx,qy]=scr(sx,sy-22);fx.thrust(qx,qy,ex,ey,h,9*z,320)}
   else if(u.arm==='刀')fx.slash(...scr(ax,ay-22),dir,48*z,h,{a:-2.4,sweep:3,wide:.5});
   if(k.shot&&k.shape==='线')fx.thrust(cx,cy,ex,ey,h,3*z,200);
   // 挨打
   let dealt=0;
   e.hits.forEach((q,i)=>{
     const w=X.unit(A,q.id),b=v.anim[q.id],[x,y]=scr(b.x,b.y-24),big=heavy||q.side===2;dealt+=q.n;
     if(q.parry){
       b.pose=19;const iron=[u.arm,w.arm].every(n=>/剑|刀|枪|镖/.test(n)),gold=['#ffffff','#ffe08a','#c98a2c'],hx=x-ux*9*z,hy=y-uy*6*z;
       fx.glint(hx,hy,62*z,gold);fx.ring(hx,hy,30*z,gold);fx.sparks(hx,hy,-dir,iron?44:26,fx.hues[iron?'剑':'枪'],1.15);fx.flash('#fff',.4,110);fx.shake(8,150);if(!i)fx.sound.parry(u.arm,w.arm);
       fx.number(min(v.W-240,max(240,x+(abs(ux)>.3?dir:uy>0?-1:1)*42*z)),max(y-40*z,v.H*.27),'看准了！',{size:min(62,v.H*.085),big:true,ms:760,col:'#ffb545',top:'#fffbe6'});look(v,(a.x+b.x)/2,b.y-22,1.38);return;
     }
     b.pose=q.held?19:20;b.flash=1;b.hp=max(0,(b.hp??w.max)-q.n);
     if(q.held){const iron=/剑|刀|枪|镖/.test(u.arm)&&/剑|刀|枪/.test(w.arm);fx.sparks(x-ux*8*z,y,-dir,iron?40:16,fx.hues[iron?'剑':'棍']||fx.hues.剑,iron?1.1:.7);if(iron){fx.ring(x-ux*10*z,y,20*z,fx.hues.剑);fx.flash('#fff',.16,70)}fx.shake(4,120);if(!i)fx.sound.guard(u.arm,w.arm);fx.number(x,y-30*z,'架住 '+q.n,{size:26,col:'#8fb7bc',top:'#fff'})}
     else if(!q.n)fx.number(x,y-30*z,'纸衣挡下',{size:26,col:'#b9c4c4',top:'#fff'});
     else{
       fx.sparks(x,y,dir,k.burst?46:big?30:16,h,big?1.2:.9,i*24);fx.burst(x,y,(big?30:19)*z,h,i*24);
       fx.number(x,y-(30+(e.hits.length>1?i%3*13:0))*z,String(q.n),{size:e.hits.length>1?(k.burst?86:big?50:40):k.burst?124:big?66:44,big,wait:i*40,col:u.side==='me'?(big?'#ff7a2c':'#f0a53c'):'#d8342a',top:u.side==='me'?'#fff7dc':'#ffd9cc'});
       if(q.side===2)fx.number(x+30*z,y-16*z,'背击',{size:30,big:true,wait:60,col:'#ffd27a'});
       if(q.broke)fx.number(x-30*z,y-12*z,'打断',{size:32,big:true,wait:160,col:'#9fe3dd'});
     }
     if(q.back){const [x2,y2]=c0();fx.number(x2,y2-30*z,String(q.back),{size:40,wait:220,col:'#7fd0c6'});a.hp=max(0,(a.hp??u.max)-q.back)}
   });
   const parried=e.hits.filter(q=>q.parry);
   if(!e.hits.length)fx.number(ex,ey-20*z,'落空',{size:28,col:'#b9c4c4',top:'#fff'});
   else if(dealt){{const felt=e.hits.filter(q=>!q.held&&q.n);if(felt.length)fx.sound.hit(heavy,u.arm,/(^|-)(dummy|post)$/.test(A.b.foe.id)&&felt.every(q=>q.id==='foe')?'木':'')}const toMe=e.hits.some(q=>X.unit(A,q.id).side==='me');if(heavy)fx.flash(toMe?'#b3261c':'#ffffff',k.burst?.62:.34,k.burst?200:90);else if(toMe)fx.flash('#b3261c',.18,160);fx.shake(k.burst?32:heavy?14:e.hits.length>1?7:4,k.burst?680:heavy?280:150)}
   if(kills&&u.side==='me')fx.sound.ko();
   if(last){v.slow=2.6;look(v,ax,ay-24,1.55);fx.rays(...scr(ax,ay-24),h);fx.sound.ko();fx.flash('#fff',.8,260);await pause(420)}
   await pause(parried.length?170:!dealt?90:k.burst?400:heavy?170:e.hits.length>1?95:70);if(!now)return;   // 顿一下，拳头才有分量
   for(const q of e.hits)v.anim[q.id].flash=0;
   for(const q of parried){await answer(v,u,q.id,e.back.find(b=>b.who===q.id),ux,uy,e.lurch);if(!now)return}
   if(e.hits.length>1&&u.side==='me')fx.number(v.W*.16,v.view*.34,(kills>1?'一扫 ':'连中 ')+(kills>1?kills:e.hits.length)+' 人',{size:54,big:true,ms:1100});
   if(e.heal){const [x,y]=c0();fx.number(x,y-30*z,'+'+e.heal,{size:36,col:'#7fc48f',top:'#f2ffe8'});a.hp=u.hp}
   // 推开、落水、倒地一起走
   const [hx,hy]=e.lurch?mid(...e.lurch):[tx,ty],jobs=e.push.map(p=>shoved(v,p,z)),pushed=new Set(e.push.map(p=>p.who));
   for(const q of e.hits)if(q.dead&&!pushed.has(q.id)&&X.unit(A,q.id).hp<=0)jobs.push(fall(v,q.id,ux||dir*.6,uy));
   if(e.back.some(b=>b.dead)&&u.hp<=0&&!pushed.has(u.id))jobs.push(fall(v,u.id,-ux||-dir*.6,-uy));
   else jobs.push(frames(parried.length?220:150,q=>{if(k.shape!=='突'&&k.shape!=='跃'){a.x+=(hx-a.x)*q*.5;a.y+=(hy-a.y)*q*.5}}));
   await Promise.all(jobs);if(!now)return;
   if(e.leap){const [x0,y0]=mid(...e.to0||e.to),[lx,ly]=mid(...e.leap.at(-1));await frames(190,q=>{a.x=x0+(lx-x0)*out(q);a.y=y0+(ly-y0)*out(q);a.lift=sin(q*PI)*14})}
   a.lift=0;a.pose=null;for(const q of e.hits)if(v.anim[q.id].pose!=null)v.anim[q.id].pose=null;
   snap(v);
 }
 // 还手：往旁边让半步，他收不住脚栽过来，背后亮给你，反手一下。hit 是空的就是够不着，只看他打滑。
 async function answer(v,foe,id,hit,ux,uy,lurch){
   const A=v.A,fx=Fx(),me=X.unit(A,id),m=v.anim[id],f=v.anim[foe.id],mx=m.x,my=m.y,fx0=f.x,fy0=f.y,s=ux<0?-1:1,z=v.k*v.cam.z,near=hypot(mx-f.x,my-f.y)<46,sx=-uy*s*12||0,sy=ux*s*10||0,[ax,ay]=lurch?mid(...lurch):[fx0+ux*(near?4:14),fy0+uy*(near?3:9)],lx0=ax-sx*.5,ly0=ay-sy*.5;                       // 让的那半步，跟来势垂直，往看的人这边让，别躲到他身后去
   f.pose=20;
   await frames(150,q=>{const w=out(q);m.x=mx+sx*w;m.y=my+sy*w;f.x=fx0+(lx0-fx0)*w;f.y=fy0+(ly0-fy0)*w;f.lift=sin(q*PI)*3});if(!now)return;
   foe.dir=X.dirOf(round(-ux*2),round(-uy*2))||0;fx.dust(...place(v,f.x,f.y),z);
   if(!hit){await pause(120);return back()}
   const k=hit.skill,h=hue(v,me,k),[p0,p1]=motion(me,k),dx=f.x-m.x,dy=f.y-m.y,l=hypot(dx,dy)||1,vx=dx/l,vy=dy/l,dir=vx>=0?1:-1,won=A.over==='win'&&hit.dead;
   me.dir=X.dirOf(round(vx*2),round(vy*2));m.pose=p0;await pause(70);if(!now)return;
   fx.sound.swing(me.arm,true);m.pose=p1;const lx=m.x,ly=m.y,go=me.arm==='镖'||l>50?4:max(0,min(11,l-24));
   await frames(60,q=>{m.x=lx+vx*go*q;m.y=ly+vy*go*q});if(!now)return;
   const [cx,cy]=place(v,m.x,m.y-24),[tx,ty]=place(v,f.x,f.y-24);
   if(k.shape==='扇'||me.arm==='刀')fx.slash(cx+vx*14*z,cy+vy*10*z,dir,46*z,h,{a:Math.atan2(vy*.7,vx)-1.5*dir,sweep:3,wide:.36});
   else if(k.shape==='线'||k.shot)fx.thrust(cx+vx*10*z,cy+vy*8*z,tx+vx*26*z,ty+vy*18*z,h,7*z,240);
   f.flash=1;f.hp=max(0,(f.hp??foe.max)-hit.n);
   fx.burst(tx,ty,34*z,h);fx.sparks(tx,ty,dir,34,h,1.25);fx.flash('#fff',.3,90);fx.shake(12,230);fx.sound.hit(true,me.arm);
   fx.number(tx,max(ty-26*z,v.H*.27),String(hit.n),{size:66,big:true,col:'#ff7a2c',top:'#fff7dc'});
   if(won){v.slow=2.6;look(v,f.x,f.y-24,1.55);fx.rays(tx,ty,h);fx.sound.ko();fx.flash('#fff',.8,260);await pause(420)}
   await pause(130);if(!now)return;f.flash=0;
   if(!hit.dead||foe.hp>0){const x1=f.x,y1=f.y;await frames(150,q=>{f.x=x1+vx*13*out(q);f.y=y1+vy*8*out(q)});fx.dust(...place(v,f.x,f.y),z*1.3)}
   await pause(90);return back();
   async function back(){if(!now)return;m.pose=null;const x1=m.x,y1=m.y;await frames(110,q=>{m.x=x1+(mx-x1)*q;m.y=y1+(my-y1)*q})}
 }
 async function shoved(v,p,z){
   const u=X.unit(v.A,p.who),a=v.anim[p.who],x0=a.x,y0=a.y,e=p.path.at(-1),fx=Fx();a.pose=20;
   if(e){const [x1,y1]=mid(...e);await frames(90+55*p.path.length,q=>{a.x=x0+(x1-x0)*out(q);a.y=y0+(y1-y0)*out(q);a.lift=p.wet?sin(q*PI)*20:0})}
   if(!now)return;
   const [x,y]=place(v,a.x,a.y-20);
   if(p.wet){
     fx.splash(...place(v,a.x,a.y),z);fx.sound.splash();fx.number(x,y-24*z,u.hp>0?'落水 '+p.crash:'落水',{size:44,big:true,col:'#6fe0e0'});a.hp=u.hp;
     await frames(420,q=>{a.sink=q});a.sink=0;
     if(u.hp>0&&p.land){const [x2,y2]=mid(...p.land);await frames(260,q=>{a.x+=(x2-a.x)*q;a.y+=(y2-a.y)*q;a.lift=sin(q*PI)*22})}else a.gone=true;
   }else if(p.crash){fx.sound.hit(true);fx.shake(7,160);fx.ring(x,y,34*z,fx.hues.山);fx.number(x,y-20*z,'撞 '+p.crash,{size:36,big:true,col:'#e6bd6a'});a.hp=u.hp;if(p.other){const b=v.anim[p.other],w=X.unit(v.A,p.other);b.hp=w.hp;b.flash=1;setTimeout(()=>b.flash=0,110);if(w.hp<=0)fall(v,p.other,1,0)}}
   if(u.hp<=0&&!a.gone)await fall(v,p.who,1,0);
 }
 async function fall(v,id,ux,uy){
   const a=v.anim[id],x=a.x,y=a.y;if(a.gone)return;a.pose=20;const s=ux>=0?1:-1;
   await frames(460,q=>{a.x=x+ux*46*out(q);a.y=y+uy*20*out(q);a.lift=sin(min(1,q*1.35)*PI)*26;a.spin=s*min(1,q*1.5)*1.5;a.alpha=q>.7?(1-q)/.3:1});
   Fx().dust(...place(v,a.x,a.y),v.k*1.6);a.gone=true;
 }
 function snap(v){for(const u of v.A.units){const a=v.anim[u.id];if(!a||a.gone)continue;if(u.hp<=0){a.gone=true;continue}[a.x,a.y]=mid(u.x,u.y);a.hp=u.hp;a.walk=null}}
 // 把规则里记下的事一件件演出来。画面上的朝向要跟着当时那一下，演完再归位。
 async function perform(v,list){
   v.busy=true;v.plan=null;v.host.querySelector('.cb').dataset.busy='1';
   const dirs=Object.fromEntries(v.A.units.map(u=>[u.id,u.dir]));
   for(const e of list){
     if(now!==v)return;
     const u=e.who&&X.unit(v.A,e.who),a=e.who&&v.anim[e.who];
     if(e.t==='move')await walk(v,e);
     else if(e.t==='act')await strike(v,e);
     else if(e.t==='charge'){watch(v,u,1.12);a.pose=motion(u,e.skill)[0];u.dir=dirs[u.id];Fx().sound.charge();Fx().gather(...place(v,a.x,a.y-24),v.k*v.cam.z,hue(v,u));if(e.tell)v.says.push({id:u.id,text:e.tell,till:performance.now()+2600});await pause(720)}
     else if(e.t==='poise'){a.pose=21;Fx().gather(...place(v,a.x,a.y-24),v.k*v.cam.z,hue(v,u));Fx().call(...place(v,a.x,a.y-78),e.skill.name,hue(v,u));if(e.heal)Fx().number(...place(v,a.x,a.y-60),'+'+e.heal,{size:36,col:'#7fc48f',top:'#f2ffe8'});a.hp=u.hp;await pause(380);a.pose=null}
     else if(e.t==='bleed'){Fx().number(...place(v,a.x,a.y-50),String(e.n),{size:28,col:'#c3423a'});a.hp=u.hp}
     else if(e.t==='phase'){Object.assign(a,{gone:false,alpha:1,spin:0,lift:0,sink:0,hp:u.hp});[a.x,a.y]=mid(u.x,u.y);a.pose=21;watch(v,u,1.3);Fx().flash('#fff',.5,160);Fx().shake(9,300);Fx().ring(...place(v,a.x,a.y-24),150*v.k,Fx().hues.敌);v.says.push({id:u.id,text:e.text,till:performance.now()+3600});await pause(1500);a.pose=null}
   }
   v.slow=0;for(const u of v.A.units)u.dir=dirs[u.id];
   v.busy=false;const box=v.host.querySelector('.cb');if(box){delete box.dataset.busy;delete box.dataset.fight}snap(v);
   for(const u of X.live(v.A))v.anim[u.id].pose=u.charge?motion(u,u.charge.skill)[0]:u.guard?19:null;
 }
 // 己方动过之后：没打完就接着等，轮到对手就一路演到再轮回来。
 async function carry(v,from){
   const watched=async n=>{const list=v.A.events.slice(n);await perform(v,list);if(now===v&&X.learn(v.A,list)){Fx()?.sound.ready?.();tip(v,true)}};
   await watched(from);
   while(now===v&&!v.A.over&&X.cur(v.A).side==='foe'){const n=v.A.events.length;X.think(v.A);await watched(n)}
   if(now!==v)return;
   v.skill=null;v.span=null;refresh(v);
   if(v.A.over){
     // 头目一倒，剩下的撒腿就跑
     const rest=v.A.over==='win'?v.A.units.filter(u=>u.kind==='mob'&&u.side==='foe'&&!v.anim[u.id].gone&&u.hp>0):[];
     if(rest.length){const at=rest.map(u=>{const a=v.anim[u.id],me=v.anim.me,s=a.x<me.x?-1:1;u.dir=s<0?6:2;a.pose=null;return [a,a.x,s]});await frames(620,q=>{for(const [a,x,s] of at){a.x=x+s*120*q*q;a.walk=(q*3)%1;a.alpha=1-max(0,q-.6)/.4}});for(const [a] of at)a.gone=true}
     await pause(420);if(now!==v)return;const o=v.A.story?v.A.over==='win'||v.A.doom:v.A.over==='win'&&!C().options(v.A.b).length;if(o)close(v);v.end=true;hud(v)}
   else{watch(v,X.cur(v.A));hud(v)}
 }
 function refresh(v){
   const u=X.cur(v.A);v.mine=!v.A.over&&u?.side==='me';v.go=v.mine?X.reach(v.A,u):null;v.fig0=v.mine?v.anim[u.id].fig:null;v.plan=null;v.risk=risk(v,u);
   if(v.skill)v.span=spread(v,v.skill);
 }
 // 脚下是红格、手还空着：告诉他站住能还手，还是该走开。借别人的身手打的那场（第一章）先不提，后头才教。
 function risk(v,u){
   const t=v.mine&&!u.acted&&!(v.spec.as&&!v.spec.tutor?.some(q=>q.until==='guard'))&&X.threat(v.A,u);if(!t)return null;
   return {by:t.by,can:t.can,spent:t.spent,n:t.can?X.riposte(v.A,u,X.unit(v.A,t.by))?.n:0};
 }
 // 这一手从脚下能够到的所有格子
 function spread(v,k){const u=X.cur(v.A),s=new Map();for(let y=0;y<X.H;y++)for(let x=0;x<X.W;x++){if(['点','团','跃'].includes(k.shape)){const q=X.area(v.A,u,{...k,shape:k.shape==='跃'?'点':k.shape,near:k.near||1},x,y);if(q)s.set(x+','+y,[x,y])}}
   if(!s.size)for(const [i,j] of X.ways)for(const q of X.area(v.A,u,k,u.x+i,u.y+j)||[])s.set(q.join(),q);return [...s.values()]}
 // 点了人却够不着：找一个走得到、打得着、最占便宜的位置。
 function approach(v,k,t){
   const u=X.cur(v.A),here={x:u.x,y:u.y},f=X.forecast(v.A,u,k,t.x,t.y);if(f?.hits.some(h=>h.id===t.id))return {f,aim:[t.x,t.y]};
   if(u.acted)return null;
   let best=null;for(const [key,d] of v.go.cells){const [x,y]=key.split(',').map(Number),g=X.forecast(v.A,u,k,t.x,t.y,{x,y});if(!g?.hits.some(h=>h.id===t.id))continue;const s=g.hits.reduce((n,h)=>n+h.n,0)-d*.25;if(!best||s>best.s)best={s,f:g,aim:[t.x,t.y],path:v.go.path(x,y)}}
   return best;
 }
 function hover(v,x,y){
   if(v.busy||!v.mine||v.end||v.ask||v.pick)return;
   v.at=[x,y];const u=X.cur(v.A),t=X.at(v.A,x,y),foe=t&&t.side!==u.side;v.plan=null;
   const k=v.skill||X.skills(v.A,u).find(q=>!q.free&&!X.blocked(v.A,u,q));
   if(foe&&k&&!u.acted||foe&&v.skill)v.plan=approach(v,k,t);
   else if(v.skill){const f=X.forecast(v.A,u,v.skill,x,y);if(f)v.plan={f,aim:[x,y]}}
   else if(v.go.cells.has(x+','+y)&&(x!==u.x||y!==u.y))v.plan={path:v.go.path(x,y),walk:[x,y]};
   if(v.plan&&k)v.plan.k=k;
   info(v,t||null);
   v.host.querySelector('.cb-scene').style.cursor=v.plan?.f?'crosshair':v.plan?'pointer':'default';
 }
 async function click(v,x,y){
   if(v.busy||!v.mine||v.pick||v.ask||v.end)return;hover(v,x,y);
   const p=v.plan,u=X.cur(v.A),n=v.A.events.length;
   if(!p){if(v.skill)note(v,'这一手够不着那里');else if(X.at(v.A,x,y)?.side==='foe')note(v,u.acted?'这回合已出过手，按空格收势':'太远了，先走近些');return}
   if(p.f&&!p.f.hits.length)return note(v,'那几格里没有人');
   if(p.path?.length)X.move(v.A,u,...p.path.at(-1));
   if(p.f){v.busy=true;X.act(v.A,u,p.k,...p.aim)}
   await done(v,n);
 }
 async function done(v,n){
   const u=X.cur(v.A);v.skill=null;v.span=null;
   if(!v.A.over&&u&&u.side==='me'&&u.acted&&u.move<2){X.finish(v.A)}
   await carry(v,n);
 }
 async function step(v,dx,dy){
   if(v.busy||!v.mine||v.skill||v.pick||v.ask||v.end)return;const u=X.cur(v.A),x=u.x+dx,y=u.y+dy,t=X.at(v.A,x,y);
   if(t&&t.side!==u.side)return click(v,x,y);
   if(!v.go.cells.has(x+','+y))return note(v,u.move<2?'这回合走不动了':'那边走不通');
   const n=v.A.events.length;X.move(v.A,u,x,y);await done(v,n);
 }
 async function rest(v){if(v.busy||!v.mine)return;const n=v.A.events.length;X.finish(v.A,true);await carry(v,n)}
 function choose(v,i){
   if(v.busy||!v.mine)return;const u=X.cur(v.A),k=X.skills(v.A,u)[i];if(!k)return;
   const why=X.blocked(v.A,u,k);if(why)return note(v,k.name+'：'+why);
   if(k.shape==='自')return act(v,k);
   if(v.skill?.id===k.id){if(k.shape==='圈')return act(v,k);v.skill=null;v.span=null}
   else{v.skill=k;v.span=spread(v,k);if(k.shape==='圈'){const f=X.forecast(v.A,u,k,u.x,u.y);v.plan={f,k,aim:[u.x,u.y]};hud(v);v.plan={f,k,aim:[u.x,u.y]};return note(v,k.name+'：再按一次就出手')}}
   hud(v);if(v.at)hover(v,...v.at);
 }
 async function act(v,k){const u=X.cur(v.A),n=v.A.events.length;const e=X.act(v.A,u,k,u.x,u.y);if(!e)return note(v,v.A.note||'够不着');await done(v,n)}

 // —— 界面 ——
 function note(v,text){v.msg=text;const el=v.host.querySelector('.cb-note');if(el)el.textContent=text}
 // 射程小图：站在下边中间，看这一手打到哪些格
 function chart(k){
   const n=7,on=new Set(),dim=new Set(),me=[3,k.shape==='圈'||k.shape==='自'?3:5],far=min(k.far||0,k.shape==='圈'?3:5),put=(s,x,y)=>s.add((me[0]+x)+','+(me[1]+y));
   if(k.shape==='自')put(on,0,0);
   else if(k.shape==='圈')for(let y=-far;y<=far;y++)for(let x=-far;x<=far;x++)(x||y)&&hypot(x,y)<3.7&&put(on,x,y);
   else if(k.shape==='线'||k.shape==='突')for(let i=1;i<=far;i++)put(on,0,-i);
   else if(k.shape==='扇')for(let i=1;i<=far;i++)for(const x of [-1,0,1])put(on,i>1?x*i:x,-i),i>1&&put(on,x,-i);
   else{for(let y=-5;y<=1;y++)for(let x=-3;x<=3;x++){const d=round(hypot(x,y));if(d>=(k.near||1)&&d<=far)put(dim,x,y)}if(k.shape==='团')for(let y=-4;y<=-2;y++)for(const x of [-1,0,1])put(on,x,y);else put(on,0,-min(far,max(k.near||1,far>1?4:1)))}
   let r='';for(let y=0;y<n;y++)for(let x=0;x<n;x++){const q=x+','+y,m=x===me[0]&&y===me[1];if(m||on.has(q)||dim.has(q))r+='<rect x="'+(x*4+.5)+'" y="'+(y*4+.5)+'" width="3" height="3" fill="'+(on.has(q)?'#f08a4a':m?'#8fd0c4':'#f3e4c055')+'"/>'}
   return '<svg viewBox="0 0 28 28" aria-hidden="true">'+r+'</svg>';
 }
 // 招式的图：小人正使这一招的样子，带着兵器和那一道光
 function paintPics(v){
   const A=v.A,u=X.cur(A),fig=v.anim[u?.id]?.fig;if(!fig||!v.mine)return;
   const list=X.skills(A,u);
   for(const el of v.host.querySelectorAll('.cb-pic')){
     const k=el.dataset.pic==='burst'?list.find(q=>q.burst):list[+el.dataset.pic];if(!k)continue;
     const c=el.getContext('2d'),h=hue(v,u,k),W=el.width,H=el.height,x=W/2-(k.shape==='圈'?0:8),y=H-9;c.clearRect(0,0,W,H);
     const g=c.createRadialGradient(x+8,y-26,3,x+8,y-26,W*.62);g.addColorStop(0,h[2]);g.addColorStop(1,'#14131a');c.fillStyle=g;c.fillRect(0,0,W,H);
     c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
     const arc=(r,a,b,w,ry=.62)=>{for(const [col,q,al] of [[h[2],2.4,.8],[h[1],1.4,.9],[h[0],.5,1]]){c.globalAlpha=al;c.strokeStyle=col;c.lineWidth=w*q;c.beginPath();c.ellipse(x+4,y-23,r,r*ry,0,a,b);c.stroke()}};
     const line=(x0,y0,x1,y1,w)=>{for(const [col,q,al] of [[h[2],2.6,.8],[h[1],1.5,.9],[h[0],.6,1]]){c.globalAlpha=al;c.fillStyle=col;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1-8,y1-w*q);c.lineTo(x1,y1);c.lineTo(x1-8,y1+w*q);c.fill()}};
     if(k.burst){for(let i=0;i<16;i++){const a=i/16*2*PI+.1;c.globalAlpha=.5;c.fillStyle=h[i%2];c.beginPath();c.moveTo(x+cos(a)*10,y-24+sin(a)*10);c.lineTo(x+cos(a-.06)*W,y-24+sin(a-.06)*W);c.lineTo(x+cos(a+.06)*W,y-24+sin(a+.06)*W);c.fill()}arc(29,.2,5.4,3.4,.8)}
     else if(k.shape==='圈')arc(28,-.4,5,2.6);
     else if(k.shape==='扇')arc(28,-1.5,1.35,3.2,.95);
     else if(k.shape==='线'||k.shape==='突')line(x-6,y-24,W-3,y-24,3.4);
     else if(k.shape==='跃')arc(26,-2.9,.3,2.6,1);
     else{for(let i=0;i<8;i++){const a=i/8*2*PI+.3,r=i%2?9:15;line(W-17,y-27,W-17+cos(a)*r+6,y-27+sin(a)*r,.9)}}
     c.restore();
     // 有的收势里竹篙正好冲着人看不见，换成起手那一格
     const [p0,p1]=motion(u,k),long=p=>{const q=fig.holds[p*8+2];return q?hypot(q[2],q[3]):0},pose=['剑','刀','枪','棍'].includes(u.arm)&&long(p0)>long(p1)*1.4?p0:p1;
     sprite(c,{dir:2,arm:u.arm,st:{}},{fig,x,y,pose});
   }
 }
 const face=(v,u)=>Figures.portrait(v.anim[u.id].look);
 function hud(v){
   const A=v.A,b=A.b,box=v.host.querySelector('.cb');if(!box)return;
   const u=v.mine?X.cur(A):X.unit(A,'me'),me=X.unit(A,'me');
   box.querySelector('.cb-round').textContent='第 '+A.turn+' 回合';
   box.querySelector('.cb-order').innerHTML=[A.now,...A.queue].map(id=>X.unit(A,id)).filter(q=>q?.hp>0).map((q,i)=>'<i class="cb-'+q.side+(i?'':' cb-on')+'" title="'+esc(q.name)+'"><img alt="" src="'+face(v,q)+'"></i>').join('');
   const pips=(n,m)=>'●'.repeat(n)+'○'.repeat(max(0,m-n));
   const list=v.mine?X.skills(A,u):[];
   box.querySelector('.cb-hud').innerHTML=v.end?ending(v):v.ask?'<div class="cb-end"><p>就此收手？</p><div class="cb-ways">'+way('stay','接着打',1)+way('leave',b.drill?'收势':'认输退出',2)+'</div></div>':
     '<div class="cb-who"><img alt="" src="'+face(v,u)+'"><div><h2>'+esc(u.name)+'<small>'+X.arms[u.arm].name+'</small></h2><div class="cb-hp" title="气势"><i style="width:'+u.hp/u.max*100+'%"></i><b>'+u.hp+' / '+u.max+'</b></div><p class="cb-qi">'+(A.plain&&!list.some(k=>k.cost)?'':'气 '+pips(u.qi||0,u.qiMax||0)+'　')+'步 '+floor((u.move||0)/2)+'</p></div></div>'+
     '<div class="cb-acts">'+list.map((k,i)=>{if(k.burst)return '';const why=X.blocked(A,u,k);return '<button data-cb="k'+i+'" class="'+(v.skill?.id===k.id?'cb-sel':'')+'"'+(why?' data-off="'+esc(why)+'"':'')+'><span class="cb-no">'+(i+1)+'</span>'+'<canvas class="cb-pic" data-pic="'+i+'" width="72" height="64"></canvas>'+chart(k)+'<strong>'+esc(k.name)+'</strong><small>'+(why||(k.cost?'气 '+k.cost:A.plain?'':'不耗气'))+'</small></button>'}).join('')+'</div>'+
     '<div class="cb-more">'+(u.kind==='hero'&&!A.plain?'<button data-cb="burst" class="cb-burst'+(b.me.rage>=100?' cb-full':'')+'" style="--rage:'+b.me.rage+'%"><canvas class="cb-pic" data-pic="burst" width="80" height="72"></canvas><span class="cb-no">F</span><strong>'+esc(b.me.burst||'大江东去')+'</strong><small>'+(b.me.rage>=100?'绝招！':'怒气 '+round(b.me.rage))+'</small></button>':'')+
       '<div><button data-cb="rest"'+(v.risk?.can?' class="cb-riposte"':'')+'><span class="cb-no">空格</span>'+(A.plain?'歇一下':u.acted?'收势':v.risk?.can?'还手':'架住')+(u.spent&&!A.plain&&!u.acted?'<i class="cb-spent">还手 '+u.spent+'</i>':'')+'</button>'+(b.salve&&u.kind==='hero'&&!A.plain?'<button data-cb="salve"><span class="cb-no">R</span>敷药</button>':'')+'<button data-cb="yield">'+(b.drill?'收势离开':'认输')+'</button></div></div>';
   if(!v.end&&!v.ask)note(v,v.skill?v.skill.name+'：'+v.skill.desc:v.mine?u.acted?'打完了还能走两步，空格收势':v.risk?v.risk.can?(v.risk.n?'他直着打过来。站住别动，按空格还手':'他直着打过来。站住别动，按空格让开，太远还不了手'):v.risk.spent?'刚还过手，还得缓 '+v.risk.spent+' 回合。快走出红格':A.plain?'他攒足了劲要打你。快走出红格':'他要横扫一片，站着还不了手。快走出红格':A.turn===1?'点地走过去，点人就出手。绕到背后打更疼':A.log.at(-1)||'':'');
   paintPics(v);info(v,null);tip(v);
 }
 function info(v,t){
   const el=v.host.querySelector('.cb-info');if(!el)return;
   const q=v.hot||v.skill;
   if(t&&t.side==='foe'){const a=X.arms[t.arm];el.innerHTML='<b>'+esc(t.name)+'</b><span>'+a.name+' · 一回合走 '+floor(X.steps(t)/2)+' 格</span><span>'+a.note+'</span>'+(t.kind==='boss'&&v.A.b.known&&v.A.b.foe.temper?'<span>札记：'+esc(v.A.b.foe.temper)+'</span>':'');el.hidden=false}
   else if(q){el.innerHTML='<b>'+esc(q.name)+'</b><span>'+esc(q.desc||'')+'</span><span>'+[q.pow?'力道 '+round(q.pow*(q.hits||1)):'',q.cost?'耗气 '+q.cost:'',q.cd?'隔 '+q.cd+' 回合':''].filter(Boolean).join(' · ')+'</span>';el.hidden=false}
   else el.hidden=true;
 }
 const way=(id,text,n,hint='')=>'<button data-cb="way:'+id+'"><span class="cb-no">'+n+'</span><strong>'+esc(text)+'</strong>'+(hint?'<small>'+esc(hint)+'</small>':'')+'</button>';
 function ending(v){
   if(v.rows&&v.A.story)return '<div class="cb-end"><h3>'+(v.A.over!=='win'?'打不过':v.A.tutor&&v.A.b.spar?'学会了':'胜')+'</h3><p>'+esc((v.A.over==='win'?v.spec.won:v.spec.lost)||'')+'</p><div class="cb-ways">'+way('done','继续',1)+'</div></div>';
   const b=v.A.b,win=b.over==='win';
   if(v.rows)return '<div class="cb-end"><h3>'+(win?'胜':b.over==='lose'?'负':'收手')+'</h3>'+v.rows.map(r=>'<p>'+esc(r)+'</p>').join('')+'<div class="cb-ways">'+way('done','继续',1)+'</div></div>';
   if(win)return '<div class="cb-end"><h3>胜</h3><p>'+esc(b.foe.fall||b.foe.name+'撑着膝盖，没再站起来的意思。')+'</p><div class="cb-ways">'+C().options(b).map((o,i)=>way('o'+i,o.text,i+1,o.hint)).join('')+'</div></div>';
   return '<div class="cb-end"><h3>负</h3><p>'+(b.spar?'你输了半招。':'你单膝着地，眼前发黑。')+'</p><p class="cb-habit">'+esc(b.foe.temper)+'</p><div class="cb-ways">'+way('again','喘口气，再来',1,'从头打过')+way('accept',b.spar?'认了这半招':'认下这一场',2,b.spar?'':v.A.story?'':'会带伤，也折声望')+'</div></div>';
 }
 // 教学的提示：一次一句，学会了闪一下再换下一句
 function tip(v,fresh){
   const el=v.host.querySelector('.cb-tip'),q=X.lesson(v.A),box=v.host.querySelector('.cb');if(!el)return;
   el.hidden=!q||v.end;box.dataset.lesson=q?.until||'';
   if(q)el.innerHTML='<b>'+(v.A.step+1)+' / '+v.A.tutor.length+'</b>'+esc(q.say);
   // 提示要是压着谁的头，就挪到下面去
   el.classList.remove('cb-low');box.style.setProperty('--hud',(box.querySelector('.cb-hud')?.offsetHeight||130)+'px');
   if(q&&v.W){const cam={...v,cam:v.aim},b=el.offsetTop+el.offsetHeight,l=el.offsetLeft-el.offsetWidth/2;el.classList.toggle('cb-low',X.live(v.A).some(u=>{const [x,y]=mid(u.x,u.y),[px,py]=place(cam,x,y-60);return py-26<b&&px>l-40&&px<l+el.offsetWidth+40}))}
   if(fresh&&!still()){el.classList.remove('cb-new');void el.offsetWidth;el.classList.add('cb-new');Fx()?.number?.(v.W/2,v.view*.36,'对了！',{size:52,big:true,ms:900,col:'#ffb545',top:'#fff7dc'})}
 }
 // 上场前挑兵器
 function rack(v){
   const A=v.A,u=X.unit(A,'me'),el=v.host.querySelector('.cb-rack');if(!v.pick){el.hidden=true;return}
   el.hidden=false;el.innerHTML='<h2>拿什么上</h2><p><span>'+esc(A.b.foe.name)+'使'+X.arms[X.unit(A,'foe').arm].name+'。</span><span>'+X.arms[X.unit(A,'foe').arm].note+'</span></p><div class="cb-rows">'+A.mine.map((k,i)=>'<button data-cb="arm:'+k+'" class="'+(u.arm===k?'cb-sel':'')+'"><span class="cb-no">'+(i+1)+'</span>'+chart(X.arms[k].skills[0])+'<strong>'+X.arms[k].name+'</strong><small>'+X.arms[k].note+'</small></button>').join('')+'</div><button class="cb-go" data-cb="go"><span class="cb-no">空格</span>上场</button>';
 }
 function render(v){
   const A=v.A;
   v.host.innerHTML='<section class="cb" role="dialog" aria-label="'+esc(A.b.title||'交手')+'"><canvas class="cb-scene"></canvas><header class="cb-top"><b>'+esc(A.b.title||(A.b.spar?'切磋':'交手'))+'</b><span class="cb-round"></span><span class="cb-order"></span></header><p class="cb-note" role="status"></p><p class="cb-tip" role="status" hidden></p><aside class="cb-info" hidden></aside><div class="cb-rack" hidden></div><footer class="cb-hud"></footer></section>';
   if(!reduced.matches)Fx()?.mount(v.host.querySelector('.cb'));
   const el=v.host.querySelector('.cb-scene');
   el.onmousemove=e=>{const r=el.getBoundingClientRect();hover(v,...cellAt(v,e.clientX-r.left,e.clientY-r.top))};
   el.onclick=e=>{const r=el.getBoundingClientRect();click(v,...cellAt(v,e.clientX-r.left,e.clientY-r.top))};
   el.oncontextmenu=e=>{e.preventDefault();if(v.skill){v.skill=v.span=v.plan=null;hud(v)}};
   refresh(v);hud(v);rack(v);fit(v);watch(v,X.cur(A));Object.assign(v.cam,v.aim);
 }
 function press(id){
   const v=now;if(!v)return;
   if(id.startsWith('way:'))return pickWay(v,id.slice(4));
   if(id.startsWith('arm:')){X.hold(v.A,id.slice(4));refresh(v);hud(v);return rack(v)}
   if(id==='go'){if(!v.pick)return;v.pick=false;rack(v);hud(v);return void meet(v)}
   if(v.pick&&id!=='yield'||v.end||v.ask||v.busy)return;
   if(id==='yield'){v.pick=false;rack(v);v.ask=true;return hud(v)}
   if(id==='rest')return rest(v);
   if(id==='burst'){return choose(v,X.skills(v.A,X.cur(v.A)).findIndex(k=>k.burst))}
   if(id==='salve'){const n=v.A.events.length;if(X.salve(v.A))done(v,n);else note(v,'这回合已经腾不出手');return}
   if(/^k\d+$/.test(id))choose(v,+id.slice(1));
 }
 // 亮相：两张脸斜着切进来，报名号和兵器，然后开打
 async function meet(v){
   const A=v.A,box=v.host.querySelector('.cb'),me=X.unit(A,'me'),foe=X.unit(A,'foe');
   if(!still()&&v.spec.meet!==false){
     const card=(u,c)=>'<figure class="cb-vs-'+c+'"><img alt="" src="'+Figures.bust(v.anim[u.id].look)+'"><figcaption>'+esc(u.name)+'<small>'+X.arms[u.arm].name+'</small></figcaption></figure>';
     v.busy=true;const el=document.createElement('div');el.className='cb-vs';el.innerHTML=card(me,'me')+card(foe,'foe');box.append(el);Fx()?.sound.ready();
     await new Promise(ok=>{v.skip=ok;el.onclick=ok;setTimeout(ok,1500)});v.skip=null;el.classList.add('cb-vs-out');setTimeout(()=>el.remove(),260);if(now!==v)return;v.busy=false;
   }
   if(X.cur(A).side==='foe')carry(v,A.events.length);
 }
 function close(v,choice){v.rows=X.settle(v.w,v.A,choice);if(typeof persist==='function')persist()}
 function pickWay(v,id){
   if(id==='stay'){v.ask=false;return hud(v)}
   if(id==='leave'){v.ask=false;X.yieldUp(v.A);close(v);return leave(v)}
   if(id==='again'){begin(v,true).then(()=>{render(v);if(X.cur(v.A).side==='foe')carry(v,v.A.events.length)});return}
   if(id==='accept'){close(v);return hud(v)}
   if(id==='done')return leave(v);
   const o=v.A.over==='win'&&!v.rows&&C().options(v.A.b)[+id.slice(1)];if(o){close(v,o.id);hud(v)}
 }
 function leave(v){
   now=null;Fx()?.unmount();removeEventListener('resize',v.resize);v.host.removeEventListener('click',v.click);v.host.removeEventListener('mouseover',v.over);
   if(!v.spec.hold&&typeof closeBook==='function')closeBook();   // 剧情里的架停在最后一帧，等幕布盖上再换
   v.done(v.A.over);
 }
 async function begin(v,again){
   const hero=typeof lifepath!=='undefined'&&typeof s!=='undefined'&&s?lifepath.info(s)?.hero:null,as=v.spec.as,arm=again?X.unit(v.A,'me').arm:v.spec.arm;
   const A=X.create(v.w,{...v.spec,arm,name:as?.name||hero?.name||'沈渡'});if(again)A.b.known=true;
   Object.assign(v,{A,rows:null,ask:false,end:false,busy:false,skill:null,span:null,plan:null,shots:[],says:[],anim:{},cam:{x:SW/2,y:SH/2,z:1},aim:{x:SW/2,y:SH/2,z:1},pick:!again&&!A.story&&v.spec.rack!==false&&A.mine.length>1});
   // 样貌跟对白里的脸同出一处，免得说话是一人、动手又是一人。
   for(const u of A.units){
     const look=u.kind==='hero'?as?.look||Figures.resolve('我'):u.skin==='echo'?'echo':u.kind==='mob'?u.skin:Figures.resolve?.(u.name)||u.skin,[x,y]=mid(u.x,u.y);
     v.anim[u.id]={x,y,hp:u.hp,look:kin[look]||look};figure(look).then(f=>{v.anim[u.id].fig=f;if(u.id===A.now){v.fig0=f;paintPics(v)}});
   }
   pic('assets/scene/stage/'+A.scene+'.png').then(i=>v.bg=i);
 }
 function start(host,w,spec={}){
   return new Promise(done=>{
     const v=now={host,w,spec:typeof spec==='string'?{foe:spec}:spec,done};
     v.click=ev=>{const t=ev.target.closest('[data-cb]');if(t&&!t.disabled){ev.stopPropagation();press(t.dataset.cb)}};
     v.over=ev=>{const t=ev.target.closest('[data-cb^="k"],[data-cb=burst]');if(!v.A||!v.mine)return;const k=t&&(t.dataset.cb==='burst'?X.skills(v.A,X.cur(v.A)).find(q=>q.burst):X.skills(v.A,X.cur(v.A))[+t.dataset.cb.slice(1)]);if(k!==v.hot){v.hot=k||null;info(v,null)}};
     v.resize=()=>fit(v);
     host.addEventListener('click',v.click);host.addEventListener('mouseover',v.over);addEventListener('resize',v.resize);
     begin(v).then(()=>{render(v);loop(v);if(!v.pick)meet(v)});
   });
 }
 const arrows={arrowup:[0,-1],w:[0,-1],arrowdown:[0,1],s:[0,1],arrowleft:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0]};
 function key(ev){
   const v=now;if(!v?.A)return;
   if(v.skip){ev.preventDefault();return v.skip()}
   const k=ev.key.toLowerCase(),ways=[...v.host.querySelectorAll('.cb-ways button')],num=/^[1-9]$/.test(k)?+k-1:-1;
   if(ways.length){const i=num>=0?num:k==='enter'&&ways.length===1?0:-1;if(k==='escape'&&v.ask){ev.preventDefault();return press('way:stay')}if(ways[i]){ev.preventDefault();press(ways[i].dataset.cb)}return}
   if(v.pick){if(num>=0&&v.A.mine[num]){ev.preventDefault();return press('arm:'+v.A.mine[num])}if(k===' '||k==='enter'){ev.preventDefault();return press('go')}}
   if(arrows[k]){ev.preventDefault();return step(v,...arrows[k])}
   if(num>=0){ev.preventDefault();return press('k'+num)}
   if(k===' '||k==='enter'){ev.preventDefault();return press('rest')}
   if(k==='f'||k==='r'){ev.preventDefault();return press(k==='f'?'burst':'salve')}
   if(k==='escape'){ev.preventDefault();if(v.skill){v.skill=v.span=v.plan=null;return hud(v)}press('yield')}
 }
 return {weapon,start,key,state:()=>now?.A,view:()=>now};
})();
globalThis.SagaCombatView=SagaCombatView;
