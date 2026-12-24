'use strict';

// 原点为脚底。按像素落笔，让衣摆、步态和发带在同一个网格里运动。
const dockPixels=(()=>{
  const colors={
    indigo:['#172636','#344865','#658699','#c5d7d8','#69372c','#dea978'],
    jade:['#1d3534','#33635e','#58977b','#dae4bb','#68392c','#edbb71'],
    ochre:['#453327','#986334','#bd824f','#f7d298','#343346','#ab989a'],
    plum:['#382636','#60324b','#904663','#e8b390','#2e3e47','#b58354'],
    reed:['#40332a','#765333','#98734d','#e8d6b7','#423b32','#dfa35e'],
    clay:['#3c2822','#774032','#9a5845','#dec7a7','#493931','#ded0aa'],
    pine:['#1e302d','#365346','#617964','#c5ceac','#3e2824','#b99c5b'],
    flax:['#403f3d','#777369','#a39980','#e4ddcc','#475450','#aa805d'],
    slate:['#263236','#465965','#718186','#d5cfb7','#713e2d','#e0b05e'],
    boat:['#1b2848','#2b4972','#48749c','#94b3bf','#a62b23','#f45435'],
    demon:['#211931','#3a2945','#544565','#9b7890','#a92738','#f3bd52'],
    paper:['#254050','#3e8880','#98d8b7','#fff2ce','#b63337','#ff7854'],
    tea:['#492535','#863c43','#bf6560','#ffdba1','#324449','#95cdb0'],
    old:['#292940','#475476','#8b96a2','#ecd1a5','#715035','#d4ac69']
  };
  const ink='#19192b',skin='#ffd49b',shade='#c57754',line='#4d2b2b';
  function person(c,id,x,y,dir,t,walk,style,actor,running){
    const [dark,base,mid,hi,band,tip]=colors[style?.cloth||id]||colors.indigo;
    const left=dir==='left',side=left||dir==='right',back=dir==='up',old=id==='old';
    const step=walk?Math.round(Math.sin(t*.019)*3):0;
    c.save();
    const grain=c.getTransform?.().a||1;   // 落在屏幕点上，不落在画布的粗格上
    c.translate(Math.round(x*grain)/grain,Math.round(y*grain)/grain);
    // Ground shadow and contact shadow.
    const r=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
    r(-9,-2,18,4,'#1d153055');r(-7,-3,14,6,'#1d153040');
    if(typeof Figures!=='undefined'&&Figures.dock(c,id,dir,t,walk,style,actor,running)){c.restore();return}
    if(left)c.scale(-1,1);
    for(const sign of [-1,1]){
      const dx=side?sign*step*2:sign*3,dy=side?Math.min(0,sign*step):sign*step;
      r(dx-2,-10+dy,5,10,ink);r(dx-1,-9+dy,3,5,base);
      r(dx-2,-3+dy,side?7:5,3,ink);r(dx,-3+dy,side?4:2,1,hi);
    }
    c.translate(0,walk?-Math.floor(Math.abs(step)/2):Math.round(Math.sin(t*.003+x)*.55));
    const tail=Math.round(Math.sin(t*.005)*1.5);
    if(id!=='old'&&id!=='tea'&&!style?.cap){
      r(-10,-30,7,14,ink);r(-12,-22,6,6,ink);r(-14,-18,5,2,ink);
      r(-9,-24,1,4,'#514365');
      r(-14,-24,10,3,band);r(-18,-23+tail,6,2,band);r(-19,-23+tail,4,1,tip);
    }
    // Flared robe, crossing lapels, sash, sleeves.
    for(let i=0;i<18;i++){
      const w=6+Math.floor(Math.abs(i-6)*.32);
      r(-w,i-25,2*w+1,1,ink);r(1-w,i-25,2*w-1,1,dark);
      r(2-w,i-25,w,1,base);r(2,i-25,w-4,1,mid);
      if(i>10)r(-w+2,i-25,2,1,mid);
      if(i<7)r(3-i,i-25,2,1,hi);
      if(i===16)r(1-w,i-25,w*2-1,1,mid);
    }
    r(-6,-19,13,3,ink);r(-6,-19,12,2,band);r(2,-19,3,2,'#f7c66a');
    r(-7,-16,2,7,band);r(-6,-16,1,6,tip);
    for(const sign of [-1,1]){
      if(side&&sign===1)continue;
      const dx=side?-3-step:sign*7-2,dy=side?0:sign*step;
      r(dx,-24+dy,6,11,ink);r(dx+1,-24+dy,4,9,base);
      r(dx+1,-23+dy,3,5,mid);r(dx+1,-23+dy,2,2,hi);
      r(dx,-16+dy,6,1,hi);r(dx+1,-14+dy,3,2,shade);r(dx+2,-14+dy,2,1,skin);
    }
    r(-6,-27,13,3,band);r(-4,-25,9,1,tip);
    // Head, fringe and the small bun behind the crown.
    const hair=old?'#645465':'#2f2943',gloss=old?'#d7c9b0':'#5b5269';
    r(-6,-38,13,12,ink);r(-8,-36,17,7,ink);r(-4,-39,9,1,ink);
    r(-6,-36,13,6,hair);r(-4,-37,7,1,gloss);
    if(!back){
      const dx=side?3:0;
      r(dx-5,-33,11,6,shade);r(dx-4,-32,10,5,skin);
      r(dx-3,-27,7,1,skin);r(dx-6,-32,2,3,shade);
      for(const i of side?[4]:[-2,4]){
        r(i+dx-1,-32,3,1,line);r(i+dx-1,-31,2,t%3170<95?1:3,ink);
      }
      r(dx-5,-35,12,2,ink);r(dx-5,-34,2,4,ink);r(dx-3,-34,3,2,ink);
      r(dx,-34,2,1,ink);r(dx-7,-34,2,7,ink);
      if(old){r(dx-3,-28,7,2,gloss);r(dx-2,-26,4,3,gloss)}
    }else{r(-5,-31,10,10,ink);r(-4,-28,1,6,hair)}
    if(style?.cap==='monk'){
      r(-6,-37,13,6,shade);r(-5,-38,11,5,skin);r(-3,-39,7,2,skin);
      r(-7,-36,4,5,shade);r(-3,-37,6,1,'#ffe8b5');
      if(back)r(-5,-32,11,6,shade);
      for(let i=0;i<6;i++)r(i-5,-24+i%3,2,2,'#612e1c');
    }else if(style?.cap==='wrap'){
      r(-7,-40,13,6,ink);r(-8,-38,15,4,base);r(-7,-39,11,2,mid);
      r(-8,-35,16,2,hi);r(-12,-35,5,2,band);r(-11,-34,2,7,mid);
    }else if(id==='boat'||style?.cap==='straw'){
      for(let i=0;i<9;i++){
        const w=2+Math.floor(i*1.52);
        r(-w,i-42,2*w+1,2,line);r(1-w,i-42,2*w-1,1,'#ba7236');
        r(1-w,i-42,w,1,'#e49e46');r(2-w,i-42,2,1,'#ffe492');
        r(Math.floor(i*.62),i-42,1,1,'#8e502a');
      }
      r(-14,-34,29,1,'#f2b856');r(-9,-33,19,1,line);
    }else{
      r(-5,-43,7,5,ink);r(-4,-44,5,1,ink);r(-4,-42,4,3,hair);
      r(-4,-42,3,1,gloss);r(-6,-39,9,2,band);r(-3,-39,5,1,tip);
      if(id==='paper'||id==='tea'){
        r(-9,-37,4,5,band);r(-10,-36,6,2,tip);r(-8,-36,2,2,'#fff1b1');
        r(-7,-32,1,5,'#f9c68d');
      }
    }
    c.restore();
  }
  function clue(c,x,y,tree){
    c.save();c.translate(x,y);
    const r=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
    r(-14,-3,30,5,'#331d29aa');
    if(tree){
      const branches=[[[0,-7],[-3,-16],[2,-26],[1,-36],[4,-45]],
        [[-2,-14],[-12,-21],[-21,-22],[-26,-28]],[[-12,-21],[-12,-30],[-16,-34]],
        [[0,-23],[12,-25],[21,-35]],[[10,-25],[18,-23],[25,-28]],
        [[1,-31],[-7,-37],[-9,-43]],[[1,-35],[10,-40]]];
      const buds=[];
      for(const b of branches){
        for(let j=1;j<b.length;j++){
          const [a,d]=b[j-1],[p,q]=b[j],steps=Math.max(Math.abs(p-a),Math.abs(q-d));
          for(let i=0;i<=steps;i++){
            const u=Math.round(a+(p-a)*i/steps),v=Math.round(d+(q-d)*i/steps);
            r(u-1,v,3,2,'#2c1926');r(u,v,1,1,'#db9256');
          }
          buds.push([p,q]);
        }
        const [x1,y1]=b.at(-1);
        buds.push([x1+3,y1+2]);
      }
      buds.push([-20,-25],[7,-25],[22,-31],[0,-41],[-5,-19],[15,-29],[-14,-25]);
      for(const [u,v] of buds){
        r(u-2,v-2,5,4,'#6d2f42');r(u-1,v-2,3,4,'#ec6a84');
        r(u-1,v-2,2,3,'#ffa7b4');r(u-1,v-3,2,2,'#f0ffff');
      }
      r(-2,-16,4,9,'#2c1926');r(-2,-16,1,8,'#de9a66');
    }
    r(-13,-7,25,6,ink);r(-11,-9,21,9,ink);r(-11,-8,21,6,'#244274');r(-9,-10,15,7,'#376ba4');
    if(tree){r(-7,-12,12,4,'#204475');r(-5,-12,10,2,'#ecd69c')}
    for(let i=-8;i<10;i+=5){r(i,-7,2,2,'#afd6df');r(i+2,-4,1,1,'#fff2c8')}
    r(4,-14,6,11,'#fff0bb');r(6,-12,1,6,'#765839');
    if(!tree)for(const u of [13,20]){r(u,-4,6,4,'#b0642d');r(u,-5,5,3,'#ffd67e');r(u+2,-4,1,1,line)}
    c.restore();
  }
  return {person,clue};
})();
