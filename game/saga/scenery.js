'use strict';
// 剧情场景的活布景：水会动，渡口的船单独一层，能靠岸、能撑走。对白、走动两处共用。
// 坐标都按场景图 557×314 算。蒙版和船由 art/scene/layers.py 拆出来。
const SagaScenery=(()=>{
 const W=557,H=314,{sin,round,min,max}=Math,pics=new Map;
 const pic=n=>{if(!pics.has(n)){const i=new Image;i.src=new URL('assets/scene/stage/'+n+'.png',document.baseURI).href;pics.set(n,i)}return pics.get(n)};
 const ok=i=>i.complete&&i.naturalWidth>0;
 const files={canal:'canal-bank',gorge:'gorge-gate',dock:'dock-base'},wet={dock:'dock',bridge:'bridge',canal:'canal-bank',mill:'mill',port:'port',isle:'isle',gorge:'gorge-gate'};
 const sheets=new Map;
 // 水面一行一行错开，十来帧一秒，跟像素画的手感合得上
 function water(site,t){
   const base=pic(files[site]||site),m=wet[site]&&pic(wet[site]+'-water');
   if(!m||!ok(m)||!ok(base))return null;
   let w=sheets.get(site);
   if(!w){w=document.createElement('canvas');w.width=W;w.height=H;sheets.set(site,w)}
   const n=Motion.matches?0:Math.floor(t/110);
   if(w.n===n)return w;w.n=n;
   const c=w.getContext('2d');c.globalCompositeOperation='source-over';c.clearRect(0,0,W,H);
   for(let y=0;y<H;y+=2)c.drawImage(base,0,y,W,2,round(sin(y*.21+n*.42)*1.2+sin(y*.071-n*.23)),y,W,2);
   for(let i=0;i<34;i++){
     const life=(n*.035+i*.618)%1,x=(i*149.3+Math.floor(n*.035+i*.618)*83)%W,y=(i*61.7+Math.floor(n*.035+i*.618)*47)%H,l=5+i%4*4;
     c.fillStyle='rgba(206,232,232,'+(.34*sin(life*Math.PI)).toFixed(2)+')';c.fillRect(round(x+life*7),round(y),l,1);if(i%3===0)c.fillRect(round(x+life*7)+4,round(y)+2,l-3,1);
   }
   c.globalCompositeOperation='destination-in';c.drawImage(m,0,0);
   return w;
 }
 let flip=null;
 function shade(){   // 船的倒影：翻过来、压扁、只留一个暗影
   const b=pic('dock-boat');if(flip||!ok(b))return flip;
   flip=document.createElement('canvas');flip.width=b.naturalWidth;flip.height=round(b.naturalHeight*.5);
   const c=flip.getContext('2d');c.translate(0,flip.height);c.scale(1,-.5);c.drawImage(b,0,0);c.globalCompositeOperation='source-in';c.fillStyle='#16282f';c.setTransform(1,0,0,1,0,0);c.fillRect(0,0,flip.width,flip.height);
   return flip;
 }
 // 描一圈亮边：这东西能碰
 const tints=new Map;
 function tint(i,key){if(tints.has(key))return tints.get(key);const w=document.createElement('canvas');w.width=i.naturalWidth||i.width;w.height=i.naturalHeight||i.height;const c=w.getContext('2d');c.drawImage(i,0,0);c.globalCompositeOperation='source-in';c.fillStyle='#ffd985';c.fillRect(0,0,w.width,w.height);tints.set(key,w);return w}
 const rim=(c,w,x,y,a)=>{c.save();c.globalAlpha=a;for(const [i,j] of [[-1,0],[1,0],[0,-1],[0,1]])c.drawImage(w,x+i,y+j);c.restore()};
 function thing(c,n,x,y,glow){const i=pic(n);if(!ok(i))return;x=round(x-i.naturalWidth/2);y=round(y-i.naturalHeight);if(glow)rim(c,tint(i,n),x,y,glow);c.drawImage(i,x,y)}
 const sway=(x,t)=>round(sin((Motion.matches?0:t)*.0016+x*.02)*1.3);
 // x、y 是船头左上角
 function boat(c,x,y,t,lit,glow){
   const b=pic('dock-boat');if(!ok(b))return;
   const n=Motion.matches?0:t,bob=round(sin(n*.0016+x*.02)*1.3),f=shade();x=round(x);y=round(y);
   if(f)for(let i=0;i<f.height;i+=2){c.globalAlpha=.42*(1-i/f.height*.7);c.drawImage(f,0,i,f.width,2,x+round(sin(i*.5+n*.004)*1.4),y+b.naturalHeight-3+i,f.width,2)}
   c.globalAlpha=1;if(glow)rim(c,tint(b,'dock-boat'),x,y+bob,glow);c.drawImage(b,x,y+bob);
   if(lit){const g=c.createRadialGradient(x+97,y+24+bob,1,x+97,y+24+bob,46);g.addColorStop(0,'rgba(255,206,120,.62)');g.addColorStop(1,'rgba(255,180,80,0)');c.save();c.globalCompositeOperation='lighter';c.fillStyle=g;c.fillRect(x+50,y-22+bob,94,94);c.restore()}
   return bob;
 }
 const home=[331,62],berth=[394,160];   // 自家小船；爹的大船靠在栈桥头上
 function back(c,site,t,{night=false,glow=0}={}){
   const base=pic(files[site]||site);if(!ok(base))return false;
   c.drawImage(base,0,0,W,H);const w=water(site,t);if(w)c.drawImage(w,0,0,W,H);
   if(site==='dock'){
     const bob=boat(c,...home,t,night,glow)||0;
     c.strokeStyle='#c2a878';c.lineWidth=1.2;c.beginPath();c.moveTo(home[0]+14,home[1]+44+bob);c.quadraticCurveTo(328,131,311,133);c.stroke();
   }
   return true;
 }
 // 走开时尾巴后头拖两道水痕
 function wake(c,x,y,t,v){for(let i=0;i<7;i++){const l=16+i*9;c.fillStyle='rgba(214,236,236,'+(.5*v*(1-i/7)).toFixed(2)+')';c.fillRect(round(x-6-i*13+sin(t*.006+i)*2),round(y+58+i%2*5),l*.6,1)}}
 return {W,H,back,boat,thing,rim,sway:t=>sway(home[0],t),wake,pic,ok,berth,wet};
})();
