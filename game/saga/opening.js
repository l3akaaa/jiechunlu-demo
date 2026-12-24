// 序章：八岁到二十岁。第一章讲八岁那一天，写得慢；后面的章节还是草稿，等第一章磨定了再细写。
// 一幕里：cut 拉幕（给字就先出那行字），mood/moods 天色随句子慢慢变，sail 撑船走，off 说完就走，music 换曲子，
// cast 开幕各人站哪儿，acts 第几句时小人做什么（动作见 saga/stage.js 的 moves）。有动作的话都要演出来，别只写字。
// hand 是玩家亲手做的一下，等他按：{第几句:['tap',谁]} 敲三短一长，{第几句:['slip',谁]} 躲开那个人的一推。hush 是敲完停多久才往下。
// air 点名环境声：'snow+bell'，或 {第几句:…}；不写就跟着地方和天色走。
// fleet：水上停着接人回来的空船。
// 最后一幕 deck 不写 to，接 prologue。只想从二十岁玩起，从 now 进。
(function(root){'use strict';
const Saga=typeof module==='object'?require('./core.js'):root.Saga;
const boy={我:'boy'},lad={我:'lad'};
const beatThem=w=>!!w?.saga?.core?.seen?.['opening:beat'];   // 街上那一架打赢过
const learn=[{art:'过船步'},{art:'听潮诀'}];

// —— 对手 ——
const dad={id:'opening-dad',name:'爹',title:'你爹',like:'dummy',look:'shen',arm:'拳',level:0,trait:'',mob:0,item:'',talk:'',fall:'',plan:'0121',temper:'推你一下就等着，故意露出后背。',
  moves:[{name:'推一把',stance:'攻',pow:3,reach:[0,1],tell:'慢慢伸手，要推你肩膀'},{name:'站着笑',stance:'息',pow:0,reach:[0,2],kind:'rest',tell:'叉着腰，等你过来'},{name:'挪一步',stance:'游',pow:2,reach:[0,1],tell:'往旁边挪了一步'}]};
const chuan={id:'opening-chuan',name:'关大川',title:'你师父',like:'qian',look:'chuan',arm:'棍',level:1,phase2:null,mob:0,item:'',talk:'',fall:'',temper:'先扫腿，再举篙往下砸。砸空了要歇一口气。'};
const raider=(mob,level)=>({id:'opening-raider',name:'水匪头子',title:'趁乱抢船的',like:'smuggler',arm:'刀',level,mob,item:'',talk:'',fall:''});
const post={id:'opening-post',name:'木桩',title:'师父刚钉的',like:'dummy',level:0,mob:0,item:'',talk:'',fall:'木桩从中间断开，上半截飞进了河里。'};

// 会几手跟着年纪走：八岁只会抡一拳；练出热气多一拳；十四岁两手棍法加绝招；十八岁才凑齐。
const fist={name:'一拳',shape:'点',far:1,pow:9,anim:'punch',desc:'没学过武，就这么抡一拳'},warm={name:'热气一拳',shape:'点',far:1,pow:18,cost:1,push:2,anim:'palm',desc:'把肚子里那口热气送到拳头上'};
const first={plain:true,knows:[fist],foe:dad,title:'爹教的第一招',site:'dock',arm:'拳',rack:false,meet:false,spar:true,after:false,won:'过船步：不硬顶，绕到背后去。',tutor:[
  {say:'走到爹身边，点他一下，打他！',until:'hit'},
  {say:'背后打人更疼。走到亮着金光的格子，再点爹。',until:'back'}]};
// 街上那一架
const brawl={plain:true,knows:[fist],hands:2,gang:[{name:'二柱',skin:'lanky',arm:'拳'},{name:'小胖',skin:'stub',arm:'拳'}],gain:0,doom:true,
  foe:{id:'opening-dabao',name:'大宝',title:'镇上的大孩子',like:'ruffian',look:'tough',arm:'拳',level:0,might:.88,mob:2,phase2:null,item:'',talk:'',fall:'',temper:'仗着个头大，抡起拳头就上。'},
  title:'三个打一个',site:'town',arm:'拳',rack:false,meet:false,after:false,won:'你一个人，打赢了三个大孩子。',lost:'你被推倒在地上。',tutor:[
  {say:'点一个亮着的格子，走到他们跟前。',until:'move'},
  {say:'够得着了，点人就打！',until:'hit'}]};
const spare=[
  {text:'「扛船锚。练力气。」',hint:'出手更重',to:'grown',fx:w=>habit(w,'li')},
  {text:'「在船沿上跑。练脚步。」',hint:'身手更快',to:'grown',fx:w=>habit(w,'shen')},
  {text:'「憋气潜水。练气息。」',hint:'更耐打',to:'grown',fx:w=>habit(w,'nei')}];

// 平时爱练哪样，底子就厚一点。
function habit(w,key){
  const hero=Saga.get('hero');
  hero?.gain?.(w,{exp:6});
  const st=hero&&Saga.of(w,'hero');
  if(st?.roots&&!Saga.flag(w,'opening-habit'))st.roots[key]=(st.roots[key]||0)+2;
  Saga.flag(w,'opening-habit',key);
}

Saga.script('opening',{title:'序章',nodes:{
  // ———————————— 第一章 三短一长 ————————————
  // 一整天，从清早到第二天天亮。夜里要紧的人，白天都先见过一面。
  start:{card:true,site:'north',music:'morning',lines:['景和十二年，春。','天下太平好些年了。只是一年比一年冷。','都说毛病出在北岭。那山里有一道裂口，叫寒眼，一到春天就往外冒寒气。','寒气下了山，河要结冰，秧苗要冻死。','好在山腰有座栖霞观。观里的人会功夫，年年春天守着裂口，把寒气压回去。','守得久了，山下的人就忘了怕。'],to:'world2'},
  world2:{card:true,site:'dock',music:'morning',lines:['山脚下有个小镇，叫青溪。镇口有个渡口。','渡口有个撑船的，姓沈。他年轻时出过一趟远门，好些年才回来。','回来的时候，怀里抱着个娃娃。问他去了哪儿，他只是笑笑。','那娃娃叫沈渡，今年八岁了。','明天是清明。'],to:'morning'},

  // —— 清早 ——
  morning:{site:'dock',title:'清早',mood:'dawn',music:'morning',dress:boy,cut:true,lines:[
    ['爹','小渡，起来。太阳晒屁股了。'],
    ['我','天还黑着呢……'],
    ['爹','一会儿就亮了。起来，帮我干点活。'],
    ['爹','去看看缆绳松没松，再把鱼篓提起来瞧瞧。']],
    walk:{me:[330,166],goal:'帮爹干早上的活',spots:[
      {id:'rope',name:'缆绳',verb:'看看缆绳',x:314,y:152,boat:true,lines:[['','绳子没松。上头结了一层白霜，扎手。'],['我','爹！绳子上结霜了！'],['爹','别光着手摸。……都清明了，还结霜。']],again:[['','霜化了一点，绳子湿漉漉的。']]},
      {id:'fish',name:'鱼篓',verb:'看看鱼篓',x:252,y:100,lines:[['','篓里有三条小鱼，还有一只气鼓鼓的螃蟹。'],['我','哎哟！它夹我！'],['爹','谁叫你伸手抓的。就这么点大，放了吧。'],['','螃蟹一落地就跑，钻到石头底下去了。']],again:[['','空鱼篓。螃蟹早没影了。']]},
      {id:'ding',who:'丁潮生',name:'丁伯',x:170,y:160,life:'sweep',lines:[['丁潮生','哎哟哟，小渡都起来啦？你爹像你这么大那会儿，喊都喊不醒，喊都喊不醒啊。'],['丁潮生','这河水不对劲，我跟你说。我扫了四十年渡口，没见过鱼都不上来的。你别下水啊，听见没有？'],['我','丁伯，你去年也这么说。'],['丁潮生','去年？去年我说了吗？……那今年你更得听着。']],again:[['丁潮生','好好好，不念叨了。快去，你爹等着呢。']]},
      {id:'dad',who:'沈长舟',name:'爹',x:404,y:166,life:'rope',need:['rope','fish'],wait:'缆绳和鱼篓都看过了？',end:true,lines:[['我','都干完啦！'],['爹','嗯。那边来人了，过来扶着船。']]}]},to:'ferry'},
  ferry:{site:'dock',title:'清早',mood:'dawn',music:'morning',dress:boy,lines:[
    ['山脚老兵','船家，过河不？咳、咳……走了一路，河全冻着。'],
    ['爹','老哥从北边来？那边还冻着？'],
    ['山脚老兵','能走马。……都说是寒眼闹的，今年比哪年都凶。山上的道长，咳……一个月没见着人了。'],
    ['','爹正在解缆绳。他的手停了一下。']],
    choices:[{text:'「爹，寒眼是什么？」',to:'eye'},{text:'「老伯，你的刀能给我看看吗？」',to:'blade'}]},
  eye:{site:'dock',title:'清早',mood:'dawn',music:'morning',dress:boy,lines:[
    ['爹','山上有个大口子，往外冒冷气。'],
    ['我','那拿石头堵上啊！'],
    ['爹','石头堵不住。……得有人守着，天天守。']],to:'fare'},
  blade:{site:'dock',title:'清早',mood:'dawn',music:'morning',dress:boy,lines:[
    ['山脚老兵','看吧。咳……拔不出来的，里头锈死了。'],
    ['我','都锈了，那你还带着干吗？'],
    ['山脚老兵','带惯了。……三十年了，腰上没它，走不好路。'],
    ['我','我以后也要有一把！'],
    ['爹','你先把昨晚的碗洗了。']],to:'fare'},
  fare:{site:'dock',title:'清早',mood:'',music:'morning',dress:boy,off:{山脚老兵:2},lines:[
    ['山脚老兵','船家，多少钱？……我就剩两文了。'],
    ['爹','留着路上吃饭。'],
    ['我','爹！你又不收钱！'],
    ['爹','记着账呢。'],
    ['我','哪有账本啊？我都没见过！'],
    ['爹','……过来，有个事叫你办。']],to:'errand'},
  errand:{site:'dock',title:'清早',mood:'',music:'morning',dress:boy,lines:[
    ['爹','给你三文钱，去镇上买三个青团。明天给你娘上坟。'],
    ['我','三个？不是摆两个就行吗？'],
    ['爹','那你就买两个。']],
    choices:[{text:'「三个！我买三个！」',to:'town'}]},

  // —— 镇上 ——
  town:{site:'town',title:'青溪镇',mood:'',music:'street',dress:boy,cut:'青溪镇',lines:[['','镇上比平时热闹。家家门口都在晒纸钱、折柳条。'],['我','青团……韩婶家的最好吃！']],
    walk:{me:[180,232],goal:'找韩婶买三个青团',spots:[
      {id:'tale',who:'说书先生',name:'说书先生',life:'tale',x:150,y:160,lines:[['说书先生','啪！话说景和四年，京城设了一个衙门，叫作——司春台！'],['说书先生','山上道长炼出暖气丹，一颗能暖一冬！司春台全数收走，说是送往北边，救那挨冻的百姓！'],['我','可刚才有个老伯从北边来，他说还冻着呢。'],['说书先生','……啊？这个嘛……哎，那边那位客官，您里头坐！']],again:[['说书先生','去去去，买你的东西去。要知后事如何，一文钱！']]},
      {id:'qian',who:'钱万贯',name:'钱掌柜',life:'count',x:290,y:225,lines:[['钱万贯','沈家小子，过来过来！回去跟你爹说，炭又涨了，一斤涨两文。'],['我','怎么又涨了？'],['钱万贯','啧啧，你算算，往年清明谁还买炭？今年呢，排到街口了！']],again:[['钱万贯','今天买，省两文。明天买，啧，那可不好说。']]},
      {id:'boys',who:'大宝',name:'大宝',life:'boast',x:120,y:205,lines:[['大宝','喂！那不是撑船的他儿子吗？'],['二柱','我娘说了，他爹昨天又白送人过河。'],['小胖','又没收钱啊？那、那他晚饭吃什么？'],['我','……'],['','你捏了捏手里的三文钱，没说话。韩婶那儿快卖完了。']],again:[['大宝','喂，看什么看！']]},
      {id:'erzhu',who:'二柱',name:'二柱',life:'giggle',x:92,y:196,lines:[['二柱','我娘说了，不收钱的，不是傻就是想骗人。你爹是哪个？'],['我','他都记着账呢！'],['二柱','我娘说了，那种账没人还的。']]},
      {id:'pang',who:'小胖',name:'小胖',life:'pebbles',x:104,y:222,lines:[['小胖','那个……你去买青团啊？买糖的，糖的好吃。'],['我','是给我娘上坟用的。'],['小胖','……哦。那、那糖的她也爱吃吧。']]},
      {id:'han',who:'韩婶',name:'韩婶',life:'knead',x:425,y:150,end:true,lines:[['韩婶','小渡来啦？三个是吧，给你包好了！手伸出来。'],['韩婶','烫啊，烫！揣好了，别跑！'],['韩婶','这个糖的也拿着。别跟我客气，你爹送我娘过河，那钱我塞都塞不进去！'],['我','谢谢韩婶！']]}]},to:'block'},
  // 回去的路上：拦路、推搡、动手，全由小人演
  block:{site:'town',title:'青溪镇',mood:'',music:'street',dress:boy,cast:{我:[425,168,6],大宝:[120,205,2],二柱:[92,196,2],小胖:[104,222,2]},
    acts:{0:[[['我','go',330,200],['大宝','go',262,200],['二柱','go',246,184],['小胖','go',240,216]]],3:[['大宝','go',290,200]],5:[['我','face','二柱']]},lines:[
    ['','你把青团揣在怀里往回走，热乎乎的。三个大孩子堵在路上。'],
    ['大宝','喂！站住！怀里藏的什么？'],
    ['我','青团。给我娘的。'],
    ['大宝','就你爹那样，还买得起青团？'],
    ['二柱','我娘说了，他爹脑子不好使。'],
    ['我','你娘才脑子不好使！']],
    choices:[{text:'「你再说一遍！」',to:'clash'},{text:'不理他们，低头走过去',to:'pass'}]},
  pass:{site:'town',title:'青溪镇',mood:'',music:'street',dress:boy,acts:{0:[['我','go',270,214]],1:[['大宝','push','我',{far:20}],['我','face','大宝']]},lines:[
    ['','你低着头，从他们旁边绕过去。'],
    ['大宝','喂！跟你说话呢！'],
    ['小胖','大、大宝，算了吧……'],
    ['大宝','跑什么跑！你爹是傻子，你也是傻子！']],to:'clash'},
  // 这一架玩家自己打。三个打一个，八岁，只会抡拳头，多半要输。真打赢了走 beat，青团照样保不住。
  clash:{site:'town',title:'青溪镇',mood:'',music:'street',dress:boy,
    acts:{0:[['我','push','大宝',{far:16}]],1:[200,['大宝','push','我',{far:22,down:true}],['我','drop',3]],2:[['二柱','go','我'],['小胖','go','二柱']]},lines:[
    ['我','不许说我爹！'],
    ['大宝','喂，你还敢动手？'],
    ['二柱','我、我们三个人呢！']],
    choices:[{text:'爬起来，跟他们打！',hint:'三个打一个',fight:brawl,win:'beat',lose:'beaten'}]},
  beaten:{site:'town',title:'青溪镇',mood:'',music:'none',dress:boy,
    acts:{0:[['大宝','punch','我',{big:true,down:true,far:20}]],1:[['二柱','stomp']],2:[['我','curl'],['大宝','kick','我',{far:4,reach:22}],200],3:[['小胖','go','大宝']],4:[[['大宝','off'],['二柱','off'],['小胖','off']]]},lines:[
    ['','一个打三个，到底没打过。'],
    ['','青团滚了一地。踩扁了三个。'],
    ['','剩下那个糖的，你死死护在怀里。'],
    ['小胖','别、别打了！他流鼻血了！'],
    ['大宝','……谁叫他先动手的！走了走了！']],to:'after'},
  beat:{site:'town',title:'青溪镇',mood:'',music:'none',dress:boy,
    acts:{0:[['我','up'],['我','punch','大宝',{big:true,down:true,far:24}]],2:[['大宝','up'],['小胖','go','大宝']],3:[['二柱','stomp'],[['大宝','off'],['二柱','off'],['小胖','off']]]},lines:[
    ['','大宝一屁股坐在地上，半天没起来。'],
    ['二柱','大宝？……我、我要回去告诉我娘！'],
    ['小胖','等、等等我！'],
    ['','他们撒腿就跑，一脚一个，把地上的青团全踩扁了。'],
    ['','就剩那个糖的，还在你怀里。你鼻子也破了。']],to:'after'},
  after:{site:'town',title:'青溪镇',mood:'',music:'lone',dress:boy,acts:{0:[600,['我','up'],500],1:[['我','go',250,222],400]},lines:[
    ['','街上又热闹起来，好像什么都没发生过。'],
    ['','你把地上的青团一个一个捡起来，吹了吹。没法吃了。'],
    ['我','……我爹才不傻。']],to:'home'},

  // —— 爹教的第一招 ——
  home:{site:'dock',title:'第一招',mood:'',music:'lone',dress:boy,cut:true,lines:[['','你在岸上站了好一会儿，把脸擦了又擦。']],
    walk:{me:[70,190],goal:'去栈桥那头找爹',spots:[
      {id:'ding',who:'丁潮生',name:'丁伯',x:180,y:160,life:'sweep',lines:[['丁潮生','哎哟哟，你这鼻子怎么了？'],['我','我撞门上了。'],['丁潮生','撞门上了？谁家的门啊？大宝他们家的吧？'],['丁潮生','好好好，我不问，我不问。快去找你爹，他不骂你。']],again:[['丁潮生','怎么还站着呢？去呀，快去呀。']]},
      {id:'dad',who:'沈长舟',name:'爹',x:404,y:166,life:'rope',end:true,lines:[['爹','回来了？'],['我','……青团没了。就剩一个。'],['爹','……脸怎么了？过来，我看看。']]}]},to:'why'},
  why:{site:'dock',title:'第一招',mood:'',music:'lone',dress:boy,lines:w=>[
    ['爹','疼不疼？'],
    ...beatThem(w)?[['我','不疼！他们有三个人！我一个人！我打赢了！'],['爹','嗯。那青团呢？'],['我','……踩扁了。']]:[['我','不疼！是他们先推我的！他们有三个人！我、我差一点就打赢了！']],
    ['爹','为什么打架？'],
    ['我','……没为什么。']],
    choices:[{text:'「他们说你是傻子。」',to:'fool'},{text:'低着头，不说话',to:'mute'}]},
  fool:{site:'dock',title:'第一招',mood:'',music:'lone',dress:boy,lines:[
    ['爹','就为这个？'],
    ['我','你要是收钱，他们就不会说了！'],
    ['爹','……嘴长在他们身上，让他们说去。'],
    ['','他笑了，拿袖子蘸了河水，给你擦鼻子。'],
    ['爹','以后别为这个跟人打架。不值当。']],to:'teach'},
  mute:{site:'dock',title:'第一招',mood:'',music:'lone',dress:boy,lines:w=>[
    ['','爹也没再问。他拿袖子蘸了河水，给你擦鼻子。'],
    ['爹','不想说就不说。'],
    beatThem(w)?['爹','三个都没打过你？……别跟丁伯说，他得念叨一年。']:['爹','下回他们人多，你就跑。跑不丢人。']],to:'teach'},
  teach:{site:'dock',title:'第一招',mood:'',music:'morning',dress:boy,acts:{5:[['我','miss','爹'],300,['我','up']]},lines:[
    ['我','那你教我功夫！我都求你一年了！'],
    ['爹','我一个撑船的，会什么功夫。'],
    ['我','丁伯说你会！'],
    ['爹','……老丁这张嘴。功夫不是白学的，哪天人家来叫，你就得去。我不想你去。'],
    ['爹','……行吧，教你怎么躲。看我的脚。'],
    ['爹','他推过来，你别顶。往旁边让半步，他收不住，自己就趴下了。'],
    ['爹','来，试试。打着我一下，今晚的碗我洗。']],
    choices:[
      {text:'「说话算话！」',fight:first,win:'taught',lose:'taughtLate'},
      {text:'「打不着呢？」',to:'bet'}]},
  bet:{site:'dock',title:'第一招',mood:'',music:'morning',dress:boy,lines:[['爹','打不着，你洗两天。'],['我','两天？！凭什么！'],['爹','嗯。那来不来？']],
    choices:[{text:'「来！」',fight:first,win:'taught',lose:'taughtLate'}]},
  taught:{site:'dock',title:'第一招',mood:'',music:'morning',dress:boy,fx:{art:'过船步'},lines:[
    ['爹','哎哟！……行啊你。'],
    ['我','打着了打着了！你洗碗！'],
    ['爹','我洗，我洗。……这个我那会儿练了半个月。'],
    ['','他解下自己头上的旧蓝布发带，替你把散头发扎好。'],
    ['爹','头发都挡着眼了。别动。']],to:'buyer'},
  taughtLate:{site:'dock',title:'第一招',mood:'',music:'morning',dress:boy,fx:{art:'过船步'},lines:[
    ['爹','起来。碗，一人洗一半。'],
    ['我','我明天还要学！'],
    ['','他解下自己头上的旧蓝布发带，替你把散头发扎好。'],
    ['爹','嗯，明天还教。']],to:'buyer'},

  // —— 下午来的两个人 ——
  buyer:{site:'dock',title:'下午',mood:'',music:'dusk',dress:boy,cut:'下午，渡口来了两拨客人',off:{买船的人:4},lines:[
    ['买船的人','嘿嘿，船家，你这船卖不卖？价钱好说，好说。'],
    ['爹','不卖。就这两条，一条拉客，一条住人。'],
    ['买船的人','不急，不急。这两天都上坟去了，夜里没人看船吧？嘿嘿，可得当心呐。'],
    ['爹','……慢走。'],
    ['我','爹，他一直盯着咱家的绳子看。'],
    ['爹','嗯。今晚多打一个结。']],to:'friend'},
  friend:{site:'dock',title:'下午',mood:'',music:'dusk',dress:boy,off:{关大川:6},lines:[
    ['关大川','哈哈哈！老沈！酒来了！'],
    ['爹','关帮主，又来啦？帮里没事干？'],
    ['关大川','让他们自己忙去！哎，小子，刚才那一步走得漂亮！谁教的？'],
    ['我','我爹！刚教的！'],
    ['关大川','刚教的？！哈哈哈……哎，老沈，山上又派人来了。你去不去，给句话。'],
    ['爹','……孩子在呢。'],
    ['关大川','行行行，不说了！要去你喊我，我跟你一块儿！']],
    choices:[{text:'「爹，去哪儿啊？」',to:'where'},{text:'「他就是横江帮的帮主？」',to:'boss'}]},
  where:{site:'dock',title:'下午',mood:'',music:'dusk',dress:boy,lines:[['爹','去喝酒。'],['我','骗人！酒就在这儿呢！'],['爹','……去拿碗，吃饭了。']],to:'supper'},
  boss:{site:'dock',title:'下午',mood:'',music:'dusk',dress:boy,lines:[['爹','嗯。别看他那样，这条河上没人打得过他。'],['我','你也打不过？'],['爹','……没打过。'],['爹','去拿碗，吃饭了。']],to:'supper'},

  // —— 傍晚 ——
  supper:{site:'dock',title:'傍晚',acts:{0:[['爹','tap']],3:[300,['爹','tap']]},hand:{2:['tap','我']},mood:'dusk',music:'dusk',dress:boy,cut:'傍晚',lines:[
    ['','吃饭前，爹拿竹篙敲船板。三下短，一下长。'],
    ['爹','听见没有，三短一长，就是叫你吃饭。跑多远都得回来。'],
    ['我','那我敲呢？'],
    ['爹','你敲，那我也回来。'],
    ['我','多远都回来？'],
    ['爹','嗯，多远都回来。']],to:'song'},
  song:{site:'dock',title:'傍晚',mood:'dusk',music:'dusk',dress:boy,lines:[
    ['','那个糖青团，你掰成两半，大的给了爹。爹又换了回来。'],
    ['爹','来，唱一个。水涨了吸气，退了就唱。有人过河无人渡——'],
    ['我','我把青山唤下船！'],
    ['爹','……轻点儿。对岸的狗都叫了。']],
    choices:[{text:'「爹，你明天还教我吗？」',to:'stars'}]},
  stars:{site:'dock',title:'夜里',mood:'night',music:'dusk',dress:boy,cut:'吃过饭，天黑透了',lines:[
    ['爹','嗯，教。教你怎么站稳。'],
    ['我','后天呢？'],
    ['爹','后天再说后天的。睡吧。'],
    ['','船轻轻晃着。你枕着爹的胳膊，一会儿就睡着了。']],to:'sleep'},
  sleep:{air:'bell',card:true,black:true,music:'none',lines:['后半夜，你醒了。','是被冻醒的。','船不晃了。一点水声都没有。','山上的钟在响。一声接着一声，一直不停。'],to:'cold'},

  // —— 当夜 ——
  cold:{air:{0:'bell',2:'snow+bell'},site:'dock',title:'那天夜里',mood:'night',moods:{2:'storm'},ship:true,music:'night',dress:boy,cut:true,cast:{爹:[342,166,7],丁潮生:[176,160,2]},lines:[
    ['我','爹？……你去哪儿啊？'],
    ['爹','吵醒你了？……山上敲钟叫人呢。'],
    ['','有什么凉凉的东西，落在你鼻子上。是雪。'],
    ['我','下雪了？可是……都清明了呀。'],
    ['爹','寒眼裂开了。山上那几个人，堵不住。'],
    ['我','你就是个撑船的，你去干什么！'],
    ['爹','……我的功夫，是在山上学的。人家来叫了。']],to:'part'},
  part:{air:'snow+bell',site:'dock',title:'那天夜里',mood:'storm',ship:true,music:'farewell',dress:boy,lines:[
    ['','雪越下越密。河边一点一点结了冰。'],
    ['爹','你娘走的那年，春天也下这样的雪。那回我没赶上。'],
    ['爹','大船我撑走，路上还能多带几个人。小船你看着。'],
    ['爹','丁伯就在岸上。来了生人，你就喊他。别自己上去。'],
    ['爹','天亮我就回来。']],
    choices:[{text:'「拉钩。」',to:'hook'},{text:'「我跟你去！」',to:'stay'}]},
  hook:{air:'snow+bell',site:'dock',title:'那天夜里',mood:'storm',ship:true,music:'farewell',dress:boy,lines:[['','他弯下腰，跟你拉了钩。他的手很暖。'],['爹','……发带别弄丢了。']],to:'leave'},
  stay:{air:'snow+bell',site:'dock',title:'那天夜里',mood:'storm',ship:true,music:'farewell',dress:boy,lines:[['爹','你走了，谁看船？'],['爹','你在家等着。不然我回来上哪儿找你？']],to:'leave'},
  leave:{air:'snow+bell',site:'dock',title:'那天夜里',mood:'storm',ship:true,music:'farewell',sail:{who:'爹',at:0},dress:boy,acts:{1:[['我','run',440,166]]},lines:[
    ['','他跳上大船，撑开了第一篙。'],
    ['我','爹——！三短一长！你别忘了！'],
    ['','船头那盏灯晃了晃。不知道他听见没有。'],
    ['','灯越走越远。后来，就只剩下雪了。']],to:'alone'},
  alone:{air:'snow+bell',card:true,black:true,music:'night',lines:['你裹着爹的被子，坐在船头等。','你数雪花。数到三百多，忘了，又从头数。','数到第四遍的时候，岸上有了动静。'],to:'watch'},
  watch:{air:'snow+bell',site:'dock',title:'那天夜里',mood:'storm',music:'night',dress:boy,cut:true,cast:{丁潮生:[176,160,2]},off:{丁潮生:4},lines:[
    ['','栈桥那头有个人影，正蹲着解你家的船绳。'],
    ['我','丁伯！有人偷船！'],
    ['丁潮生','哎哟，坏了坏了！横江帮十三条船都上北边村子接人去了，这会儿上哪儿找人啊！'],
    ['丁潮生','我、我去镇上喊人！你别上去啊，听见没有？别上去！'],
    ['我','那个结，是爹今天刚打的……']],
    walk:{me:[90,180],goal:'去桥头，守住自家的船',spots:[
      {id:'thief',who:'水匪头子',name:'解船绳的人',life:'untie',sly:true,x:328,y:153,end:true,lines:[['我','住手！那是我家的船！'],['我','……是你！白天要买船的那个！'],['水匪头子','哟，还认得我？嘿嘿。你爹不卖，那我就不买了。']]}]},to:'raid'},
  raid:{air:'snow+bell',site:'dock',title:'那天夜里',mood:'storm',music:'night',dress:boy,lines:[
    ['水匪头子','小崽子，滚开。'],
    ['我','不行！我爹叫我看着的！'],
    ['水匪头子','你爹也上山了？那你别等了。今晚上去的，一个都回不来！']],
    choices:[{text:'「你胡说！」扑上去打他',to:'raidHit'},{text:'抱住船绳，不撒手',to:'raidHold'}]},
  raidHit:{air:'snow+bell',site:'dock',title:'那天夜里',mood:'storm',music:'night',dress:boy,acts:{0:[['我','punch','水匪头子',{far:4}],['水匪头子','reach','我']],2:[['水匪头子','up'],['水匪头子','back','我']],3:[[['水匪甲','go',268,178],['水匪乙','go',284,158],['水匪丙','go',246,166]]]},hand:{0:['slip','水匪头子']},lines:[
    ['','你打了他一拳。他伸手就推。爹是怎么教的？'],
    ['','他一头栽在冰上。岸上有人哈哈大笑。'],
    ['水匪头子','笑什么笑！都给我上，按住他！'],
    ['','五六个人围上来。这回，你没地方让了。']],to:'rescue'},
  raidHold:{air:'snow+bell',site:'dock',title:'那天夜里',mood:'storm',music:'night',dress:boy,acts:{0:[['我','curl'],['水匪头子','kick','我',{far:3,reach:24}],200,['水匪头子','kick','我',{far:3,reach:24,big:true}]],1:[['我','up'],['水匪头子','reach','我']],2:[['水匪头子','up'],['水匪头子','back','我'],[['水匪甲','go',268,178],['水匪乙','go',284,158],['水匪丙','go',246,166]]]},hand:{1:['slip','水匪头子']},lines:[
    ['','他踢了你两脚。你没撒手。'],
    ['','他弯腰来拽你。你攥着绳头爬起来，想起了爹那句话。'],
    ['水匪头子','他娘的！来几个人，把他扔河里去！']],to:'rescue'},
  rescue:{air:'snow+bell',site:'dock',title:'那天夜里',mood:'storm',music:'fight',dress:boy,acts:{0:[['水匪甲','push','我',{far:10,down:true}],['关大川','run','水匪甲'],['关大川','sweep','水匪甲','水匪乙','水匪丙']],4:[['我','up'],['关大川','go',330,170]]},lines:[
    ['','岸上有人踩着雪跑过来，越跑越快。一根竹篙横扫过来。'],
    ['关大川','六七个大老爷们，打一个孩子？！要不要脸！'],
    ['水匪头子','关、关帮主？你不是跟着上山了吗？'],
    ['关大川','走到半路，沈长舟非撵我回来！说他儿子一个人在家！'],
    ['关大川','小子，站我后头！']],
    choices:[{text:'关大川出手！',hint:'这一场，你来当大侠',fight:{foe:{...raider(6,0),might:.4},title:'一根竹篙',site:'dock',arm:'棍',rack:false,meet:false,after:false,won:'一根竹篙，扫下去六七个。',lost:'老帮主喘了口气，水匪也不敢再上前。',doom:true,
      tutor:[
        {say:'点亮着的格子，迎上去。地上发红的格子，别站！',until:'move'},
        {say:'点人就打！',until:'hit'},
        {say:'水匪头子举刀，要直着砍下来。别跑，按空格，当场还他一下！',until:'guard'},
        {say:'他们围上来了。按两下 F，一篙扫一片！',until:'burst'}],
      as:{name:'关大川',look:'chuan',arm:'棍',level:7}},win:'saved',lose:'saved'}]},
  saved:{air:'snow+bell',site:'dock',title:'那天夜里',mood:'storm',music:'night',dress:boy,acts:{0:[[['水匪头子','off'],['水匪甲','off'],['水匪乙','off'],['水匪丙','off']]],1:[['关大川','go','我']]},lines:[
    ['水匪头子','走！快走！'],
    ['关大川','手给我看看。……冻成这样，怎么不进舱里去？'],
    ['我','爹回来的时候，得有人给他拉绳子。'],
    ['我','他说天亮就回来。'],
    ['关大川','……行。我陪你等。']],to:'vigil'},
  vigil:{air:'snow',card:true,black:true,music:'dawn',lines:['两个人坐在船头，谁也没说话。','雪下到快天亮，慢慢小了。','钟也不响了。你想，那就是堵上了吧。','那爹该回来了。'],to:'dawn'},
  dawn:{site:'dock',with:['关大川'],acts:{2:[['我','run',440,166]]},title:'天亮了',mood:'thaw',moods:{1:'dawn'},music:'dawn',dress:boy,cut:true,lines:[
    ['','天边先是灰的。雪还有一点，落到水里就化了。'],
    ['','冰裂开一道缝，河水又响了起来。太阳出来了。'],
    ['我','船！关伯伯，有船回来了！']],to:'boats'},
  boats:{card:true,black:true,music:'dawn',lines:['一条，两条，三条。','去北边接人的十三条船，都漂回来了。','船上一个人也没有。','爹撑走的那条大船，不在里头。'],to:'claim'},
  claim:{site:'dock',title:'天亮了',mood:'dawn',music:'dawn',dress:boy,cut:true,fleet:true,
    cast:{我:[452,162,7],丁潮生:[238,196,2,2],老婆婆:[300,172,1,1],农人:[206,170,2],韩婶:[120,186,2],大宝:[60,196,2],关大川:[20,176,2]},
    acts:{0:[[['韩婶','go',356,174,.7],['农人','go',262,184,.7]],['韩婶','look',0]],1:[['大宝','go',328,172,.8],['大宝','look',1]],2:[['关大川','go',300,162,.6],500,['关大川','go',362,162,.6],500,['关大川','go',410,162,.6]]},lines:[
    ['','镇上的人都来了，一条一条地认船。谁也不说话。'],
    ['','大宝也来了。他爹的船，是空的。'],
    ['','关大川数了一遍，又数了一遍。船是他派出去的。']],to:'knock'},
  knock:{site:'dock',with:['关大川'],acts:{0:[['我','kneel']],2:[['我','knock'],700],3:[['关大川','go','我',null,.7]]},hand:{0:['tap','我']},hush:2000,title:'天亮了',mood:'dawn',music:'none',dress:boy,cut:'人都散了',fleet:true,cast:{我:[440,166,0]},lines:[
    ['','你跪在栈桥边上，用手敲船板。三短，一长。'],
    ['','没有人答应。'],
    ['',''],
    ['关大川','……别敲了，手都破了。'],
    ['我','他说我敲，他就回来的。多远都回来。']],to:'vow'},
  vow:{site:'dock',title:'三天后',mood:'dusk',music:'lone',dress:boy,cut:'三天后',cast:{我:[404,166,7],丁潮生:[366,168,1]},with:[],acts:{0:[['关大川','go',330,166]]},lines:[
    ['关大川','我上山找了三天。寒眼是堵上了。……人没找着。'],
    ['关大川','衙门说是船沉了。放屁！可山上那帮人，问什么都不说。'],
    ['我','那我自己去问！'],
    ['关大川','你？你连山门都进不去。'],
    ['我','那要多厉害，才进得去？']],
    choices:[{text:'「你教我。」',to:'proud'},{text:'「比你还厉害，行不行？」',to:'proud'}]},
  proud:{site:'dock',title:'三天后',mood:'dusk',music:'lone',dress:boy,lines:[['关大川','你爹半路上托过我。他说要是回不来，叫我看着你。'],['关大川','……教你功夫，他没说行。可他也没说不行。']],to:'end1'},
  end1:{card:true,black:true,music:'lone',lines:['那天以后，你每天傍晚都敲一遍船板。','三短，一长。','万一他听见了呢。'],to:'master'},

  // —— 拜师 ——
  master:{lines:[]},night:{lines:[]},talent:{lines:[]},years:{lines:[]},teen:{lines:[]},teenWin:{lines:[]},teenLose:{lines:[]},grown:{lines:[]},again:{lines:[]},againWin:{lines:[]},againLose:{lines:[]},winter:{lines:[]},now:{lines:[]},boat:{lines:[]},deck:{lines:[]}
}});

// —— 神情 —— cross 赌气，sad 难过，不写就是平常带笑。{5:'cross'} 是从第 5 句起。立绘是 figures/boy-cross-bust.webp 这样的名字。
const feel={block:{5:'cross'},pass:'cross',clash:'cross',beaten:'cross',beat:'cross',after:'cross',home:'cross',why:'cross',fool:{0:'cross',4:''},cold:'sad',part:'sad',hook:'sad',stay:'sad',leave:'sad',
  watch:'cross',raid:'cross',raidHit:'cross',raidHold:'cross',saved:'sad',knock:'sad',vow:'cross'};
for(const [id,f] of Object.entries(feel))Saga.scripts.get('opening').nodes[id].feel={我:f};
// 别人的神情：grave 不笑，hard 翻脸。重的几幕里谁也不能还在笑。
const others={part:{爹:'grave'},stay:{爹:'grave'},watch:{丁潮生:'grave'},raid:{水匪头子:'hard'},raidHit:{水匪头子:'hard'},raidHold:{水匪头子:'hard'},
  rescue:{关大川:'grave',水匪头子:'hard'},saved:{关大川:'grave',水匪头子:'hard'},knock:{关大川:'grave'},vow:{关大川:'grave'},proud:{关大川:'grave'},winter:{关大川:'grave'},again:{水匪头子:'hard'},againWin:{水匪头子:'hard'}};
for(const [id,f] of Object.entries(others)){const n=Saga.scripts.get('opening').nodes[id];n.feel={...n.feel,...f}}
})(globalThis);
