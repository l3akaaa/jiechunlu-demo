'use strict';
// 切磋与接阵只借用这里的动作。判定、消耗、结局仍由章节负责。
const DuelArt=(()=>{
  const dir=new URL('.',document.currentScript.src);
  const cache=new Map(),courts=new WeakMap();
  const clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>x*x*(3-2*x);
  const reduced=Motion;
  // 其他模块传来的称呼也认，例如 soldier、scholar。
  const skin=id=>Figures.resolve(id);
  function load(id){
    id=skin(id);
    if(!cache.has(id)){
      const img=new Image();
      img.src=new URL(id+'-duel.png',dir).href;
      cache.set(id,img.decode().then(()=>img))
    }
    return cache.get(id)
  }
  function mount(canvas,hero,foe){
    const court={canvas,foe,c:canvas.getContext('2d')};
    courts.set(canvas,court);
    court.ready=Promise.all([load(hero),load(foe)]).then(images=>{
      court.images=images;
      if(canvas.isConnected&&courts.get(canvas)===court){
        draw(court);
        canvas.hidden=false;
        canvas.closest('.arena')?.classList.add('duel-ready')
      }
    }).catch(()=>{if(courts.get(canvas)===court)canvas.hidden=true});
    return court.ready
  }
  // Local positions are in sprite pixels, positive x always points at the opponent.
  function actor(c,img,x,right,row,frame){
    c.save();c.translate(x,0);if(right)c.scale(-1,1);
    c.fillStyle='#40352326';c.beginPath();c.ellipse(-3,194,48,7,0,0,Math.PI*2);c.fill();
    c.drawImage(img,frame*264,row*212,264,212,-96,0,264,212);
    c.restore()
  }
  function draw({c,images},left=[0,0,0],right=[0,0,0],front=0){
    c.clearRect(0,0,560,212);
    for(const side of [1-front,front]){
      const [row,frame,x]=side?right:left;
      actor(c,images[side],side?420-x:140+x,side,row,frame)
    }
  }
  function contact(c,x,y,t,force,guard){
    if(t<0||t>=1)return;
    c.save();c.translate(x,y);
    c.globalAlpha=(1-t)*.84;c.lineCap='round';
    for(let i=0;i<(force>1?5:3);i++){
      c.rotate(2.39);c.strokeStyle=guard?'#c19347':'#8c5941';c.lineWidth=1.45;
      const a=3+t*11*force;
      c.beginPath();c.moveTo(a,0);c.lineTo(a+force*8*(1-t),0);c.stroke()
    }
    c.restore()
  }
  function stroke(c,x,row,u,force,reverse){
    if(u<.365||u>.71)return;
    c.save();c.translate(x,0);if(reverse)c.scale(-1,1);
    c.strokeStyle=row===3?'#3a817b':'#637779';c.lineWidth=1.25*force;
    c.globalAlpha=.46*Math.sin((u-.365)*9);
    c.beginPath();
    if(row===0){c.moveTo(86,119);c.lineTo(132,121)}
    else if(row===3){c.moveTo(87,149);c.quadraticCurveTo(126,122,125,89)}
    else {c.moveTo(101,80);c.quadraticCurveTo(142,113,114,153)}
    c.stroke();c.restore()
  }
  const frame=t=>[0,1,2,2,3,4,5,5,6,7,0][Math.min(10,Math.floor(clamp(t)*11))];
  function exchange(court,turn,time){
    const {move,n,hurt,hit,ward,finish,rank}=turn;
    const guard=move===1||move===3;
    const retaliate=n>0&&(!finish||move===3);
    const second=!guard&&time>=1;
    const u=clamp(second?time-1:time);
    const opponent=second||(guard&&retaliate);
    const row=opponent?(n>=10?2:0):move;
    const palm=opponent&&Sculpt.unarmed.has(skin(court.foe));
    const force=(row===2?1.26:1)+(opponent?0:rank*.065);
    const advance=ease(clamp((u-.16)/.295))*(1-ease(clamp((u-.642)/.355)));
    const push=advance*(palm?211:row===2?152:137)-ease(clamp(u/.19))*10*(1-advance)*(1-u);
    const stagger=16*Math.sin(clamp((u-.48)/.44)*Math.PI);
    const pose=[row,frame(u),push];
    const reaction=[5,frame((u-.399)*1.68),-stagger];
    const c=court.c;
    if(guard){
      const counter=move===3;
      const f=counter?frame(u):frame(Math.min(1,u*1.16));
      const x=advance*(counter?76:22);
      const reach=palm ? (counter?.72:.88) : (counter?.62:.83);
      const foe=retaliate?[row,frame(u*1.19),push*reach]:[0,0,0];
      if(counter&&u>.52&&hit)foe.splice(0,3,5,frame((u-.52)*2),advance*69-stagger*.5);
      draw(court,[move,f,x],foe);
      if(retaliate)contact(c,140+x+33,119,(u-.435)*5,.85,true);
      if(counter&&hit){
        stroke(c,140+x,move,u,1.12,false);
        contact(c,331,114,(u-.54)*4,1,false)
      }
    }else if(!second&&move===4){
      draw(court,[4,frame(u),0]);
      c.save();c.globalAlpha=.53*Math.sin(Math.PI*u);c.fillStyle='#477251';
      for(let j=0;j<3;j++){
        c.beginPath();c.ellipse(164+j*6,143-u*35-j*4,2,4,j-1,0,Math.PI*2);c.fill()
      }
      c.restore()
    }else{
      const blocked=opponent&&!hurt;
      draw(court,opponent?(blocked?[1,frame(u),0]:reaction):pose,opponent?pose:reaction,+opponent);
      if(!palm&&u>=.45)stroke(c,opponent?420-push:140+push,row,u,force,opponent);
      contact(c,opponent?166:394,row===2?141:121,(u-.475)*4,force,blocked);
      if(blocked&&ward&&u>.4&&u<.74){
        c.save();c.translate(180,117-40*(u-.4));c.rotate(u*5);
        c.fillStyle='#fff9e3';c.strokeStyle='#988766';c.fillRect(-5,-8,10,16);c.strokeRect(-5,-8,10,16);c.restore()
      }
    }
  }
  async function play(canvas,turn){
    const court=courts.get(canvas);
    if(!court||reduced.matches)return;
    await court.ready;
    if(!court.images||!canvas.isConnected)return;
    const two=turn.n>0&&!turn.finish&&![1,3].includes(turn.move);
    const beat=two?470:610;
    return new Promise(resolve=>{
      const start=performance.now();
      function tick(now){
        if(!canvas.isConnected||document.hidden||now-start>=beat*(two?2:1))return resolve();
        exchange(court,turn,(now-start)/beat);
        requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    })
  }
  function sample(canvas,turn,progress){
    const court=courts.get(canvas);
    if(!court?.images)return;
    if(progress===0||progress===1)return draw(court);
    const twice=turn.n>0&&!turn.finish&&![1,3].includes(turn.move);
    exchange(court,turn,progress*(twice?2:1))
  }
  return {mount,play,sample}
})();
