// 战场。场景上铺格子，走位、朝向、兵器射程都在这里算，不碰页面。身手与结算仍归 combat.js。
(function(root){
'use strict';
const Saga=typeof module==='object'?require('./core.js'):root.Saga;
const C=typeof module==='object'?require('./combat.js'):Saga.get('combat');
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// 八个朝向，次序同小人图：下、右下、右、右上、上、左上、左、左下。
const ways=[[0,1],[1,1],[1,0],[1,-1],[0,-1],[-1,-1],[-1,0],[-1,1]];
const W=18,H=15;

// —— 场地 —— . 可走　~ 水　# 高物，挡人也挡暗器　o 矮物，只挡人
const fields={
 bridge:{map:`#####~~~~~~~o.....
#####~~~~~~~o.....
#####~~~~~~~oo..#.
#####~~~~~~~.oo...
###..~~~~~~~......
....oooooooooo....
..................
..................
....oooooooooo....
###..~~~~~~~......
###.o~~~~~~~......
####o~~~~~~~......
####~~~~~~~~......
.oo~~~~~~~~~.oo...
o..~~~~~~~~~..oo..`,me:[2,7],foe:[13,6]},
 canal:{map:`~*11
..oo..............
..ooo.........o...
..................
..................`,me:[3,13],foe:[12,13]},
 capital:{map:`#*8
o..oooo.......ooo.
...oooo...........
...oooo...........
..................
..................
..................
..................`,me:[3,12],foe:[12,11]},
 dock:{map:`#########~~~~~~~~~
#########~~~~~~~~~
#########~~~~~~~~~
#########~~~~~~~~~
#######..~~#######
####.....~~#######
.........~~~~~~~~~
................~~
................~~
.........~~~~~~~~~
.........~~~~~~~~~
.......o.~~~~~~~~~
##....ooo~~~~~~~~~
####..ooo~~~~~~~~~
#####oooo~~~~~~~~~`,me:[2,8],foe:[9,7]},
 field:{map:`~~~####....#######
~~~####....#######
~~~###......######
~~oo..........####
~~o.............o~
~~o.............~~
~~..............~~
o..............o~~
...............o~~
...............oo~
~~............~~~~
~~~..........~~~~~
~~~..........~~~~~
~~~~~......~~~~~~~
~~~~~......~~~~~~~`,me:[4,8],foe:[12,7]},
 gorge:{scene:'gorge-gate',map:`~*8
..................
..................
..................
..................
..................
..................
..................`,me:[4,11],foe:[12,11]},
 hall:{map:`#*4
######......######
####...........###
..................
..................
..................
..................
..................
oo..............oo
oooooo......oooooo
oooooo......oooooo
oooooo......oooooo`,me:[4,9],foe:[12,8]},
 herb:{map:`#*4
########.....ooooo
######.......ooooo
##..............oo
..................
..................
oo................
ooo...............
ooo...............
oooo............oo
ooooo.........oooo
ooooo.........oooo`,me:[4,9],foe:[12,8]},
 isle:{map:`~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~
##################
###.######..###..~
###.######..###..~
.#..#####....##...
.#..........####..
.#...........##...
.##...........#...
..#...........#...
..................
..................
..................
..................`,me:[4,12],foe:[11,10]},
 mill:{map:`~########....#####
~########....#####
~########....#####
~########....#####
~########....#####
~####........#####
~~##..........o.##
~oo...............
oo~o..............
~~oo..............
~~oo..............
o~~o..............
oo~o............oo
~~~o...........oo.
~~~oo.............`,me:[5,10],foe:[13,9]},
 north:{map:`#*6
####............##
.##.............##
oo..............##
oo..............#.
oo................
oo................
..................
..................
..................`,me:[4,11],foe:[12,10]},
 port:{map:`~*8
.#####..oo.o...o..
........oo........
..................
..................
..................
..................
..................`,me:[4,12],foe:[12,11]},
 ruins:{map:`#*3
#########o########
..................
oooo..............
oooooo....~~~~....
ooooooo...~~~~....
oo..ooo...........
........####......
........######....
..................
..................
..................
..................`,me:[4,12],foe:[13,12]},
 town:{map:`########..########
########..########
########..########
########..########
########..########
########..########
o................o
..................
..................
..................
..................
oo..............oo
ooo............ooo
ooo............ooo
ooo............ooo`,me:[4,9],foe:[12,8]},
 wupeng:{map:`~*3
~~##############~~
~~##############~~
~###############~~
~###############~~
~~#............#~~
~#.............o#~
~oo............o#~
~oo............o#~
~~..............~~
~*3`,me:[4,9],foe:[11,9]}
};
for(const f of Object.values(fields)){
  f.rows=f.map.split('\n').flatMap(r=>r[1]==='*'?Array(+r.slice(2)).fill(r[0].repeat(W)):[r]);
  if(f.rows.length!==H||f.rows.some(r=>r.length!==W))throw Error('场地尺寸不对：'+f.rows.map(r=>r.length));
}
const near2={ice:'ruins',boat:'wupeng'};
const fieldOf=site=>fields[site]?site:near2[site]||'town';

// —— 兵器 ——
// 式样：点 单个目标；线 一条直线；扇 身前三格；圈 身周一圈；团 落点三乘三；突 冲过去；跃 跳到人背后。
// near、far 是够得着的格数。cd 是几回合用一次，cost 是耗气。
const arms={
 剑:{name:'剑',move:5,note:'隔一格就能刺到，步子灵',skills:[
  {name:'分水',shape:'线',far:2,pow:11,anim:'thrust',desc:'直刺两格，穿过头一个人'},
  {name:'回风',shape:'扇',far:1,pow:12,cost:1,cd:2,anim:'sweep',desc:'横扫身前三格'},
  {name:'掠影',shape:'突',far:4,pow:14,cost:2,cd:3,anim:'thrust',desc:'一线冲过四格，路上的人都挨一剑，人落在他们背后'}]},
 刀:{name:'刀',move:4,note:'身前三格一刀带过，专打人堆',skills:[
  {name:'拖泥',shape:'扇',far:1,pow:11,anim:'sweep',desc:'横劈身前三格'},
  {name:'开山',shape:'点',far:1,pow:21,cost:1,cd:2,anim:'chop',eff:'破守',desc:'双手下劈一人，架住也没用'},
  {name:'卷地',shape:'圈',far:1,pow:14,cost:2,cd:3,anim:'sweep',eff:'流血',desc:'转一整圈，周围的人都见血'}]},
 枪:{name:'枪',move:4,note:'三格之外就能扎到人，贴了身反而别扭',skills:[
  {name:'中平',shape:'线',far:3,pow:12,weak:1,anim:'pthrust',desc:'直扎三格，一枪串到底。贴身的只挨一半'},
  {name:'拦门',shape:'扇',far:2,pow:9,cost:1,cd:2,push:2,anim:'psweep',desc:'横抡两格深，把人扫退两格'},
  {name:'回马',shape:'线',far:4,pow:20,cost:2,cd:3,weak:1,anim:'pthrust',back:2,desc:'扎穿四格，自己借力退开两步'}]},
 棍:{name:'棍',move:4,note:'四面都护得住，打着人就推开',skills:[
  {name:'扫堂',shape:'扇',far:1,pow:10,push:1,anim:'psweep',desc:'横扫身前三格，推开一步。推进水里最好'},
  {name:'点水',shape:'线',far:2,pow:12,cost:1,cd:2,eff:'寒滞',anim:'pthrust',desc:'棍头点出两格，被点的人迈不开步'},
  {name:'搅江',shape:'圈',far:2,pow:11,cost:2,cd:3,push:2,anim:'psweep',desc:'抡圆了转两格，周围的人全推开'}]},
 拳:{name:'拳掌',move:5,note:'只打得到贴身的人，胜在快和狠',skills:[
  {name:'连环',shape:'点',far:1,pow:6,hits:2,anim:'punch',desc:'贴身两拳'},
  {name:'推山',shape:'点',far:1,pow:15,cost:1,cd:2,push:3,anim:'palm',desc:'双掌推出三格。撞上墙和人更疼'},
  {name:'游龙',shape:'跃',far:3,pow:9,cost:2,cd:3,hits:2,anim:'kick',desc:'三格之内翻到他背后，再下脚'}]},
 镖:{name:'暗器',move:4,note:'远远就能伤人，被贴了身就难受',skills:[
  {name:'飞镖',shape:'点',near:2,far:7,pow:9,shot:1,anim:'throw',desc:'两到七格，中间不能隔墙'},
  {name:'漫天',shape:'团',near:2,far:5,pow:9,cost:1,cd:2,shot:1,anim:'throw',desc:'撒一把，落点三乘三格都挨打'},
  {name:'透骨',shape:'线',far:8,pow:16,cost:2,cd:3,eff:'流血',shot:1,anim:'throw',desc:'一线打穿八格'}]}
};
// 对手各使什么。
const holds={dummy:'拳',ruffian:'拳','canal-guard':'棍',smuggler:'刀','gorge-captain':'枪',clerk:'剑',auditor:'拳',deserter:'刀',general:'刀',echo:'拳',keeper:'棍',qi:'剑',guan:'拳',
 wupo:'镖',tao:'拳',qian:'棍',huian:'棍',song:'剑',liu:'剑',ye:'镖',luo:'棍',fan:'刀',wen:'镖',fang:'拳',yin:'镖',yan:'拳',yinl:'枪',jiheng:'拳',du:'棍',scout:'镖',escort:'刀',wenxz:'拳',lusan:'棍'};
const sects={chi:'拳',gai:'棍',shao:'棍',wu:'剑',emei:'剑',river:'拳',grass:'棍',snow:'剑',lu:'刀',ting:'镖',ye:'镖',tai:'枪'};
const gangs={tai:['刀','枪','刀'],lu:['刀','棍','刀']};
const words=[[/剑/,'剑'],[/刀/,'刀'],[/枪|戟|矛/,'枪'],[/棍|杖|篙|桨|锄/,'棍'],[/暗器|镖|弓|箭|射|针|飞叶/,'镖'],[/拳|掌|手法|指/,'拳']];
const wordArm=t=>words.find(([re])=>re.test(t||''))?.[1];
const armOf=(x={})=>x.arm&&arms[x.arm]?x.arm:holds[x.id]||wordArm(x.style)||sects[x.sect]||holds[x.like]||'拳';
// 功法认兵器：剑法要拿剑，掌法要空手，步法和心法不挑。
function needOf(name){
  if(/步|引|行$|诀$|术$|归云|推演|石磨/.test(name)&&!/剑|飞叶/.test(name))return '';
  if(/飞叶|掷|镖/.test(name))return '镖';
  if(/拨浪|孤舟/.test(name))return '棍';
  if(/回手$|涌$/.test(name))return '';
  return wordArm(name)||(/手$|手\b|托钵|火候|请上来/.test(name)?'拳':'');
}
const effects={寒滞:'两回合步子短两格',流血:'三回合里每回合掉气势',破守:'架不住',推开:'推开两格',抢近:'先冲上去再打',抽身:'打完跳开两格',破绽:'两回合里多挨两成半',
 得气:'多收一口气',借势:'下一次出手重四成',回敬:'这回合谁打你，你还他一半',卸力:'这回合挨打减半',疗伤:'缓回一截气势',夺气:'打断他正在蓄的力'};
function skillOf(a,i){
  const need=needOf(a.name),far=a.reach[1],base={id:'art'+i,name:a.name,cost:Math.max(1,a.cost),cd:a.stance==='守'?3:2,eff:a.eff,need,art:true,lv:a.lv||1};
  if(a.stance==='守')return {...base,shape:'自',pow:0,free:true,desc:effects[a.eff]};
  if(a.stance==='游')return {...base,shape:far>1&&!need?'跃':'突',far:far>1?4:3,pow:a.pow*1.35,anim:'dash',desc:(far>1&&!need?'翻到四格内一人的背后':'冲过三格，伤到路上的人')+'。'+effects[a.eff]};
  if(need==='镖')return {...base,shape:'点',near:2,far:6,pow:a.pow*1.4,shot:1,anim:'throw',desc:'六格内一人。'+effects[a.eff]};
  if(far>1)return {...base,shape:'线',far:4,pow:a.pow*1.35,wave:1,anim:'wave',desc:'劲力冲出四格。'+effects[a.eff]};
  return {...base,shape:'扇',far:1,pow:a.pow*1.5,anim:'heavy',desc:'身前三格。'+effects[a.eff]};
}
const burstSkill=b=>({id:'burst',name:b.me.burst||'大江东去',shape:'圈',far:3,pow:30,cost:0,cd:0,eff:'破守',push:1,burst:true,anim:'burst',desc:'怒气满了才使得出。三格之内，一个不剩'});

// 轻重都在这一处调。
const K={side:1.25,back:1.6,meSide:1.12,meBack:1.3,guard:.4,open:1.25,foe:1.75,arm:{剑:.86,刀:1.3,枪:1.2,棍:1.4,拳:.62,镖:1.3},heavy:1.7,riposte:2.2,spent:2,mobHp:11,mobHit:.42,vary:.1,crash:6,drown:12,foeHp:2.15,zoc:2,cap:.6};
const rnd=(A,n)=>{A.seed=(Math.imul(1664525,A.seed)+1013904223)>>>0;return Math.floor(A.seed/4294967296*n)};
const dirOf=(dx,dy)=>((Math.round(Math.atan2(dx,dy)*4/Math.PI)%8)+8)%8;
const gap=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const spanOf=(a,b)=>Math.round(Math.hypot(a.x-b.x,a.y-b.y));
const cell=(A,x,y)=>x<0||y<0||x>=W||y>=H?'#':A.rows[y][x];
const live=A=>A.units.filter(u=>u.hp>0);
const at=(A,x,y)=>A.units.find(u=>u.hp>0&&u.x===x&&u.y===y);
const free=(A,x,y)=>cell(A,x,y)==='.'&&!at(A,x,y);
const foesOf=(A,u)=>live(A).filter(v=>v.side!==u.side);

function owned(w){
  const st=Saga.of(w,'combat'),born=Saga.setup(w).hero||'boat';
  st.arms??={demon:['刀','拳'],paper:['镖','剑']}[born]?.slice()||['棍','拳'];
  return st.arms;
}
function create(w,spec={}){
  spec=typeof spec==='string'?{foe:spec}:spec||{};
  const b=C.create(w,spec),st=Saga.of(w,'combat'),mine=owned(w).slice();
  for(const a of b.arts){const n=needOf(a.name);if(n&&!mine.includes(n))mine.push(n)}
  if(b.drill)for(const k of Object.keys(arms))if(!mine.includes(k))mine.push(k);
  const as=spec.as;
  if(as)mine.splice(0,mine.length,as.arm);else if(spec.arm&&spec.rack===false&&!mine.includes(spec.arm))mine.push(spec.arm);
  const site=fieldOf(spec.site||w.place),f=fields[site];
  const A={b,site,scene:f.scene||site,rows:f.rows,seed:b.seed,turn:1,units:[],log:[],events:[],mine,over:null,combo:0,story:!!(as||spec.tutor||spec.doom||spec.story),doom:!!spec.doom,tutor:spec.tutor||null,step:0,knows:spec.knows||null,hands:spec.hands||3,plain:!!spec.plain};
  if(as){b.arts=[];b.rout=false;b.me.name=as.name;b.me.max=b.me.hp=Math.round(b.me.max*2.6);b.me.deal=2.1;b.me.qi=b.me.qiMax;b.me.rage=100;b.me.burst=as.burst||'一篙横江';b.lead=0;b.salve=0}
  if(spec.tutor)b.arts=[];                              // 学的时候只摆手里这一样，别的先收着
  const hit=Math.pow(1.13,b.lead),hold=mine.includes(spec.arm)?spec.arm:mine.includes(st.hold)?st.hold:mine[0];
  const add=u=>{const n={dir:2,st:{},cd:{},guard:0,counter:0,soak:0,boost:0,lead:null,...u};A.units.push(n);return n};
  const hero=add({id:'me',side:'me',kind:'hero',name:b.me.name,arm:hold,hp:b.me.hp,max:b.me.max,deal:hit*b.me.deal,take:b.me.take/hit,qi:Math.max(2,b.me.qi),qiMax:b.me.qiMax,quick:b.me.kind==='引'?1:0});
  put(A,hero,...f.me);
  if(b.ally){
    const p=C.resolve(w,b.ally.id);
    put(A,add({id:'pal',side:'me',kind:'ally',name:b.ally.name,skin:p.skin,arm:armOf(p),hp:Math.round(b.me.max*.8),max:Math.round(b.me.max*.8),deal:hit*.85,take:1/hit,qi:2,qiMax:5}),f.me[0]-1,f.me[1]+1);
  }
  const might=Math.sqrt(b.foe.might||1),hp=Math.round(b.foe.max*K.foeHp*(b.mob?.8:1));
  const boss=add({id:'foe',side:'foe',kind:'boss',name:b.foe.name,skin:b.foe.skin,arm:armOf({...b.foe,...(typeof spec.foe==='object'?spec.foe:{}),id:b.foe.id,style:spec.foe?.style||Saga.person(w,b.foe.person)?.style}),dir:6,hp,max:hp,deal:might,take:1,still:b.foe.trait==='steady'&&b.foe.id==='dummy'});
  put(A,boss,...f.foe);
  const kinds=gangs[b.foe.sect]||['刀','棍','拳'],skins=b.foe.sect==='tai'?['guard','guard','reed']:['reed','wrap','clay'];
  for(let i=0;i<b.mob;i++){
    const spot=[[-2,-1],[-2,1],[-1,2],[-1,-2],[1,2],[1,-1]][i];
    put(A,add({id:'mob'+i,side:'foe',kind:'mob',name:spec.gang?.[i]?.name||'喽啰',skin:spec.gang?.[i]?.skin||skins[i%3],arm:spec.gang?.[i]?.arm||kinds[i%kinds.length],dir:6,hp:K.mobHp,max:K.mobHp,deal:might*K.mobHit,take:1}),f.foe[0]+spot[0],f.foe[1]+spot[1]);
  }
  for(const u of A.units)u.dir=face(A,u);
  names(A);A.queue=live(A).map(u=>u.id);prepare(A);
  A.now=null;next(A);
  return A;
}
// —— 边打边教 —— 一次只教一件事，学会了才换下一件。教的时候谁也打不死谁。
const lesson=A=>A.tutor?.[A.step]||null;
const calm=q=>q&&['move','hit','back','burst'].includes(q.until);   // 这几课对手站着不动，等你试
function prepare(A){
  const q=lesson(A);A.safe=!!q;if(!q)return;
  if(q.until==='burst')A.b.me.rage=100;
  if(q.until==='back')expose(A);
  for(const u of A.units)if(u.kind!=='mob'&&u.hp>0){u.hp=Math.max(u.hp,Math.round(u.max*.6));if(calm(q))u.charge=null}
}
// 教绕背时，让对手侧过身，背后留出一格走得到的地方。
const behind=(A,v)=>[4,3,5].map(n=>ways[(v.dir+n)%8]).map(([i,j])=>[v.x+i,v.y+j]);
function expose(A){
  const v=unit(A,'foe'),me=unit(A,'me'),R=reach(A,me,90).cells,f=face(A,v);
  for(const n of [0,1,-1,2,-2,3,-3,4]){v.dir=(f+n+8)%8;if(behind(A,v).some(([x,y])=>R.has(x+','+y)))return}
  v.dir=f;
}
const passed={
  move:e=>e.t==='move'&&e.who==='me',
  hit:e=>e.t==='act'&&e.who==='me'&&e.hits.length>0,
  back:e=>e.t==='act'&&e.who==='me'&&e.hits.some(h=>h.side===2),
  guard:e=>e.t==='act'&&e.who!=='me'&&e.hits.some(h=>h.id==='me'&&h.parry),
  dodge:e=>e.t==='act'&&e.who!=='me'&&e.marked&&!e.hits.some(h=>h.id==='me'),
  burst:e=>e.t==='act'&&e.who==='me'&&!!e.skill.burst
};
// 看刚发生的几件事够不够过这一课。一串动作里最多过一课，免得一步跳两课。
function learn(A,events){
  const q=lesson(A);
  if(!q||A.over)return false;
  // 还手、躲开两课，师父打空四回还没学会就先放过去，免得有人一直卡在这里。
  if(['guard','dodge'].includes(q.until))A.tries=(A.tries||0)+events.filter(e=>e.t==='act'&&e.marked).length;
  // 绕背、绝招两课，出手六回还没做对也放过去。
  if(['back','burst'].includes(q.until))A.tries=(A.tries||0)+events.filter(e=>e.t==='act'&&e.who==='me').length*2/3;
  if(!events.some(e=>passed[q.until]?.(e))&&!(A.tries>=4))return false;
  A.step++;A.tries=0;prepare(A);
  if(!lesson(A)){
    if(A.b.spar||A.b.drill)over(A,'win');
    else for(const u of A.units)if(u.kind!=='mob')u.hp=u.max;
  }
  return true;
}
// 落子。原位有人有物，就近找一格。
function put(A,u,x,y){
  for(let r=0;r<9;r++)for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++)if(Math.max(Math.abs(i),Math.abs(j))===r&&cell(A,x+i,y+j)==='.'&&!A.units.some(v=>v!==u&&v.hp>0&&v.x===x+i&&v.y===y+j)){u.x=x+i;u.y=y+j;return}
}
const nearest=(A,u)=>foesOf(A,u).sort((a,b)=>gap(u,a)-gap(u,b)||a.hp-b.hp)[0];
function face(A,u){const t=nearest(A,u);return t?dirOf(t.x-u.x,t.y-u.y):u.dir}
// 对手的招名与起手，仍用名册里写的那几句。
function names(A){
  const u=A.units.find(v=>v.kind==='boss'),m=A.b.foe.moves.filter(x=>x.stance==='攻').sort((a,b)=>a.pow-b.pow),y=A.b.foe.moves.find(x=>x.stance==='游');
  u.called=[m[0],y||m[1]||m[0],m.at(-1)].map(x=>x?{name:x.name,tell:x.tell}:null);
}
const unit=(A,id)=>A.units.find(u=>u.id===id);
const cur=A=>unit(A,A.now);
function skills(A,u){
  const own=arms[u.arm].skills.map((k,i)=>({id:'s'+i,cost:0,cd:0,near:1,...k,...(u.called?.[i]?{name:u.called[i].name,tell:u.called[i].tell}:{})}));
  if(u.kind==='mob')return own.slice(0,1);
  if(u.kind!=='hero')return own.slice(0,A.hands);
  // knows：这时候只会哪几手（写名字挑兵器里的，写对象是没学武时的笨办法）；plain：绝招、架势都还没学
  const known=A.knows?A.knows.map((k,i)=>typeof k==='string'?own.find(o=>o.name===k):{id:'own'+i,cost:0,cd:0,near:1,...k}):own;
  return [...known,...A.b.arts.map(skillOf),...A.plain?[]:[burstSkill(A.b)]];
}
function blocked(A,u,k){
  if(A.over)return '胜负已分';
  if(k.burst)return A.b.me.rage>=100?u.acted?'这回合已出过手':'':'怒气未满';
  if(k.free?u.freed:u.acted)return '这回合已出过手';
  if(k.need&&k.need!==u.arm)return '要用'+arms[k.need].name;
  if(u.cd[k.id])return '还要 '+u.cd[k.id]+' 回合';
  if(u.kind!=='mob'&&u.side==='me'&&k.cost>u.qi)return '气不够';
  return '';
}

// —— 走动 —— 直走一格算二，斜走算三；擦着敌人走要多花力气，绕后得算好步数。
const steps=u=>Math.max(2,2*((arms[u.arm].move)+(u.quick||0)-(u.st.寒滞?2:0)-(u.kind==='mob'?1:0)));
function reach(A,u,budget=u.move){
  const key=(x,y)=>y*W+x,cost=new Map([[key(u.x,u.y),0]]),from=new Map(),open=[[0,u.x,u.y]],enemy=foesOf(A,u);
  const stuck=(x,y)=>enemy.some(v=>Math.max(Math.abs(v.x-x),Math.abs(v.y-y))===1);
  while(open.length){
    open.sort((a,b)=>a[0]-b[0]);const [d,x,y]=open.shift();
    if(d>cost.get(key(x,y)))continue;
    const slow=stuck(x,y)?K.zoc:0;
    ways.forEach(([i,j])=>{
      const X=x+i,Y=y+j,other=at(A,X,Y);
      if(cell(A,X,Y)!=='.'||other&&other.side!==u.side)return;
      if(i&&j&&(cell(A,x+i,y)!=='.'&&cell(A,x,y+j)!=='.'))return;
      const D=d+(i&&j?3:2)+(slow&&stuck(X,Y)?slow:0);
      if(D>budget||D>=(cost.get(key(X,Y))??1e9))return;
      cost.set(key(X,Y),D);from.set(key(X,Y),[x,y]);open.push([D,X,Y]);
    });
  }
  const out=new Map();
  for(const [k,d] of cost){const x=k%W,y=(k-x)/W;if(d===0||!at(A,x,y))out.set(x+','+y,d)}
  return {cells:out,path(x,y){if(!out.has(x+','+y))return null;const p=[];while(x!==u.x||y!==u.y){p.unshift([x,y]);[x,y]=from.get(key(x,y))}return p}};
}
function move(A,u,x,y){
  const r=reach(A,u),p=r.path(x,y);
  if(!p?.length)return null;
  u.move-=r.cells.get(x+','+y);
  const a=[u.x,u.y],q=p.at(-2)||a;u.x=x;u.y=y;u.dir=dirOf(x-q[0],y-q[1]);u.guard=0;
  const e={t:'move',who:u.id,from:a,path:p};A.events.push(e);return e;
}

// —— 出手 ——
// 两格之间有没有高物挡着。
function sees(A,a,b){
  const n=Math.max(Math.abs(b.x-a.x),Math.abs(b.y-a.y))*2;
  for(let i=1;i<n;i++){const x=Math.round(a.x+(b.x-a.x)*i/n),y=Math.round(a.y+(b.y-a.y)*i/n);if((x!==a.x||y!==a.y)&&(x!==b.x||y!==b.y)&&cell(A,x,y)==='#')return false}
  return true;
}
// 朝 (x,y) 使这一手，会落在哪些格。够不着给 null。
function area(A,u,k,x,y,o=u){
  const near=k.near||1,far=k.far||0,me={x:o.x,y:o.y},t={x,y},d=dirOf(x-me.x,y-me.y),out=[];
  const okay=(X,Y)=>X>=0&&Y>=0&&X<W&&Y<H&&cell(A,X,Y)!=='#';
  if(k.shape==='自')return [[me.x,me.y]];
  if(k.shape==='圈'){for(let j=-far;j<=far;j++)for(let i=-far;i<=far;i++)if((i||j)&&okay(me.x+i,me.y+j)&&(far<3||Math.hypot(i,j)<3.7)&&sees(A,me,{x:me.x+i,y:me.y+j}))out.push([me.x+i,me.y+j]);return out}
  if(x===me.x&&y===me.y)return null;
  if(k.shape==='点'||k.shape==='跃'||k.shape==='团'){
    const g=far>1?Math.max(spanOf(me,t),gap(me,t)>1?2:1):gap(me,t);
    if(g<near||g>far||!okay(x,y)||!sees(A,me,t))return null;
    if(k.shape==='团'){for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)if(okay(x+i,y+j))out.push([x+i,y+j]);return out}
    if(k.shape==='跃'){const v=at(A,x,y);if(!v||v.side===u.side||!landing(A,u,v))return null}
    return [[x,y]];
  }
  if(k.shape==='线'||k.shape==='突'){
    const [i,j]=ways[d];
    for(let n=1;n<=far;n++){if(!okay(me.x+i*n,me.y+j*n))break;out.push([me.x+i*n,me.y+j*n])}
    if(k.shape==='突'){while(out.length&&!(cell(A,...out.at(-1))==='.'&&(!at(A,...out.at(-1))||at(A,...out.at(-1))===u)))out.pop()}
    return out.length?out:null;
  }
  // 扇
  for(let n=1;n<=far;n++)for(const e of [-1,0,1]){
    const [i,j]=ways[(d+e+8)%8],X=me.x+i*n,Y=me.y+j*n;
    if(okay(X,Y))out.push([X,Y]);
    if(n===2){const [p,q]=ways[(d+e+9)%8],a=me.x+i+p,b=me.y+j+q;if(e<1&&okay(a,b)&&!out.some(c=>c[0]===a&&c[1]===b))out.push([a,b])}
  }
  return out;
}
// 跳到那人背后的一格，背后站不下就挑旁边的。
function landing(A,u,v){
  const back=(v.dir+4)%8;
  for(const e of [0,1,-1,2,-2,3,-3,4]){const [i,j]=ways[(back+e+8)%8];if(cell(A,v.x+i,v.y+j)==='.'&&(!at(A,v.x+i,v.y+j)||at(A,v.x+i,v.y+j)===u))return [v.x+i,v.y+j]}
  return null;
}
// 爹教的让半步：直着来的重手，侧身让半步他就栽过去；横着扫一片的让不开，只能走。看红格的样子就分得出。
const parryable=k=>k.shape==='点'||k.shape==='线';
// 脚下是不是红格：谁要打你，架住能不能还手。不在红格里就给 null。
function threat(A,v){
  const u=foesOf(A,v).find(u=>u.charge?.cells.some(c=>c[0]===v.x&&c[1]===v.y));
  const ok=!A.plain&&parryable(u?.charge.skill||{});return u?{by:u.id,can:ok&&!v.spent,spent:ok?v.spent||0:0}:null;
}
// 还的那一下，用手里兵器的头一式。隔着一格的，他收不住脚会栽到跟前来；再远就只能让开，还不上。
function riposte(A,v,u){
  const k=skills(A,v)[0],g=gap(u,v),can=w=>k.shot&&gap(w,v)===1||!!area(A,v,k,w.x,w.y)?.some(c=>c[0]===w.x&&c[1]===w.y);
  let w=u,lurch=null;
  if(g===2&&!can(u)){
    const near=ways.map(([i,j])=>[v.x+i,v.y+j]).filter(([x,y])=>gap(u,{x,y})===1&&free(A,x,y)).sort((a,b)=>Math.hypot(a[0]-u.x,a[1]-u.y)-Math.hypot(b[0]-u.x,b[1]-u.y))[0];
    if(near){lurch=near;w={...u,x:near[0],y:near[1]}}
  }
  return can(w)?{skill:k,n:damage(A,v,w,k,v,K.riposte).n,lurch}:null;
}
// 从哪一面挨的打：0 正面 1 侧面 2 背后
function flank(v,from){const d=dirOf(from.x-v.x,from.y-v.y),n=Math.min((d-v.dir+8)%8,(v.dir-d+8)%8);return n<2?0:n<3?1:2}
function damage(A,u,v,k,from=u,mult=1){
  let side=k.shape==='圈'&&k.burst?0:flank(v,from);
  if(side===1&&v.guard&&v.watch===u.id)side=0;        // 架着的人盯住了他，绕到侧面也跟着转；绕到正背后就来不及了
  let n=k.pow*(k.hits||1)*u.deal*v.take*mult*(v.side==='me'?[1,K.meSide,K.meBack]:[1,K.side,K.back])[side];
  if(k.weak&&gap(from,v)===1)n*=.5;
  if(k.shot&&gap(from,v)===1)n*=.6;
  if(v.st.破绽)n*=K.open;
  if(u.boost)n*=1.4;
  if(v.soak)n*=.5;
  let held=false;
  if(v.guard&&side===0&&k.eff!=='破守'){n*=K.guard;held=true}
  if(u.side==='foe')n*=K.foe*(u.kind==='boss'?K.arm[u.arm]:1);
  if(v.kind==='mob'&&u.side==='me')n=Math.max(n,v.max);
  if(A.b.rout&&u.kind==='hero'&&v.kind==='boss')n=Math.max(n,v.hp);
  if(v.side==='me')n=Math.min(n,v.max*K.cap);          // 再重的一记也不至于满气势直接倒
  return {n:Math.max(1,Math.round(n)),side,held};
}
// 预告：打得到谁、各挨多少。
function forecast(A,u,k,x,y,o=u){
  const cells=area(A,u,k,x,y,o);if(!cells)return null;
  let from=o,land=null;
  if(k.shape==='跃'){land=landing(A,u,at(A,x,y));from={x:land[0],y:land[1]}}
  if(k.shape==='突')land=cells.at(-1);
  const hits=[];
  for(const v of foesOf(A,u))if(cells.some(c=>c[0]===v.x&&c[1]===v.y)){
    const src=k.shape==='跃'?from:o,d=damage(A,u,v,k,src);hits.push({id:v.id,...d,kill:d.n*(1-K.vary)>=v.hp});
  }
  return {cells,hits,land};
}
const rage=(A,n)=>{A.b.me.rage=clamp((A.b.me.rage||0)+n,0,100)};
function hurt(A,v,n){v.hp=Math.max(A.safe&&v.kind!=='mob'?1:0,v.hp-n);return n}
function shove(A,u,v,n,from){
  const [i,j]=ways[dirOf(v.x-from.x,v.y-from.y)],e={who:v.id,from:[v.x,v.y],path:[],crash:0,wet:false};
  if(v.still)return null;
  for(let s=0;s<n;s++){
    const X=v.x+i,Y=v.y+j,c=cell(A,X,Y),other=at(A,X,Y);
    if(c==='~'){
      e.path.push([X,Y]);e.wet=true;
      if(v.kind==='mob')v.hp=0;
      else{hurt(A,v,Math.min(K.drown,v.side==='me'?v.hp-1:v.hp));v.st.寒滞=2;v.charge=null;const x=v.x,y=v.y;v.x=v.y=-9;put(A,v,x,y);e.land=[v.x,v.y]}
      e.crash=K.drown;break;
    }
    if(c!=='.'||other){
      e.crash=K.crash;hurt(A,v,Math.min(K.crash,v.side==='me'?v.hp-1:v.hp));
      if(other&&other.side===v.side){e.other=other.id;hurt(A,other,Math.min(K.crash,other.side==='me'?other.hp-1:other.hp))}
      break;
    }
    v.x=X;v.y=Y;e.path.push([X,Y]);
  }
  return e.path.length||e.crash?e:null;
}
function act(A,u,k,x,y,marked){
  const why=marked?'':blocked(A,u,k);if(why){A.note=why;return null}
  if(k.shape==='自')return poise(A,u,k);
  const plan=marked?{cells:marked,hits:[]}:forecast(A,u,k,x,y);if(!plan)return null;
  const start={x:u.x,y:u.y};u.dir=dirOf(x-u.x,y-u.y);if(k.shape==='圈'&&x===u.x&&y===u.y)u.dir=face(A,u);
  if(plan.land){u.x=plan.land[0];u.y=plan.land[1]}
  const from=k.shape==='跃'?{x:u.x,y:u.y}:start;
  if(k.shape==='跃')u.dir=dirOf(x-u.x,y-u.y);
  u.guard=0;
  if(!marked){u.acted=true;if(k.cd)u.cd[k.id]=k.cd+1;if(u.side==='me')u.qi=clamp(u.qi-(k.cost||0),0,u.qiMax)}
  if(k.burst)A.b.me.rage=0;
  const e={t:'act',who:u.id,skill:k,from:[start.x,start.y],to:[u.x,u.y],aim:[x,y],dir:u.dir,cells:plan.cells,hits:[],push:[],back:[],heavy:!!marked||k.cost>=2||k.burst,marked:!!marked};
  const targets=foesOf(A,u).filter(v=>plan.cells.some(c=>c[0]===v.x&&c[1]===v.y));
  const pushes=[];
  for(const v of targets){
    const d=damage(A,u,v,k,from,marked?K.heavy:1);
    // 看准了：红格里站住不跑，正对着他架起来。让开半步，他打滑了，当场还他一下。
    if(marked&&v.guard&&v.watch===u.id&&parryable(k)&&!v.spent&&!(A.plain&&v.kind==='hero')){
      v.spent=K.spent+1;                     // 还完一手，要缓两个回合才能再还
      const b=riposte(A,v,u);e.hits.push({id:v.id,n:0,side:0,held:true,parry:true,dead:false});
      if(b?.lurch){[u.x,u.y]=b.lurch;e.lurch=b.lurch}
      if(b){const n=hurt(A,u,Math.max(1,Math.round(b.n*(1-K.vary+2*K.vary*rnd(A,1000)/1000))));e.back.push({who:v.id,skill:b.skill,n,dead:u.hp<=0})}
      if(v.kind==='hero')rage(A,20);
      u.dir=dirOf(u.x-v.x,u.y-v.y);          // 收不住脚，背后露给你
      continue;
    }
    let n=Math.max(1,Math.round(d.n*(1-K.vary+2*K.vary*rnd(A,1000)/1000)));
    if(v.kind==='mob'&&u.side==='me')n=Math.max(n,v.hp);
    if(A.b.rout&&u.kind==='hero')n=Math.max(n,v.hp);
    if(A.b.paper&&v.kind==='hero'){A.b.paper=false;n=0}
    if(n)hurt(A,v,n);
    const h={id:v.id,n,side:d.side,held:d.held,dead:v.hp<=0};e.hits.push(h);
    if(u.kind==='hero'){rage(A,k.burst?0:v.kind==='mob'?14:d.side===2?20:13)}else if(v.kind==='hero')rage(A,9);
    if(v.hp>0){
      ail(A,u,v,k,e);
      if(v.charge&&(k.eff==='夺气'||k.burst||d.side===2&&k.cost>=1)){v.charge=null;h.broke=true}
      if(v.counter&&u.hp>0&&gap(u,v)<=2){h.back=hurt(A,u,Math.max(1,Math.round(Math.max(n,6)*.5)));if(u.hp<=0&&u.side==='me')u.hp=1}
    }
    const p=(k.push||0)+(k.eff==='推开'?2:0);
    if(p&&(v.hp>0||v.kind!=='mob'))pushes.push([v,p]);
  }
  // 远的先推，近的才有地方去。
  for(const [v,n] of pushes.sort((a,b)=>gap(from,b[0])-gap(from,a[0]))){if(v.hp<=0)continue;const s=shove(A,u,v,n,from);if(s)e.push.push(s)}
  if(e.hits.length)u.boost=0;
  const slipped=e.hits.some(h=>h.parry);
  if(k.eff==='得气'&&e.hits.length)u.qi=clamp(u.qi+k.lv,0,u.qiMax);
  if(k.eff==='疗伤')heal(u,.12+.06*(k.lv||1),e);
  if(k.eff==='借势')u.boost=1;
  if((k.back||k.eff==='抽身')&&u.hp>0&&!slipped){
    const [i,j]=ways[(u.dir+4)%8],a=[];
    for(let n=0;n<2;n++)if(free(A,u.x+i,u.y+j)){u.x+=i;u.y+=j;a.push([u.x,u.y])}
    if(a.length)e.leap=a;
  }
  e.kills=e.hits.filter(h=>unit(A,h.id).hp<=0).length+e.push.filter(p=>p.wet&&unit(A,p.who).hp<=0).length;
  if(u.side==='me')A.combo=e.hits.length?A.combo+e.hits.length:0;
  A.events.push(e);say(A,u,k,e);turned(A);check(A);
  return e;
}
const heal=(u,rate,e)=>{const n=Math.min(u.max-u.hp,Math.round(u.max*rate));u.hp+=n;e.heal=n};
function ail(A,u,v,k){
  if(k.eff==='寒滞')v.st.寒滞=2+(k.lv>1?1:0);
  if(k.eff==='流血')v.st.流血=3;
  if(k.eff==='破绽')v.st.破绽=2;
}
// 守势的功法不占出手，用完照样能打。
function poise(A,u,k){
  u.freed=true;u.cd[k.id]=k.cd+1;u.qi=clamp(u.qi-k.cost,0,u.qiMax);
  const e={t:'poise',who:u.id,skill:k};
  if(k.eff==='疗伤')heal(u,.16+.06*k.lv,e);
  else if(k.eff==='得气')u.qi=clamp(u.qi+2+k.lv,0,u.qiMax);
  else if(k.eff==='借势')u.boost=1;
  else if(k.eff==='回敬')u.counter=1;
  else if(k.eff==='卸力')u.soak=1;
  else if(k.eff==='破绽'){for(const v of foesOf(A,u))if(gap(u,v)<=2)v.st.破绽=2}
  else u.soak=1;
  A.events.push(e);A.log.push(u.name+'使了'+k.name+'，'+effects[k.eff]+'。');return e;
}
function say(A,u,k,e){
  const n=e.hits.length,h=e.hits[0],v=h&&unit(A,h.id),p=e.hits.find(h=>h.parry);
  if(p){const w=unit(A,p.id),b=e.back[0];A.log.push(w.name+'让开半步，'+u.name+'打滑了。'+(b?w.name+'还了他 '+b.n+'，他背后露出来了。':'离得远，没打着他。'));return}
  A.log.push(n?u.name+'一手'+k.name+(n>1?'，打中 '+n+' 人':'，'+(h.held?v.name+'架住了':h.side===2?'从背后打中'+v.name:h.side===1?'打在'+v.name+'侧面':'打中'+v.name))+(e.push.some(p=>p.wet)?'，把人打进了水里':'')+'。':u.name+'这一手'+k.name+'落了空。');
}
function turned(A){
  const f=A.b.foe,u=unit(A,'foe'),p=f.phase2;
  if(!p||f.phase>1||u.hp>u.max*p.at)return;
  u.hp=Math.max(u.hp,Math.round(u.max*p.at*.75));f.phase=2;f.moves=p.moves;f.temper=p.temper||f.temper;
  u.deal*=1.12;u.st={};u.charge=null;u.cd={};
  if(f.id==='gorge-captain')u.arm='刀';if(f.id==='yan')u.arm='拳';
  names(A);A.events.push({t:'phase',who:u.id,text:p.text});A.log.push(p.text);
}
function check(A){
  if(A.over)return;
  if(unit(A,'foe').hp<=0)over(A,'win');
  else if(unit(A,'me').hp<=0)over(A,'lose');
}
function over(A,r){
  A.over=A.b.over=r;A.b.turn=A.turn;A.b.me.hp=unit(A,'me').hp;A.b.foe.hp=unit(A,'foe').hp;A.events.push({t:'over',result:r});
}
// 赢了用什么兵器的人，那样兵器你就上得了手。
function settle(w,A,choice){
  if(A.story)return [];                               // 剧情里的过招，胜负由剧情交代
  const rows=C.settle(w,A.b,choice),st=Saga.of(w,'combat'),k=unit(A,'foe').arm,mine=owned(w);
  if(!A.b.drill)st.hold=unit(A,'me').arm;
  if(A.over==='win'&&!A.b.drill&&!mine.includes(k)){mine.push(k);rows.push('他那手'+arms[k].name+'的路数你看熟了，往后也能拿'+arms[k].name+'上场。')}
  return rows;
}
function hold(A,arm){const u=unit(A,'me');if(A.mine.includes(arm)&&A.turn===1&&!u.acted){u.arm=arm;u.cd={};u.move=steps(u)}}
function salve(A){
  const u=cur(A);if(u?.kind!=='hero'||u.freed||!(A.b.salve>0))return null;
  A.b.salve--;A.b.used++;u.freed=true;u.st={};const e={t:'poise',who:u.id,skill:{name:'敷药',eff:'疗伤'}};heal(u,.35,e);A.events.push(e);A.log.push('你按住伤口敷了药。');return e;
}
function yieldUp(A){over(A,'quit')}

// —— 轮次 ——
function next(A){
  if(A.over)return null;
  do{
    if(!A.queue.length){A.turn++;A.queue=live(A).map(u=>u.id);if(A.turn>40&&!lesson(A)){over(A,unit(A,'me').hp/unit(A,'me').max>=unit(A,'foe').hp/unit(A,'foe').max?'win':'lose');return null}}
    A.now=A.queue.shift();
  }while(!(cur(A)?.hp>0));
  const u=cur(A);
  u.move=steps(u);u.acted=u.freed=false;u.guard=0;u.counter=u.soak=0;if(u.spent)u.spent--;
  if(u.side==='me')u.qi=clamp((u.qi||0)+(A.turn>1?1:0),0,u.qiMax);
  for(const k of Object.keys(u.cd))if(!--u.cd[k])delete u.cd[k];
  if(u.st.流血){const n=Math.min(3,u.hp-1);if(n>0){hurt(A,u,n);A.events.push({t:'bleed',who:u.id,n})}}
  return u;
}
// 收势。guard 为真则架起来等着，正面来的打只挨四成，还多收一口气。
function finish(A,guard){
  const u=cur(A);if(!u||A.over)return null;
  if(guard&&!u.acted){u.guard=1;
    // 自己人架起来就盯住一个：有人攒着劲要打你，盯他；没有，盯最近的。别人从背后来，还是顾不上。
    if(u.side==='me')u.watch=(threat(A,u)?.by)||nearest(A,u)?.id;
    u.qi=clamp((u.qi||0)+1,0,u.qiMax||0);A.events.push({t:'guard',who:u.id})}
  const eye=u.guard&&u.side==='me'&&unit(A,u.watch);
  u.dir=eye?dirOf(eye.x-u.x,eye.y-u.y):u.side==='me'||!u.acted&&!u.charge?face(A,u):u.dir;
  for(const k of Object.keys(u.st))if(!--u.st[k])delete u.st[k];
  return next(A);
}

// —— 对手怎么打 ——
function think(A){
  const u=cur(A),out=A.events.length;
  if(!u||A.over)return [];
  const q=lesson(A);
  if(calm(q)&&u.kind!=='mob'){next(A);return A.events.slice(out)}
  if(u.charge){
    const c=u.charge;u.charge=null;u.acted=true;act(A,u,c.skill,...c.aim,c.cells);
    // 重手打完收不住，露一会儿破绽。
    if(u.hp>0&&!A.over)u.st.破绽=2;
    if(!A.over)finish(A);
    return A.events.slice(out);
  }
  if(u.still){const v=foesOf(A,u).find(v=>gap(u,v)===1);if(v&&A.turn%2)act(A,u,skills(A,u)[0],v.x,v.y);if(!A.over)finish(A);return A.events.slice(out)}
  // 教还手只出直着来的重手，教躲开只出横扫的。没有这样的招，就照旧。
  const show=['guard','dodge'].includes(q?.until),ripe=skills(A,u).filter(k=>show&&!['跃','突'].includes(k.shape)&&k.cd>=2&&parryable(k)===(q.until==='guard'));
  const drill=show,enemy=foesOf(A,u),R=reach(A,u),list=ripe.length?ripe:skills(A,u).filter(k=>!blocked(A,u,k)&&!(drill&&['跃','突'].includes(k.shape))),me={x:u.x,y:u.y};
  // 你早早架着，他就不傻乎乎地直着使劲，改用平手或横扫。一直架着等还手，等不来。
  const wary=k=>!show&&u.kind==='boss'&&k.cd>=2&&parryable(k);
  let best=null;
  const shy=u.arm==='镖'?4:u.arm==='枪'?2:0;
  for(const [key,d] of R.cells){
    const [x,y]=key.split(',').map(Number),o={x,y};
    const safe=shy?Math.min(shy,...enemy.map(v=>gap(o,v)))*1.6:0;
    const water=u.kind==='mob'?0:ways.some(([i,j])=>cell(A,x+i,y+j)==='~')?-1.5:0;
    for(const k of list){
      // 圈状的招不必瞄；其余对着每个敌人试一遍。
      for(const v of k.shape==='圈'?[o]:enemy){
        const f=forecast(A,u,k,v.x,v.y,o);if(!f?.hits.length)continue;
        if(wary(k)&&f.hits.some(h=>unit(A,h.id).guard))continue;
        let s=safe+water-d*.12+rnd(A,30)/10;
        for(const h of f.hits)s+=h.n*(h.kill?2:1)+(h.side===2?3:0);
        if(k.push&&f.hits.length===1){const t=unit(A,f.hits[0].id),[i,j]=ways[dirOf(t.x-x,t.y-y)];if(cell(A,t.x+i,t.y+j)==='~')s+=8}
        if(!best||s>best.s)best={s,x,y,k,aim:[v.x,v.y],f};
      }
    }
  }
  // 不是回回都挑最好的。
  if(best){
    if(best.x!==me.x||best.y!==me.y)move(A,u,best.x,best.y);
    const heavy=u.kind==='boss'&&(drill||best.k.cd>=2||A.b.foe.level>=2&&rnd(A,5)===0&&!(parryable(best.k)&&best.f.hits.some(h=>unit(A,h.id).guard)));
    if(heavy&&best.k.shape!=='跃'&&best.k.shape!=='突'){
      u.cd[best.k.id]=(best.k.cd||1)+1;u.dir=dirOf(best.aim[0]-u.x,best.aim[1]-u.y);
      u.charge={skill:best.k,aim:best.aim,cells:area(A,u,best.k,...best.aim)};
      const tell=u.called?.[2]?.tell||best.k.tell;
      A.events.push({t:'charge',who:u.id,skill:best.k,cells:u.charge.cells,tell});A.log.push(u.name+'：'+(tell||'蓄着力')+'。');
      const d=u.dir;finish(A);u.dir=d;return A.events.slice(out);
    }
    act(A,u,best.k,...best.aim);
    // 打完还有步子，暗器手会再退开些。
    if(!A.over&&u.hp>0&&shy>2&&u.move>1&&enemy.some(v=>v.hp>0&&gap(u,v)<3)){
      let far=null;for(const key of reach(A,u).cells.keys()){const [x,y]=key.split(',').map(Number),g=Math.min(...foesOf(A,u).map(v=>gap(v,{x,y})));if(!far||g>far[0])far=[g,x,y]}
      if(far)move(A,u,far[1],far[2]);
    }
  }else{
    // 够不着，往最近的人那里走；路远就走到走不动为止。
    const t=enemy.sort((a,b)=>gap(u,a)-gap(u,b))[0],keep={...u},wide=reach(A,u,90);
    let goal=null;
    for(const key of wide.cells.keys()){const [x,y]=key.split(',').map(Number),g=gap({x,y},t);if(g<=2&&(!goal||wide.cells.get(key)+g*2<goal[0]))goal=[wide.cells.get(key)+g*2,x,y]}
    if(goal){const p=wide.path(goal[1],goal[2])||[];const stop=[...p].reverse().find(([x,y])=>R.cells.has(x+','+y));if(stop)move(A,keep===u?u:u,...stop)}
    if(!A.over){finish(A,u.kind==='boss');return A.events.slice(out)}
  }
  if(!A.over)finish(A);
  return A.events.slice(out);
}
const mod={parryable,threat,riposte,lesson,learn,behind,W,H,ways,fields,arms,effects,rules:K,create,settle,skills,blocked,reach,move,area,forecast,act,salve,hold,finish,think,yieldUp,unit,cur,live,at,gap,dirOf,flank,owned,needOf,armOf,steps,cell,fieldOf};
if(typeof module==='object')module.exports=mod;else root.Arena=mod;
})(globalThis);
