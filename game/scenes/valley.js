'use strict';
const Valley=(()=>{
 // 用 768 × 432…960 × 540 的行走坐标。
 const exit=(to,x,y,dir,arrive)=>({to,x,y,dir,arrive});
 const door=(door,name,x,y)=>({door,name,x,y});
 const sight=(name,x,y,line)=>({sight:true,name,x,y,line});
 const rect=(l,t,r,b)=>[l,t,r,t,r,b,l,b];
 const plots={
  dock:{
   spawn:[520,204],boatArrival:[376,160],
   floor:[rect(5,189,416,225),[96,150,126,141,235,128,365,120,399,130,397,179,418,185,401,259,369,288,411,306,409,340,359,355,347,388,284,376,267,316,198,276,62,265,76,211],
    rect(66,109,104,158),rect(86,139,159,199),rect(222,119,252,145),rect(346,53,381,142),rect(377,56,402,76),
    rect(413,202,714,213),rect(425,186,454,208),rect(502,183,554,207),rect(627,184,668,210),
    rect(392,319,424,359),rect(417,357,516,372)],
   exits:[exit('town',21,204,'left',[78,204])],
   doors:[door('tea','茶舍',239,128)],
   sights:[sight('新船骨',194,268,'…'),sight('后巷酒坛',365,57,'…')],
   main:['乌篷船',546,192],visitors:[[314,201],[236,244],[320,324],[110,200]],
   routes:[[[161,147],[214,176],[252,149]],[[380,138],[406,186],[351,163]],[[187,247],[257,269],[320,334]],[[331,195],[409,205],[518,207]]],
   friends:[['茶娘',168,165,'tea'],['老船户',361,137,'old']],
   relic:['旧缆结',435,193,'…']
  },
  town:{
   spawn:[376,304],
   floor:[rect(353,4,410,428),rect(99,166,574,231),rect(478,181,764,207),rect(582,168,760,204),
    rect(209,148,258,190),rect(490,147,583,186),rect(33,163,115,176),rect(81,128,98,183),
    [131,204,521,196,544,234,475,268,443,316,412,349,409,422,328,420,320,338,273,313,212,237,153,234],
    [240,298,324,317,315,395,224,401,164,374,103,371,103,351,232,347],rect(146,344,239,362),
    rect(437,260,501,331),[461,320,501,284,524,253,534,269,505,321,524,354,642,349,636,374,497,382,473,352],
    rect(670,4,696,186),rect(637,127,688,187),rect(694,123,716,173)],
   holes:[rect(226,341,273,373)],
   exits:[exit('dock',374,414,'down',[374,354]),exit('herb',383,18,'up',[381,79]),exit('bridge',750,191,'right',[687,191])],
   doors:[door('wine','酒楼',230,153),door('rice','米铺',507,154)],
   sights:[sight('石井',279,361,'…'),sight('空板车',681,113,'…')],
   main:['关红绡',295,185,'guan'],visitors:[[492,227],[96,181],[285,326],[662,166]],
   routes:[[[195,188],[148,176],[283,203]],[[543,363],[500,319],[474,285]],[[518,181],[660,195],[682,119]],[[269,284],[283,355],[204,360]]],
   friends:[['糖画师傅',504,316,'old','…']],
   relic:['无人酒席',149,169,'…']
  },
  herb:{
   spawn:[383,302],boatArrival:[543,178],
   floor:[[15,173,105,151,290,145,384,154,470,124,531,159,583,159,596,205,642,232,717,236,704,256,492,259,469,388,424,428,332,428,292,350,280,263,75,253,63,214,23,199],
    rect(180,135,225,184),rect(575,144,684,165),rect(311,237,463,423),
    [398,146,451,77,464,5,498,5,488,83,454,150],rect(150,248,165,419),rect(35,311,309,322),rect(44,353,302,363),rect(33,400,357,421)],
   exits:[exit('town',385,413,'down',[385,361]),exit('hall',481,18,'up',[467,90])],
   doors:[door('herbal','药堂',203,140)],
   sights:[sight('石阶苔痕',464,85,'…'),sight('药畦木签',155,371,'…')],
   main:['杜青禾',129,180,'du'],visitors:[[344,192],[544,186],[321,298],[420,233]],
   routes:[[[73,177],[162,220],[197,159]],[[305,242],[286,267],[306,321]],[[416,179],[524,186],[578,166]]],
   relic:['晒药匾',68,173,'…']
  },
  bridge:{
   spawn:[178,203],
   floor:[rect(4,194,230,224),[216,197,355,190,441,190,556,196,556,217,388,210,216,218],
    [6,159,100,166,140,144,197,141,251,159,257,177,200,194,209,208,76,214,5,188],
    [78,213,165,214,190,252,243,293,246,331,218,333,211,295,117,247,102,247],
    [90,220,145,220,134,258,109,300,119,325,162,322,165,340,38,338,39,323,93,315,93,247],
    [549,201,601,176,650,123,650,4,680,4,681,114,740,115,715,150,678,163,666,189,763,197,763,219,679,226,653,258,651,428,622,428,619,256,582,229,551,219],
    rect(629,323,729,345),rect(713,315,736,334),rect(142,130,190,173)],
   exits:[exit('town',18,207,'left',[82,206]),exit('hall',665,19,'up',[664,77]),exit('mill',637,415,'down',[636,357])],
   doors:[door('pavilion','听雨亭',168,139),door('umbrella','伞铺',57,164),door('fish','渔家',63,328),door('books','书坊',722,123),door('cloth','布庄',723,328)],
   sights:[sight('汲水阶',231,322,'…')],
   main:['祁照',367,200,'qi'],visitors:[[115,189],[634,218],[534,207],[195,271]],
   routes:[[[299,205],[393,202],[471,204]],[[166,157],[68,180],[136,239],[223,309]],[[619,201],[664,118],[710,129]],[[635,279],[699,334],[635,293]]],
   relic:['青石灯',567,201,'…']
  },
  hall:{
   spawn:[384,305],
   floor:[[198,150,257,151,267,170,507,169,514,149,554,149,558,233,604,242,615,281,532,309,487,317,245,315,150,278,168,213],
    rect(338,143,431,212),[337,288,435,288,451,428,312,428],
    rect(100,417,337,430),[119,428,81,428,72,372,89,313,53,307,46,232,66,168,41,76,42,5,58,5,60,74,92,164,67,244,78,288,113,312,99,393],
    rect(440,417,618,430),[579,429,612,394,649,368,625,312,674,305,689,358,621,428]],
   holes:[rect(181,207,235,234)],
   exits:[exit('bridge',381,414,'down',[384,358]),exit('herb',51,20,'up',[54,81])],
   doors:[door('shrine','正殿',383,148)],
   sights:[sight('钟楼',581,246,'…'),sight('西墙旧瓦',84,331,'…')],
   main:['祁照',409,215,'qi'],visitors:[[504,188],[301,245],[416,297],[557,271]],
   routes:[[[400,164],[348,243],[405,295]],[[563,243],[518,279],[437,305]],[[249,235],[272,284],[328,314]],[[376,367],[366,297],[464,282]]],
   relic:['雪中香炉',207,244,'…']
  },
  mill:{
   spawn:[440,209],
   floor:[[337,4,389,4,469,76,469,130,405,185,394,216,486,270,554,427,460,427,419,338,325,259,229,273,158,251,171,211,198,202,170,160,349,147,414,118,407,79],
    [341,222,484,132,568,105,602,146,611,174,702,178,758,190,753,241,641,254,607,312,537,345,443,316],
    rect(208,144,246,173),rect(111,247,205,258),rect(107,252,119,322),rect(78,277,120,285),
    [104,311,118,309,166,346,176,370,157,365,142,345,106,328]],
   exits:[exit('bridge',359,18,'up',[430,87]),exit('field',507,415,'down',[470,331])],
   doors:[door('workshop','碓房',227,150)],
   sights:[sight('分水闸',112,280,'…')],
   main:['水碓三铃',284,161],visitors:[[362,214],[475,264],[577,194],[216,218]],
   routes:[[[194,178],[213,231],[156,252],[113,280]],[[355,193],[513,224],[617,181]],[[431,123],[355,191],[461,314]]],
   relic:['残磨盘',626,181,'…']
  },
  field:{
   spawn:[320,169],
   floor:[[275,4,338,4,391,55,394,87,325,164,348,210,289,240,238,270,244,313,339,368,350,428,308,428,286,377,194,323,182,270,234,224,289,193,294,143,353,78,340,50],
    [43,194,92,186,183,188,207,185,260,197,319,179,315,213,173,238,129,226,46,221],
    rect(228,201,728,215),rect(48,259,233,270),[48,260,64,263,43,299,44,341,103,359,92,370,31,346,31,297],rect(82,357,248,370),rect(232,353,336,364),rect(319,361,696,373),
    [685,88,699,89,731,165,723,211,738,255,724,335,693,370,667,370,707,334,721,266,711,210,718,165],
    [468,210,480,211,470,269,477,293,461,325,461,364,449,364,449,328,461,293,457,268],
    [228,277,360,276,476,289,721,291,721,301,467,298,354,286,228,288],
    [462,211,459,180,494,82,393,87,396,77,506,73,515,82,471,181,473,210],
    [498,74,612,73,696,81,696,93,607,84,497,85]],
   holes:[rect(89,197,128,219)],
   exits:[exit('mill',307,17,'up',[366,77])],
   doors:[door('farm','田舍',188,192)],
   sights:[sight('稻草人',704,127,'…'),sight('灌渠',454,335,'…')],
   main:['老农',133,213,'old'],visitors:[[320,224],[460,208],[225,309],[598,365]],
   routes:[[[200,214],[301,206],[464,210]],[[305,207],[222,288],[329,370],[456,366]],[[591,208],[710,208],[712,138]],[[453,367],[464,255],[470,206]]],
   relic:['覆霜稻穗',554,210,'…']
  }
 };
 const scaled=pair=>pair.map(v=>v*1.25);
 for(const plot of Object.values(plots)){
   plot.width=960;plot.height=540;
   plot.spawn=scaled(plot.spawn);
   if(plot.boatArrival)plot.boatArrival=scaled(plot.boatArrival);
   plot.floor=plot.floor.map(scaled);plot.holes=(plot.holes||[]).map(scaled);
   plot.visitors=plot.visitors.map(scaled);
   plot.routes=plot.routes.map(route=>route.map(scaled));
   for(const p of [...plot.doors,...plot.sights,...plot.exits]){
     p.x*=1.25;p.y*=1.25;if(p.arrive)p.arrive=scaled(p.arrive);
   }
   for(const row of [plot.main,plot.relic,...plot.friends||[]]){row[1]*=1.25;row[2]*=1.25}
 }
 function inside(x,y,p){
  let hit=false;
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
   if((p[i+1]>y)!==(p[j+1]>y)&&x<(p[j]-p[i])*(y-p[i+1])/(p[j+1]-p[i+1])+p[i])hit=!hit;
  }
  return hit
 }
 function points(id,years,w){
   const a=plots[id],out=a.exits.map(e=>({...e,name:names[e.to]}));
   out.push(...a.doors.map(p=>({...p})),...a.sights.map(p=>({...p})));
   const [title,x,y,skin]=a.main;
   //…
   if(years&&id==='dock')out.push({...exit('herb',620,456,'right',a.boatArrival),name:'百草庐 · 水路',boat:true});
   if(years&&id==='herb')out.push({...exit('dock',811,194,'right',a.boatArrival),name:'渡口 · 水路',boat:true});
   if(!years){
     const after=id==='bridge'&&s.bridge,gate=id==='hall'&&!s.bridge;
     out.push({name:after?'石匣':gate?'告示':title,x,y,skin:after||gate?null:skin,main:true});
     for(const [name,x,y,skin,line] of a.friends||[])out.push({name,x,y,skin,line});
     if(id==='herb'&&s.dockTea==='served')out.push({...exit('dock',811,194,'right',a.boatArrival),name:'渡口 · 水路',boat:true});
   }
   const [name,rx,ry,line]=a.relic;
   out.push({name,x:rx,y:ry,line,relic:true});
   //…
   const slots=years?[[x,y],...a.visitors]:a.visitors;
   const people=w.people.filter(p=>RiverTime.alive(p)&&RiverTime.age(w,p)>=16&&
     (years||!cast[p.name])&&RiverTime.routine(w,p).site===id&&RiverTime.routine(w,p).action!=='歇宿');
   const queue=people.filter(p=>w.watch.includes(p.id)).concat(people.filter(p=>!w.watch.includes(p.id)));
   for(let i=0;i<Math.min(queue.length,slots.length);i++){
     const p=queue[i],line=Jianghu.sects.flatMap(j=>j.people).find(n=>n.name===p.name)?.voice;
     const skin=Figures.look(p.name,RiverTime.age(w,p));
     out.push({name:p.name,x:slots[i][0],y:slots[i][1],skin,visitor:p.id,line:line||'我今日在这儿'+RiverTime.routine(w,p).action+'…'});
   }
   return out
 }
 //…
 function terrain(plot){
   //…
   const free=(x,y)=>plot.floor.some(p=>inside(x,y,p))&&!plot.holes?.some(p=>inside(x,y,p));
   const step=4,width=Math.ceil(plot.width/step),len=width*Math.ceil(plot.height/step);
   const cell=i=>[i%width*step,Math.floor(i/width)*step];
   const valid=new Uint8Array(len);
   for(let i=0;i<len;i++)valid[i]=free(...cell(i));
   const dirs=[[0,1],[0,-1],[1,0],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]];
   function path(actor,target){
     const ox=Math.round(actor.x/step),oy=Math.round(actor.y/step);
     let start=ox+oy*width;
     if(!valid[start]){
       let nearest=Infinity;
       for(let i=0;i<len;i++)if(valid[i]){
         const [x,y]=cell(i),d=(x-actor.x)**2+(y-actor.y)**2;
         if(d<nearest){nearest=d;start=i}
       }
     }
     const prev=new Int32Array(len).fill(-1),q=[start];
     prev[start]=start;
     let best=start,min=Infinity;
     for(let n=0;n<q.length;n++){
       const cur=q[n],[x,y]=cell(cur);
       const d=(x-target.x)**2+(y-target.y)**2;
       if(d<min){min=d;best=cur}
       if(d<=4)break;
       for(const [dx,dy] of dirs){
         const next=cur+dx+width*dy;
         if(!valid[next]||prev[next]!==-1||(x===0&&dx<0)||(x===(width-1)*step&&dx>0))continue;
         if(dx&&dy&&(!valid[cur+dx]||!valid[cur+width*dy]))continue;
         prev[next]=cur;q.push(next);
       }
     }
     const steps=[];
     for(let i=best;i!==start;i=prev[i])steps.push(cell(i));
     return steps
   }
   return {free,path}
 }
 return {plots,terrain,points}
})();
