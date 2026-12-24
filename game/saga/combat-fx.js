'use strict';
// 交手的特效与声响。盖在整个战斗画面上，不碰账目，也不挡鼠标。
const CombatFx=(()=>{
 const {sin,cos,PI,min,max,random,round}=Math;
 const hues={雪:['#ffffff','#a9dcff','#4d8fd0'],花:['#fff2f4','#ff9db8','#c23a64'],灯:['#fff6d0','#ffb347','#c2461c'],剑:['#ffffff','#c9f5e2','#3aa58a'],山:['#fff3cf','#e6bd6a','#8a5a24'],水:['#f2fffd','#6fe0e0','#1b7f96'],刀:['#fff6e6','#ffb36a','#b8481c'],枪:['#fffbe8','#ffd75e','#b5301f'],棍:['#f7ffe4','#b9e07a','#4f7a2c'],拳:['#fff4e0','#ffa25c','#8a3f1c'],镖:['#f6f0ff','#bfa4ff','#5a3c9e'],敌:['#ffe9d8','#ff7a52','#a3221c']};
 let cv,c,list=[],raf=0,W=0,H=0,box=null;
 function mount(root){
   unmount();box=root;cv=document.createElement('canvas');cv.className='cb-fx';cv.setAttribute('aria-hidden','true');root.append(cv);fit()}
 function fit(){if(!cv)return;const d=min(1.5,devicePixelRatio||1);W=box.clientWidth;H=box.clientHeight;cv.width=W*d;cv.height=H*d;c=cv.getContext('2d');c.setTransform(d,0,0,d,0,0)}
 function unmount(){cancelAnimationFrame(raf);raf=0;list=[];cv?.remove();cv=null}
 function add(ms,draw,wait=0){if(!cv)return;list.push({t:performance.now()+wait,ms,draw});raf||=requestAnimationFrame(tick)}
 function tick(now){
   raf=0;if(!cv)return;c.clearRect(0,0,W,H);
   list=list.filter(e=>now-e.t<e.ms);
   for(const e of list)if(now>=e.t){c.save();e.draw((now-e.t)/e.ms);c.restore()}
   if(list.length)raf=requestAnimationFrame(tick)}
 const out=u=>1-(1-u)**3;
 // 一弯刀光：内外两弧围成的月牙，先铺色晕再压白芯
 function moon(x,y,r,a,sweep,u,k,wide=.27){
   const head=min(1,u/.35),tail=max(0,(u-.25)/.75),A=a+sweep*out(tail),B=a+sweep*out(head),fade=1-tail*tail;
   c.globalCompositeOperation='lighter';
   for(const [col,w,al,bl] of [[k[2],1.25,.5,28],[k[1],1,.75,14],[k[0],.55,1,4]]){
     c.globalAlpha=al*fade;c.fillStyle=col;c.shadowColor=k[1];c.shadowBlur=bl;c.beginPath();
     const n=26,q=[];for(let i=0;i<=n;i++){const v=i/n,t=A+(B-A)*v,g=r*wide*w*sin(PI*Math.pow(v,1.7))*.5;c.lineTo(x+cos(t)*(r+g*.35),y+sin(t)*(r+g*.35)*.72);q.push([x+cos(t)*(r-g),y+sin(t)*(r-g)*.72])}
     q.reverse().forEach(p=>c.lineTo(...p));c.closePath();c.fill()}
 }
 function slash(x,y,dir,size,k,o={}){const a=o.a??(dir>0?-2.1:PI+2.1),s=(o.sweep??2.7)*dir;add(o.ms||330,u=>moon(x-dir*size*.45,y,size,a,s,u,k,o.wide),o.wait)}
 function sparks(x,y,dir,n,k,power=1,wait=0){
   const p=Array.from({length:n},()=>{const a=(random()-.5)*2.4,v=(120+random()*520)*power;return [cos(a)*v*dir,sin(a)*v-90,1+random()*2.6,random()<.4?k[0]:k[1],.5+random()*.5]});
   add(620,u=>{c.globalCompositeOperation='lighter';c.lineCap='round';for(const [vx,vy,w,col,l] of p){const t=u*.62/l;if(t>.62)continue;const f=1-t/.62,X=x+vx*t*(1-t*.5),Y=y+vy*t+520*t*t;c.globalAlpha=f;c.strokeStyle=col;c.lineWidth=w*f+.4;c.beginPath();c.moveTo(X,Y);c.lineTo(X-vx*.035*f,Y-(vy+900*t)*.035*f);c.stroke()}},wait)}
 function ring(x,y,r,k,wait=0){add(380,u=>{const q=out(u);c.globalCompositeOperation='lighter';c.globalAlpha=(1-u)*.9;c.strokeStyle=k[1];c.shadowColor=k[1];c.shadowBlur=18;c.lineWidth=12*(1-u)+1;c.beginPath();c.ellipse(x,y,r*q,r*q*.62,0,0,7);c.stroke();
   if(u<.3){const g=c.createRadialGradient(x,y,0,x,y,r*.7);g.addColorStop(0,'#ffffff');g.addColorStop(.35,k[1]);g.addColorStop(1,'transparent');c.globalAlpha=1-u/.3;c.fillStyle=g;c.beginPath();c.arc(x,y,r*.7,0,7);c.fill()}},wait)}
 // 一线直刺：中间白，两头收尖
 function thrust(x0,y0,x1,y1,k,w,ms=240){const l=Math.hypot(x1-x0,y1-y0)||1,nx=-(y1-y0)/l,ny=(x1-x0)/l;add(ms,u=>{const h=out(min(1,u/.3)),t=max(0,(u-.35)/.65)**1.4,p=q=>[x0+(x1-x0)*q,y0+(y1-y0)*q];c.globalCompositeOperation='lighter';for(const [col,z,a] of [[k[2],2.4,.55],[k[1],1.3,.8],[k[0],.5,1]]){const A=p(t*h),B=p(h),m=p(t*h+(h-t*h)*.72),r=w*z*(1-u*.7);c.globalAlpha=a*(1-u*u);c.fillStyle=col;c.shadowColor=k[1];c.shadowBlur=12;c.beginPath();c.moveTo(...A);c.lineTo(m[0]+nx*r,m[1]+ny*r);c.lineTo(...B);c.lineTo(m[0]-nx*r,m[1]-ny*r);c.fill()}})}
 // 看准了：一横一竖两道细长的亮光，中间一点白
 function glint(x,y,r,k){add(260,u=>{const q=out(min(1,u/.35)),w=r*.075*(1-u);c.globalCompositeOperation='lighter';c.translate(x,y);c.rotate(-.28);c.shadowColor=k[1];c.shadowBlur=16;for(const [a,b] of [[r*1.5*q,w],[w,r*.8*q]])for(const [col,z] of [[k[1],1.8],[k[0],.8]]){c.globalAlpha=1-u*u;c.fillStyle=col;c.beginPath();c.ellipse(0,0,a,max(.6,b*z),0,0,7);if(a<b){c.beginPath();c.ellipse(0,0,max(.6,a*z),b,0,0,7)}c.fill()}})}
 // 转身一圈的弧光，压扁了贴着地
 function spin(x,y,r,k,ms=340,wait=0){add(ms,u=>{const a=-1.2+out(u)*8.2,f=1-u*u;c.globalCompositeOperation='lighter';c.translate(x,y);c.scale(1,.58);c.lineCap='round';for(const [col,w,al] of [[k[2],.34,.5],[k[1],.18,.8],[k[0],.06,1]]){for(let i=0;i<14;i++){const s=i/14;c.globalAlpha=al*f*s;c.strokeStyle=col;c.lineWidth=r*w*s;c.beginPath();c.arc(0,0,r*(.72+.2*u),a-3.6+s*3.6,a-3.6+(s+.09)*3.6);c.stroke()}}},wait)}
 // 打中那一下的星芒
 function burst(x,y,r,k,wait=0){const n=9,p=Array.from({length:n},(_,i)=>[i/n*2*PI+random()*.5,.55+random()*.75]);add(190,u=>{c.globalCompositeOperation='lighter';c.translate(x,y);const q=.5+.7*out(u);for(const [col,z,a] of [[k[1],1.25,.7],[k[0],.8,1]]){c.globalAlpha=a*(1-u*u);c.fillStyle=col;c.beginPath();p.forEach(([an,l],i)=>{const b=an+PI/n;c.lineTo(cos(an)*r*l*q*z*1.7,sin(an)*r*l*q*z*1.7);c.lineTo(cos(b)*r*.34*z,sin(b)*r*.34*z)});c.fill()}},wait)}
 function dust(x,y,s){const p=Array.from({length:7},()=>[(random()-.5)*16*s,-random()*6*s,(1.4+random()*2.4)*s]);add(360,u=>{c.fillStyle='#cbb896';for(const [a,b,r] of p){c.globalAlpha=.34*(1-u);c.fillRect(round((x+a*(.5+u))/3)*3,round((y+b*(.3+u))/3)*3,r*(1+u*.6),r*(1+u*.6)*.7)}})}
 function splash(x,y,s){const p=Array.from({length:30},()=>[(random()-.5)*120*s*.5,-(60+random()*150)*s*.5,(1.2+random()*2.6)*s*.6]);add(760,u=>{const t=u*.76;for(const [vx,vy,r] of p){c.globalAlpha=(1-u)*.95;c.fillStyle=r>1.6*s?'#e9fbf8':'#7fd0d2';c.fillRect(x+vx*t,y+vy*t+190*s*t*t,r,r*1.4)}c.globalAlpha=(1-u)*.9;c.strokeStyle='#d8f4f0';for(const q of [0,.22]){const w=max(0,u-q);if(w){c.lineWidth=2.4*(1-w);c.beginPath();c.ellipse(x,y,46*s*w,17*s*w,0,0,7);c.stroke()}}})}
 // 气往身上收
 function gather(x,y,s,k){const p=Array.from({length:22},()=>[random()*2*PI,(24+random()*34)*s,random()*.4]);add(640,u=>{c.globalCompositeOperation='lighter';for(const [a,r,d] of p){const q=min(1,max(0,(u-d)/.6));if(!q||q===1)continue;const l=r*(1-q*q);c.globalAlpha=sin(q*PI);c.strokeStyle=k[1];c.lineWidth=1.4*s*.6;c.beginPath();c.moveTo(x+cos(a)*l,y+sin(a)*l*.8);c.lineTo(x+cos(a)*(l+9*s*(1-q)),y+sin(a)*(l+9*s*(1-q))*.8);c.stroke()}})}
 function rays(x,y,k,wait=0){const p=Array.from({length:26},()=>[random()*2*PI,.35+random()*.9,2+random()*7]);add(260,u=>{c.globalAlpha=(1-u)*.8;c.fillStyle=k[0];for(const [a,l,w] of p){const r0=70+90*u,r1=r0+H*.5*l;c.beginPath();c.moveTo(x+cos(a)*r0,y+sin(a)*r0);c.lineTo(x+cos(a+.008*w)*r1,y+sin(a+.008*w)*r1);c.lineTo(x+cos(a-.008*w)*r1,y+sin(a-.008*w)*r1);c.fill()}},wait)}
 function flash(col='#fff',a=.8,ms=130,wait=0){add(ms,u=>{c.globalAlpha=a*(1-u);c.fillStyle=col;c.fillRect(0,0,W,H)},wait)}
 function number(x,y,text,o={}){const size=o.size||44,drift=(random()-.5)*50;add(o.ms||900,u=>{const p=u<.12?.4+u/.12*1.1:u<.22?1.5-(u-.12)/.1*.5:1;c.translate(x+drift*out(u),y-70*out(u));c.scale(p,p);c.globalAlpha=u>.7?(1-u)/.3:1;c.font=(o.big?'900 ':'700 ')+size+'px STXingkai,华文行楷,KaiTi,JCLKai,STKaiti,serif';c.textAlign='center';c.lineJoin='round';c.lineWidth=size*.2;c.strokeStyle=o.edge||'#1c0f12';c.strokeText(text,0,0);const g=c.createLinearGradient(0,-size,0,0);g.addColorStop(0,o.top||'#fff7dc');g.addColorStop(1,o.col||'#f0a53c');c.fillStyle=g;c.fillText(text,0,0)},o.wait)}
 // 竖排大字，墨点打底，一字一字砸下来
 function shout(text,o={}){text=globalThis.Lang?.now==='en'?Lang.tr(text).split(' '):[...text];const wide=Math.max(1,...text.map(t=>t.length*.55)),n=text.length,size=min(H*.8/n,H*.17)*(o.size||1)/(wide>1?Math.sqrt(wide):1),x=(o.x??W*.86)-(wide>1?size*(wide-1)*.5:0),y=H*.46-size*n/2,k=o.k||hues.水,ink=Array.from({length:34},()=>[(random()-.5)*size*2.1*wide,random()*size*n,random()**3*size*.26+2]),ms=o.ms||1050;
   add(ms,u=>{const f=u>.8?(1-u)/.2:1;c.globalAlpha=.92*f*min(1,u*9);c.fillStyle='#0b090c';for(const [a,b,r] of ink){c.beginPath();c.ellipse(x+a,y+b,r,r*.8,a,0,7);c.fill()}
     c.beginPath();for(let i=0;i<=20;i++)c.lineTo(x-size*wide*(.62+.1*sin(i*2.7)),y-size*.2+i/20*size*(n+.4));for(let i=20;i>=0;i--)c.lineTo(x+size*wide*(.62+.12*sin(i*1.9)),y-size*.2+i/20*size*(n+.4));c.fill();
     c.font=(wide>1?'italic 700 '+size*.92+'px Palatino Linotype,Palatino,Georgia,':size+'px ')+'STXingkai,华文行楷,KaiTi,JCLKai,STKaiti,serif';c.textAlign='center';c.textBaseline='middle';
     for(let i=0;i<n;i++){const v=min(1,max(0,(u*ms-i*70)/120));if(!v)continue;const z=2.2-1.2*out(v);c.save();c.translate(x,y+size*(i+.5));c.scale(z,z);c.globalAlpha=v*f;c.shadowColor=k[1];c.shadowBlur=18;c.fillStyle='#fffaf0';c.fillText(text[i]+'\u2060',0,0);c.restore()}},o.wait)}
 // 招名从人头上蹦出来，一字一顿
 function call(x,y,text,k){const en=globalThis.Lang?.now==='en',g=en?[Lang.tr(text)]:[...text],size=min(68,H*.088)*(en?.7:1),n=g.length;x=min(W-size*n*.6,max(size*n*.6,x));y=max(H*.13,y);add(760,u=>{const f=u>.75?(1-u)/.25:1;c.font='900 '+size+'px STXingkai,华文行楷,KaiTi,JCLKai,STKaiti,serif';c.textAlign='center';c.lineJoin='round';for(let i=0;i<n;i++){const v=min(1,max(0,(u*760-i*45)/90));if(!v)continue;const z=1.9-.9*out(v);c.save();c.translate(x+(i-(n-1)/2)*size*1.04,y-6*u);c.scale(z,z);c.globalAlpha=v*f;c.lineWidth=size*.2;c.strokeStyle='#140d12';c.strokeText(g[i]+(en?'':'\u2060'),0,0);c.shadowColor=k[1];c.shadowBlur=14;c.fillStyle='#fff8e6';c.fillText(g[i]+(en?'':'\u2060'),0,0);c.restore()}})}
 // 绝招切入：压暗，斜带里立绘横扫而过
 function cutin(src,k,ms=1250){const img=new Image();img.src=src;add(ms,u=>{const i=min(1,u/.14),o=u>.82?(1-u)/.18:1,q=out(i)*o;c.globalAlpha=.66*q;c.fillStyle='#07060c';c.fillRect(0,0,W,H);
     const h=H*.78*q,y=H*.45;c.globalAlpha=1;c.save();c.beginPath();c.moveTo(0,y-h*.42);c.lineTo(W,y-h*.58);c.lineTo(W,y+h*.42);c.lineTo(0,y+h*.58);c.closePath();c.clip();
     const g=c.createLinearGradient(0,0,W,0);g.addColorStop(0,k[2]);g.addColorStop(.55,'#120d18');g.addColorStop(1,k[2]);c.fillStyle=g;c.fillRect(0,0,W,H);
     c.globalCompositeOperation='lighter';for(let j=0;j<34;j++){const yy=y-H*.3+((j*97)%100)/100*H*.6,l=120+(j*53)%260,xx=((j*211+u*ms*(2.4+j%4))%(W+500))-300;c.globalAlpha=.12+(j%5)*.07;c.fillStyle=j%3?k[1]:k[0];c.fillRect(xx,yy,l,1+j%3)}
     c.globalCompositeOperation='source-over';c.globalAlpha=1;if(img.complete&&img.naturalWidth){const s=H*1.72,w=s*.8;c.drawImage(img,W*.36-w/2-160*(1-out(i))+u*46,y-s*.36,w,s)}
     c.restore();c.globalAlpha=q;c.fillStyle=k[0];for(const [a,b] of [[-.42,-.58],[.58,.42]]){c.beginPath();c.moveTo(0,y+h*a-2);c.lineTo(W,y+h*b-2);c.lineTo(W,y+h*b+2);c.lineTo(0,y+h*a+3);c.fill()}})}
 // 绝招落下：三道大弧横贯整张画面，中间裂开一线白
 function rift(k){
   for(const [i,a,dir] of [[0,-2.5,1],[1,.6,-1],[2,-2.1,1]])add(520,u=>moon(W*(.5-dir*.06),H*.45,W*(.42+i*.07),a,3.1*dir,u,k,.3),i*85);
   add(420,u=>{const q=out(min(1,u/.2)),f=1-max(0,(u-.3)/.7);c.globalCompositeOperation='lighter';c.translate(W/2,H*.45);c.rotate(-.24);for(const [col,w,al] of [[k[2],54,.55],[k[1],24,.85],[k[0],8,1]]){c.globalAlpha=al*f;c.fillStyle=col;c.beginPath();c.moveTo(-W*.75*q,0);c.lineTo(0,-w*f);c.lineTo(W*.75*q,0);c.lineTo(0,w*f);c.fill()}},60);
 }
 // 各路功法随身的飘落物
 function drift(kind,x,y,n=26,wait=0){const k=hues[kind]||hues.水,p=Array.from({length:n},()=>[random()*2*PI,60+random()*330,3+random()*8,random()*6,random()]);
   add(1100,u=>{for(const [a,v,r,s,m] of p){const X=x+cos(a)*v*out(u),Y=y+sin(a)*v*.6*out(u)+90*u*u;c.save();c.translate(X,Y);c.rotate(s+u*5);c.globalAlpha=(1-u)*.95;c.fillStyle=m<.4?k[0]:k[1];c.beginPath();
     if(kind==='雪'){for(let i=0;i<6;i++){c.rotate(PI/3);c.fillRect(-.8,0,1.6,r)}}else if(kind==='山'){c.moveTo(-r*.6,-r*.3);c.lineTo(r*.3,-r*.6);c.lineTo(r*.7,r*.3);c.lineTo(-r*.2,r*.6);c.fill()}else{c.ellipse(0,0,r,kind==='水'?r*.8:r*.42,0,0,7);c.fill()}c.restore()}},wait)}
 function shake(power=6,ms=200){box?.animate?.(Array.from({length:7},(_,i)=>({translate:i&&i<6?((random()-.5)*2*power).toFixed(1)+'px '+((random()-.5)*2*power).toFixed(1)+'px':'0 0'})),{duration:ms})}
 // —— 声响：打击用真录音（sfx/clips.js），水花、大鼓、风声也都是真的，没有电子音。大小跟着设置里的「音效」走 ——
 let ac,spk;
 const live=()=>{const v=Settings.volume('sfx');if(!v||!window.AudioContext)return null;if(!ac){ac=new AudioContext;spk=ac.createGain();spk.connect(ac.destination)}spk.gain.value=v*1.4;if(ac.state==='suspended')ac.resume();return ac};
 // 真录的刀剑、木棍、拳脚。谁碰上谁，声音就不一样：铁碰铁脆，棍碰棍闷，拳头落在身上最实
 const raw={},lastPick={};let bus;
 function clip(name,vol=.5,{t=0,rate=1,low=0,at=-1}={}){
   const a=live(),list=globalThis.SfxClips?.[name];if(!a||!list)return;
   if(!bus){bus=a.createDynamicsCompressor();bus.threshold.value=-14;bus.ratio.value=5;bus.attack.value=.002;bus.release.value=.12;bus.connect(spk)}
   let i=random()*list.length|0;if(i===lastPick[name])i=(i+1)%list.length;if(at>=0)i=at;lastPick[name]=i;   // 不连着放同一条；at 是点名要哪一条，音高也不晃
   const key=name+i;if(!raw[key]){const s=atob(list[i]),n=s.length>>1,b=a.createBuffer(1,n,22050),d=b.getChannelData(0);for(let j=0;j<n;j++){const v=s.charCodeAt(j*2)|s.charCodeAt(j*2+1)<<8;d[j]=(v>32767?v-65536:v)/32768}raw[key]=b}
   const n=a.createBufferSource(),g=a.createGain();n.buffer=raw[key];n.playbackRate.value=rate*(at>=0?.99+random()*.02:.94+random()*.12);g.gain.value=vol;
   if(low){const f=a.createBiquadFilter();f.type='lowpass';f.frequency.value=low;n.connect(f).connect(g)}else n.connect(g);
   g.connect(bus);n.start(a.currentTime+t);
 }
 const stuff=arm=>({剑:'steel',刀:'steel',枪:'spear',棍:'wood',镖:'dart'})[arm]||'fist',edged=m=>m==='steel'||m==='spear'||m==='dart';
 const sound={
   swing(arm,big){const m=stuff(arm);clip(big||m==='wood'||m==='spear'?'whoosh':'swish',m==='fist'?.2:.3,{rate:m==='wood'?.8:m==='spear'?.9:arm==='刀'?.88:1.08});if(m==='fist')clip('cloth',.22)},
   // 打在什么上：on 传「木」是木桩，不传就是人
   hit(big,arm,on){const m=stuff(arm);
     if(on==='木'){
       if(edged(m)){clip('wood',.62,{rate:.86});clip('slice',.22,{rate:1.1})}
       else if(m==='wood'){clip(big?'slam':'wood',.7,{rate:.9});clip('wood',.34,{t:.04,rate:1.15})}
       else{clip('wood',big?.8:.62,{rate:.8});clip('punch',.24,{low:900})}
       if(big)clip('slam',.42,{rate:.82});
       return;
     }
     if(edged(m)){clip('slice',big?.62:.46,{rate:arm==='刀'?.84:m==='dart'?1.3:1});clip(big?'heavy':'punch',big?.6:.3,{low:big?0:1400})}
     else if(m==='wood'){clip(big?'slam':'wood',big?.7:.6,{rate:.92});clip('punch',.4,{low:1200})}
     else clip(big?'heavy':'punch',big?.95:.7);
     if(big)clip('drum',.3)},
   // 架住：两样兵器碰在一起
   guard(arm,other){const a=stuff(arm),b=stuff(other),ea=edged(a),eb=edged(b);
     if(ea&&eb)clip('clash',.62,{rate:arm==='刀'||other==='刀'?.9:1.04});
     else if(ea||eb){const o=ea?b:a;if(o==='wood'){clip('wood',.6);clip('metal',.3)}else{clip('metal',.42,{rate:1.15});clip('cloth',.25)}}
     else if(a==='wood'&&b==='wood'){clip('wood',.7,{rate:.96});clip('wood',.35,{t:.05,rate:1.2})}
     else if(a==='wood'||b==='wood'){clip('wood',.42,{low:1600});clip('punch',.3,{low:900})}
     else{clip('punch',.42,{low:900});clip('cloth',.4)}},
   // 看准了：先是兵器磕开那一声脆的，底下垫一记鼓，再是反手带起的风
   parry(arm,other){const a=stuff(arm),b=stuff(other);sound.guard(arm,other);if(a==='wood'||b==='wood')clip('wood',.75,{rate:1.25});else if(edged(a)||edged(b))clip('clash',.55,{rate:1.12});else clip('heavy',.6,{rate:1.15});clip('drum',.6,{rate:1.12});clip('swish',.4,{t:.13,rate:.9})},
   burst(){clip('gust',.5);clip('whoosh',.5,{t:.42,rate:.6});clip('drum',.7,{t:.6,rate:.85});clip('heavy',.7,{t:.62,rate:.8})},
   ko(){clip('drum',.5);clip('heavy',.8,{rate:.78});clip('slam',.3,{t:.16,rate:.8,low:900})},
   step(){clip('step',.16)},
   // 点按钮：衣角轻轻一响，没有音高，不跟配乐打架
   press(){clip('cloth',.2,{rate:1.5,low:3200})},
   // 敲船板：各人认准一块木头，爹的沉，孩子的清
   tap(long,who){clip(who==='boy'?'knockBoy':'knock',who==='boy'?.7:.82,{at:long?1:0})},drop(){clip('cloth',.4);clip('step',.4,{rate:.8})},charge(){clip('gust',.24,{rate:1.15});clip('cloth',.3,{rate:.8})},
   splash(){clip('splash',.62)},ready(){clip('wood',.34,{rate:1.5});clip('wood',.4,{t:.13,rate:1.5})}};
 return {rift,mount,unmount,fit,glint,thrust,spin,burst,dust,splash,gather,slash,sparks,ring,rays,flash,number,call,shout,cutin,drift,shake,sound,hues,busy:()=>list.length}
})();
globalThis.CombatFx=CombatFx;
