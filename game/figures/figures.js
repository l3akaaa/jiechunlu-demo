'use strict';
const Figures=(()=>{
  const dir=new URL('.',document.currentScript.src);
  const cast={
    boat:['沈渡','白蘋渡船工'],demon:['沈无咎','夜船守灯人'],paper:['沈小满','扎灯人'],
    guan:['关红绡','横江帮帮主'],du:['杜青禾','百草庐庐主'],qi:['祁照','栖霞观守阵人']
  };
  const townsfolk={
    tea:['茶娘','白蘋渡 · 斟茶'],old:['老船户','白蘋渡 · 收缆'],jade:['阿满','渡口茶舍 · 看茶'],
    monk:['行脚僧','布衣念珠'],straw:['农人','斗笠背篓'],wrap:['工匠','束巾短褐'],
    general:['守将','北岭关 · 旧甲未卸'],official:['司春台官员','乌纱青袍'],keeper:['守春人','桃核洲 · 蓑衣竹杖'],
    guard:['漕丁','临漕镇闸口'],granny:['老妇','补过的灰紫衫'],girl:['小丫头','跟着大人跑船']
  };
  const heroId=id=>['boat','demon','paper'].includes(id)?id:'boat';
  const sprites=new Map(),steps=new WeakMap();
  const villagers=new Set('tea old monk wrap straw jade ochre plum pine clay flax reed slate indigo general official keeper guard granny girl lu chuan shen boy lad tough lanky stub han chief veteran teller'.split(' '));
  const women=new Set('guan du plum jade tea lu granny girl paper han'.split(' ')),aged=new Set('old keeper granny monk general chuan veteran teller'.split(' '));
  function sheet(id){
    if(!Object.hasOwn(cast,id)&&!villagers.has(id))return;
    if(!sprites.has(id)){
      const sprite=new Image();
      sprite.src=new URL(id+'-stride.png',dir).href;
      sprites.set(id,sprite)
    }
    return sprites.get(id)
  }
  // 整张图集的剪影，落影用。只做一次。
  const shades=new Map();
  function shade(image){
    if(!shades.has(image)){
      const m=document.createElement('canvas');m.width=image.naturalWidth;m.height=image.naturalHeight;
      const g=m.getContext('2d');g.drawImage(image,0,0);g.globalCompositeOperation='source-in';g.fillStyle='#1d1530';g.fillRect(0,0,m.width,m.height);
      shades.set(image,m)
    }
    return shades.get(image)
  }
  function dock(c,id,direction,t,walking,style,actor,running=false){
    const image=sheet(id);
    if(!image?.naturalWidth)return false;
    const row=typeof direction==='number'?direction:({down:0,right:2,up:4,left:6}[direction]??0);
    const run=running&&image.naturalWidth===816;
    // Keep each traveller's phase across turns and pauses, without saving render state.
    let stride=t/640;
    if(actor){
      const prev=steps.get(actor);
      const travel=prev?Math.hypot(actor.x-prev.x,actor.y-prev.y):0;
      stride=prev?.stride||0;
      if(walking&&travel<18)stride=(stride+travel/(run?84:60))%1;
      steps.set(actor,{x:actor.x,y:actor.y,stride})
    }
    const col=walking&&t?(run?9:1)+Math.floor(stride*8)%8:0;
    c.imageSmoothingEnabled=false;
    c.save();c.globalAlpha*=.34;c.transform(1,0,-.62,.36,0,0);c.drawImage(shade(image),col*48,row*64,48,64,-24,-61,48,64);c.restore();
    c.drawImage(image,col*48,row*64,48,64,-24,-61,48,64);
    return true
  }
  // 过日子的动作（figures/work.cjs 出的图）。图还没到就先站着。
  const works=new Map();
  function work(c,id,row,n){
    if(!works.has(id)){const i=new Image();i.src=new URL(id+'-work.png',dir).href;works.set(id,i)}
    const image=works.get(id);if(!image.naturalWidth)return false;
    c.imageSmoothingEnabled=false;
    c.save();c.globalAlpha*=.34;c.transform(1,0,-.62,.36,0,0);c.drawImage(shade(image),n*80,row*72,80,72,-40,-66,80,72);c.restore();
    const h=n>=19&&n<21&&typeof WorkHolds!=='undefined'&&WorkHolds[id]?.[(n-19)*8+row],broom=()=>{
      let [x,y,dx,dy]=h;x-=40;y-=66;const d=Math.hypot(dx,dy)||1,s=dy<0?-1:1;dx=dx/d*s;dy=Math.max(.45,dy/d*s);
      const k=(-3-y)/dy,X=x+dx*k,Y=-3;c.lineCap='round';
      for(const [col,w] of [['#241a18',3],['#a9824c',1.4]]){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x-dx*9,y-dy*9);c.lineTo(X,Y-6);c.stroke()}
      for(const [col,w] of [['#2b2118',9],['#c2a05e',7]]){c.fillStyle=col;c.beginPath();c.moveTo(X-1.5,Y-8);c.lineTo(X+1.5,Y-8);c.lineTo(X+dx*3+w/2,Y+(w>8?1:0));c.lineTo(X+dx*3-w/2,Y+(w>8?1:0));c.fill()}
    };
    if(h&&!h[4])broom();c.drawImage(image,n*80,row*72,80,72,-40,-66,80,72);if(h&&h[4])broom();
    return true
  }
  function face(index,kind,id) {
    const key=[heroId(id),'guan','du','qi'][index];
    return '<div class="face f'+index+' '+kind+' fig-face" aria-hidden="true" style="--face:url('+dir.href+key+'-face.png);--walk:url('+dir.href+key+'-stride.png)"></div>'
  }
  function walk(walker,points,duration) {
    const figure=walker.querySelector('.fig-face');
    if(!figure)return;
    const directions=points.slice(1).map(([x,y],i)=>{
      const [a,b]=points[i];
      const row=(Math.round(Math.atan2(x-a,y-b)*4/Math.PI)+8)%8;
      return {backgroundPositionY:row*100/7+'%',offset:i/(points.length-1),easing:'steps(1,end)'};
    });
    directions.push({...directions.at(-1),offset:1});
    figure.animate(directions,{duration,easing:'ease-in-out',fill:'forwards'});
    figure.classList.add('stepping')
  }
  function gallery(host,initial='boat') {
    const dialog=host.tagName==='DIALOG';
    host.classList.add('figure-book');
    const roster=list=>Object.entries(list).map(([id,[name]])=>
      '<button type="button" data-model="'+id+'">'+name+'</button>').join('');
    host.innerHTML='<header>人物小像<button type="button" data-view="cast">看镇民</button>'+
      (dialog?'<button type="button" data-view="close">返回</button>':'<a href="actions.html">试招</a>')+'</header>'+
      '<section><div class="figure-turn"><canvas tabindex="0" role="img"></canvas></div>'+
      '<article><h2 aria-live="polite"></h2><p></p><nav aria-label="切换人物">'+roster(cast)+'</nav>'+
      '<div class="figure-angles"><button type="button" data-view="left" aria-label="向左转">←</button>'+
      '<button type="button" data-view="reset">正面</button><button type="button" data-view="right" aria-label="向右转">→</button></div>'+
      '<small>拖动人物可转身</small></article></section>';
    const canvas=host.querySelector('canvas'),ctx=canvas.getContext('2d');
    let mesh,yaw=.255,tilt=.08,drag=null,pending=0;
    function paint() {
      pending=0;
      const cell=Math.max(3,Math.round(canvas.clientHeight/96)),scale=1/cell;
      const width=Math.round(canvas.clientWidth*scale),height=Math.round(canvas.clientHeight*scale);
      if(!width||!height)return;
      canvas.width=width*cell;canvas.height=height*cell;
      const small=new OffscreenCanvas(width,height);
      small.getContext('2d').putImageData(new ImageData(pixelFigure(mesh,width,height,yaw,tilt,1,1.55),width,height),0,0);
      ctx.imageSmoothingEnabled=false;ctx.drawImage(small,0,0,width*cell,height*cell);
    }
    function update(){if(!pending)pending=requestAnimationFrame(paint)}
    function show(id){
      const [name,role]=cast[id]||townsfolk[id];
      host.querySelector('h2').textContent=name;
      host.querySelector('p').textContent=role;
      canvas.setAttribute('aria-label',name+'的全身模型，可按左右方向键转身');
      host.querySelectorAll('[data-model]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.model===id));
      mesh=Sculpt.build(id);yaw=.255;tilt=.08;update()
    }
    host.onclick=e=>{
      e.stopPropagation();
      const {model,view}=e.target.dataset;
      if(view==='cast'){
        const town=!host.querySelector('[data-model="tea"]');
        host.querySelector('nav').innerHTML=roster(town?townsfolk:cast);
        e.target.textContent=town?'看侠客':'看镇民';
        show(town?'tea':initial)
      }
      if(model)show(model);
      if(view==='close')return host.close();
      if(view==='reset'){yaw=0;tilt=0}
      if(view==='left'||view==='right')yaw+=(view==='left'?-1:1)*Math.PI/4;
      if(view)update()
    };
    host.onkeydown=e=>{
      e.stopPropagation();
      if(['ArrowLeft','ArrowRight'].includes(e.key)){
        yaw+=(e.key==='ArrowLeft'?-1:1)*Math.PI/8;update();e.preventDefault()
      }
    };
    canvas.onpointerdown=e=>{
      if(!e.isPrimary)return;
      drag={x:e.clientX,y:e.clientY,yaw,tilt,id:e.pointerId};
      canvas.setPointerCapture(e.pointerId)
    };
    canvas.onpointermove=e=>{
      if(drag?.id!==e.pointerId)return;
      yaw=drag.yaw+(e.clientX-drag.x)*Math.PI*1.65/canvas.clientWidth;
      tilt=Math.max(-.27,Math.min(.46,drag.tilt+(drag.y-e.clientY)*.004));
      update()
    };
    canvas.onlostpointercapture=()=>{drag=null;update()};
    const observer=new ResizeObserver(update);
    observer.observe(canvas);
    if(dialog)host.onclose=()=>{observer.disconnect();cancelAnimationFrame(pending);host.remove()};
    show(initial)
  }
  function open(){
    const win=document.createElement('dialog');
    win.setAttribute('aria-label','人物小像');
    document.body.append(win);
    gallery(win);
    win.showModal()
  }
  // 有名有姓的人各有一副固定样貌。按年纪、身份和师门挑，不求一人一张。
  const known={
    说书先生:'teller',大宝:'tough',二柱:'lanky',小胖:'stub',水匪甲:'wrap',水匪乙:'straw',水匪丙:'reed',丁潮生:'old',水匪头子:'chief',买船的人:'chief',山脚老兵:'veteran',押船老兵:'veteran',渡口泼皮:'wrap',
    陶砚:'wrap',汤四喜:'straw',武婆婆:'granny',陶九斤:'girl',
    钱万贯:'clay',鲍春雷:'reed',韩婶:'han',陆满仓:'lu',陆青萍:'lu',关大川:'chuan',沈长舟:'shen',
    妙觉:'monk',慧严:'monk',慧岸:'monk',净瓷:'monk',
    顾抱朴:'old',凌霄子:'slate',桑寄云:'keeper',宋见微:'indigo',
    祝青冥:'plum',柳折雪:'granny',柴姑:'granny',叶小蝉:'jade',
    关红绡:'guan',江跛子:'old',骆停云:'reed',关小楼:'ochre',
    杜青禾:'du',莫问津:'old',罗燕娘:'du',阿秤:'jade',
    闻松年:'keeper',祝玄素:'plum',游九章:'slate',祁照:'qi',
    陆千帆:'clay',秦照胆:'general',范采莲:'tea',陆三省:'flax',
    闻人笑:'slate',葛不言:'flax',方百变:'pine',豆蔻:'girl',
    晏无明:'demon',殷婆:'granny',马天寿:'clay',灯儿:'girl',
    季衡:'official',左连城:'old',尹长缨:'plum',季冬:'jade',
    沈渡:'boat',沈无咎:'demon',沈小满:'paper',茶娘:'tea',老船户:'old',阿满:'jade',行脚僧:'monk',农人:'straw',工匠:'wrap',
    麦婆:'granny',麦穗:'jade',邵三九:'guard',邵平:'guard',严半篙:'reed',严小篙:'ochre',冬娘:'plum',
    霍闻山:'general',霍宁:'general',程既白:'official',程小楷:'official',裴仲言:'official',裴允:'official',冯木匠:'wrap',冯小锯:'wrap',
    窦长庚:'general',窦春生:'general',柴五嫂:'tea',柴小雁:'jade',梁小五:'guard',韩石头:'guard',丁二牛:'guard',老甘:'old',
    葛月牙:'du',葛小潮:'ochre',邵四海:'clay',六一:'girl',阮令仪:'granny',阮六一:'du',石满仓:'straw',卢简:'official',
    陆三娘:'tea',温行舟:'pine'
  };
  // 其他模块爱用身份称呼，这里认得它们。
  const alias={soldier:'guard',archer:'indigo',smuggler:'reed',clerk:'slate',scholar:'slate',beggar:'reed',taoist:'indigo',
    lady:'plum',elder:'keeper',echo:'keeper',shen:'boat',captain:'general'};
  const hints=[[/婆|嬷|姥/,['granny']],[/丫|娃|童|小妹/,['girl']],[/将|都尉|校尉/,['general']],[/漕丁|兵|卒|差役|护运/,['guard']],[/官|掌印|录事|主簿|司春台/,['official']],
    [/僧|和尚|师太|长老僧|^[慧妙净]/,['monk']],[/守春/,['keeper']],[/翁|老[汉头丈船伯爷]|^老/,['old','keeper']],[/娘|嫂|婶|姑|姨|妇/,['tea','plum','du']],[/木匠|铁匠|匠/,['wrap']],[/船|篙|舵/,['reed','ochre']],[/农|樵|渔|菜/,['straw']]];
  // 没写进名册的人只有一个名字，就按名字里的字分男女，别叫错了脸。
  const strangers=['pine','flax','clay','slate','indigo','ochre','wrap','reed'],ladies=['jade','plum','tea'],girlish=/[晴雪岚棠溪月如晚莲梅兰香秀芳燕霞翠珠婉琴娥玉凤云]/;
  let worn={};   // 剧情里临时换的样子，比如小时候的主角
  function resolve(who){
    if(who==='你'||who==='主角')who='我';
    if(Object.hasOwn(worn,who))return worn[who];
    if(who==='我'||who==='你'||who==='主角')return heroId(typeof s!=='undefined'?s?.origin?.id:'');
    const name=String(who??'');
    if(Object.hasOwn(cast,name)||villagers.has(name))return name;
    if(Object.hasOwn(alias,name))return alias[name];
    if(Object.hasOwn(known,name))return grown(name,known[name]);
    let h=7;for(const ch of name)h=(h*31+ch.codePointAt(0))%99991;
    const pool=hints.find(([re])=>re.test(name))?.[1]||(girlish.test(name.slice(1))?ladies:strangers);
    return grown(name,pool[h%pool.length]);
  }
  // 上了年纪换老相，男女不混。地图小人、立绘、头像、交手都走 resolve，处处是同一张脸。
  function grown(name,id){
    if(Object.hasOwn(cast,id)||aged.has(id)||typeof RiverTime==='undefined'||typeof s==='undefined')return id;
    const w=s?.years,p=w?.people?.find(p=>p.name===name);
    return p&&RiverTime.age(w,p)>=62?women.has(id)?'granny':'old':id
  }
  const look=name=>resolve(name);
  const portrait=who=>who==null||who===''?'':new URL(resolve(who)+'-face.png',dir).href;
  let mien={};   // 剧情里临时的神情：{外形id:'cross'|'sad'}，只换立绘，小人不变
  const bust=who=>{const m=mien[resolve(who)];return portrait(who).replace('-face.png',(m?'-'+m:'')+'-bust.webp')};
  const art=id=>'<span class="b-art" aria-hidden="true"><img src="'+new URL(heroId(id)+'-pose.png',dir).href+'" alt=""></span>';
  return {face,walk,art,gallery,open,dock,work,portrait,bust,resolve,look,dress:map=>{worn=map||{};mien={}},feel:map=>{mien=map||{}}}
})();
