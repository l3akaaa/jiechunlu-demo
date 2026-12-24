'use strict';
// 没轮到说话的人各干各的。每个活计是一串步子：[动作, 每下多久, 做几遍, 朝哪边]，或 ['go',横,竖] 挪几步。
// 动作的号码见 figures/work.cjs。朝向：0 朝下，顺着 1 右下、2 右、3 右上、4 背对、5 左上、6 左、7 左下。
const SagaLife=(()=>{
 const jobs={
   knead:[[[2,3],420,7,3],[[15,16],260,3,1],[[1,0],700,1,0],[[4,5],620,2,7],[[2,3],440,6,3],[[14],1300,1,6]],          // 揉面、擦手、吆喝
   tale:[[[5,0],760,2,7],[[4],1100,1,0],[[1,5],820,2,1],[[6,7],700,2,7],[[0],900,1,0],[[4,5],640,2,1]],               // 说书
   count:[[[10,11],210,9,0],[[14],1200,1,1],['go',24,2],[[10,11],230,7,1],[[1],900,1,0],['go',-24,-2],[[7],1100,1,7]],  // 拨着算盘来回走
   boast:[[[6,7],640,2,6],[[7],1000,1,6],[[8,9],210,4,7],[[4,5],560,2,6]],                                             // 大孩子吹牛
   giggle:[[[0],1100,1,2],[[8,9],200,5,2],[[7],1200,1,1],[[5,0],600,2,2],[[8,9],220,3,1]],                             // 在旁边乐
   pebbles:[[[17,18],380,6,1],[[17],1100,1,3],[[18,17],300,5,1],[[17],800,1,2]],                                        // 蹲着玩石子
   sweep:[[[19,20],520,5,1],['go',14,6],[[19,20],520,4,2],[[7],1300,1,2],['go',-14,-6],[[19,20],540,4,7],[[14],1500,1,2]], // 扫地，歇口气看河
   rope:[[[12,13],520,5,4],[[13],700,1,3],[[14],1300,1,2],[[12,13],560,4,4],[[1,0],800,1,5]],                           // 理缆绳
   cold:[[[15,16],240,6,2],[[0],1000,1,2],[[14],1300,1,2],[[15,16],260,5,1]],                                          // 搓手、哈气
   untie:[[[21,22],300,7,6],[[22],500,1,6],[[21,22],230,8,6],[[17],650,1,0]]                                              // 蹲在桩子跟前解绳子，隔一会儿扭头看一眼
 };
 // 往下过一会儿。still：只在原地动，不挪步。blocked(x,y)：前面有没有人挡着
 function step(a,dt,{still=false,blocked=()=>false}={}){
   const job=jobs[a.life];if(!job)return;
   const l=a.doing||={i:0,t:Math.abs(Math.sin(a.x*7.3))*1500};a.moving=false;
   for(let n=0;n<job.length+1;n++){
     const s=job[l.i];
     if(s[0]==='go'){
       l.to||=[a.x+s[1],a.y+s[2]];const dx=l.to[0]-a.x,dy=l.to[1]-a.y,d=Math.hypot(dx,dy),go=dt*.032;a.act=null;
       if(d>go&&!still&&!Motion.matches){
         const x=a.x+dx/d*go,y=a.y+dy/d*go;a.row=[2,1,0,7,6,5,4,3][(Math.round(Math.atan2(dy,dx)/(Math.PI/4))+8)%8];
         if(!blocked(x,y)){a.x=x;a.y=y;a.moving=true}return}
       l.to=null;l.t=0;l.i=(l.i+1)%job.length;continue}
     const [frames,ms,times,row]=s,k=Motion.matches?0:Math.floor(l.t/ms);
     if(k<frames.length*times){a.act=frames[k%frames.length];a.row=row;l.t+=dt;return}
     l.t=0;l.i=(l.i+1)%job.length;
   }
 }
 return {step,jobs};
})();
globalThis.SagaLife=SagaLife;
