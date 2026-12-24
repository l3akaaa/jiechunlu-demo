//…
(function(root){
'use strict';
const Saga=typeof module==='object'?require('./core.js'):root.Saga;
const T=Saga.T;
const HP=60,QI=5,GAP=7;
//…win/lose 是得势、失势，deal 是我打他，take 是他打我。
const K={dealWin:1.18,dealLose:.88,takeWin:.88,takeLose:1.1,guard:.7,guardLose:.8,idle:1,open:1.35,foe:1.3,foeHp:.74,gap:1,feint:14,vary:.4,edge:.3,stray:4,qi:2};
const places=['贴身','中距','远'];
const stances={攻:'攻胜游',守:'守胜攻',游:'游胜守',息:'无架势'};
const beats={守:'攻',攻:'游',游:'守'};
const effects={
  寒滞:'…',流血:'…',借势:'…',
  破绽:'多添三分破绽',破守:'不怕对方架住',推开:'…',抢近:'…',抽身:'打完退一步',
  得气:'多收一口真气',回敬:'…',卸力:'来势再减一半',疗伤:'缓回一截气势',夺气:'…'
};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));

// —— 招式。[架势, 力道, 耗气, 近, 远, 效果] ——
const known={
  过船步:['游',6,1,0,1,'得气'],回澜劲:['守',5,1,0,1,'回敬'],分流式:['守',5,1,0,2,'卸力'],同舟引:['守',7,2,0,2,'疗伤'],
  续势拳:['守',7,1,0,0,'借势'],百衲游身掌:['游',8,1,0,1,'破绽'],听松拳:['攻',12,2,0,1,'推开'],流云十三势:['守',6,1,0,1,'借势'],
  照影剑意:['攻',9,1,1,2,'破绽'],返潮步:['游',7,1,0,1,'抽身'],百声引:['游',6,1,1,2,'破绽'],夜渡引魂曲:['游',7,2,1,2,'寒滞'],
  量春术:['守',5,1,0,2,'破绽'],逆水行舟:['攻',9,1,0,2,'抢近'],推磨手:['守',6,1,0,0,'破绽'],败中求胜:['攻',10,1,0,1,'借势'],
  请上来:['守',7,2,0,1,'回敬'],百家托钵:['守',6,1,0,1,'得气'],分粥掌:['攻',10,2,0,1,'破绽'],掌中火候:['攻',9,1,0,0,'破守'],
  穿芦步:['游',7,1,0,1,'抢近'],负山行:['守',6,1,0,0,'卸力'],涉水功:['游',6,1,0,1,'得气'],孤鹤归云:['游',8,2,1,2,'破绽'],
  云过石磨:['守',7,1,0,1,'借势'],归乡剑意:['攻',12,2,1,2,'流血'],踏雪寻梅:['游',7,1,0,1,'寒滞'],飞叶诀:['攻',8,1,1,2,'流血'],
  拨浪式:['攻',8,1,0,1,'推开'],桃花引:['游',6,1,0,1,'疗伤'],回阳手:['守',4,2,0,2,'疗伤'],孤舟行:['攻',11,2,0,1,'抢近'],
  逐星步:['游',8,1,0,2,'抢近'],留声引:['守',6,1,0,2,'回敬'],千面步:['游',8,1,0,1,'借势'],灯影步:['游',7,1,0,1,'寒滞'],
  九宫推演:['守',6,1,0,2,'破绽'],寻脉步:['游',7,1,0,2,'破绽'],归雁行:['游',6,1,0,2,'抽身'],借势手:['守',6,1,0,1,'借势'],
  踏浪诀:['攻',9,1,0,1,'推开'],青芽引:['守',4,1,0,2,'疗伤']
};
const basics=[
  {name:'涌',stance:'攻',pow:12,cost:2,reach:[0,1],eff:'推开'},
  {name:'绕步',stance:'游',pow:6,cost:1,reach:[0,1],eff:'破绽'},
  {name:'回手',stance:'守',pow:4,cost:1,reach:[0,1],eff:'回敬'},
  {name:'掷篙',stance:'攻',pow:8,cost:1,reach:[1,2],eff:'破绽'}
];
const isHeart=(name,info)=>info?.heart??(!known[name]&&/诀|吐纳|定息|归元|禅|坐忘|心法|经|引魂|内功|合息/.test(name));
function heartKind(name=''){
  return /合息|芽|春|药|草|回阳|龟|养/.test(name)?'养':/雪|禅|定|忘|守|松|钟|经/.test(name)?'定':name?'引':'';
}
const hearts={养:'…',定:'…',引:'…'};
//…
// 给了年表 w…
function art(name,mastery=0,w){
  let info=null;
  try{info=Saga.get('hero')?.artInfo?.(name,w)}catch{}
  let row=known[name];
  const words=name+' '+(typeof info?.effect==='string'?info.effect:'');
  if(!row){
    const stance=/步|行$|影|叶|身法|轻功|游/.test(name)?'游':/守|卸|托|山|盾|磨|挡|阵|化/.test(name)?'守':'攻';
    const eff=Object.keys(effects).find(k=>words.includes(k))||(/雪|霜|寒|冥|冰|魂/.test(name)?'寒滞':/剑|刀|刃|针|藤/.test(name)?'流血':/势|潮|澜|浪/.test(name)?'借势':/药|草|春|芽/.test(name)?'疗伤':'破绽');
    const far=/剑|音|曲|声|引|叶|针|弓/.test(name);
    row=[stance,stance==='攻'?9:7,1,far?1:0,far?2:1,eff];
  }
  const [stance,pow,cost,near,reach,eff]=row;
  if(w&&Number.isFinite(info?.power)){
    const lo=Number.isFinite(info.near)?info.near-1:near,hi=Number.isFinite(info.range)&&info.range>0?info.range-1:reach;
    return {name,stance,pow:info.power,cost:clamp(info.cost??cost,0,QI),reach:[Math.min(lo,hi),clamp(hi,0,2)],eff:effects[info.effect]?info.effect:eff,lv:info.effectLevel||1,refined:!!info.refined};
  }
  return {name,stance,pow:pow*(1+.06*mastery),cost,reach:[near,reach],eff};
}

// —— 对手的手法 ——
const A=(name,pow,near,far,tell,more)=>({name,stance:'攻',pow,reach:[near,far],tell,...more});
const G=(name,pow,tell,more)=>({name,stance:'守',pow,reach:[0,1],tell,...more});
const Y=(name,pow,near,far,tell,more)=>({name,stance:'游',pow,reach:[near,far],tell,...more});
const R=(name,kind,tell,more)=>({name,stance:'息',pow:0,reach:[0,2],kind,tell,...more});
// plan…moves。keep…trait 见 choose。
const foes={};
function addFoe(id,data={}){
  const base=foes[data.like]||{};
  const f={id,name:id,title:'江湖人',skin:'wrap',level:1,might:1.2,sect:null,plan:'0',keep:1,trait:'',temper:'',
    talk:'…',item:'一截断绳',...base,...data};
  f.id=id;
  //…
  if(data.like){for(const k of ['fall','leave'])if(!data[k])f[k]=''}
  if(!f.moves?.length){f.moves=stock();f.plan='01230'}
  f.plan=String(f.plan).split('').filter(n=>f.moves[+n]).join('')||'0';
  return foes[id]=f;
}
function stock(){
  return [
    A('直拳',10,0,1,'…'),
    G('抱臂',4,'…'),
    Y('斜步',7,0,1,'…'),
    A('劈挂',14,0,1,'…',{gap:2})
  ];
}
const roster=[
['dummy',{name:'木人桩',title:'…',skin:'wrap',level:0,hp:.8,fall:'…',plan:'0123',trait:'steady',temper:'…',
  moves:[A('横臂',7,0,1,'…'),G('木肘',3,'…'),Y('旋身',5,0,1,'…'),R('卡住','rest','榫头卡住了')]}],
['ruffian',{name:'渡口泼皮',title:'收过两天摊钱',skin:'straw',level:0,plan:'01023',temper:'…',item:'半包炒豆',
  talk:'…',
  moves:[A('王八拳',9,0,0,'…',{step:-1}),Y('扬沙',5,0,1,'…'),A('撞肩',12,0,1,'…',{gap:3}),R('叉腰喘气','rest','…')]}],
['canal-guard',{name:'漕丁头目',title:'临漕镇闸口',sect:'tai',skin:'guard',level:1,plan:'012031',temper:'…',item:'闸口铜牌',
  talk:'…',
  moves:[A('扫棍',9,0,1,'…'),G('横棍',4,'…'),A('砸棍',14,0,1,'…',{gap:3}),Y('拖棍',7,1,2,'…',{step:-1})]}],
['smuggler',{name:'私船把头',title:'…',sect:'lu',skin:'smuggler',level:1,plan:'0213',keep:0,temper:'…',item:'防水油布',
  talk:'…',
  moves:[A('撩刀',9,0,0,'…',{step:-1,eff:'流血'}),Y('船板步',6,0,1,'…',{or:0}),G('缠缆',4,'…'),A('跳帮',13,0,2,'…',{step:-1,gap:3})]}],
['gorge-captain',{name:'断雁峡守将',title:'守隘十一年',sect:'tai',skin:'soldier',level:2,plan:'01302',temper:'…',item:'缺角的过关符',
  talk:'…',
  moves:[A('中平枪',11,1,2,'…'),G('拦枪',5,'…'),A('崩枪',15,1,2,'…',{gap:2}),A('推杆',7,0,0,'…',{eff:'推开'})],
  phase2:{at:.45,text:'…',plan:'2013',keep:0,temper:'…',
   moves:[A('劈刀',11,0,1,'…',{step:-1}),G('掩刀',5,'刀背贴着小臂'),Y('错马',8,0,1,'…'),A('断雁',16,0,1,'…',{gap:3})]}}],
['clerk',{name:'司春台录事',title:'抄了九年回执',sect:'tai',skin:'clerk',level:2,plan:'0120',keep:2,temper:'…',item:'誊错的回执',
  talk:'…',
  moves:[Y('点朱',7,1,2,'…',{or:1}),A('铁尺',10,0,2,'…'),G('合簿',4,'…',{eff:'破绽'})]}],
['auditor',{name:'司春台掌印',title:'印在人在',sect:'tai',skin:'official',level:3,plan:'10203',temper:'…',item:'一角印泥',
  talk:'…',
  moves:[A('压印',12,0,1,'…',{eff:'寒滞'}),R('提印','charge','…'),A('落印',19,0,2,'…',{gap:3}),G('展卷',5,'…')],
  phase2:{at:.5,text:'…',plan:'0213',temper:'…',
   moves:[A('改字',10,0,2,'…'),Y('勾销',9,0,1,'…',{eff:'流血'}),G('镇纸',5,'…'),A('画押',15,0,1,'…',{gap:3})]}}],
['deserter',{name:'北岭逃卒',title:'鞋是两只左脚',skin:'soldier',level:2,plan:'0201',temper:'…',item:'两只左脚鞋',
  talk:'…',
  moves:[A('乱刀',10,0,1,'…',{gap:2}),Y('滚地',7,0,1,'…',{after:1}),A('拼命',14,0,1,'…',{step:-1,gap:4})]}],
['general',{name:'北岭守将',title:'…',skin:'general',level:4,plan:'02130',temper:'…',item:'冻裂的刀鞘',
  talk:'…',
  moves:[A('平野',12,0,1,'…'),G('立帐',6,'…'),Y('踏雪',9,0,2,'…',{step:-1}),A('斩旗',17,0,1,'…',{gap:3})],
  phase2:{at:.5,text:'…',plan:'01302',temper:'…',
   moves:[A('破甲',13,0,1,'…',{eff:'流血'}),R('呵手','charge','…'),A('夜渡关',18,0,2,'…',{step:-1,gap:3}),Y('绕马',9,0,1,'…',{eff:'寒滞'})]}}],
['echo',{name:'残息',title:'…',skin:'echo',level:4,fall:'…',leave:'…',plan:'012',trait:'echo',temper:'…',item:'…',
  talk:'…',
  moves:[A('旧拳',12,0,1,'…'),G('旧守',6,'…'),Y('旧步',9,0,2,'…'),R('散开','rest','…')],
  phase2:{at:.45,text:'…',plan:'0120',trait:'echo',temper:'…',
   moves:[A('叠浪',14,0,2,'…',{eff:'寒滞'}),G('围灯',7,'…'),Y('同舟',10,0,2,'…',{step:-1}),R('静水','charge','…')]}}],
['keeper',{name:'桃核洲守春人',title:'…',skin:'keeper',level:5,plan:'10203',temper:'…',item:'第一枚桃核',
  talk:'…',
  moves:[A('春生',12,0,2,'…'),G('夏长',6,'…',{eff:'破绽'}),Y('秋收',10,0,1,'…',{eff:'夺气'}),R('封藏','charge','…')],
  phase2:{at:.5,text:'…',plan:'03120',temper:'…',
   moves:[A('大寒',19,0,2,'…',{gap:3,eff:'寒滞'}),Y('惊蛰',11,0,2,'土里一声闷响',{step:-1}),G('谷雨',6,'…'),R('封藏','charge','…')]}}],
['qi',{name:'祁照',title:'栖霞观守阵人',sect:'snow',skin:'qi',level:3,plan:'01203',temper:'…',item:'一小截灯芯',
  talk:'…',
  moves:[A('照雪',11,0,2,'…',{eff:'寒滞'}),G('听雪',5,'…'),Y('踏桥',8,0,1,'…',{step:-1}),A('封寒',15,0,1,'…',{gap:2})],
  phase2:{at:.4,text:'…',plan:'2013',temper:'…',
   moves:[A('孤灯',12,0,2,'剑光收成一点',{eff:'破绽'}),G('掩灯',5,'…'),Y('归鹤',9,0,2,'…',{eff:'寒滞'}),A('一夜雪',17,0,2,'…',{gap:3})]}}],
['guan',{name:'关红绡',title:'横江帮帮主',sect:'river',skin:'guan',level:2,plan:'02013',keep:0,temper:'…',item:'…',
  talk:'…',
  moves:[A('拍舷',10,0,1,'…',{step:-1}),Y('数船',7,0,1,'…',{or:0}),G('回澜',7,'…',{eff:'回敬'}),A('三声到',16,0,1,'她喊了三',{gap:3})],
  phase2:{at:.4,text:'…',plan:'0312',keep:0,temper:'不数了。',
   moves:[A('叠浪掌',12,0,1,'…',{step:-1}),Y('翻船',9,0,1,'矮身抄你脚踝',{eff:'破绽'}),G('回澜',8,'…',{eff:'回敬'}),A('满江红',17,0,1,'…',{gap:3})]}}],
['wupo',{name:'武婆婆',title:'…',sect:'chi',skin:'granny',level:3,plan:'10213',keep:0,trait:'wait',temper:'…',item:'…',
  talk:'…',
  moves:[G('纳鞋底',6,'…',{eff:'回敬'}),A('顶针',12,0,1,'…'),A('让一尺',15,0,1,'…',{gap:2}),R('歇手','rest','捶了捶腰')]}],
['tao',{name:'陶九斤',title:'…',sect:'chi',skin:'girl',level:2,plan:'1020',keep:0,trait:'learn',temper:'…',item:'面摊的木牌',
  talk:'…',
  moves:[A('下半式',11,0,1,'…'),G('请上来',5,'…',{eff:'回敬'}),Y('错担子',8,0,1,'…')]}],
['qian',{name:'钱万贯',title:'丐帮南路帮主',sect:'gai',skin:'beggar',level:3,plan:'01203',keep:0,temper:'…',item:'豁口的祭碗',
  talk:'…',
  moves:[Y('讨饭步',7,0,1,'…',{step:-1}),G('捂碗',5,'…'),Y('百衲手',9,0,1,'…',{or:1}),A('掀锅',16,0,1,'…',{gap:3})]}],
['huian',{name:'慧岸',title:'…',sect:'shao',skin:'monk',level:3,plan:'1020',keep:0,trait:'steady',temper:'…',item:'一双草鞋',
  talk:'…',
  moves:[A('负山',14,0,1,'…',{gap:2}),G('合十',6,'…'),A('推门',16,0,1,'…',{eff:'推开',gap:3})]}],
['song',{name:'宋见微',title:'武当三房首徒',sect:'wu',skin:'taoist',level:2,plan:'1203',temper:'…',item:'残缺的拳谱页',
  talk:'…',
  moves:[A('斜飞',10,0,1,'…'),G('抱月',6,'…',{eff:'借势'}),Y('云行',8,0,1,'…'),R('走岔','rest','…')]}],
['liu',{name:'柳折雪',title:'峨眉授艺长老',sect:'emei',skin:'lady',level:3,plan:'01203',keep:2,temper:'…',item:'…',
  talk:'…',
  moves:[A('折柳',11,1,2,'…',{eff:'流血'}),Y('照影',8,1,2,'…',{after:1}),G('垂帘',5,'…'),A('归乡',16,1,2,'…',{gap:3})]}],
['ye',{name:'叶小蝉',title:'峨眉首徒',sect:'emei',skin:'girl',level:1,plan:'0120',keep:2,temper:'…',item:'一页东游记',
  talk:'…',
  moves:[A('飞叶',8,1,2,'…',{eff:'流血'}),Y('蹬墙',6,0,2,'…'),R('捡叶子','rest','…')]}],
['luo',{name:'骆停云',title:'…',sect:'river',skin:'elder',level:2,plan:'10203',temper:'…',item:'一截探水绳',
  talk:'…',
  moves:[A('点篙',11,1,2,'…'),G('听滩',5,'…',{eff:'破绽'}),Y('撑岸',8,0,1,'…',{after:1}),A('压浪',15,0,2,'…',{gap:3})]}],
['fan',{name:'范采莲',title:'…',sect:'lu',skin:'lady',level:2,plan:'01230',keep:0,temper:'…',item:'一把船钉',
  talk:'…',
  moves:[A('涨潮',11,0,1,'…',{step:-1}),Y('落潮',7,0,1,'重心往后一坐',{after:1}),R('平潮','rest','…'),A('敲钉',14,0,0,'…',{step:-1,gap:2})]}],
['wen',{name:'闻人笑',title:'听雨楼楼主',sect:'ting',skin:'scholar',level:3,plan:'01020',keep:2,temper:'…',item:'磨亮的醒木',
  talk:'…',
  moves:[Y('且听',8,1,2,'…',{or:1}),A('醒木',13,0,2,'…',{or:2,gap:2}),G('留扣子',5,'…',{eff:'破绽'})]}],
['fang',{name:'方百变',title:'…',sect:'ting',skin:'wrap',level:2,plan:'0213',keep:0,temper:'…',item:'…',
  talk:'…',
  moves:[Y('换脸',8,0,1,'…',{or:1,step:-1}),A('老拳',12,0,1,'…',{or:0}),G('哭相',5,'…'),A('本相',14,0,1,'这回没有转身',{gap:3})]}],
['yin',{name:'殷婆',title:'…',sect:'ye',skin:'granny',level:3,plan:'02013',keep:2,temper:'…',item:'半盏灯油',
  talk:'…',
  moves:[Y('灯影',8,0,2,'…',{eff:'夺气'}),A('掐灯',12,0,1,'…',{eff:'寒滞',step:-1}),R('添油','heal','…'),A('七灯齐灭',16,0,2,'…',{gap:3,eff:'夺气'})]}],
['yan',{name:'晏无明',title:'沉灯教教主',sect:'ye',skin:'demon',level:4,plan:'01320',temper:'…',item:'…',
  talk:'…',
  moves:[Y('渡夜',9,0,2,'…',{eff:'寒滞'}),A('引魂',13,0,2,'…'),G('敛灯',6,'…'),R('换气','charge','…')],
  phase2:{at:.45,text:'…',plan:'0210',keep:0,temper:'…',
   moves:[A('沉渊',14,0,1,'…',{step:-1}),G('抱膝',5,'…'),A('推龛',18,0,1,'…',{gap:4})]}}],
['yinl',{name:'尹长缨',title:'…',sect:'tai',skin:'soldier',level:3,plan:'0120',keep:2,temper:'…',item:'磨穿的鞋底',
  talk:'…',
  moves:[A('量地',12,2,2,'…',{eff:'破绽'}),Y('改图',7,1,2,'…',{after:1}),A('收绳',13,1,2,'绳子绷直了',{gap:2,eff:'抢近'})]}],
['jiheng',{name:'季衡',title:'司春台掌印使',sect:'tai',skin:'official',level:4,plan:'10203',temper:'…',item:'…',
  talk:'…',
  moves:[A('平衡',13,0,1,'…'),G('过秤',7,'…',{eff:'回敬'}),A('加码',17,0,2,'…',{gap:3}),Y('挪星',9,0,1,'…')]}],
['du',{name:'杜青禾',title:'百草庐庐主',sect:'grass',skin:'du',level:2,plan:'01203',temper:'…',item:'一小包稻种',
  talk:'…',
  moves:[A('药锄',10,0,1,'锄柄转了半圈'),Y('撒种',7,0,2,'…',{eff:'寒滞'}),R('敷药','heal','…'),A('刨根',14,0,1,'…',{gap:3})]}],
['scout',{name:'北岭斥候',title:'…',skin:'archer',level:2,plan:'0012',keep:2,temper:'…',item:'一支没羽的箭',
  talk:'…',
  moves:[A('平射',11,1,2,'弓拉到耳后'),Y('抽身',6,0,1,'…',{after:1}),R('搭箭','charge','…')]}],
['escort',{name:'丹船护运',title:'吃的是官饭',sect:'tai',skin:'guard',level:1,plan:'01020',temper:'…',item:'空丹匣',
  talk:'…',
  moves:[A('腰刀',10,0,1,'…'),G('举盾',6,'…',{eff:'推开'}),A('盾撞',12,0,1,'盾往前倾',{step:-1,gap:3})]}],
['wenxz',{name:'温行舟',title:'游侠',level:1,plan:'0213',skin:'straw',temper:'…',item:'一张旧船票',
  talk:'…',
  moves:[A('张家拳',10,0,1,'…'),G('李家桥',4,'…'),Y('王家腿',8,0,1,'踮着脚转圈'),A('自创一式',14,0,1,'…',{gap:4})]}],
['lusan',{name:'陆三省',title:'白芦帮少帮主',sect:'lu',skin:'smuggler',level:1,plan:'0102',keep:0,temper:'…',item:'一把长柄勺',
  talk:'…',
  moves:[G('端锅',5,'…'),Y('让座',6,0,1,'往旁边一让'),A('泼灶',15,0,1,'…',{gap:3})]}]
];
//…
const might={"ruffian":1.35,"canal-guard":1.57,"smuggler":1.32,"gorge-captain":1.09,"clerk":1.07,"auditor":0.62,"deserter":1.19,"general":1.04,"echo":1.06,"keeper":0.92,"qi":0.89,"guan":1.0,"wupo":1.57,"tao":1.47,"qian":1.38,"huian":1.07,"song":2.02,"liu":0.88,"ye":1.29,"luo":1.07,"fan":1.29,"wen":0.92,"fang":1.18,"yin":0.95,"yan":0.88,"yinl":0.85,"jiheng":1.12,"du":1.22,"scout":1.26,"escort":1.27,"wenxz":1.44,"lusan":1.77};
for(const [id,data] of roster)addFoe(id,{...data,might:might[id]||1});
//…
const houses={chi:'tao',gai:'qian',shao:'huian',wu:'song',emei:'ye',river:'luo',grass:'du',snow:'qi',lu:'fan',ting:'fang',ye:'yin',tai:'escort'};
const styles=[[/守|稳|盾|沉/,'huian'],[/快|轻|游|灵|贼/,'smuggler'],[/弓|远|射|暗器/,'scout'],[/剑/,'liu'],[/寒|阴|灯|诡/,'yin'],[/虚|诈|变/,'fang'],[/枪|刀|军/,'gorge-captain'],[/医|药/,'du']];

//…
for(const [id,n] of Object.entries({ruffian:2,'canal-guard':3,smuggler:3,deserter:2,escort:3}))foes[id].mob=n;
//…
const elements=[['雪',/雪|霜|寒|冥|冰/,'千山雪尽'],['花',/花|梅|桃|芽|春|叶|药|草/,'满城花落'],['灯',/灯|魂|夜|影|曲|声|音/,'万灯齐明'],['剑',/剑|刀|针|鹤|星/,'一剑光寒'],['山',/松|山|磨|钟|云|禅|经/,'负山断岳'],['水',/./,'大江东去']];
const element=name=>(elements.find(([,re])=>re.test(name||''))||elements[5])[0];
const burstOf=name=>(elements.find(([,re])=>re.test(name||''))||elements[5])[2];
const FULL=100,rage=(b,n)=>{b.me.rage=clamp((b.me.rage||0)+n,0,FULL)};

function heroStats(w){try{return Saga.get('hero')?.stats?.(w)||null}catch{return null}}
//…
function edgeOf(w){
  let e=null;
  try{e=Saga.get('hero')?.edge?.(w)}catch{}
  const f=x=>Number.isFinite(x)&&x>0?Math.pow(clamp(x,.7,1.43),K.edge):1;
  return {hp:f(e?.hp),deal:f(e?.deal),take:f(e?.take),speed:e?.speed||0,own:!!e};
}
function levelOf(w,p){
  if(!p){
    const s=heroStats(w);
    if(Number.isFinite(s?.realm))return s.realm+((s.layer||1)-1)/3;
    return Math.min(5,Math.floor((w.lessons?.level||0)/40));
  }
  try{const s=Saga.get('hero')?.statsOf?.(w,p);if(Number.isFinite(s?.realm))return s.realm+((s.layer||1)-1)/3}catch{}
  return clamp(Math.floor(((p.lessons?.level||0)/40)+(p.merit||0)/25),0,5);
}
// 名册 id…
function resolve(w,ask){
  if(ask==null)ask='ruffian';
  if(typeof ask==='number'||typeof ask==='string'&&!foes[ask]){
    const p=Saga.person(w,ask)||(typeof ask==='string'&&/^\d+$/.test(ask)?w.people[+ask]:null);
    if(p)return ofPerson(w,p);
    const name=String(ask);
    return {...foes[Object.keys(foes)[5+hash(name)%4]],id:name,name:/[\u4e00-\u9fa5]/.test(name)?name:'江湖客',title:'来路不明',phase2:null,sect:null,talk:'…',item:'一小串铜钱'};
  }
  if(typeof ask==='string')return {...foes[ask]};
  if(ask.person!=null){const p=Saga.person(w,ask.person);if(p)return {...ofPerson(w,p),...ask,id:ask.id||'p'+p.id}}
  const base=foes[ask.id]||foes[ask.like]||foes[ask.style]||foes[(styles.find(([re])=>re.test(ask.style||''))||[])[1]]||foes[houses[ask.sect]]||{...foes.wenxz};
  const f={...base,phase2:foes[ask.id]||foes[ask.like]?base.phase2:null,...ask,id:ask.id||ask.name||'custom',name:ask.name||base.name};
  if(!ask.title&&!foes[ask.id])f.title=ask.style&&!foes[ask.style]?String(ask.style):'江湖人';
  //…
  if(!ask.moves&&Array.isArray(ask.arts)&&ask.arts.length){
    const own=ask.arts.filter(n=>typeof n==='string'&&!isHeart(n)).slice(0,3).map(n=>{const a=art(n);return {...a,pow:a.pow+3,eff:a.eff,tell:'起手是《'+n+'》的架子'}});
    if(own.length){f.moves=[...own,...stock().slice(0,3)];f.plan=own.map((_,i)=>i).join('')+[0,1,2].map(i=>i+own.length).join('')}
  }
  if(!Array.isArray(f.moves)||!f.moves.length){f.moves=stock();f.plan='01230'}
  f.moves=f.moves.map(m=>({name:'出手',stance:'攻',pow:9,reach:[0,1],tell:'起手很稳',...m}));
  f.plan=String(f.plan??'').split('').filter(n=>f.moves[+n]).join('')||'0';
  return f;
}
function hash(s){let n=7;for(const c of s)n=(n*31+c.charCodeAt(0))>>>0;return n}
function ofPerson(w,p){
  const mine=Object.values(foes).find(f=>f.name===p.name);
  const base=mine||foes[houses[p.sect]]||foes.wenxz;
  const art0=p.arts?.find(a=>!isHeart(a));
  const moves=mine||!art0?base.moves:[{...art(art0),pow:art(art0).pow+3,tell:'起手是《'+art0+'》的架子'},...base.moves.slice(1)];
  return {...base,moves,phase2:mine?base.phase2:null,id:mine?mine.id:'p'+p.id,person:p.id,name:p.name,title:mine?mine.title:(w.groups?.[p.sect]?.name||'')+(p.role||''),
    sect:p.sect,skin:mine?base.skin:skinOf(p),level:levelOf(w,p),talk:mine?base.talk:'…',item:mine?base.item:null};
}
const skins=['wrap','jade','straw','tea','old','monk'];
const skinOf=p=>p.sect==='shao'?'monk':skins[(p.id||0)%4];

// —— 助阵 ——
const aids={
  chi:['接下半招','…',b=>{b.shield=1;give(b.me,'借势',2)}],
  gai:['掀摊子','…',b=>open(b,'foe',4)],
  shao:['挡在前头','…',b=>{b.cover=0}],
  wu:['带偏一寸','…',b=>{b.cover=Math.min(b.cover,.5);open(b,'foe',2)}],
  emei:['飞剑掠过','对方流血',b=>{give(b.foe,'流血',3);hurt(b,'foe',4)}],
  river:['一篙推开','…',b=>{b.dist=2;hurt(b,'foe',4)}],
  grass:['敷药','…',b=>{heal(b.me,.2);b.me.st={}}],
  snow:['呵霜','…',b=>give(b.foe,'寒滞',2)],
  lu:['割缆','…',b=>{give(b.foe,'流血',3);open(b,'foe',2)}],
  ting:['说破','…',b=>{b.see=3;b.intent.or=null;open(b,'foe',2)}],
  ye:['借你一盏灯','你添两口真气',b=>{b.me.qi=Math.min(b.me.qiMax,b.me.qi+2)}],
  tai:['报出方位','…',b=>{open(b,'foe',3);b.me.gap=Math.max(0,b.me.gap-2)}]
};
const plainAid=['从旁一击','…',b=>{hurt(b,'foe',7);open(b,'foe',1)}];
const affinity=(w,id)=>{try{const n=Saga.get('heart')?.affinity?.(w,id);if(Number.isFinite(n))return n}catch{}return Math.min(100,(w.people[id]?.favor||0)*8)};

// —— 开局 ——
function rnd(b,n){b.seed=(Math.imul(1664525,b.seed)+1013904223)>>>0;return Math.floor(b.seed/4294967296*n)}
function state(w){
  const st=Saga.of(w,'combat');
  st.met??={};st.items??=[];st.salve??=1;st.hurt??={n:0,until:0};st.spar??={};
  return st;
}
const injury=w=>{const v=Saga.get('hero')?.injury;if(v)try{return v(w)||0}catch{}const h=state(w).hurt;return T.day(w)>=h.until?0:h.n};
function loadout(w){
  let names;
  try{names=Saga.get('hero')?.loadout?.(w)}catch{}
  if(!Array.isArray(names))names=w.arts||[];
  names=names.filter(n=>typeof n==='string');
  const info=n=>{try{return Saga.get('hero')?.artInfo?.(n,w)}catch{}};
  const tier=n=>{const x=w.lessons?.xp?.[n]||0;return x>=100?3:x>=60?2:x>=24?1:0};
  const heart=names.find(n=>isHeart(n,info(n)));
  const list=names.filter(n=>!isHeart(n,info(n))).slice(0,4).map(n=>art(n,tier(n),w));
  //…
  for(const s of ['攻','游','守'])if(list.length<4&&!list.some(a=>a.stance===s))list.push({...basics.find(x=>x.stance===s)});
  for(const x of [basics[3],basics[0]])if(list.length<4&&!list.some(a=>a.name===x.name))list.push({...x});
  const h=heart?info(heart):null;
  return {heart:heart||'',kind:hearts[h?.effect]?h.effect:heartKind(heart),lv:h?.effectLevel||1,list};
}
function create(w,spec={}){
  spec=typeof spec==='string'?{foe:spec}:spec||{};
  const st=state(w),f=resolve(w,spec.foe);
  const s=heroStats(w),mine=levelOf(w);
  let level=Number.isFinite(spec.level)?spec.level:Number.isFinite(f.level)?f.level:mine;
  //…
  const lead=clamp((mine-level)*.6,-1.8,2.2);
  const gear=loadout(w),kind=gear.kind,e=edgeOf(w);
  //…
  const wound=e.own||spec.spar?0:injury(w);
  const max=Math.round((HP+2*mine)*e.hp*(1-.07*wound)),fmax=Math.round((HP+2*level)*(f.hp||1)*K.foeHp*(f.phase2?1.1:1));
  const name=spec.name||w.hero?.name||'我';
  const pal=(spec.allies||[]).map(x=>Saga.person(w,x)).find(p=>p&&T.alive(p)&&p.id!==f.person&&p.name!==f.name);
  const love=pal?affinity(w,pal.id):0;
  const b={version:1,seed:Saga.roll(w,4294967295)>>>0,turn:1,dist:1,over:null,settled:false,spar:!!(spec.spar||spec.drill),trial:!!spec.trial,gain:spec.gain??1,sure:!!spec.sure,drill:!!spec.drill,title:spec.title||'',site:spec.site||w.place,
    after:spec.after??null,lead,see:0,insight:clamp(s?.insight||0,0,99),cover:1,shield:0,last:'',lastStance:'',
    me:{name,hp:max,max,deal:e.deal,take:e.take,qi:K.qi+(e.speed>=3?1:0),qiMax:QI,gap:e.speed<=-3?2:0,gapMax:GAP+(kind==='定'?4*gear.lv:0),st:{},open:false,heart:gear.heart,kind,klv:gear.lv,level:mine},
    foe:{id:f.id,name:f.name,title:f.title,skin:f.skin||'wrap',sect:f.sect||null,person:f.person??null,level,hp:fmax,max:fmax,gap:0,gapMax:f.trait==='steady'?GAP+4:GAP,st:{},open:false,
      might:f.might||1,moves:f.moves,plan:f.plan,keep:f.keep??1,trait:f.trait||'',temper:f.temper||'',phase2:f.phase2||null,phase:1,charged:false,talk:f.talk,item:f.item,fall:f.fall||'',leave:f.leave||''},
    arts:gear.list,salve:spec.spar?0:Math.min(1,st.salve||0),used:0,
    ally:pal?{id:pal.id,name:pal.name,sect:pal.sect,left:love>=40?3:2,ready:true,joint:love>=60}:null,
    known:!!st.met[f.id],log:[],events:[]};
  const soft=!b.spar&&f.person==null&&!f.phase2;
  //…
  b.rout=soft&&mine-level>=1;
  b.mob=b.spar||f.person!=null?0:clamp(Math.round(spec.mob??f.mob??0),0,6);b.mobs=b.mob;
  const main=gear.list.find(a=>!basics.some(x=>x.name===a.name))?.name||gear.heart||'';
  b.me.rage=b.rout?50:0;b.me.element=element(main);b.me.burst=burstOf(main);
  const m=Saga.get('legacy')?.rule?.(w),core=Saga.setup(w);
  if(m&&!b.drill){b.me.deal*=m.deal;b.me.take*=m.take;b.foe.hp=b.foe.max=Math.round(b.foe.max*m.hp)}
  b.born=core.hero||'';
  if(b.born==='demon')b.me.qi=Math.min(QI,b.me.qi+1);
  if(b.born==='paper')b.paper=true;
  b.beat=rnd(b,b.foe.plan.length);
  b.log.push(b.foe.name+'站定了。'+(b.known?'…':''));
  choose(b);
  return b;
}
//…plan…
function choose(b){
  const f=b.foe,mv=f.moves;
  if(f.open){b.intent={name:'空门',stance:'息',pow:0,reach:[0,2],kind:'open',tell:'…'};return}
  let i=+f.plan[b.beat%f.plan.length];b.beat++;
  if(f.trait==='echo'){const k=mv.findIndex(m=>m.stance===(b.lastStance||'攻'));if(k>=0)i=k}
  else if(f.trait==='wait'&&b.turn>1){if(!b.struck)i=mv.findIndex(m=>m.stance==='守')}
  else if(rnd(b,K.stray)===0)i=rnd(b,mv.length);
  //…
  if(f.charged)i=mv.reduce((best,m,k)=>m.pow>mv[best].pow?k:best,0);
  let m=mv[i]||mv[0];
  const at=clamp(b.dist+(f.st.寒滞?0:m.step||0),0,2);
  if(m.pow&&m.stance!=='守'&&(at<m.reach[0]||at>m.reach[1])&&!f.charged){
    m=b.dist<m.reach[0]?{name:'抢开一步',stance:'游',pow:6,reach:[0,1],after:1,tell:'…'}:
      {name:'逼近',stance:'游',pow:6,reach:[0,1],step:-1,tell:'…'};
  }else if(f.keep===2&&b.dist===0&&m.stance==='攻'&&rnd(b,2))m={name:'抢开一步',stance:'游',pow:6,reach:[0,1],after:1,tell:'…'};
  b.intent={...m,or:null};
  //…
  //…
  let or=m.or;
  if(or==null&&m.stance!=='息'&&!f.charged&&f.trait!=='echo'&&rnd(b,100)<K.feint+4*Math.min(3,f.level)){
    const pool=mv.map((x,k)=>k).filter(k=>mv[k].stance!==m.stance&&mv[k].stance!=='息');
    or=pool[rnd(b,pool.length||1)];
  }
  if(or!=null&&mv[or]&&mv[or].stance!==m.stance&&!b.see&&rnd(b,100)>=Math.min(80,b.insight*2)){
    const other=mv[or],real=rnd(b,2)?m:other;
    b.intent={...real,tell:m.tell,or:real===m?{...other}:{...m}};
  }
}
const strong=(b,mine)=>Math.pow(1.13,mine?b.lead:-b.lead)*(mine?b.me.deal:b.me.take);
const give=(x,k,n)=>{x.st[k]=Math.max(x.st[k]||0,n)};
const heal=(x,rate)=>{x.hp=Math.min(x.max,x.hp+Math.round(x.max*rate))};
function open(b,side,n){const x=b[side];if(!x.open)x.gap=Math.min(x.gapMax,x.gap+n)}
function hurt(b,side,n){
  const x=b[side];n=Math.max(1,Math.round(n));
  x.hp=Math.max(0,x.hp-n);
  return n;
}
const bases={
  ferry:{name:'渡',stance:'攻',pow:6,cost:0,reach:[0,1],gain:1,desc:'…'},
  guard:{name:'守',stance:'守',pow:0,cost:0,reach:[0,2],gain:1,desc:'…'},
  breathe:{name:'调息',stance:'息',pow:0,cost:0,reach:[0,2],gain:2,desc:'…'},
  in:{name:'进步',stance:'游',pow:0,cost:0,reach:[0,2],gain:1,step:-1,desc:'…'},
  out:{name:'退步',stance:'游',pow:0,cost:0,reach:[0,2],gain:1,step:1,desc:'…'}
};
function moveOf(b,id){
  if(bases[id])return {id,...bases[id],...(id==='guard'&&b.born==='boat'?{gain:2}:{})};
  const m=/^art(\d)$/.exec(id||'');
  if(m&&b.arts[+m[1]])return {id,...b.arts[+m[1]]};
  if(id==='joint'&&b.ally?.joint)return {id,name:'同舟',stance:'攻',pow:16,cost:2,reach:[0,2],eff:'破守'};
  if(id==='burst')return {id,name:b.me.burst||'大江东去',stance:'攻',pow:20,cost:0,reach:[0,2],eff:'破守',desc:'…'};
  if(id==='salve')return {id,name:'敷药',stance:'息',pow:0,cost:0,reach:[0,2]};
}
//…
function blocked(b,id){
  if(b.over)return '胜负已分';
  if(id==='yield')return '';
  if(id==='aid')return !b.ally?'无人助阵':!b.ally.left?'援手已尽':!b.ally.ready?'…':'';
  const m=moveOf(b,id);
  if(!m)return '不会这一手';
  if(id==='burst'&&(b.me.rage||0)<FULL)return '怒气未满';
  if(id==='salve')return b.salve>0?'':'没有药了';
  if(m.cost>b.me.qi)return '真气不足';
  if(b.me.open&&(m.id.startsWith('art')||id==='joint'))return '空门未收';
  if(m.pow){
    const at=clamp(b.dist+(m.eff==='抢近'?-(m.lv||1):0),0,2);
    if(at<m.reach[0])return '…';
    if(at>m.reach[1])return '够不着';
  }
  if(m.step){
    if(b.me.st.寒滞)return '寒滞，挪不动';
    if(m.step<0&&b.dist===0||m.step>0&&b.dist===2)return m.step<0?'已经贴身':'退无可退';
  }
  return '';
}
function relate(b,mine,foe){if(mine.id==='burst')return beats['攻']===foe.stance?1:0;
  if(b.foe.trait==='learn'&&b.last===mine.id&&mine.pow&&!b.shield)return -1;
  if(beats[mine.stance]===foe.stance)return 1;
  if(beats[foe.stance]===mine.stance)return b.shield?0:-1;
  return 0;
}
//…
const sweep=(b,m)=>!b.mob||!m.pow?0:b.rout||m.id==='burst'||m.id==='joint'||m.cost>=2?b.mob:Math.min(b.mob,m.cost?2:1);
//…
function reckon(b,mine,foe){
  let dist=clamp(b.dist+(mine.eff==='抢近'?-(mine.lv||1):0)+(mine.step||0),0,2);
  const rel=relate(b,mine,foe),out={rel,miss:false,deal:0,take:0,whiff:false};
  if(mine.pow){
    if(dist<mine.reach[0]||dist>mine.reach[1])out.miss=true;
    else{
      let k=rel>0?K.dealWin:rel<0&&mine.eff!=='破守'?K.dealLose:1;
      if(b.foe.open)k*=K.open;else if(foe.stance==='息')k*=1.2;
      if(b.me.st.借势)k*=b.me.big||1.4;
      let n=mine.pow*k*strong(b,true);
      if(mine.eff==='回敬'&&foe.stance==='攻')n+=foe.pow*(mine.lv>1?.85:.55);
      out.deal=Math.max(1,Math.round(n));out.mob=sweep(b,mine);
      if(out.mob&&mine.id!=='burst'&&!b.rout)out.deal=0;
      else if(b.rout)out.kill=true;
    }
  }
  const at=clamp(dist+(b.foe.st.寒滞?0:foe.step||0),0,2);
  out.mid=dist;out.dist=at;
  if(mine.id==='burst')return out;
  if(foe.pow&&(foe.stance!=='守'||mine.stance==='攻'&&mine.pow&&!out.miss)){
    if(at<foe.reach[0]||at>foe.reach[1])out.whiff=foe.stance!=='守';
    else{
      let k=K.foe*(b.foe.might||1)*(mine.stance==='守'?rel>0?K.guard:rel<0?K.guardLose:.75:mine.stance==='息'?K.idle:rel>0?K.takeWin:rel<0?K.takeLose:1);
      if(mine.step)k*=.8;
      if(mine.eff==='卸力')k*=mine.lv>1?.3:.5;
      if(mine.eff==='夺气'&&out.deal)k*=mine.lv>1?.65:.8;
      if(b.me.open)k*=1.4;
      if(b.foe.st.借势)k*=1.4;
      if(b.foe.charged)k*=1.15;
      out.take=Math.max(0,Math.round(foe.pow*k*b.cover*(b.mob?.6:1)*strong(b,false)));
    }
  }
  return out;
}
//…
const ends=n=>n?[Math.max(1,Math.round(n*(1-K.vary))),Math.max(1,Math.round(n*(1+K.vary)))]:[0,0];
function sway(b,n){const [lo,hi]=ends(n);return lo+rnd(b,hi-lo+1)}
function preview(b,id){
  const m=moveOf(b,id);
  if(!m)return null;
  const a=reckon(b,m,b.intent);
  const range=o=>({...o,deals:ends(o.deal),takes:ends(o.take)});
  if(!b.intent.or)return range(a);
  const c=reckon(b,m,b.intent.or);
  //…
  const x=range(a),y=range(c),both=k=>[Math.min(x[k][0],y[k][0]),Math.max(x[k][1],y[k][1])];
  return {...a,rel:a.rel===c.rel?a.rel:0,unsure:true,deals:both('deals'),takes:both('takes'),whiff:a.whiff&&c.whiff};
}
function ail(b,to,eff,lv=1){
  const x=b[to],me=to==='me',src=me?b.foe:b.me;
  if(eff==='寒滞')give(x,'寒滞',lv>1?5:3);
  if(eff==='流血')give(x,'流血',lv>1?6:3);
  if(eff==='借势'){give(src,'借势',2);src.big=lv>1?1.7:1.4}
  if(eff==='破绽')open(b,to,lv>1?5:3);
  if(eff==='夺气'){if(me)x.qi=Math.max(0,x.qi-1);else x.charged=false}
  if(eff==='推开')b.dist=clamp(b.dist+lv,0,2);
  if(eff==='破守'&&lv>1)open(b,to,2);
}
function step(b,action){
  const id=typeof action==='string'?action:action?.id;
  const why=blocked(b,id);
  b.events=[];
  if(why){b.note=why;return b}
  b.note='';
  if(id==='yield'){b.over='quit';b.log.push('…');return b}
  if(id==='aid')return aid(b);
  const m=moveOf(b,id),foe=b.intent,me=b.me,f=b.foe,wasOpen=me.open,foeOpen=f.open;
  const r=reckon(b,m,foe),words=[];
  r.deal=sway(b,r.deal);r.take=sway(b,r.take);
  if(r.kill)r.deal=Math.max(r.deal,f.hp);
  if(id==='burst')me.rage=0;
  if(b.paper&&r.take){b.paper=false;r.take=0;words.push('…')}
  me.qi=clamp(me.qi-(m.cost||0),0,me.qiMax);
  if(id==='joint'){b.ally.joint=false;words.push(b.ally.name+'与你同时出手')}
  if(id==='salve'){b.salve--;b.used++;heal(me,.35);me.st={};words.push('…')}
  const from=b.dist;b.dist=r.mid;
  b.events.push({who:'me',id,name:m.name,stance:m.stance,deal:r.deal,miss:r.miss,rel:r.rel,from,to:r.mid,eff:m.eff||'',guarded:foe.stance==='守'&&r.rel<0&&id!=='burst',mob:r.mob||0,burst:id==='burst',big:r.rel>0||foeOpen||m.cost>=2});
  if(r.mob){
    b.mob-=r.mob;rage(b,id==='burst'?0:r.mob*14);
    words.push(m.name+'扫过去，'+(r.mob>1?r.mob+'…':'…')+(b.mob?'，还剩 '+b.mob+' 个':''));
    if(!b.mob&&!r.deal)words.push('只剩'+f.name+'一个了');
  }
  if(r.deal){
    if(id!=='burst')rage(b,r.rel>0?18:12);
    hurt(b,'foe',r.deal);delete me.st.借势;
    open(b,'foe',1+(r.rel>0?K.gap:0));
    ail(b,'foe',m.eff,m.lv);
    words.push(m.name+(r.rel>0?'正中来路':r.rel<0?'被他接住大半':'打中了')+'，'+f.name+' −'+r.deal);
  }else if(r.mob)delete me.st.借势;
  else if(r.miss)words.push(m.name+'…');
  else if(r.rel>0&&foe.pow)open(b,'foe',K.gap+1);
  if(m.eff==='得气')me.qi+=m.lv||1;
  if(m.eff==='疗伤')heal(me,m.lv>1?.2:.12);
  b.struck=!!(m.pow&&!r.miss);
  const turned=phase(b,words);
  if(!f.hp){me.qi=clamp(me.qi+(m.gain||0),0,me.qiMax);return end(b,'win',words)}
  //…
  const upset=!foeOpen&&f.gap>=f.gapMax&&foe.stance==='息';
  if(!turned&&!upset&&id!=='burst')reply(b,m,foe,r,words);
  if(m.eff==='抽身'&&!r.miss)b.dist=clamp(b.dist+(m.lv||1),0,2);
  if(!me.hp)return end(b,'lose',words);
  // 收气
  let gain=m.gain||0;
  if(me.kind==='引'&&m.stance==='守'&&r.rel>0)gain+=me.klv;
  if(me.st.寒滞)gain=Math.max(0,gain-1);
  me.qi=clamp(me.qi+gain,0,me.qiMax);
  if(id==='breathe'){heal(me,me.kind==='养'?.12+.08*me.klv:.12);me.gap=Math.max(0,me.gap-3)}
  if(id==='guard')me.gap=Math.max(0,me.gap-1);
  // 流血
  for(const side of ['me','foe'])if(b[side].st.流血){
    const n=hurt(b,side,3);b.events.push({who:side,bleed:n});
  }
  if(!f.hp)return end(b,'win',words);
  if(!me.hp)return end(b,'lose',words);
  phase(b,words);
  for(const x of [me,f])for(const k of Object.keys(x.st))if(!--x.st[k])delete x.st[k];
  me.open=false;f.open=false;
  if(wasOpen)me.gap=0;
  if(foeOpen)f.gap=0;
  if(!wasOpen&&me.gap>=me.gapMax){me.open=true;words.push('…')}
  if(!foeOpen&&f.gap>=f.gapMax){f.open=true;f.charged=false;words.push(f.name+'门户大开')}
  b.last=id;b.lastStance=m.stance;
  b.cover=1;b.shield=0;if(b.see)b.see--;
  if(b.ally)b.ally.ready=true;
  b.turn++;
  //…
  if(b.turn>16){hurt(b,'me',Math.min(3,me.hp-1)||1);hurt(b,'foe',Math.min(3,f.hp-1)||1)}
  if(!me.hp)me.hp=1;if(!f.hp)f.hp=1;
  if(b.turn>40)return end(b,me.hp/me.max>=f.hp/f.max?'win':'lose',words);
  say(b,words);choose(b);
  return b;
}
function reply(b,m,foe,r,words){
  const f=b.foe,me=b.me;
  if(foe.stance==='息'){
    if(foe.kind==='charge'){f.charged=true;words.push(f.name+foe.name+'，气聚起来了')}
    if(foe.kind==='heal'){heal(f,.1);f.st={};words.push(f.name+foe.name+'，缓过一口气')}
    if(foe.kind==='rest')f.gap=Math.max(0,f.gap-1);
    b.events.push({who:'foe',name:foe.name,stance:'息',rest:true,from:r.mid,to:b.dist});
    return;
  }
  const before=b.dist;
  if(!f.st.寒滞&&foe.step)b.dist=clamp(b.dist+foe.step,0,2);
  const far=b.dist<foe.reach[0]||b.dist>foe.reach[1];
  //…
  const missed=foe.pow&&foe.stance!=='守'&&(r.whiff||far);
  const take=missed?0:r.take;
  b.events.push({who:'foe',name:foe.name,stance:foe.stance,deal:take,miss:!!missed,rel:-r.rel,from:before,to:b.dist,eff:foe.eff||'',guarded:m.stance==='守'&&r.rel>0});
  if(missed){open(b,'foe',2+(foe.gap||0));words.push('他的'+foe.name+'落了空')}
  else if(take){
    hurt(b,'me',take);rage(b,10);
    if(m.stance==='守'&&r.rel>0)rage(b,8);
    if(r.rel<0)open(b,'me',K.gap);
    if(r.rel>0)open(b,'foe',foe.gap||0);
    else if(b.cover===1&&foe.eff&&foe.eff!=='回敬'){ail(b,'me',foe.eff)}
    words.push((r.rel>0?'架住'+foe.name:foe.stance==='守'?'他顺手还了'+foe.name:'挨了'+foe.name)+'，你 −'+take);
  }else if(foe.stance==='守'&&!b.struck)f.gap=Math.max(0,f.gap-2);
  if(foe.pow&&foe.stance!=='守'){f.charged=false;delete f.st.借势}
  if(foe.after&&!f.st.寒滞)b.dist=clamp(b.dist+foe.after,0,2);
}
function phase(b,words){
  const f=b.foe,p=f.phase2;
  if(!p||f.phase>1||f.hp>f.max*p.at)return false;
  //…
  f.hp=Math.max(f.hp,Math.round(f.max*p.at*.7));
  f.phase=2;f.moves=p.moves;f.plan=p.plan;f.keep=p.keep??f.keep;f.trait=p.trait??(f.trait==='steady'?'steady':'');f.temper=p.temper||f.temper;
  f.st={};f.gap=0;f.open=false;f.charged=false;b.beat=0;
  b.events.push({turn:p.text});words.push(p.text);
  return true;
}
function aid(b){
  const p=b.ally,[name,,fn]=aids[p.sect]||plainAid;
  p.left--;p.ready=false;
  fn(b);
  b.events.push({who:'ally',name});
  const words=[p.name+' · '+name];
  phase(b,words);
  if(!b.foe.hp)return end(b,'win',words);
  say(b,words);
  return b;
}
function say(b,words){b.log.push(words.join('。')+(/[。」？！]$/.test(words.at(-1)||'')?'':'。'));if(b.log.length>40)b.log.shift()}
function end(b,result,words){
  b.over=result;
  if(words.length)say(b,words);
  return b;
}

// —— 收场 ——
const ways={free:'放走',talk:'问话',take:'取物'};
function options(b){
  if(b.over!=='win'||b.spar||b.after===false)return [];
  const a=b.after;
  if(Array.isArray(a))return a.map((x,i)=>typeof x==='string'?{id:x,text:ways[x]||x}:{id:x.id||'o'+i,...x,text:x.text||ways[x.id]||'就这样'});
  const only=a?.options||Object.keys(ways);
  return only.map(k=>({id:k,text:ways[k]||k,fx:a?.fx?.[k],reply:a?.reply?.[k]||(k==='talk'?a?.talk:''),
    hint:{free:'积一点善名',talk:'…',take:b.foe.item||a?.item?'拿走「'+(a?.item||b.foe.item)+'」':'拿走伤药'}[k]||''}));
}
//…
function settle(w,b,choice){
  if(!b.over||b.settled)return [];
  b.settled=true;
  if(b.drill)return [b.over==='win'?'…':b.over==='lose'?'…':'…'];
  //…
  if(b.trial)return [b.over==='win'?'心魔散了。':b.over==='lose'?'…':'你收了手。'];
  const st=state(w),f=b.foe,rows=[];
  const m=st.met[f.id]??={name:f.name,title:f.title,temper:'',win:0,lose:0};
  m.temper=foes[f.id]?.temper||f.temper;m.name=f.name;m.level=f.level;m.t=w.time;
  st.salve=Math.max(0,(st.salve||0)-b.used);
  let extraExp=0,virtue=0,extra=null;
  if(b.over==='win'){
    m.win++;
    if(b.spar)rows.push('点到为止。'+f.name+'抱了抱拳。');
    const o=options(b).find(x=>x.id===choice)||null;
    if(o){
      const custom=b.after&&(Array.isArray(b.after)||o.fx||o.reply);
      if(o.id==='free'){if(!o.fx)virtue=2;rows.push(o.reply||f.leave||f.name+'…')}
      else if(o.id==='talk'){extraExp=2;rows.push(o.reply||f.talk);Saga.flag(w,'asked:'+f.id,true)}
      else if(o.id==='take'){
        const item=b.after?.item||f.item;
        if(item&&!st.items.some(x=>x.name===item)){st.items.push({name:item,from:f.name,t:w.time});if(st.items.length>60)st.items.shift();rows.push(o.reply||'你拿走了「'+item+'」。')}
        else rows.push(o.reply||'…');
        if(st.salve<3){st.salve++;rows.push('…')}
        if(!o.fx)virtue=-1;
      }else if(o.reply)rows.push(o.reply);
      extra=o.fx;
      if(!custom&&f.sect&&o.id!=='talk')Saga.get('factions')?.repute?.(w,f.sect,o.id==='free'?1:-2,o.id==='free'?'放走了'+f.name:'取了'+f.name+'的东西');
    }
    if(b.ally)try{Saga.get('heart')?.adjust?.(w,b.ally.id,2,'并肩打过一场')}catch{}
  }else if(b.over==='lose'){
    m.lose++;
    if(b.spar)rows.push('…');
    else{
      //…fight-end…
      const own=!Saga.get('hero')?.injury;
      if(own){const n=Math.min(3,injury(w)+1);st.hurt={n,until:T.day(w)+4*n}}
      const lost=Math.min(2,w.fame||0);w.fame=(w.fame||0)-lost;
      rows.push('…'+(lost?'声望减 '+lost+'。':''));
    }
    rows.push('…');
  }else rows.push(b.spar?'你收了手。':'…');
  //…
  if(b.over!=='quit')try{
    const hero=Saga.get('hero');
    if(virtue)hero?.gain?.(w,{virtue,why:'交手：'+f.name});
    const got=hero?.earn?.(w,{id:f.id,person:f.person,name:f.name,level:f.level,win:b.over==='win',spar:b.spar,gain:b.gain,sure:b.sure,extra:extraExp,arts:[b.me.heart,...b.arts.map(a=>a.name)].filter(Boolean)});
    if(got)rows.push(...got.rows);
  }catch(e){if(typeof console!=='undefined')console.error(e)}
  if(virtue)rows.push('善名 '+(virtue>0?'+':'−')+Math.abs(virtue)+'。');
  if(extra)Saga.apply(w,extra);
  Saga.emit(w,'fight-end',{foe:f.id,name:f.name,person:f.person,result:b.over,allies:b.ally?[b.ally.id]:[],choice:choice||'',spar:b.spar,turns:b.turn});
  return rows;
}
//…side…'win' 或 'lose'。
function auto(w,spec={}){
  spec=typeof spec==='string'?{foe:spec}:spec||{};
  const f=resolve(w,spec.foe),who=spec.side!=null?Saga.person(w,spec.side):null;
  let edge=levelOf(w,who)-(Number.isFinite(spec.level)?spec.level:Number.isFinite(f.level)?f.level:1);
  for(const x of (spec.allies||[]).slice(0,5)){const p=Saga.person(w,x);if(T.alive(p))edge+=.35+.12*levelOf(w,p)}
  if(!who)edge-=.25*injury(w);
  return Saga.roll(w,1000)<1000/(1+Math.exp(-.62*edge))?'win':'lose';
}

// —— 武备 ——
const near=w=>w.people.filter(p=>T.alive(p)&&T.age(w,p)>=16).filter(p=>{const r=T.routine(w,p);return r.site===w.place&&r.action!=='歇宿'});
//…
const idOf=p=>Object.values(foes).find(f=>f.name===p.name)?.id||'p'+p.id;
//…
async function duel(w,p,ui,spec={}){
  const st=state(w);
  if(!p||!near(w).includes(p)){ui.say('…');return ''}
  if(st.spar[p.id]===T.day(w)){ui.say(p.name+'…');return ''}
  const r=await SagaBook.fight(w,{foe:p.id,spar:true,title:'切磋',site:w.place,...spec});
  if(r!=='quit'){
    st.spar[p.id]=T.day(w);
    try{Saga.get('heart')?.adjust?.(w,p.id,1,'切磋了一场')}catch{}
    T.advance(w,2);
  }
  ui.save?.();
  return r;
}
const reachText=r=>r[0]===r[1]?places[r[0]]:r[0]===0&&r[1]===2?'远近皆可':places[r[0]]+'至'+places[r[1]];
const mod=Saga.register({id:'combat',tab:'武备',order:14,
  init(w,st){Object.assign(st,{met:{},items:[],salve:1,hurt:{n:0,until:0},spar:{}})},
  brief(w){const n=injury(w);return n?'…':'…'},
  panel(w,ui,arg){
    const st=state(w),n=injury(w),tabs='<div class="rw-actions">'+ui.btn('view:','演武',arg?'':'rw-primary')+ui.btn('view:notes','对手札记',arg==='notes'?'rw-primary':'')+'</div>';
    if(arg==='notes'){
      const rows=Object.entries(st.met).sort((a,b)=>(b[1].t||0)-(a[1].t||0));
      return tabs+'<h3>对手札记</h3>'+(rows.map(([id,m])=>'<section class="cb-row"><div><b>'+ui.esc(m.name)+'</b> <small>'+ui.esc(m.title)+'　胜 '+m.win+' 负 '+m.lose+'</small><p>'+ui.esc(m.temper||'…')+'</p></div>'+(foes[id]?ui.btn('drill:'+id,'默演一场'):'')+'</section>').join('')||'<p>…</p>')+
        '<h3>取来的东西</h3><p>'+(st.items.map(x=>ui.esc(x.name)+'<small>（'+ui.esc(x.from)+'）</small>').join('　')||'没有。')+'</p>';
    }
    const g=loadout(w),people=near(w).slice(0,12);
    return tabs+'<p class="rw-facts">'+(n?'伤势 '+n+'…':'身上没有伤。')+'　伤药 '+st.salve+' 包　'+(n&&st.salve?ui.btn('salve','敷药养伤'):'')+'</p>'+
      '<h3>切磋</h3><div class="rw-grid">'+ui.btn('drill:dummy','<strong>木人桩</strong><small>…</small>','rw-entry')+people.map(p=>ui.btn('spar:'+p.id,'<strong>'+ui.esc(p.name)+'</strong><small>'+ui.esc(p.role||'')+(st.spar[p.id]===T.day(w)?' · 今天打过了':' · 赢了长修为')+'</small>','rw-entry')).join('')+'</div>'+
      (people.length?'':'<p>…</p>')+
      '<h3>随身招式</h3><div class="cb-arts">'+g.list.map(a=>'<div><b><i class="cb-s cb-'+a.stance+'">'+a.stance+'</i>'+ui.esc(a.name)+'</b><small>'+reachText(a.reach)+' · 耗气 '+a.cost+'</small><small>'+a.eff+'：'+effects[a.eff]+'</small></div>').join('')+
      (g.heart?'<div><b><i class="cb-s">心</i>'+ui.esc(g.heart)+'</b><small>'+hearts[g.kind]+'</small></div>':'')+'</div>'+
      (Saga.get('hero')?.panel?'<p>'+ui.go('hero','更换招式','rw-link')+'</p>':'')+
      '<details><summary>三种架势</summary><p>…</p></details>';
  },
  async act(w,cmd,args,ui){
    const st=state(w);
    if(cmd==='salve'){
      if(injury(w)&&st.salve){st.salve--;const h=Saga.get('hero');if(h?.injury&&h.hurt)h.hurt(w,-20);else st.hurt.n=injury(w)-1;ui.say('…')}
      return;
    }
    if(cmd==='spar'||cmd==='drill'){
      const p=cmd==='spar'?w.people[+args[0]]:null;
      if(p){
        const r=await duel(w,p,ui);
        if(!r)return;
        ui.open('combat','');
        if(r!=='quit')ui.say(r==='win'?p.name+'抱拳认输。':'你输给了'+p.name+'半招。');
        return;
      }
      if(cmd==='spar')return ui.say('…');
      if(!foes[args[0]])return;
      await SagaBook.fight(w,{foe:args[0],spar:true,drill:true,title:'默演',site:w.place});
      ui.save?.();ui.open('combat',args[0]!=='dummy'?'notes':'');
    }
  },
  around:near,idOf,duel,addSalve(w,n=1){const st=state(w);st.salve=Math.min(9,(st.salve||0)+n)},
  element,create,step,preview,blocked,moveOf,options,settle,auto,foes,addFoe,resolve,art,loadout,injury,effects,places,stances,hearts,heartKind,reachText,aids,plainAid,levelOf,rules:K
});
if(typeof module==='object')module.exports=mod;
})(globalThis);
