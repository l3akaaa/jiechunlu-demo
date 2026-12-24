'use strict';
// 每段为 [说话人, 正文]…
const cast = {
  沈渡: ['白蘋渡 · 船工',0], 关红绡: ['横江帮 · 帮主',1],
  杜青禾: ['百草庐 · 庐主',2], 祁照: ['…',3]
};
const names = {dock:'白蘋渡',town:'灯市',herb:'百草庐',bridge:'听潮桥',mill:'旧水碓',hall:'栖霞观',field:'南畦'};
const proofCount = s => +!!s.town + !!s.herb + !!s.mill;
function objective(s){
  if (s.win) return '…';
  if (s.bridge) return s.vote?'…':'…';
  const n=proofCount(s), left='（证据 '+n+' / 2）';
  if (n>=2) return '…';
  if (!s.town) return '…'+left;
  if (!s.herb) return '…'+left;
  return '…'+left;
}
function visit(s,id){
  switch(id){
    case 'town': return !s.town?'town':s.bridge && !s.vote?'vote':'townAgain';
    case 'herb': return !s.herb?'herb':s.rice && !s.cure?'cure':'herbAgain';
    case 'mill': return s.mill?'millAgain':'mill';
    case 'field': return s.rice?'fieldAgain':'field';
    case 'bridge': return s.bridge?'bridgeAgain':proofCount(s)>=2?'bridge':'early';
    case 'dock': return s.letter?'dockAgain':'letter';
    case 'hall': return s.win?'verdict':s.heard?'returnHall':s.bridge?'hall':'closed';
  }
}
const goMap = ['继续探索','map'];
const lines=(n,...ls)=>ls.map(x=>[n,x]);
const narr=(...ls)=>lines('',...ls);
const me=(...ls)=>lines('沈渡',...ls);
const guan=(...ls)=>lines('关红绡',...ls);
const du=(...ls)=>lines('杜青禾',...ls);
const qi=(...ls)=>lines('祁照',...ls);
function chapter(s){
 const all=proofCount(s)===3;
 const snow=(s.years||s.world)?.snow;
 const together=s.vote||snow?.test||s.cure&&snow?.step>=7;
 const takeSeal=[['跟祁照打一场','fightQ','heard'],...(s.letter&&all?[['…','peace','heard']]:[]),['…','map','heard']];
 return {
 ferryNews:[...guan('…'),[goMap]],
 handover:[['丁潮生','…'],...me('…'),['丁潮生','…'],[['我送','map','started'],goMap]],
 witness:[...guan('…'),...guan('…'),[['…','map','town'],goMap]],
 doctor:[...du('…'),...du('…'),[['…','map','herb'],goMap]],
 writ:[...qi('…'),...qi('…'),[['…','map','bridge'],goMap]],
 expose:[...guan('…'),...guan('…'),[['…','map','expose'],goMap]],
 rally:[...guan('…'),...me('…'),...narr('…'),[['…','map','vote']]],
 lateHall:[...qi('…'),...qi('…'),takeSeal],
 intro:[
  ...me('…'),
  ...narr('…'),
  ...me('…'),
  ...me('…'),
  ...narr('…'),
  [['…','map','started']]
 ],
 town:[
  ...guan('…'),
  ...me('…'),
  ...guan('…'),
  ...guan('…'),
  ...guan('…'),
  [['…','spar'],['…','pledge']]
 ],
 spar:[...guan('…'),[['切磋 · 关红绡','fightG'],['先说正事','pledge']]],
 trained:[...guan('…'),...guan('…'),[['记下回澜劲','pledge','skill']]],
 pledge:[
  ...guan('…'),
  ...guan('…'),
  ...me('…'),
  ...(s.bridge?guan('…'):[]),
  [['…','map','town']]
 ],
 townAgain:[...guan(s.vote?'…':'…'),...(s.skill?[ [goMap] ]:[[['再练练回澜劲','spar'],goMap]])],
 herb:[
  ...du('…'),
  ...me('…'),
  ...du('…'),
  ...du('…'),
  ...narr('…'),
  ...du('…'),
  ...du('…'),
  [['…','map','herb']]
 ],
 herbAgain:[...du(s.cure?'…':'…'),[goMap]],
 field:[
  ['老农','…'],
  ...me('…'),
  [['连土捧起稻芽','map','rice']]
 ],
 fieldAgain:[...narr(s.cure?'…':'…'),[goMap]],
 cure:[
  ...du('…'),
  ...narr('…'),
  ...me('…'),
  ...du('…'),
  ...du('…'),
  [['…','map','cure']]
 ],
 mill:[
  ...me('…'),
  ...narr('…\n…'),
  [['…','bells'],goMap]
 ],
 millOpen:[
  ...narr('…'),
  ...me('…'),
  ...me('…'),
  [['…','map','mill']]
 ],
 millAgain:[...narr('…'),[goMap]],
 letter:[
  ...narr('…'),
  ['沈长舟手记','…'],
  ...me('…'),
  ['沈长舟手记','…'],
  ...me('…'),
  [['收好两枚脚钱','map','letter']]
 ],
 dockAgain:[...narr('…'),[goMap]],
 early:[...qi('…'),[goMap]],
 closed:[...narr('…'),[goMap]],
 bridge:[
  ...qi('…'),
  ...me('…'),
  ...qi('…'),
  ...qi('…'),
  ...me('…'),
  ...qi('…'),
  ...me('…'),
  ...qi('…'),
  ...qi('…'),
  [['…','map','bridge']]
 ],
 bridgeAgain:[...narr('…'),[goMap]],
 vote: !all||!s.cure?[
  ...guan('…'),
  ...me(!s.mill?'…':!s.herb?'…':!s.rice?'…':'…'),
  [goMap]
 ]:[
  ...me('…'),
  ...guan('…'),
  ...me('…'),
  ...narr('…'),
  ...guan('…'),
  [['…','map','vote']]
 ],
 hall:[
  ...narr('…'),
  ['沈长舟的留音','…'],
  ...(s.letter?[...me('…'),['沈长舟的留音','…']]:me('…')),
  ['沈长舟的留音','…'],
  ...narr('…'),
  ...qi('…'),
  ...(s.vote?guan('…'):[]),
  takeSeal
 ],
 returnHall:[
  ...qi('…'),
  takeSeal
 ],
 peace:[...me('…'),...qi('…'),...narr('…'),[['一起守住大阵','verdict','peace']]],
 won:[...qi('…'),[['接下大阵','verdict','win']]],
 verdict:[
  ...qi('…'),
  ...(together?guan('…'):guan('…')),
  [['…','land'],['…','sect'],...(together?[['…','share']]:[]),['…','map']]
 ],
 land:[...me('…'),['老农','…'],...me('今天。'),...narr('…'),[['…','end','land']]],
 sect:[...me('…'),...narr('…'),...qi('…'),...narr('…'),[['…','end','sect']]],
 share:[...me('…'),...narr('…'),...qi('…'),...guan('…'),...narr('…'),[['…','end','share']]]
 };
}
const endings={land:'欠一季秋',sect:'人间白首',share:'同舟渡雪'};
