/*…id…*/
(function (root) {
'use strict';
const people = rows => rows.map(([name, role, detail, voice]) => ({name, role, detail, voice}));
const endings = rows => rows.map(([key, action, title, text, needs]) => ({key, action, title, text, needs}));
const sects = [
{
 id:'chi', name:'一尺门', seal:'尺', place:'旧水碓 · 后坊', site:'mill', art:'续势拳', title:'天下第二招',
 motto:'…',
 past:'…',
 people:people([
 ['陶砚','掌门','…','…'],
 ['汤四喜','传功长老','…','…'],
 ['武婆婆','护门长老','…','…'],
 ['陶九斤','唯一弟子','…','…']
 ]),
 scenes:[
 ['借个下半招','…\n…'],
 ['连胜十一人','…'],
 ['一炷香','…']
 ],
 endings:endings([
 ['go','…','山上有个磨坊','…'],
 ['stay','…','开门第一式','…'],
 ['pair','…','两个半师父','…',['wu','teach']]
 ])
},
{
 id:'gai', name:'丐帮', seal:'丐', place:'灯市 · 破灶祠', site:'town', art:'百衲游身掌', title:'一碗绝交饭',
 motto:'…',
 past:'…',
 people:people([
 ['钱万贯','南路帮主','…','…'],
 ['鲍春雷','执法长老','…','…'],
 ['韩婶','掌钵长老','…','…'],
 ['陆满仓','六袋弟子','…','…']
 ]),
 scenes:[
 ['请客','…'],
 ['门外那只碗','…'],
 ['最后一道菜','…']
 ],
 endings:endings([
 ['kin','…','一桌吃到天亮','…'],
 ['door','…','第三十八席','…'],
 ['meet','…','鱼凉了三遍','…',['lu','open']]
 ])
},
{
 id:'shao', name:'少林派', seal:'禅', place:'栖霞观 · 西廊', site:'hall', art:'听松拳', title:'罗汉堂的逃僧',
 motto:'…',
 past:'…',
 people:people([
 ['妙觉','方丈','…','…'],
 ['慧严','戒律院长老','…','…'],
 ['慧岸','前传功长老','…','…'],
 ['净瓷','行脚弟子','…','…']
 ]),
 scenes:[
 ['灯下','…'],
 ['一双草鞋','…'],
 ['木鱼停了','…']
 ],
 endings:endings([
 ['lay','…','俗名陈阿福','…'],
 ['lamp','…','第八盏','…'],
 ['truth','…','河的两岸','…',['ye','kneel']]
 ])
},
{
 id:'wu', name:'武当派', seal:'玄', place:'听潮桥 · 北亭', site:'bridge', art:'流云十三势', title:'…',
 motto:'…',
 past:'…',
 people:people([
 ['顾抱朴','掌门','…','…'],
 ['凌霄子','传功长老','…','…'],
 ['桑寄云','外院长老','…','…'],
 ['宋见微','三房首徒','…','…']
 ]),
 scenes:[
 ['三张图','…'],
 ['老去的师父','…'],
 ['谁来收势','…']
 ],
 endings:endings([
 ['teach','…','流水席','…'],
 ['keep','…','流云有年','…'],
 ['vow','…','拂雪归','…',['emei','wait']]
 ])
},
{
 id:'emei', name:'峨眉派', seal:'眉', place:'花坞 · 茶寮', site:'herb', art:'照影剑意', title:'…',
 motto:'…',
 past:'…',
 people:people([
 ['祝青冥','掌门','…','…'],
 ['柳折雪','代师授艺长老','…','…'],
 ['柴姑','持印长老','…','…'],
 ['叶小蝉','首徒','…','…']
 ]),
 scenes:[
 ['来客','…'],
 ['真言','…'],
 ['空椅子','…']
 ],
 endings:endings([
 ['wait','…','茶还烫','…'],
 ['home','…','故乡客','…'],
 ['book','…','六十三岁出师','…',['ting','own']]
 ])
},
{
 id:'river', name:'横江帮', seal:'江', place:'白蘋渡 · 船坞', site:'dock', art:'回澜劲', title:'十三条空船',
 motto:'…',
 past:'…',
 people:people([
 ['关红绡','帮主','…','…'],
 ['江跛子','掌舵长老','…','…'],
 ['骆停云','巡江长老','…','…'],
 ['关小楼','领船弟子','…','…']
 ]),
 scenes:[
 ['半船水','…'],
 ['回声','…'],
 ['领船旗','…']
 ],
 endings:endings([
 ['back','…','两鬓霜','…'],
 ['north','…','家书抵万金','…'],
 ['fleet','…','两帮一面旗','…',['lu','boat']]
 ])
},
{
 id:'grass', name:'百草庐', seal:'草', place:'百草庐 · 桃圃', site:'herb', art:'合息篇', title:'桃花记得谁',
 motto:'…',
 past:'…',
 people:people([
 ['杜青禾','庐主','…','…'],
 ['莫问津','药圃长老','…','…'],
 ['罗燕娘','行医长老','…','…'],
 ['阿秤','采药弟子','…','…']
 ]),
 scenes:[
 ['错认','…'],
 ['半个时辰','…'],
 ['一枝春','…']
 ],
 endings:endings([
 ['hear','…','明天放学','…'],
 ['bloom','…','桃花满袖','…'],
 ['song','…','明儿见','…',['ting','box']]
 ])
},
{
 id:'snow', name:'栖霞观', seal:'霞', place:'栖霞观 · 丹塔', site:'hall', art:'照雪诀', title:'雪落第九年',
 motto:'…',
 past:'…',
 people:people([
 ['闻松年','观主','…','…'],
 ['祝玄素','传戒长老','…','…'],
 ['游九章','丹房长老','…','…'],
 ['祁照','守阵人','…','…']
 ]),
 scenes:[
 ['六月雪','…'],
 ['听写','…'],
 ['初雪','…']
 ],
 endings:endings([
 ['page','…','从头听起','…'],
 ['stay','…','空白页','…'],
 ['audit','…','同一场雪','…',['tai','south']]
 ])
},
{
 id:'lu', name:'白芦帮', seal:'芦', place:'白蘋渡 · 盐埠', site:'dock', art:'返潮步', title:'盐王的头七',
 motto:'…',
 past:'…',
 people:people([
 ['陆千帆','故帮主','…','…'],
 ['秦照胆','总舵长老','…','…'],
 ['范采莲','船坞长老','…','…'],
 ['陆三省','少帮主','…','…']
 ]),
 scenes:[
 ['揭棺','…'],
 ['盐王遗命','…'],
 ['最后一碗','…']
 ],
 endings:endings([
 ['open','…','…','…'],
 ['boat','…','一船女眷','…'],
 ['pot','…','天下第一咸','…',['gai','kin']]
 ])
},
{
 id:'ting', name:'听雨楼', seal:'雨', place:'灯市 · 说书棚', site:'town', art:'百声引', title:'杀死大侠的人',
 motto:'…',
 past:'…',
 people:people([
 ['闻人笑','楼主','…','…'],
 ['葛不言','掌匣长老','…','〔纸上〕…'],
 ['方百变','外堂长老','…','…'],
 ['豆蔻','开场弟子','…','…']
 ]),
 scenes:[
 ['讨债','…'],
 ['最后一句','…'],
 ['醒木','…']
 ],
 endings:endings([
 ['own','…','人间边角','…'],
 ['box','…','一声哎','…'],
 ['live','…','大侠请上来','…',['chi','stay']]
 ])
},
{
 id:'ye', name:'沉灯教', seal:'灯', place:'白蘋渡 · 芦荡', site:'dock', art:'夜渡引魂曲', title:'七盏灯的价钱',
 motto:'…',
 past:'…',
 people:people([
 ['晏无明','教主','…','…'],
 ['殷婆','掌灯长老','…','…'],
 ['马天寿','执刑长老','…','…'],
 ['灯儿','候任圣女','…','…']
 ]),
 scenes:[
 ['水上神龛','…'],
 ['灯底','…'],
 ['一笔旧债','…']
 ],
 endings:endings([
 ['kneel','…','灯火上山','…'],
 ['sink','…','一河旧物','…'],
 ['shoe','…','有人应门','…',['shao','lay']]
 ])
},
{
 id:'tai', name:'司春台', seal:'春', place:'…', site:'field', art:'量春术', title:'…',
 motto:'…',
 past:'…',
 people:people([
 ['季衡','掌印使','…','…'],
 ['左连城','护阵元老','…','…'],
 ['尹长缨','巡察元老','…','…'],
 ['季冬','记室弟子','…','…']
 ]),
 scenes:[
 ['南畦量春','…'],
 ['花下人','…'],
 ['朱印','…']
 ],
 endings:endings([
 ['city','…','宫门外','…'],
 ['south','…','雨脚如麻','…'],
 ['home','…','第七十四笔','…',['river','fleet']]
 ])
}
];
//…
const bonds = [
 ['chi','wu','师缘','…',[
  ['chi','pair','结盟','…'],
  ['chi','go','同门','…'],
  ['chi','stay','相敬','…'],
  ['wu','teach','求师','…']]],
 ['chi','ting','积怨','…',[
  ['ting','live','结盟','…'],
  ['ting','own','和解','…']]],
 ['chi','river','世交','…'],
 ['gai','lu','血仇','…',[
  ['gai','meet','结盟','…'],
  ['lu','pot','议和','…'],
  ['gai','door','分裂','…'],
  ['lu','open','求和','…'],
  ['gai','kin','停战','…']]],
 ['gai','shao','结盟','…'],
 ['gai','ting','争名','…'],
 ['shao','ye','血仇','…',[
  ['shao','truth','和解','…'],
  ['ye','shoe','共渡','…'],
  ['ye','kneel','请罪','…'],
  ['ye','sink','追凶','…']]],
 ['shao','snow','结盟','…'],
 ['wu','emei','旧约','…',[
  ['wu','vow','重逢','…'],
  ['emei','wait','赴约','…'],
  ['emei','home','故交','…']]],
 ['emei','ting','书契','…',[
  ['emei','book','结盟','…']]],
 ['emei','grass','结盟','…'],
 ['river','lu','宿敌','…',[
  ['river','fleet','结盟','…'],
  ['lu','boat','相助','…']]],
 ['river','grass','结盟','…'],
 ['river','ye','对峙','…',[
  ['ye','sink','和解','…'],
  ['ye','kneel','追凶','…']]],
 ['grass','snow','师怨','…',[
  ['snow','page','和解','…'],
  ['snow','audit','同证','…']]],
 ['grass','ting','相欠','…',[
  ['grass','song','了愿','…'],
  ['ting','box','相助','…']]],
 ['snow','tai','受制','…',[
  ['snow','audit','决裂','…'],
  ['tai','south','查验','…'],
  ['snow','page','问罪','…']]],
 ['river','tai','旧债','…',[
  ['tai','home','和解','…'],
  ['river','fleet','问责','…'],
  ['river','north','追索','…']]],
 ['ye','tai','勾连','…',[
  ['ye','sink','反目','…']]]
].map(([a,b,kind,note,changes=[]])=>({a,b,kind,note,changes}));
const byId = Object.fromEntries(sects.map(s=>[s.id,s]));
function available(ending, picks){
 const pair=ending.needs;
 return !pair || picks[pair[0]]===pair[1];
}
//…
function resolve(picks){
 const valid={};
 for(let pass=0;pass<sects.length;pass++){
  let changed=false;
  for(const s of sects){
   const e=s.endings.find(e=>e.key===picks?.[s.id]);
   if(!valid[s.id] && e && available(e,valid)){valid[s.id]=e.key;changed=true;}
  }
  if(!changed) break;
 }
 return valid;
}
function relations(picks={}){
 const valid=resolve(picks);
 return bonds.map(({a,b,kind,note,changes})=>{
  const change=changes.find(([id,key])=>valid[id]===key);
  return change ? {a,b,kind:change[2],note:change[3],via:change[0]} : {a,b,kind,note};
 });
}
//…
const letters={
 chi:{
  go:['陶砚','dock','第四张饼','…','…'],
  stay:['陶九斤','bridge','请上来','…','…'],
  pair:['汤四喜','mill','歪匾','…','…']
 },
 gai:{
  kin:['韩婶','dock','夜饭','…','…'],
  door:['鲍春雷','bridge','七灶开火','…','…'],
  meet:['陆满仓','dock','同船','…','…']
 },
 shao:{
  lay:['慧岸','town','鞋铺开张','…','…'],
  lamp:['慧严','hall','添油','…','…'],
  truth:['净瓷','dock','同放河灯','…','…']
 },
 wu:{
  teach:['宋见微','mill','拜师礼','…','…'],
  keep:['顾抱朴','town','画龟','…','…'],
  vow:['凌霄子','herb','两双鞋','…','…']
 },
 emei:{
  wait:['叶小蝉','herb','杯底留字','…','…'],
  home:['柴姑','town','红帖','…','…'],
  book:['柳折雪','town','白纸一刀','…','…']
 },
 river:{
  back:['江跛子','dock','认亲','…','…'],
  north:['关红绡','town','捎辣酱','…','…'],
  fleet:['关小楼','dock','点船','…','…']
 },
 grass:{
  hear:['罗燕娘','town','小板凳','…','…'],
  bloom:['莫问津','herb','认路','…','…'],
  song:['杜青禾','field','桃核','…','…']
 },
 snow:{
  page:['祝玄素','town','租间小院','…','…'],
  stay:['祁照','hall','第一把扫帚','…','…'],
  audit:['闻松年','hall','雪中留字','…','…']
 },
 lu:{
  open:['陆三省','town','解围裙','…','…'],
  boat:['范采莲','herb','求一包梅子','…','…'],
  pot:['秦照胆','town','一包盐','…','…']
 },
 ting:{
  own:['闻人笑','town','买糕','…','…'],
  box:['葛不言','herb','空匣','…','〔炭笔〕听见了，多谢。'],
  live:['豆蔻','bridge','借条长凳','…','…']
 },
 ye:{
  kneel:['殷婆','hall','西廊等我','…','…'],
  sink:['晏无明','dock','第一位客人','…','…'],
  shoe:['殷婆','bridge','第五家','…','…']
 },
 tai:{
  city:['季冬','dock','寻亲帖','…','…'],
  south:['尹长缨','field','量雨','…','…'],
  home:['季衡','bridge','回乡路','…','…']
 }
};
function seedLetters(T,w,picks){
 const valid=resolve(picks);
 w.jianghu={picks:valid};
 for(const [id,key] of Object.entries(valid)){
  const [name,site,title,detail,reply]=letters[id][key];
  const p=T.lookup(w,name);
  if(!T.alive(p))continue;
  T.post(w,p,title,site,detail,30*T.DAY);
  w.tasks.at(-1).reply=reply;
 }
}

const api={letters,seedLetters,sects,byId,bonds,available,resolve,relations};
if(typeof module==='object') module.exports=api;
else root.Jianghu=api;
})(globalThis);
