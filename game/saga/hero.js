// 修为：境界、根骨、心境、装配、经脉与伤势。
// 练到几成只看 w.lessons（practice/journey.js），这里只记修为与取舍，不另算造诣。
// 修为只从实战里来：交手、切磋、擂台、清剿，见 earn。没有点一下就涨的练法。
(function(root){
'use strict';
const node=typeof module==='object';
const Saga=node?require('./core.js'):root.Saga;
const P=node?require('../practice/journey.js'):root.JourneyPractice;
const C=node?require('../practice/core.js'):root.SpringPractice;
const T=Saga.T;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));

// —— 境界 ——
// need：每层所需修为。slots：招式格数。base、days、wound：破境的底子、耗日与失手之伤。
const realms=[
 {name:'吐纳',need:30,slots:2,course:6,gift:'能带两式招法。躯干上的穴位可以打通。'},
 {name:'听息',need:60,slots:3,course:4,base:70,days:3,wound:30,
  gift:'多带一式。听得出此地诸人的深浅。肘膝与咽喉的穴位可以打通。'},
 {name:'引脉',need:110,slots:4,course:2,base:55,days:7,wound:40,
  gift:'再多带一式。经脉可以改道重通。伤势每日多复一分。手足与眉心的穴位可以打通。'},
 {name:'结丹',need:120,slots:4,course:1,base:40,days:15,wound:50,
  gift:'丹中每日存一缕自己的春息。存满三十日，能化去一身伤势，或抵还一笔春债。百会可以打通。'}
];
const LAYERS=3,layerNames=['一层','二层','三层'];
const roots=[
 {key:'li',name:'膂力',text:'出手更重'},
 {key:'shen',name:'身法',text:'先手与闪避'},
 {key:'nei',name:'内息',text:'气血更长'},
 {key:'wu',name:'悟性',text:'每打一场，学得更多'},
 {key:'ding',name:'定力',text:'耐打，破境更稳'}
];

// —— 功法 ——
// 特效的名目与说法同战斗一致。后一项是参悟时可以改走的路。
// 距离 1 贴身，2 中距，3 远处。心法不出手，特效写它走的是养、定、引哪一路。
const effects={
 寒滞:['步子走不动，聚气也慢','夺气'],流血:['一合一合地掉气势','破绽'],借势:['下一次出手更重','破守'],
 破绽:['多添几分破绽','流血'],破守:['不怕对方架住','推开'],推开:['把对方推远一步','寒滞'],
 抢近:['先进一步再出手','借势'],抽身:['打完退一步','得气'],得气:['多收一口真气','抢近'],
 回敬:['把来势还回去一多半','卸力'],卸力:['来势再减一半','回敬'],疗伤:['缓回一截气势','得气'],夺气:['散去对方一口真气','寒滞'],
 养:['调息时多缓一些气势','定'],定:['破绽要多挨几分才满','引'],引:['守住来势时多收一口真气','养']
};
// 名|流派|威力|耗气|距离|特效|心性|描述
const table=`
听潮诀|行气|10|0|0|引||船歌一声长一声短，气跟着起落。沈家船上人人会哼，少有人当它是功夫。
过船步|身法|6|1|2|得气||两船错身，看准甲板齐平的那一下迈过去。
回澜劲|掌|5|1|2|回敬||接住来势，在臂弯里兜半圈，再送回去。十八只酒碗练出来的。
合息篇|医|9|0|0|养|守|你换气时我接上。原是救稻芽的法子，拿来救人也成。
照雪诀|行气|12|0|0|定|守|雪花遮住灯影的那一刹出气。守阵人在山上练，听的是山腹回响。
分流式|阵|5|1|3|卸力||尺分两槽，水行两路。把对手的一股力拆成几股带开。
同舟引|阵|7|2|3|疗伤|守|一唱一应，两个人的气搭成一条船。独自使来也稳，只是少个应声的。
续势拳|拳|7|1|1|借势||专接别人打剩的下半招。磨坊过道三尺宽，两副担子也能错开。
百衲游身掌|掌|8|1|2|破绽|变|东家一块西家一块拼起来的掌法，步子绕着碗沿走。
听松拳|拳|12|2|2|推开|守|出拳前先听松针落完。看着慢，落地时石板会响。
流云十三势|剑|6|1|2|借势||十三势不必按次序，走岔了也能接回来。
照影剑意|剑|9|1|3|破绽||剑尖点的是水里那个影子，对面的人却先退了半步。
返潮步|身法|7|1|2|抽身|变|退潮时往前走。船坞的人靠它在湿跳板上抢缆绳。
百声引|音|6|1|3|破绽|变|学得来鸡叫、开门、你娘喊你吃饭。对手一回头就输了。
夜渡引魂曲|音|12|0|0|引||送葬船上唱的调子，气口极长。唱的人自己不能哭。
量春术|阵|5|1|3|破绽||拿铜尺量地气的手艺，量到人身上，便知哪口气是虚的。
逆水行舟|身法|9|1|3|抢近|变|关红绡闯险滩悟的。迎着来力往里走，浪头反倒薄。
青芽引|医|4|1|3|疗伤|守|捏一段嫩芽按在伤处，暖意顺着筋走。芽用过要埋回土里。
听雪归元|行气|13|0|0|定|守|十二处阵纹补下来，手冻僵了，气却没断过。
推磨手|掌|6|1|1|破绽|守|推了三十年石磨，知道力往哪边使才不费劲。
败中求胜|拳|10|1|2|借势|变|二百一十三场败招拣出来的门道。要先挨上一下。
坐忘功|行气|12|0|0|定|守|坐着纳鞋底也算练功。武婆婆说，鞋底纳歪了就是气没到。
请上来|拳|7|2|2|回敬||伸手把人拉上擂。陶九斤的头一招，也是一尺门的起手式。
百家托钵|掌|6|1|2|得气|守|一只碗稳稳托着，刀来碗迎。碗沿那道缺口是老帮主磕的。
分粥掌|掌|10|2|2|破绽|守|一勺一户，不多不少。三十七户分完，手腕还没停。
掌中火候|掌|9|1|1|破守||熬粥看火练出来的。早一刻夹生，晚一刻糊底。
穿芦步|身法|7|1|2|抢近|变|贴着芦苇根走，水鸟不惊。讨饭时躲狗也用它。
晨钟定心诀|行气|11|0|0|定|守|头一声钟醒，末一声钟忘。渡船上没有钟，敲船舷也行。
七灯禅|行气|12|0|0|定|守|七盏灯依次看过去，看到末一盏，头一盏还亮着。
负山行|身法|6|1|1|卸力|守|背着东西走山路的步法，背得越沉越不晃。
涉水功|身法|6|1|2|得气|守|每一步先探水底。对手被带进深处，才觉出冷。
龟息诀|行气|11|0|0|养||一盏茶里只换三口气。顾抱朴靠它熬过师父的讲经。
孤鹤归云|剑|8|2|3|破绽||起手单足，收剑时人已在三步外。坐着练的那版更难。
枯藤引|鞭|9|1|3|寒滞||一段老藤，缠上手腕就不松。桑寄云拿它晾过衣裳。
云过石磨|剑|7|1|2|借势||武当的云和磨坊的石头凑成的半招，两个人补了一夜。
青冥照水|剑|9|1|2|寒滞||水面先暗，剑才到。
归乡剑意|剑|12|2|3|流血|守|四十户借宿人家的灯火，一户一剑。对手看着看着就想家。
踏雪寻梅|身法|7|1|2|寒滞||脚印只有去的，没有回的。梅枝点到肩井便收。
飞叶诀|暗器|12|0|0|引|变|身子轻得像翻过去的一页书。叶小蝉拿它赶庙会。
拨浪式|棍|8|1|2|推开||一支短桨左右一拨，来的浪头就从船边过去了。
听滩诀|行气|12|0|0|引||隔着半里听得出滩上有几块暗石。
破雾引|音|9|1|3|破守||一声短哨穿过雾去。前头有船没船，听回声便知。
桃花引|医|6|1|2|疗伤|变|花粉不伤人，只叫人打个喷嚏。打架时这就够了。
回阳手|医|4|2|3|疗伤|守|按住手心数到二十，人就缓过来。罗燕娘救过冻僵的脚夫。
草木闻声|医|9|1|3|得气||记过一百种草木的声响，人踩断哪一根都瞒不过。
守山经|行气|13|0|0|定|守|誊了一辈子账的人写的内功，一笔一画都有出处。
朱砂印|掌|9|1|2|寒滞||掌心一点红，印在哪处，哪处便麻上一刻。
炉边听雪|掌|9|1|2|寒滞||一面烤火一面看雪，半掌热半掌凉。
逆舟诀|行气|13|0|0|引|变|顺风时偏把帆落下来。陆千帆留在盐埠的旧本。
孤舟行|剑|11|2|2|抢近|守|一人一剑守住船头。船尾有没有人，不必回头看。
逐星步|身法|8|1|3|抢近||在浪尖上认星斗，认准哪一颗，人就往哪边去。
掌上炊烟|掌|9|1|2|破绽||掌风薄得像灶上的烟，散开了还绕着人。
辨潮诀|行气|11|0|0|引||魏小潮喂鱼时发觉的，水往哪边动，鱼先知道。
醒木诀|音|12|0|0|引|变|说书人一拍醒木，满堂都静，自己心里先静。
留声引|音|6|1|3|回敬||把刚才的一声留住，等你换气时放出来。
千面步|身法|8|1|2|借势|变|每一步像一个人。七步之后，对面认不出原先是谁。
开场调|音|9|1|2|破绽||不管台下多吵，先唱这一句。豆蔻靠它收过场子。
渡夜曲|音|9|1|3|疗伤||给守夜人唱的。天亮前最冷那一刻，正好唱到第三段。
灯影步|身法|7|1|2|寒滞|变|人在灯前，影子先到。打的是影子落的地方。
藏灯诀|行气|12|0|0|引|变|把一身光亮收进灶膛里，走路连猫也不抬头。
一灯逆水|身法|9|1|2|抢近|守|撑船去追自己放的灯，逆着水追上的。
平衡诀|行气|12|0|0|引||一出一入都要有数。季衡说气也该记账。
九宫推演|阵|6|1|3|破绽||先在心里走完九格，对手才走到第三格。
寻脉步|身法|7|1|3|破绽||顺着地脉走，脚底认得出热的那一条。
归雁行|身法|6|1|3|抽身|守|雁往回飞时不走弯路。季冬抄在船票背面。
照夜行|身法|7|1|2|破绽|守|修灯人走惯了黑路。提灯一晃，对面先眯了眼。
浮萍步|身法|7|1|2|抽身|变|阿豆躲学堂先生时练的，踩着哪儿算哪儿。
百草吐纳|医|10|0|0|养||行医人上山辨药，闻一味换一口气。
踏浪诀|行气|11|0|0|引||脚下的船一直在动，人不动，那就算入门。
借势手|拳|6|1|2|借势|变|桥头竹棚里人人会两下。对手推你，你就顺便去别处。
松风定息|行气|11|0|0|定|守|数松风，数错了从头来。前人把数目刻在石阶上。
寸土生春|医|9|1|2|疗伤|守|一寸土能养一季苗。手按在地上，暖意是跟地借的，记得还。
听市辨音|音|9|1|3|夺气|变|一街的叫卖里拣出要听的那句，再拣出你换气的那一下。`;
const sides={守:1,变:-1};
const book=new Map();
for(const row of table.trim().split('\n')){
 const [name,school,power,cost,range,effect,lean,desc]=row.split('|');
 book.set(name,{name,heart:!!P.book(name).heart,school,power:+power,cost:+cost,range:+range,effect,lean:sides[lean]||0,desc});
}
// 年表日后若添了新卷，按名字推一份，读档前后不变。
function invent(name){
 let h=7;
 for(const ch of name)h=(Math.imul(h,31)+ch.charCodeAt(0))>>>0;
 const pick=(list,n)=>list[(h>>>n)%list.length],b=P.book(name);
 if(b.heart)return {name,heart:true,school:['行气','身法','医','阵'][b.art],power:9+h%4,cost:0,range:0,
   effect:'引',lean:0,desc:'一卷手抄的行气法，页边有前人改过的气口。'};
 const school=b.art===2?'医':b.art===3?'阵':/剑/.test(name)?'剑':/步|行|身/.test(name)?'身法':/拳/.test(name)?'拳':
   /音|调|曲|声|引/.test(name)?'音':/刀/.test(name)?'刀':/棍|枪|桨/.test(name)?'棍':'掌';
 const far={音:3,阵:3,剑:3,身法:2,医:2,棍:2}[school]||2;
 return {name,heart:false,school,power:7+h%3,cost:1,range:far,
   effect:school==='医'?'疗伤':pick(['借势','破绽','破守','推开','抢近','抽身','得气','回敬','卸力','夺气'],5),lean:0,
   desc:'江湖上新见的'+(school==='身法'?'步法':school+(/剑|拳|掌|刀|棍/.test(school)?'路':'门功夫'))+'，来历还没人说得清。'};
}
// 战斗系统若另有定数，以它为准，免得两页说法对不上。它也会回头来问，问到一半时给原本。
let asking=false;
const settled=new Set();
function settle(x){
 const cb=Saga.get('combat');
 if(!cb?.art||asking||settled.has(x.name))return;
 asking=true;
 try{
   if(x.heart){const k=cb.heartKind?.(x.name);if(effects[k])x.effect=k}
   else{
     const a=cb.art(x.name,0);
     if(Number.isFinite(a?.pow))x.power=a.pow;
     if(Number.isFinite(a?.cost))x.cost=a.cost;
     if(Array.isArray(a?.reach)){x.near=a.reach[0]+1;x.range=a.reach[1]+1}
     if(effects[a?.eff])x.effect=a.eff;
   }
   settled.add(x.name);
 }catch{}finally{asking=false}
}
const said=e=>Saga.get('combat')?.effects?.[e]||effects[e][0];
const fresh=x=>({...x,effectLevel:1,effectText:said(x.effect)});
// 只给卷名得原本；带上年表 w，便算入主角的火候与参悟。
function artInfo(name,w){
 name=String(name);
 if(!book.has(name))book.set(name,invent(name));
 settle(book.get(name));
 const x=fresh(book.get(name));
 if(!w?.people)return x;
 const st=state(w),tier=tierOf(w,name),[a,b]=st.paths[name]||[];
 x.tier=tier;
 x.power=Math.round(x.power*[1,1.06,1.12,1.18][tier]);
 if(tier>=2&&a===0)x.effectLevel=2;
 if(tier>=2&&a===1){x.effect=effects[x.effect][1];x.effectText=said(x.effect)}
 if(tier>=3&&b===0)x.power+=2;
 if(tier>=3&&b===1){if(x.heart)x.calm=true;else x.cost=Math.max(0,x.cost-1)}
 x.refined=a!=null||b!=null;
 return x;
}
// 参悟的两条路。纯熟时改特效，圆满时改轻重。
function paths(name,stage){
 const x=artInfo(name);
 if(stage===0)return [
   ['深　'+x.effect,'守住原路，「'+x.effect+'」加倍'],
   ['转　'+effects[x.effect][1],'改走别路，换作「'+effects[x.effect][1]+'」：'+said(effects[x.effect][1])]];
 return x.heart?[['厚','行功更厚，攻守各加一'],['静','气血加十二']]:[['重','威力加二'],['省','少耗一口气']];
}
// 同带便生效。加成直接算进身手里。
const combos=[
 {name:'潮去潮回',arts:['听潮诀','回澜劲'],text:'气随潮落，正好接住来势',add:{atk:2,def:1}},
 {name:'船家本色',arts:['听潮诀','过船步'],text:'换气与迈步踩在同一拍上',add:{speed:2}},
 {name:'冻苞初解',arts:['照雪诀','青芽引'],text:'外头是雪，里头护着芽',add:{hp:12}},
 {name:'三十六人',arts:['合息篇','同舟引'],text:'一人换气，人人接得上',add:{hp:10,def:1}},
 {name:'两半合一',arts:['续势拳','流云十三势'],text:'一个会起手，一个会收尾',add:{atk:3}},
 {name:'过三尺巷',arts:['续势拳','推磨手'],text:'磨坊里练的，窄处最好使',add:{def:2}},
 {name:'请君入瓮',arts:['请上来','败中求胜'],text:'先请人上来，再挨他一下',add:{atk:2}},
 {name:'一锅一勺',arts:['分粥掌','掌中火候'],text:'韩婶看火，鲍长老掌勺',add:{atk:2}},
 {name:'灶火不灭',arts:['掌上炊烟','掌中火候'],text:'火稳了，烟才听话',add:{atk:1,hp:8}},
 {name:'雪夜守灯',arts:['照雪诀','听松拳'],text:'雪压松枝时出拳',add:{atk:2,def:1}},
 {name:'影在灯前',arts:['藏灯诀','灯影步'],text:'灯藏起来，影子反倒多了',add:{speed:2,atk:1}},
 {name:'一唱一送',arts:['夜渡引魂曲','渡夜曲'],text:'前半夜送人，后半夜守人',add:{hp:12}},
 {name:'满堂彩',arts:['醒木诀','开场调'],text:'先唱一句，再拍一下，谁还敢说话',add:{speed:1,def:1}},
 {name:'循声下尺',arts:['听滩诀','分流式'],text:'听准暗石，才好分水',add:{def:2}},
 {name:'逆水两重',arts:['逆舟诀','逆水行舟'],text:'两代行船人，走的是同一处险滩',add:{atk:3}},
 {name:'尺上流水',arts:['平衡诀','量春术'],text:'量得准，也还得清',add:{qi:1}},
 {name:'山雪有声',arts:['听雪归元','炉边听雪'],text:'守阵的和守炉的听的是同一场雪',add:{def:2}},
 {name:'满山草木',arts:['百草吐纳','草木闻声'],text:'闻得出，也听得见',add:{hp:10}},
 {name:'浪上看星',arts:['踏浪诀','逐星步'],text:'脚下稳了才敢抬头',add:{speed:2}}
];

// —— 经脉 ——
// x、y 为图上百分比。at：须到的境界。每打通一穴占二十五点修为。
const VEIN=25;
const veins=[
 {id:'guan',name:'关元',x:50,y:51,at:0,add:{hp:6}},
 {id:'qihai',name:'气海',x:50,y:43,at:0,from:'guan',add:{qi:1}},
 {id:'shanzhong',name:'膻中',x:50,y:31,at:0,from:'qihai',add:{hp:10}},
 {id:'jianjing',name:'肩井',x:31,y:24,at:0,from:'shanzhong',add:{atk:2}},
 {id:'quchi',name:'曲池',x:21,y:38,at:1,from:'jianjing',add:{atk:2}},
 {id:'laogong',name:'劳宫',x:12,y:53,at:2,from:'quchi',add:{atk:4}},
 {id:'yunmen',name:'云门',x:69,y:24,at:0,from:'shanzhong',add:{def:1}},
 {id:'neiguan',name:'内关',x:79,y:38,at:1,from:'yunmen',add:{def:2}},
 {id:'shaoshang',name:'少商',x:88,y:53,at:2,from:'neiguan',add:{def:3}},
 {id:'xuehai',name:'血海',x:39,y:65,at:0,from:'guan',add:{speed:1}},
 {id:'zusanli',name:'足三里',x:37,y:79,at:1,from:'xuehai',add:{hp:8}},
 {id:'yongquan',name:'涌泉',x:35,y:94,at:2,from:'zusanli',add:{speed:2}},
 {id:'sanyin',name:'三阴交',x:62,y:76,at:1,from:'guan',add:{speed:1}},
 {id:'taixi',name:'太溪',x:65,y:92,at:2,from:'sanyin',add:{speed:1,hp:6}},
 {id:'tiantu',name:'天突',x:50,y:20,at:1,from:'shanzhong',add:{def:1}},
 {id:'yintang',name:'印堂',x:50,y:11,at:2,from:'tiantu',add:{insight:2}},
 {id:'baihui',name:'百会',x:50,y:3,at:3,from:'yintang',add:{qi:1,hp:14}}
];
const words={hp:'气血',atk:'攻',def:'守',speed:'身手',qi:'真气',insight:'见识'};
const bonus=add=>Object.entries(add).map(([k,n])=>words[k]+' +'+n).join('　');

// —— 状态 ——
const blank=()=>({realm:0,layer:1,exp:0,points:0,roots:{li:0,shen:0,nei:0,wu:0,ding:0},virtue:0,
 equip:null,paths:{},veins:[],hurt:0,debt:0,pill:0,tries:0,seen:{level:0,fame:0},
 // fought 每个对手近来打过几回，eye 连着几场没学到新招，ring 擂台打到第几场
 fought:{},eye:0,ring:null});
// 旧档缺哪一项便补哪一项，已有的不动。
function patch(st){
 if(st.seen&&st.roots&&st.paths&&st.veins&&st.pill!=null&&st.tries!=null&&st.fought)return st;
 const b=blank();
 for(const k in b)st[k]??=b[k];
 return st;
}
const state=w=>patch(Saga.of(w,'hero'));
const level=w=>w.lessons?.level||0;
// 第一回里的功课还在春息谱中，入了年表的都算练到入门。
const xpOf=(w,name)=>w.lessons?w.lessons.xp?.[name]||0:(w.arts||[]).includes(name)?24:0;
const tierOf=(w,name)=>C.tier(xpOf(w,name));
const artsOf=w=>w.arts?.length?w.arts:w.lessons?[]:['听潮诀','过船步'];
const need=st=>realms[st.realm].need;
const root_=(w,st,key)=>{
 const apt=w.lessons?.apt||C.people.shen.apt;
 return {li:4,nei:Math.round(apt[0]/2)+1,shen:Math.round(apt[1]/2)+1,ding:Math.round(apt[2]/2)+1,wu:Math.round(apt[3]/2)+1}[key]+st.roots[key];
};
function pour(st,n){
 st.exp=Math.max(0,st.exp+n);
 while(st.layer<LAYERS&&st.exp>=need(st)){st.exp-=need(st);st.layer++;st.points+=2}
 if(st.realm===3&&st.layer===LAYERS)st.exp=Math.min(st.exp,need(st));
}
// 练功与扬名也长历练。只看差额，何时来结都一样。
function sync(w,st){
 const l=level(w),f=w.fame||0,s=st.seen;
 if(l===s.level&&f===s.fame)return;
 const n=Math.max(0,Math.floor(l/4)-Math.floor(s.level/4))+Math.max(0,f-s.fame)*2;
 s.level=l;s.fame=f;
 if(n)pour(st,Math.min(120,n));
}
function gain(w,{exp=0,virtue=0}={}){
 const st=state(w);
 sync(w,st);
 if(exp)pour(st,exp);
 if(virtue)st.virtue=clamp(st.virtue+virtue,-100,100);
 return {exp:st.exp,layer:st.layer,realm:st.realm,virtue:st.virtue};
}
function dawn(w,st){
 patch(st);
 sync(w,st);
 if(st.hurt>0)st.hurt=Math.max(0,st.hurt-(st.realm>=2?2:1));
 if(st.realm===3&&st.pill<30)st.pill++;
}

// —— 打一场，长一截 ——
// 同境相当的对手，两到四场升一层，头一境更快。打得过分弱的、同一个人一天里反复打，都学不到多少。
const total=st=>{let n=st.exp+(st.layer-1)*need(st);for(let i=0;i<st.realm;i++)n+=realms[i].need*LAYERS;return n};
const place_=w=>{const st=state(w);return st.realm+(st.layer-1)/LAYERS};
const tired=(w,st,id)=>{const x=st.fought[id];return x?Math.max(0,x[1]-(T.day(w)-x[0])):0};
function worth(w,{id='',level=place_(w),win=true,spar=false,gain:mult=1}={}){
 const st=state(w),gap=level-place_(w);
 const base=need(st)*(st.realm?1:1.25)*(win?spar?.34:.42:.14);
 const n=base*(gap<0?Math.max(.2,1+gap*.7):Math.min(1.6,1+gap*.35))*(1+(root_(w,st,'wu')-4)*.03)*mult*Math.pow(.5,tired(w,st,id));
 return Math.max(1,Math.round(n));
}
// 带上场的功法越用越熟。返回 [[名字,练前,练后]]。
function hone(w,names,win,rate){
 const l=w.lessons,out=[];
 if(!l)return out;
 for(const name of new Set(names)){
   const x=l.xp[name]||0,b=P.book(name);
   if(!artsOf(w).includes(name)||x>=100)continue;
   const n=Math.min(100-x,Math.round((win?5+l.apt[b.art]*.6:2+l.apt[b.art]*.3)*rate));
   if(n>0){learnt(w,name,x+n);out.push([name,x,x+n])}
 }
 return out;
}
// 内力跟着熟练走，与春息谱原先的折法相同。
function learnt(w,name,to){
 const l=w.lessons,x=l.xp[name]||0,k=P.book(name).heart?.75:.3;
 l.xp[name]=to;l.level+=Math.floor(to*k)-Math.floor(x*k);
}
// 天赋所在：赢了高手，看一遍就会。连着几场没看会，下一场更容易。
function glean(w,st,p,gap,sure){
 if(!w.lessons||!p||!sure&&gap<=-1)return null;
 const pool=(p.arts||[]).filter(a=>!w.arts.includes(a));
 if(!pool.length)return null;
 if(!sure&&Saga.roll(w,100)>=30+root_(w,st,'wu')*5+(gap>0?20:0)+st.eye*20){st.eye++;return null}
 st.eye=0;
 return teach(w,pool.sort((a,b)=>artInfo(b).power-artInfo(a).power)[0]);
}
function teach(w,name){
 w.arts.push(name);w.lessons.xp[name]=0;learnt(w,name,24);
 const st=state(w),x=artInfo(name);
 if(st.equip&&!x.heart&&loadout(w).filter(a=>!artInfo(a).heart).length<realms[st.realm].slots)st.equip.push(name);
 return name;
}
// 别处送的功法：没学过就学会，学过的再熟一截。返回要告诉玩家的话。
const gift=(w,name)=>!w.arts.includes(name)?'学会《'+name+'》':xpOf(w,name)<100?'《'+name+'》更熟了':'';
function grant(w,name){
 const text=gift(w,name);
 if(!w.lessons){if(!w.arts.includes(name))w.arts.push(name)}
 else if(!w.arts.includes(name))teach(w,name);
 else learnt(w,name,Math.min(100,xpOf(w,name)+20));
 return text;
}
const kindOf=a=>artInfo(a).heart?'心法':'招式';
// 战斗收场时由 combat.settle 调用。返回给玩家看的几句话。
function earn(w,{id='',person=null,name='',level,win,spar,arts=[],gain:mult=1,extra=0,sure=false}={}){
 const st=state(w);
 sync(w,st);
 const gap=(Number.isFinite(level)?level:place_(w))-place_(w),before=total(st),at=st.realm*LAYERS+st.layer,k=tired(w,st,id),rows=[];
 pour(st,worth(w,{id,level,win,spar,gain:mult})+extra);
 const rate=Math.pow(.5,k)*(gap<-1?.4:1),grown=hone(w,arts,win,rate);
 const p=win?w.people[person]||T.lookup(w,name):null,got=win?glean(w,st,p,gap,sure):null;
 st.fought[id]=[T.day(w),k+1];
 for(const x in st.fought)if(!tired(w,st,x))delete st.fought[x];
 sync(w,st);
 if(got)rows.push('看一遍就会！你学会了'+p.name+'的《'+got+'》，这是一门'+kindOf(got)+(loadout(w).includes(got)?'，已经替你带上了。':'，可以在「修为」页里带上。'));
 const n=total(st)-before,up=st.realm*LAYERS+st.layer-at;
 rows.push('修为 +'+n+(up?'，升到'+realms[st.realm].name+layerNames[st.layer-1]+'！多了 '+up*2+' 点根骨可以加。':'，')+(up?'':left(w,st)));
 if(k>1)rows.push('今天跟他打得太多，学不到什么了。换个对手，或者明天再来。');
 for(const [a,x,y] of grown)if(C.tier(y)>C.tier(x))rows.push('《'+a+'》练到「'+C.grades[C.tier(y)]+'」了。');
 const rest=grown.filter(([,x,y])=>C.tier(y)===C.tier(x));
 if(rest.length)rows.push('越打越熟：'+rest.map(([a,x,y])=>'《'+a+'》+'+(y-x)).join('　'));
 return {rows,exp:n,art:got,up};
}
function left(w,st){
 if(st.layer<LAYERS||st.exp<need(st))return '离'+(st.layer<LAYERS?'下一层':'练满')+'还差 '+(need(st)-st.exp)+'。';
 if(!realms[st.realm+1])return '已经练到顶了。';
 const lack=(gates(w)||[]).filter(x=>!x.ok).map(x=>x.text);
 return lack.length?'这一境练满了。破境还缺：'+lack.join('、')+'。':'这一境练满了，去「修为」页打赢心魔就能破境！';
}

// —— 装配 ——
const rank=w=>(a,b)=>xpOf(w,b)-xpOf(w,a)||artInfo(b).power-artInfo(a).power;
function loadout(w){
 const st=state(w),all=artsOf(w),slots=realms[st.realm].slots;
 let list=st.equip;
 // 没亲手挑过的，替他带上练得最熟的几门。
 if(!list){
   const order=all.slice().sort(rank(w));
   list=[...order.filter(a=>artInfo(a).heart).slice(0,1),...order.filter(a=>!artInfo(a).heart).slice(0,slots)];
 }
 list=list.filter(a=>all.includes(a));
 return [...list.filter(a=>artInfo(a).heart).slice(0,1),...list.filter(a=>!artInfo(a).heart).slice(0,slots)];
}
function equip(w,name){
 const st=state(w),list=loadout(w),x=artInfo(name);
 if(!artsOf(w).includes(name))return '尚未得传。';
 if(list.includes(name)){st.equip=list.filter(a=>a!==name);return '放下《'+name+'》。'}
 if(x.heart){st.equip=[name,...list.filter(a=>!artInfo(a).heart)];return '改以《'+name+'》行功。'}
 const slots=realms[st.realm].slots;
 if(list.filter(a=>!artInfo(a).heart).length>=slots)return '招式已带满'+'零一二三四'[slots]+'式，先放下一式。';
 st.equip=[...list,name];
 return '带上《'+name+'》。';
}
const matched=list=>combos.filter(c=>c.arts.every(a=>list.includes(a)));
const synergy=w=>matched(loadout(w));

// —— 身手 ——
function stats(w){
 const st=state(w),r=k=>root_(w,st,k),g=(st.realm*LAYERS+st.layer-1)/11,list=loadout(w);
 const infos=list.map(a=>artInfo(a,w)),heart=infos.find(x=>x.heart);
 const blow=Math.max(0,...infos.filter(x=>!x.heart).map(x=>x.tier));
 const v={hp:36+4*r('nei')+r('ding')+g*90+(heart?heart.tier*8:0),atk:6+r('li')+g*14+blow*2,
   def:2+r('ding')*.5+g*8+(heart?heart.tier:0),speed:4+r('shen')+g*5,qi:3+st.realm,insight:r('wu')+st.realm*2};
 const add=o=>{for(const k in o)v[k]+=o[k]};
 for(const n of veins)if(st.veins.includes(n.id))add(n.add);
 for(const c of matched(list))add(c.add);
 for(const x of infos)if(x.heart&&x.tier>=3){
   const p=st.paths[x.name]?.[1];
   if(p===0)add({atk:1,def:1});
   if(p===1)add({hp:12});
 }
 const m=mood(w,st,infos);
 add(m.add);
 v.hp*=(1-st.hurt/250)*(1-st.debt*.05);
 v.atk*=1-st.hurt/400;v.speed*=1-st.hurt/400;
 for(const k in v)v[k]=Math.max(1,Math.round(v[k]));
 return {...v,realm:st.realm,realmName:realms[st.realm].name,layer:st.layer};
}
// 供交手取用：与同境同层的寻常人相比，气血、出手、挨打各是几倍，身手快几分。
function edge(w){
 const v=stats(w),g=(v.realm*LAYERS+v.layer-1)/11,by=(n,base)=>clamp(n/base,.7,1.4);
 return {hp:by(v.hp,60+g*130),deal:by(v.atk,10+g*24),take:1/by(v.def,4+g*13),speed:v.speed-Math.round(10+g*9)};
}
// 心境偏到二十以上，同路的功法才使得顺手。至多算两门。
function mood(w,st=state(w),infos=loadout(w).map(a=>artInfo(a))){
 const side=Math.abs(st.virtue)<20?0:Math.sign(st.virtue);
 const n=side?Math.min(2,infos.filter(x=>x.lean===side).length):0;
 return {side,n,add:!n?{}:side>0?{def:n}:{speed:n}};
}
// 旁人按年岁、位份与历年修为估算。同一人同一日，何处来问都一样。
function statsOf(w,p){
 if(!p)return stats(w);
 const age=p.born==null?30:T.age(w,p),l=p.lessons||P.make(p,true),apt=l.apt;
 const head=w.groups?.[p.sect]?.head===p.id&&!!p.sect;
 const senior=/长老|元老|掌印|方丈|前传功/.test(p.role||'');
 let g=clamp((age-16)/34,0,1)*.42+(head?.36:senior?.18:/首徒|少帮主|守阵/.test(p.role||'')?.14:0)+
   Math.min(1,l.level/450)*.18+Math.min(1,(p.merit||0)/50)*.05;
 g=clamp(g,0,.97);
 const small=age<16?clamp(age/16,.3,1):1,old=clamp((age-68)/40,0,.3);
 const step=Math.floor(g*12),realm=Math.min(3,Math.floor(step/3));
 const v={hp:(56+g*170+(apt[0]-6)*3)*(1-old*.5),atk:9+g*32+(apt[1]-6)*.6,def:3+g*17+(apt[2]-6)*.4,
   speed:(9+g*12+(apt[1]-6)*.7)*(1-old*.6),qi:3+g*5,insight:Math.round(apt[3]/2)+1+realm*2};
 for(const k in v)v[k]=Math.max(1,Math.round(v[k]*(k==='qi'?1:small)));
 return {...v,realm,realmName:realms[realm].name,layer:step%3+1};
}

// —— 破境 ——
function gates(w){
 const st=state(w),next=realms[st.realm+1];
 if(!next)return null;
 const arts=artsOf(w),count=(heart,t)=>arts.filter(a=>artInfo(a).heart===heart&&tierOf(w,a)>=t).length;
 const list=[{ok:st.layer===LAYERS&&st.exp>=need(st),text:realms[st.realm].name+'三层练满',how:'跟人切磋、打擂台、清山贼都长修为'}];
 if(st.realm===0)list.push({ok:count(true,2)>=1,text:'一门心法练到纯熟',how:'带着心法去打，打着打着就熟了',fight:true});
 if(st.realm===1)list.push({ok:count(false,2)>=2,text:'两门招式练到纯熟',how:'带上场的招式越打越熟',fight:true},
   {ok:st.veins.length>=5,text:'打通五处穴位',how:'已通 '+st.veins.length+' 处',vein:true});
 if(st.realm===2)list.push({ok:count(true,3)>=1,text:'一门心法练到圆满',how:'带着心法去打，打着打着就圆满了',fight:true},
   {ok:heartset(w,st),text:'心里有着落',how:'有师父、有情缘，或心境偏到二十以上'});
 list.push({ok:st.hurt<30,text:'身上没有重伤',how:'静养几日',rest:true});
 return list;
}
const heartset=(w,st)=>w.teacher!=null||w.love!=null||Math.abs(st.virtue)>=20;
const ready=w=>!!gates(w)?.every(x=>x.ok);
const near=(w,p)=>Saga.get('heart')?.affinity?.(w,p.id)??Math.min(100,(p.favor||0)*4);
// 肯替你护法的人：师父、情缘，或交情到了的熟人。须在此地。
function helpers(w){
 return w.people.filter(p=>T.alive(p)&&T.age(w,p)>=18&&(p.id===w.teacher||p.id===w.love||near(w,p)>=20)&&
   T.routine(w,p).site===w.place).sort((a,b)=>statsOf(w,b).realm-statsOf(w,a).realm||near(w,b)-near(w,a));
}
function odds(w,mode='alone',p){
 const st=state(w),next=realms[st.realm+1];
 if(!next)return 0;
 let n=next.base+(root_(w,st,'ding')-4)*2+Math.min(20,st.tries*10)-Math.round(st.hurt/2);
 if(mode==='mate'&&p)n+=p.id===w.teacher||p.id===w.love?20:14;
 if(mode==='borrow')n+=25;
 return clamp(n,10,95);
}
// 破境如今是打一场心魔：对手就是你自己，打赢便过。输了受点轻伤，下回他弱一分。
const demon=(w,st=state(w))=>({id:'xinmo',like:'echo',phase2:null,name:'心魔',title:'长着你的脸，用着你的招',arts:loadout(w),arm:Saga.of(w,'combat')?.hold||Saga.of(w,'combat')?.arms?.[0]||'棍',item:null,temper:'他学你。你上一手怎么打，他这一手就怎么还你。',
 talk:'「你比我敢往前走。」',fall:'他冲你笑了一下，散了。',level:Math.max(0,place_(w)+.3-st.realm*.15-Math.min(3,st.tries)*.35)});
function ascend(w,p){
 const st=state(w),next=realms[st.realm+1];
 if(!next)return '';
 st.exp=Math.max(0,st.exp-need(st));
 st.realm++;st.layer=1;st.tries=0;st.points+=3;
 pour(st,0);
 Saga.log(w,'境界','你'+(p?'有'+p.name+'在旁相助，':'')+'打赢了心魔，破境至'+next.name+'。',...(p?[p]:[]));
 if(p)Saga.get('heart')?.adjust?.(w,p.id,3,'陪你打赢了心魔');
 Saga.emit(w,'breakthrough',{realm:st.realm,name:next.name});
 return '破境了！你现在是「'+next.name+'」。'+next.gift+'另得 3 点根骨。';
}
// 旧的掷概率破境。界面不再用它，留给测试与推演。返回 {ok,text}。
function breakthrough(w,mode='alone',pid){
 const st=state(w),next=realms[st.realm+1];
 if(!next||!ready(w))return null;
 const p=mode==='mate'?helpers(w).find(x=>x.id===pid):null;
 if(mode==='mate'&&!p||mode==='borrow'&&st.debt>=3)return null;
 const chance=odds(w,mode,p);
 T.advance(w,next.days*T.DAY);
 if(mode==='borrow'){st.debt++;st.virtue=clamp(st.virtue-6,-100,100)}
 const ok=Saga.roll(w,100)<chance;
 let text;
 if(ok){
   st.exp=Math.max(0,st.exp-need(st));
   st.realm++;st.layer=1;st.tries=0;st.points+=3;
   pour(st,0);
   text='气过了那道坎，至「'+next.name+'」。'+next.gift;
   Saga.log(w,'境界','你闭门'+next.days+'日，'+(p?'由'+p.name+'护法，':mode==='borrow'?'借了一缕地脉春息，':'')+'破境至'+next.name+'。',...(p?[p]:[]));
   if(p)Saga.get('heart')?.adjust?.(w,p.id,3,'替你护法');
   Saga.emit(w,'breakthrough',{realm:st.realm,name:next.name});
 }else{
   const wound=Math.round(next.wound*(p?.5:1));
   st.hurt=clamp(st.hurt+wound,0,100);
   st.exp=Math.floor(st.exp*.75);st.tries++;
   text='气走到一半散了。伤势 '+st.hurt+'，修为折去四分之一。'+(p?p.name+'替你卸了半股气，伤得不重。':'')+'摸到了些门道，下回成算多一成。';
   Saga.log(w,'境界','你冲击'+next.name+'未成，带伤出关。',...(p?[p]:[]));
 }
 if(mode==='borrow')text+='春债添了一笔，南畦有块地要晚醒几日。';
 return {ok,text};
}

// —— 通穴、参悟 ——
const veinRoom=w=>Math.floor(level(w)/VEIN)-state(w).veins.length;
function veinState(w,n){
 const st=state(w);
 if(st.veins.includes(n.id))return 'open';
 if(st.realm<n.at)return '须至'+realms[n.at].name;
 if(n.from&&!st.veins.includes(n.from))return '先通'+veins.find(x=>x.id===n.from).name;
 if(veinRoom(w)<1)return '内力差 '+((st.veins.length+1)*VEIN-level(w));
 return 'ready';
}
function openVein(w,id){
 const n=veins.find(x=>x.id===id);
 if(!n||veinState(w,n)!=='ready')return false;
 state(w).veins.push(id);
 return true;
}
function refinable(w,name){
 if(!artsOf(w).includes(name)||!w.lessons)return -1;
 const tier=tierOf(w,name),p=state(w).paths[name]||[];
 return tier>=2&&p[0]==null?0:tier>=3&&p[1]==null?1:-1;
}
function refine(w,name,dir){
 const stage=refinable(w,name);
 if(stage<0||dir!==0&&dir!==1)return false;
 (state(w).paths[name]??=[])[stage]=dir;
 return true;
}
function allot(w,key){
 const st=state(w);
 if(st.points<1||!(key in st.roots))return false;
 st.points--;st.roots[key]++;
 return true;
}
const courseGain=(w,st=state(w))=>realms[st.realm].course+Math.floor(root_(w,st,'wu')/4);

// —— 给玩家的下一步 ——
function cues(w,st){
 patch(st);sync(w,st);
 const rows=[],arts=artsOf(w);
 if(st.hurt>=30)rows.push({title:'伤势 '+st.hurt,text:'气血与出手都打了折扣，静养几日再动手。',act:'saga:hero',label:'静养',urgent:st.hurt>=60});
 if(ready(w))rows.push({title:'可以破境 · '+realms[st.realm+1].name,text:'修为练满了。去跟心魔打一场，打赢就破境。',act:'saga:hero',label:'去打心魔',urgent:true});
 if(st.points)rows.push({title:'根骨可添 '+st.points+' 点',text:'加在膂力、身法、内息、悟性、定力上。',act:'saga:hero',label:'分配'});
 const r=arts.find(a=>refinable(w,a)>=0);
 if(r)rows.push({title:'参悟《'+r+'》',text:'练到'+C.grades[tierOf(w,r)]+'了，两条路里挑一条。',act:'saga:hero:view:art:'+arts.indexOf(r),label:'参悟'});
 const v=veins.find(n=>veinState(w,n)==='ready');
 if(v)rows.push({title:'经脉可通',text:'内力够再打通 '+veinRoom(w)+' 处，'+v.name+'正在路上。',act:'saga:hero:view:veins',label:'通穴'});
 if(!rows.length&&w.lessons){
   const n=nextStudy(w);
   rows.push({title:'想变强，去打一场',text:'跟人切磋、打擂台、清山贼都长修为。'+(n?.name?'《'+n.name+'》':'')+(n?.text||''),act:'saga:hero',label:'看对手'});
 }
 return rows.slice(0,3);
}
function nextStudy(w){
 const lack=gates(w)?.find(x=>x.fight&&!x.ok),arts=artsOf(w);
 const heart=lack?/心法/.test(lack.text):null,goal=lack?(/圆满/.test(lack.text)?100:60):100;
 const list=arts.filter(a=>xpOf(w,a)<goal&&(heart===null||artInfo(a).heart===heart)).sort(rank(w));
 if(!list.length)return lack?{name:'',text:'还缺一门'+(heart?'心法':'招式')+'，打赢会的人就能学来。'}:null;
 const a=list[0];
 return {name:a,text:'再熟 '+(goal-xpOf(w,a))+' 分就'+(goal===100?'圆满':'纯熟')+(lack?'，破境用得上。':'。')};
}

// —— 界面 ——
const cn=n=>'零一二三四五六七八九十'[n]||String(n);
function panel(w,ui,arg='',st){
 patch(st);sync(w,st);
 const [view,i]=String(arg).split(':');
 const count=artsOf(w).filter(a=>refinable(w,a)>=0).length,room=veins.filter(n=>veinState(w,n)==='ready').length;
 const nav=[['','身手',st.points],['arts','功法',count],['veins','经脉',room?Math.min(room,veinRoom(w)):0]].map(([id,label,n])=>
   ui.go('hero:view:'+id,label+(n?'<sup>'+n+'</sup>':''),(view==='art'?'arts':view||'')===id?'hr-on':'')).join('');
 const page=view==='veins'?veinPage(w,ui,st):view==='art'&&artsOf(w)[+i]?artPage(w,ui,st,+i):view==='arts'?artsPage(w,ui,st):selfPage(w,ui,st);
 return '<div class="hr"><div class="hr-nav">'+nav+'</div>'+page+'</div>';
}
function selfPage(w,ui,st){
 const v=stats(w),gate=gates(w),max=need(st),full=!gate&&st.layer===LAYERS;
 return '<div class="hr-top"><div class="hr-me">'+(ui.portrait?.('我','hr-face')||'')+'<div><b class="hr-realm">'+v.realmName+'<small>'+layerNames[st.layer-1]+'</small></b>'+
   '<ol class="hr-steps">'+realms.map((r,i)=>'<li class="'+(i<st.realm?'hr-past':i===st.realm?'hr-now':'')+'">'+r.name+'</li>').join('')+'</ol></div></div>'+
   '<dl class="hr-stats">'+['hp','atk','def','speed','qi'].map(k=>'<div><dt>'+words[k]+'</dt><dd>'+v[k]+'</dd></div>').join('')+'</dl></div>'+
   '<div class="hr-exp"><span>修为</span><i class="hr-bar"><i style="width:'+Math.min(100,st.exp/max*100)+'%"></i></i><span>'+(full?'圆满':Math.min(st.exp,max)+' / '+max)+'</span></div>'+(gate&&ready(w)?'':'<p class="hr-left">'+left(w,st)+'</p>')+
   (st.hurt||st.debt?'<p class="hr-ill">'+(st.hurt?'身上有伤（'+st.hurt+'），血少一些，出手也轻一些。过几天自己会好。':'')+(st.debt?'　春债 '+st.debt+' 笔，每笔压去气血半成。':'')+'</p>':'')+
   (st.hurt&&w.lessons?'<div class="rw-actions">'+ui.btn('rest:3','歇三天养伤 <small>伤 −'+Math.min(st.hurt,3*restRate(w,st))+'</small>',st.hurt>=30?'rw-primary':'')+'</div>':'')+
   (gate&&ready(w)?gatePage(w,ui,st,gate):'')+growPage(w,ui,st)+debtRow(w,ui,st)+(gate&&!ready(w)?gatePage(w,ui,st,gate):'')+
   '<h3>根骨'+(st.points?'<small>还有 '+st.points+' 点可添</small>':'')+'</h3><div class="hr-roots">'+roots.map(r=>
     '<div><b>'+r.name+'</b><em>'+root_(w,st,r.key)+'</em><small>'+r.text+'</small>'+(st.points?ui.btn('root:'+r.key,'添一点'):'')+'</div>').join('')+'</div>'+
   moodRow(w,st)+carried(w,ui)+(st.realm?listen(w,ui,v):'')+
   '<details><summary>修为怎么涨</summary><p>打一场就长一截，赢了多，输了也有。对手跟你差不多或比你强，长得最多。同一个人一天里反复打，越打越少，第二天恢复。带上场的功法会越用越熟。赢了会别家功法的人，常常看一遍就会。</p><p>每一境有三层，升一层得两点根骨。三层练满，打赢心魔就能破境。</p>'+
   realms.map((r,i)=>'<p><b>'+r.name+'</b>　'+r.gift+'</p>').join('')+'<p>打输心魔只受一点轻伤，下次他会弱一些。</p></details>';
}
function gatePage(w,ui,st,list){
 const next=realms[st.realm+1],ok=list.every(x=>x.ok);
 if(!ok||!w.lessons)return '<section class="hr-gate"><h3>下一境 · '+next.name+'</h3><ul class="hr-gates">'+list.map(x=>'<li class="'+(x.ok?'hr-ok':'')+'"><b>'+(x.ok?'已成':'未到')+'</b>'+x.text+(x.ok?'':'<small>'+x.how+'</small>')+
   (!x.ok&&x.vein?ui.go('hero:view:veins','看经脉 ›','rw-link'):'')+'</li>').join('')+'</ul></section>';
 const mates=helpers(w).slice(0,2);
 return '<section class="hr-gate hr-ready"><h3>可以破境了 · '+next.name+'<small>打赢心魔就成。输了只受点轻伤，还能再来</small></h3>'+
   '<div class="hr-ways">'+ui.btn('break:alone','<strong>独自打心魔</strong><small>他长着你的脸，会你的招'+(st.tries?'。你输过 '+st.tries+' 回，他弱了一些':'')+'</small><em>开打</em>','rw-primary')+
   mates.map(p=>ui.btn('break:mate:'+p.id,'<strong>请'+ui.esc(p.name)+'一起打</strong><small>'+ui.esc(p.name)+'上场帮你</small><em>开打</em>')).join('')+'</div></section>';
}
// —— 怎么变强 ——
// 此刻能做的几件实事，每件点一下就开打。
const wild=[{id:'bandit',name:'山贼头子',title:'占着山道收买路钱',like:'ruffian',arm:'刀',mob:3,talk:'「饶命！山道往后随便走。」'},
 {id:'cutter',name:'劫道的独眼龙',title:'专抢落单的人',like:'deserter',arm:'刀',mob:3,talk:'「今天算我瞎了两只眼。」'}];
const wet=[{id:'pirate',name:'水匪头子',title:'抢过路的货船',like:'smuggler',arm:'刀',mob:3,talk:'「船和货都还你，别把我扔下水。」'},
 {id:'blackboat',name:'黑船船主',title:'半路加价，不给就推人下水',like:'canal-guard',arm:'棍',mob:3,talk:'「不加价了，我送你过去还不成？」'}];
const waters=['dock','port','canal','isle','gorge'];
function prey(w){
 const st=state(w),pool=waters.includes(w.place)?wet:wild;
 return {...pool.slice().sort((a,b)=>tired(w,st,a.id)-tired(w,st,b.id))[0],sect:null,item:'抢来的一袋零钱'};
}
const ringers=[['ring1','卖力气的阿牛','码头扛大包的','deserter'],['ring2','快腿小七','跑腿送信的','smuggler'],['ring3','走镖的老周','走了二十年镖','escort'],
 ['ring4','独行客','背一把旧弓，不爱说话','scout'],['ring5','老擂主','守了三年擂台，没输过','gorge-captain']];
const RING=ringers.length;
const prize=(w,n)=>({exp:Math.round(need(state(w))*.05*n*(n+1)/2),salve:n>=2?1:0,fame:n>=RING?3:n>=3?1:0});
const prizeText=x=>'修为 +'+x.exp+(x.salve?'、伤药一包':'')+(x.fame?'、名声 +'+x.fame:'');
const strength=gap=>gap>.6?'比你强不少':gap>.2?'比你强一点':gap>-.35?'跟你差不多':'比你弱';
function rivals(w){
 const cb=Saga.get('combat'),done=Saga.of(w,'combat')?.spar||{},today=T.day(w),me=place_(w);
 return (cb?.around?.(w)||[]).filter(p=>done[p.id]!==today&&p.id!==w.teacher).map(p=>{
   const gap=cb.levelOf(w,p)-me,art=gap>-1&&p.arts.find(a=>!w.arts.includes(a));
   return {p,gap,art,score:(art?.6:0)-Math.abs(gap-.1)};
 }).sort((a,b)=>b.score-a.score);
}
function growPage(w,ui,st){
 if(!w.lessons)return '<p>先把眼前这一夜的事办完，再去找人练手。</p>';
 const today=T.day(w),cards=[],card=(cmd,name,text,gain,cls='')=>cards.push(ui.btn(cmd,'<strong>'+name+'</strong><small>'+text+'</small><em>'+gain+'</em>',cls));
 const me=place_(w),plus=o=>'赢了 +'+worth(w,o),ring=st.ring,cb=Saga.get('combat'),done=Saga.of(w,'combat')?.spar||{};
 let on='';
 if(ring&&!ring.over){
   const x=prize(w,ring.n);
   on='<section class="hr-ring"><h3>擂台　已经连胜 '+ring.n+' 场<small>现在收手能领：'+prizeText(x)+'</small></h3><div class="hr-ways">'+
     (ring.n<RING&&ring.day===today?ui.btn('ring','<strong>再打一场</strong><small>下一个：'+ringers[ring.n][1]+'，'+ringers[ring.n][2]+'。赢了奖励涨到 修为 +'+prize(w,ring.n+1).exp+'，输了只剩一半</small><em>开打</em>','rw-primary'):'')+
     ui.btn('ringend','<strong>见好就收</strong><small>领走奖励，下台歇着</small><em>领奖</em>',ring.n<RING&&ring.day===today?'':'rw-primary')+'</div></section>';
 }
 const t=w.teacher!=null?w.people[w.teacher]:null;
 if(T.alive(t)){
   const here=cb?.around?.(w).includes(t),art=t.arts.find(a=>!w.arts.includes(a));
   if(here&&done[t.id]!==today)card('master','过师父这一关','跟'+ui.esc(t.name)+'过招，对方会收着打。'+(art?'赢了他就教你《'+ui.esc(art)+'》':'赢了功夫熟得更快'),plus({id:cb.idOf(t),level:me+.3,spar:true,gain:1.3}),'rw-primary');
 }
 const all=rivals(w),r=all[0];
 if(r)card('spar:'+r.p.id,'跟'+ui.esc(r.p.name)+'切磋',strength(r.gap)+'。'+(r.art?'赢了可能学到《'+ui.esc(r.art)+'》':'点到为止，不受伤'),plus({id:cb.idOf(r.p),level:me+r.gap,spar:true}));
 if(!on&&ring?.day!==today)card('ring','打擂台','连打 '+RING+' 场，一场比一场强。随时能收手，赢得越多，奖励越厚','最多 +'+prize(w,RING).exp);
 const f=prey(w);
 card('hunt','去赶走'+(waters.includes(w.place)?'水匪':'山贼'),f.name+'带着几个手下，'+f.title+'。真打，输了会受伤',plus({id:f.id,level:me+.1}));
 return on+'<h3>怎么变强<small>找人打一场，修为和功夫就长一截</small></h3><div class="hr-ways hr-grow">'+cards.join('')+'</div>'+
   (all.length>1?'<p>'+ui.go('combat','这里还有 '+(all.length-1)+' 个人肯跟你切磋 ›','rw-link')+'</p>':r?'':'<p>这会儿没人陪你切磋。换个地方，或者天亮后再来。</p>');
}
const restRate=(w,st)=>(st.realm>=2?2:1)+(w.place==='herb'?7:4);
function debtRow(w,ui,st){
 const pill=st.realm===3?'<p>丹中存春 '+st.pill+' / 30 日。'+(st.pill>=30?(st.hurt?ui.btn('pill:heal','化春疗伤','rw-primary'):'')+(st.debt?ui.btn('pill:debt','抵一笔春债'):'')+(st.hurt||st.debt?'':'留着要紧时用。'):'')+'</p>':'';
 const debt=st.debt&&w.lessons?'<p>春债要拿工夫还。'+(w.place==='field'?ui.btn('repay','在南畦帮工三日，还一笔'):'去南畦帮工三日，可还一笔。')+'</p>':'';
 return pill+debt;
}
function moodRow(w,st){
 const m=mood(w,st),v=st.virtue;
 return '<h3>心境</h3><div class="hr-mood"><span>权变</span><i><b style="left:'+(50+v/2)+'%"></b></i><span>守诺</span></div><p>'+
   (m.side>0?'说过的话，自己先记着。':m.side<0?'路堵了就换一条，不跟墙较劲。':'还没有定见，两边都走得通。')+
   (m.n?'所带功法有'+cn(m.n)+'门与你同路，'+bonus(m.add)+'。':m.side?'眼下所带功法没有同路的。':'')+'</p>';
}
function carried(w,ui){
 const list=loadout(w),all=artsOf(w);
 return '<h3>随身功法</h3><div class="hr-carry">'+(list.map(a=>{
   const x=artInfo(a,w);
   return ui.go('hero:view:art:'+all.indexOf(a),'<strong>'+ui.esc(a)+'</strong><small>'+(x.heart?'心法':'招式')+' · '+C.grades[x.tier]+' · '+x.effect+'</small>','rw-entry');
 }).join('')||'<p>还没有带上功法。</p>')+'</div>'+comboRow(list);
}
const reach=x=>{const at=['','贴身','中距','远处'],a=x.near||1;return a===x.range?at[a]:at[a]+'至'+at[x.range]};
const comboRow=list=>matched(list).map(c=>'<p class="hr-combo"><b>'+c.name+'</b>'+c.arts.join(' + ')+'　'+bonus(c.add)+'<small>'+c.text+'</small></p>').join('');
function listen(w,ui,me){
 const here=w.people.filter(p=>T.alive(p)&&T.age(w,p)>=16&&T.routine(w,p).site===w.place).map(p=>[p,statsOf(w,p)])
   .sort((a,b)=>b[1].atk-a[1].atk).slice(0,8);
 const word=s=>{const n=(s.hp*s.atk)/(me.hp*me.atk);return n>2?'远在你之上':n>1.2?'略胜你':n>.8?'与你相当':n>.4?'稍逊于你':'不是对手'};
 return '<details><summary>听息 · 此地诸人的深浅</summary>'+(here.map(([p,s])=>'<p class="hr-heard">'+ui.person(p)+'<span>'+s.realmName+layerNames[s.layer-1]+'</span><span>'+word(s)+'</span></p>').join('')||'<p>四下无人，只听见水声。</p>')+'</details>';
}
function artsPage(w,ui,st){
 const all=artsOf(w),list=loadout(w),slots=realms[st.realm].slots,moves=list.filter(a=>!artInfo(a).heart).length;
 const rows=heart=>all.map((a,i)=>[a,i]).filter(([a])=>artInfo(a).heart===heart).sort((x,y)=>list.includes(y[0])-list.includes(x[0])||rank(w)(x[0],y[0])).map(([a,i])=>{
   const x=artInfo(a,w),on=list.includes(a),r=refinable(w,a)>=0;
   return '<div class="hr-art'+(on?' hr-worn':'')+'">'+ui.go('hero:view:art:'+i,'<strong>'+ui.esc(a)+'</strong><small>'+x.school+' · '+C.grades[x.tier]+' '+xpOf(w,a)+'% · '+(heart?'':'威力 '+x.power+' · 耗气 '+x.cost+' · ')+x.effect+'</small>','rw-link')+
     (r?ui.go('hero:view:art:'+i,'可参悟','hr-new'):'')+ui.btn('equip:'+i,on?'放下':heart&&list.some(z=>artInfo(z).heart)?'换上':'带上',!on&&!heart&&moves<slots?'rw-primary':'')+'</div>';
 }).join('');
 const hints=combos.filter(c=>!c.arts.every(a=>list.includes(a))&&c.arts.some(a=>all.includes(a)));
 return '<h3>心法<small>带一门</small></h3>'+(rows(true)||'<p>尚无心法。</p>')+
   '<h3>招式<small>已带 '+moves+' / '+slots+(slots<4?'，境界高了还能多带':'')+'</small></h3>'+(rows(false)||'<p>尚无招式。</p>')+
   '<h3>搭配</h3>'+(comboRow(list)||'<p>眼下所带的功法各走各的路。</p>')+
   '<div class="rw-actions">'+ui.go('hero','去找人打一场')+(st.equip?ui.btn('auto','替我挑最熟的'):'')+'</div>'+
   (hints.length?'<details><summary>可以凑成的搭配 · '+hints.length+'</summary>'+hints.map(c=>'<p>'+c.arts.map(a=>all.includes(a)?'<b>'+a+'</b>':a+'（还没学会）').join(' + ')+'　'+bonus(c.add)+'</p>').join('')+'</details>':'')+
   '<details><summary>威力、耗气与参悟</summary><p>威力九是寻常一击，火候每进一阶加重半成多。练到纯熟可参悟一次，改其特效；圆满再参悟一次，改其轻重。改换主意要花一天。功夫带上场才会熟，赢一场熟得多，输了也熟一点。</p></details>';
}
function artPage(w,ui,st,i){
 const all=artsOf(w),a=all[i],x=artInfo(a,w),on=loadout(w).includes(a),stage=refinable(w,a),chosen=st.paths[a]||[];
 const pick=s=>{
   const options=paths(a,s),word=s?'圆满':'纯熟';
   if(chosen[s]!=null)return '<p><b>'+word+'所悟</b>　'+options[chosen[s]].join('　')+'</p>';
   if(stage!==s)return '<p><b>'+word+'后参悟</b>　'+options.map(o=>o[0]).join('，或 ')+'</p>';
   return '<p><b>'+word+'已到，择一而行</b></p><div class="hr-ways">'+options.map((o,n)=>ui.btn('refine:'+i+':'+n,'<strong>'+o[0]+'</strong><small>'+o[1]+'</small>')).join('')+'</div>';
 };
 const pairs=combos.filter(c=>c.arts.includes(a)),tier=x.tier,goal=C.marks[tier+1];
 return ui.go('hero:view:arts','‹ 功法','rw-link')+'<h3 class="rw-name">'+ui.esc(a)+'<small>'+(x.heart?'心法':'招式')+' · '+x.school+(x.lean?' · 心性近'+(x.lean>0?'守诺':'权变'):'')+'</small></h3>'+
   '<p>'+x.desc+'</p><div class="hr-exp"><span>'+C.grades[tier]+'</span><i class="hr-bar"><i style="width:'+xpOf(w,a)+'%"></i></i><span>'+(goal?'距'+C.grades[tier+1]+' '+(goal-xpOf(w,a)):'已圆满')+'</span></div>'+
   '<dl class="hr-stats hr-facts"><div><dt>'+(x.heart?'气血':'威力')+'</dt><dd>'+(x.heart?'+'+x.tier*8:x.power)+'</dd></div>'+(x.heart?'<div><dt>守</dt><dd>+'+x.tier+'</dd></div>':'<div><dt>耗气</dt><dd>'+x.cost+'</dd></div><div><dt>距离</dt><dd>'+reach(x)+'</dd></div>')+
   '<div class="hr-wide"><dt>'+x.effect+(x.effectLevel>1?' · 深':'')+'</dt><dd>'+x.effectText+'</dd></div></dl>'+
   '<div class="rw-actions">'+ui.btn('equip:'+i,on?'放下':'带上',on?'':'rw-primary')+(chosen.length&&w.lessons?ui.btn('recast:'+i,'重新参悟 <small>花一天</small>'):'')+'</div>'+
   '<h3>参悟</h3>'+pick(0)+pick(1)+
   (pairs.length?'<h3>搭配</h3>'+pairs.map(c=>{const b=c.arts.find(z=>z!==a);return '<p><b>'+c.name+'</b>　同带《'+b+'》，'+bonus(c.add)+(all.includes(b)?'':'　<small>还没学会</small>')+'</p>'}).join(''):'');
}
function veinPage(w,ui,st){
 const room=Math.max(0,veinRoom(w)),l=level(w),ready_=veins.filter(n=>veinState(w,n)==='ready');
 const at=id=>veins.find(n=>n.id===id);
 const lines=veins.filter(n=>n.from).map(n=>{
   const a=at(n.from),on=st.veins.includes(n.id);
   return '<line x1="'+a.x*3+'" y1="'+a.y*4.4+'" x2="'+n.x*3+'" y2="'+n.y*4.4+'" class="'+(on?'hr-flow':'')+'"/>';
 }).join('');
 const body='<path d="M150 5c-15 0-23 12-22 27 1 14 7 24 13 30v13c-9 9-37 11-52 21-12 10-17 40-25 64-9 27-23 52-34 74M150 5c15 0 23 12 22 27-1 14-7 24-13 30v13c9 9 37 11 52 21 12 10 17 40 25 64 9 27 23 52 34 74"/>'+
   '<path d="M104 122c4 30 9 53 5 82-6 38-8 60-6 88 1 38-2 78-10 128M196 122c-4 30-9 53-5 82 6 38 8 60 6 88-1 38 2 78 10 128M150 248c-7 40-13 100-20 172M150 248c7 40 13 100 20 172"/>';
 const dots=veins.map(n=>{
   const s=veinState(w,n),title=n.name+'　'+bonus(n.add)+'　'+(s==='open'?'已通':s==='ready'?'可通':s);
   return '<button class="hr-dot hr-'+(s==='open'?'open':s==='ready'?'can':'shut')+(n.x>50?' hr-right':n.x<50?' hr-left':'')+'" style="left:'+n.x+'%;top:'+n.y+'%" title="'+title+'" aria-label="'+title+'" data-act="saga:hero:vein:'+n.id+'"><i></i><span>'+n.name+'</span></button>';
 }).join('');
 const total=Object.fromEntries(Object.keys(words).map(k=>[k,0]));
 for(const n of veins)if(st.veins.includes(n.id))for(const k in n.add)total[k]+=n.add[k];
 return '<div class="hr-veins"><div class="hr-body"><svg viewBox="0 0 300 440" aria-hidden="true"><g class="hr-skin">'+body+'</g><g class="hr-line">'+lines+'</g></svg>'+dots+'</div><div>'+
   '<h3>经脉<small>已通 '+st.veins.length+' / '+veins.length+'</small></h3>'+
   (room?'<p>内力还够打通 <b>'+room+'</b> 处。</p>':'<p>内力 '+l+'，满 '+(st.veins.length+1)*VEIN+' 可再通一处。</p>')+
   (ready_.length?'<div class="hr-ways">'+ready_.map(n=>ui.btn('vein:'+n.id,'<strong>'+n.name+'</strong><small>'+bonus(n.add)+'</small><em>通</em>')).join('')+'</div>':
    room?'<p>近处的穴位都通了，余下的要等境界。</p>':'')+
   '<p>'+(st.veins.length?'已得　'+Object.entries(total).filter(x=>x[1]).map(([k,n])=>words[k]+' +'+n).join('　'):'从关元起，一处接一处往外走。')+'</p>'+
   (st.realm>=2&&st.veins.length&&w.lessons?'<div class="rw-actions">'+ui.btn('unvein','改道重通 <small>静坐一日</small>')+'</div>':'')+
   '<details><summary>怎样通穴</summary><p>功夫越熟，内力越深，每二十五点内力够打通一处。穴位前后相连，须先通上一处。手少云门一路管守，手阳明肩井一路管攻，足下管身手，任脉管气血与真气。到引脉境后可以改道重来。</p></details></div></div>';
}
// course 是旧日课，界面上已经撤掉，只留给测试与推演。
const cost={course:d=>+d,rest:d=>+d,repay:()=>3,recast:()=>1,unvein:()=>1};
// 开打，回来仍停在修为页。
async function bout(w,ui,spec){
 const r=await SagaBook.fight(w,{site:w.place,...spec});
 ui.save?.();ui.open?.('hero','');
 return r;
}
function claim(w,st,half){
 const x=prize(w,st.ring.n),n=st.ring.n;
 if(half)for(const k in x)x[k]=Math.floor(x[k]/2);
 st.ring={day:st.ring.day,n,over:true};
 if(!n)return '';
 const from=st.realm*LAYERS+st.layer;
 pour(st,x.exp);
 if(x.fame)w.fame=(w.fame||0)+x.fame;
 if(x.salve)Saga.get('combat')?.addSalve?.(w,1);
 sync(w,st);
 return '连胜 '+n+' 场，领到'+prizeText(x)+'。'+(st.realm*LAYERS+st.layer>from?'升到'+realms[st.realm].name+layerNames[st.layer-1]+'了！':left(w,st));
}
const versus=(w,st,p)=>({foe:demon(w,st),level:demon(w,st).level,allies:p?[p.id]:[],title:'心魔',spar:true,trial:true,after:false});
async function act(w,cmd,args,ui,st){
 patch(st);sync(w,st);
 if(['spar','master','ring','ringend','hunt'].includes(cmd)&&!w.lessons)return ui.say('先办完清明前夜的事。');
 if(cmd==='spar'||cmd==='master'){
   const p=w.people[cmd==='master'?w.teacher:+args[0]];
   if(!p)return;
   const r=await Saga.get('combat').duel(w,p,ui,cmd==='master'?{level:place_(w)+.3,gain:1.3,sure:true,title:'过师父这一关'}:{});
   if(!r)return;
   ui.open?.('hero','');
   return ui.say(r==='win'?(cmd==='master'?p.name+'收了手，笑着点头：「这一关算你过了。」':'你赢了'+p.name+'！'):r==='lose'?'输给'+p.name+'半招，不过也学到了东西。':'这场没打完。');
 }
 if(cmd==='ring'){
   const today=T.day(w);
   if(!st.ring||st.ring.over&&st.ring.day!==today)st.ring={day:today,n:0};
   if(st.ring.over||st.ring.day!==today||st.ring.n>=RING)return ui.say('今天的擂台散了，明天再来。');
   const n=st.ring.n,no=n+1,[id,name,title,like]=ringers[n];
   const r=await bout(w,ui,{foe:{id,name,title,like,mob:0,phase2:null,sect:null,talk:'「好功夫，我服。」'},level:Math.max(0,place_(w)-.4+.25*n),spar:true,gain:.75,title:'擂台第 '+no+' 场'});
   if(r==='quit'){if(!n)st.ring=null;return ui.say('你退下台来，没打完的不算。')}
   T.advance(w,1);
   if(r==='win'){
     st.ring.n++;
     if(st.ring.n>=RING){Saga.log(w,'境界','你在'+T.sites[w.place]+'连胜五场，做了一天擂主。');return ui.say('你把老擂主也打下去了！'+claim(w,st))}
     return ui.say('赢了！已经连胜 '+st.ring.n+' 场。接着打，还是见好就收？');
   }
   const got=claim(w,st,true);
   return ui.say('你被打下了擂台。'+(got?'前面赢的还给你留了一半。'+got:'不丢人，明天再来。'));
 }
 if(cmd==='ringend')return st.ring&&!st.ring.over&&ui.say(claim(w,st)||'你还没打就下来了。');
 if(cmd==='hunt'){
   const f=prey(w),r=await bout(w,ui,{foe:f,level:place_(w)+.1,title:'赶走'+f.name});
   if(r==='quit')return ui.say('你没跟他们纠缠，先退了。');
   T.advance(w,4);
   if(r==='win'&&tired(w,st,f.id)<2)w.fame=(w.fame||0)+1;
   return ui.say(r==='win'?f.name+'带着人跑了。路上的人都记得是你赶走的。':'他们人多，你吃了亏，先养养伤。');
 }
 const all=artsOf(w),name=all[+args[0]];
 if(cmd==='root'){if(allot(w,args[0]))ui.say(roots.find(r=>r.key===args[0]).name+'添了一点。')}
 else if(cmd==='equip'&&name)ui.say(equip(w,name));
 else if(cmd==='auto'){st.equip=null;ui.say('已带上最熟的几门。')}
 else if(cmd==='refine'&&name){if(refine(w,name,+args[1]))ui.say('《'+name+'》有所参悟。')}
 else if(cmd==='vein'){
   const n=veins.find(x=>x.id===args[0]);
   if(!n)return;
   if(openVein(w,n.id)){T.advance(w,4);ui.say(n.name+'已通，'+bonus(n.add)+'。')}
   else ui.say(n.name+'　'+bonus(n.add)+'　'+(st.veins.includes(n.id)?'已通':veinState(w,n)));
 }else if(cmd==='pill'&&st.pill>=30&&st.realm===3){
   if(args[0]==='heal'&&st.hurt){st.pill=0;st.hurt=0;ui.say('丹中那口春息化开，伤势尽去。')}
   else if(args[0]==='debt'&&st.debt){st.pill=0;st.debt--;ui.say('把存下的春息还进地里，春债少了一笔。')}
 }else if(cmd==='break'||cost[cmd]){
   if(!w.lessons)return ui.say('先办完清明前夜的事。');
   if(cmd==='recast'&&!st.paths[name]?.length||cmd==='unvein'&&(st.realm<2||!st.veins.length)||cmd==='repay'&&(!st.debt||w.place!=='field')||cmd==='break'&&!ready(w))return;
   if(cmd==='break'){
     const p=args[0]==='mate'?helpers(w).find(x=>x.id===+args[1]):null;
     if(args[0]==='mate'&&!p)return ui.say('人已经走开了，找回来再打。');
     const r=await bout(w,ui,versus(w,st,p));
     if(r==='quit')return ui.say('你睁开眼，心魔散了。准备好了再来。');
     T.advance(w,4);
     if(r==='win')return ui.say(ascend(w,p));
     st.tries++;mod.hurt(w,8);
     Saga.log(w,'境界','你输给了心魔，受了点轻伤。',...(p?[p]:[]));
     return ui.say('心魔赢了这一场。你受了点轻伤，修为没掉。你已经看清他几招，下次他会弱一些。');
   }
   const days=cost[cmd](args[0]);
   if(!(days>=1&&days<=30))return;
   const missed=w.tasks.filter(q=>q.status==='taken'&&q.end<=w.time+days*T.DAY);
   if(missed.length&&args.at(-1)!=='ok')
     return ui.say('这几日会误了「'+missed.map(q=>ui.esc(q.title)).join('」「')+'」。'+ui.btn([cmd,...args,'ok'].join(':'),'仍然如此','rw-primary'));
   if(cmd==='rest'){
     const before=st.hurt,extra=restRate(w,st)-(st.realm>=2?2:1);
     T.advance(w,days*T.DAY);
     st.hurt=Math.max(0,st.hurt-extra*days);
     return ui.say('歇了'+cn(days)+'日，伤势 '+before+' → '+st.hurt+'。');
   }
   if(cmd==='course'){
     const n=courseGain(w,st)*days,from=st.realm*3+st.layer;
     T.advance(w,days*T.DAY);pour(st,n);
     return ui.say('日课'+(days===10?'一旬':cn(days)+'日')+'，修为 +'+n+(st.realm*3+st.layer>from?'。进了一层，根骨可添。':'。'));
   }
   T.advance(w,days*T.DAY);
   if(cmd==='repay'){st.debt--;st.virtue=clamp(st.virtue+3,-100,100);ui.say('挑了三日水，地里的苗醒了。春债少了一笔。')}
   if(cmd==='recast'){delete st.paths[name];ui.say('把《'+name+'》从头想了一遍，可以重新参悟。')}
   if(cmd==='unvein'){st.veins=[];ui.say('气都收回关元，可以另走一路。')}
 }
}
const mod=Saga.register({id:'hero',tab:'修为',order:10,
 init(w,st){Object.assign(st,blank());sync(w,st)},dawn,cues,panel,act,
 brief(w,st){patch(st);return realms[st.realm].name+layerNames[st.layer-1]+(st.hurt?' · 伤 '+st.hurt:'')},
 badge(w,st){patch(st);return st.points+artsOf(w).filter(a=>refinable(w,a)>=0).length},
 rootOf:(w,key)=>root_(w,state(w),key),stats,statsOf,gain,earn,gift,grant,need:w=>need(state(w)),worth,ascend,demon,prize,rivals,loadout,artInfo,edge,
 // 伤势折成零到三等
 injury:w=>Math.min(3,Math.ceil(state(w).hurt/20)),
 // 以下供测试与别的系统选用
 synergy,mood,realms,roots,effects,combos,veins,paths,gates,ready,odds,helpers,breakthrough,openVein,veinState,refine,refinable,allot,equip,
 hurt(w,n){const st=state(w);st.hurt=clamp(st.hurt+n,0,100);return st.hurt},names:()=>[...book.keys()]});
Saga.on('fight-end',(w,d={})=>{
 const spar=d.spar||d.spec?.spar,win=d.result==='win';
 if(d.result!=='win'&&d.result!=='lose')return;
 // 修为由战斗当场结算，这里只记败阵的伤。
 if(!win&&!spar)mod.hurt(w,20);
});
Saga.on('scene-end',w=>{gain(w,{exp:4})});
if(node)module.exports=mod;
})(globalThis);
