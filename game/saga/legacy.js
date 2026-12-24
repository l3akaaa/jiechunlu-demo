// 难度与多周目继承。难度记在 w.saga.core.mode；历世功绩另存一格，不随单局存档走。
(function(root){'use strict';
const node=typeof module==='object';
const Saga=node?require('./core.js'):root.Saga,T=Saga.T;
const KEY='jiechunlu-legacy';
// deal 我方出手，take 我方挨打，hp 对手气血，rate 评分倍率
const modes={
  story:{name:'剧情',text:'只想看故事。随手打都能赢。',deal:2.2,take:.25,hp:.7,rate:.6},
  easy:{name:'简单',text:'对手手软，输不了几场。',deal:1.3,take:.65,hp:.9,rate:.8},
  normal:{name:'正常',text:'看清来势再出手，就能赢。',deal:1,take:1,hp:1,rate:1},
  hard:{name:'困难',text:'对手更狠更耐打，要练功，要配招。',deal:.95,take:1.25,hp:1.15,rate:1.5},
  extreme:{name:'极难',text:'一步错，满盘输。通关一次后开启。',deal:.9,take:1.55,hp:1.35,rate:2.2,locked:true}
};
const mode=w=>modes[Saga.setup(w).mode]?Saga.setup(w).mode:'normal';
const rule=w=>modes[mode(w)];
function blank(){return {version:1,runs:0,points:0,best:null,last:null}}
function read(){
  if(node)return api.memory||blank();
  try{return Object.assign(blank(),JSON.parse(localStorage.getItem(KEY)))}catch{return blank()}
}
function write(x){
  if(node){api.memory=x;return true}
  try{localStorage.setItem(KEY,JSON.stringify(x));return true}catch{return false}
}
const unlocked=id=>!!modes[id]&&(!modes[id].locked||read().runs>0);

function score_(w){
  const h=Saga.of(w,'hero')||{},xp=w.lessons?.xp||{},side=Object.keys(Saga.of(w,'side')?.done||{}).length;
  const arts=(w.arts||[]).map(a=>xp[a]||24),grown=arts.reduce((n,x)=>n+(x>=100?30:x>=60?18:x>=24?8:0),0);
  const heart=Saga.get('heart'),friends=w.people.filter(p=>T.alive(p)&&(heart?.affinity?heart.affinity(w,p.id):p.favor*4)>=60).length;
  const M=Saga.get('mainline'),walked=M?.scenes?(Saga.of(w,'mainline').done||[]).length:0;
  const rows=[['主线',walked*12+(Saga.flag(w,'ending')?200:0)],['武学',grown],['境界',(h.realm||0)*70+((h.layer||1)-1)*12],
    ['声望',Math.min(200,Math.max(0,w.fame||0)*4)],['支线',side*20],['情谊',friends*15]];
  const base=rows.reduce((n,x)=>n+x[1],0),r=rule(w);
  return {rows,base,rate:r.rate,mode:r.name,total:Math.round(base*r.rate)};
}
const grade=n=>n>=1400?'绝顶':n>=900?'宗师':n>=550?'高手':n>=300?'好手':'初出茅庐';
// 了结一世：记下分数和身上的本事。同一局只记一次。
function record(w,name){
  const c=Saga.setup(w);
  if(c.recorded)return null;
  const old=read(),sum=score(w),h=Saga.of(w,'hero')||{},xp=w.lessons?.xp||{};
  c.recorded=true;
  const love=w.love!=null?w.people[w.love]?.name:null;
  const next={version:1,runs:old.runs+1,points:old.points+sum.total,best:Math.max(old.best||0,sum.total),
    last:{name,mode:mode(w),score:sum.total,realm:h.realm||0,roots:{...h.roots},fame:Math.max(0,w.fame||0),purse:Saga.of(w,'atlas')?.purse||0,love,
      arts:(w.arts||[]).map(a=>({name:a,xp:Math.max(24,Math.round(xp[a]||24))})).sort((a,b)=>b.xp-a.xp)}};
  write(next);
  return {...sum,grade:grade(sum.total),bank:next.points,runs:next.runs};
}
// 可带走的东西。分数是上限，不会花掉，每一世都能重新分配。
function goods(bank=read()){
  const l=bank.last;if(!l)return [];
  const rows=l.arts.map(a=>({id:'art:'+a.name,kind:'武功',name:'《'+a.name+'》',text:a.xp>=100?'圆满':a.xp>=60?'纯熟':'入门',cost:a.xp>=100?120:a.xp>=60?70:30}));
  if(l.realm)rows.push({id:'realm',kind:'修为',name:['','听息','引脉','结丹'][l.realm]+'境',text:'开局就是这个境界',cost:l.realm*130});
  rows.push({id:'roots',kind:'修为',name:'筋骨',text:'根骨五项各加一',cost:60},{id:'points',kind:'修为',name:'悟性',text:'多六点根骨可分配',cost:80});
  if(l.purse>240)rows.push({id:'purse',kind:'行囊',name:'积蓄',text:'带走'+Math.min(2000,l.purse)+'文',cost:40});
  rows.push({id:'salve',kind:'行囊',name:'三包伤药',text:'打架时能用',cost:20});
  if(l.fame)rows.push({id:'fame',kind:'名声',name:'旧名',text:'声望加'+Math.min(30,l.fame),cost:50});
  if(l.love)rows.push({id:'love',kind:'缘分',name:l.love,text:'初见就觉得你眼熟',cost:90});
  return rows;
}
function begin(w,{id,mode:m='normal',take=[]}={}){
  const c=Saga.setup(w),bank=read(),l=bank.last;
  c.mode=unlocked(m)?m:'normal';c.hero=id;c.life=bank.runs+1;
  let left=bank.points;const got=[];
  for(const g of goods(bank)){
    if(!take.includes(g.id)||g.cost>left)continue;
    left-=g.cost;got.push(g.id);
    const h=Saga.of(w,'hero');
    if(g.id.startsWith('art:')){
      const a=l.arts.find(x=>'art:'+x.name===g.id);
      if(!w.arts.includes(a.name))w.arts.push(a.name);
      if(w.lessons){w.lessons.xp??={};w.lessons.xp[a.name]=Math.max(w.lessons.xp[a.name]||0,a.xp)}
    }
    else if(g.id==='realm'){h.realm=l.realm;h.layer=1;h.points=(h.points||0)+l.realm*4}
    else if(g.id==='roots')for(const k in h.roots)h.roots[k]++;
    else if(g.id==='points')h.points=(h.points||0)+6;
    else if(g.id==='purse')Saga.of(w,'atlas').purse=Math.min(2000,l.purse);
    else if(g.id==='salve')Saga.of(w,'combat').salve=3;
    else if(g.id==='fame')w.fame=(w.fame||0)+Math.min(30,l.fame);
    else if(g.id==='love'){const p=T.lookup(w,l.love);if(p)Saga.apply(w,{favor:{[p.name]:18},why:'说不上来，就是眼熟'})}
  }
  return got;
}
const score=w=>api.score(w);
const api={modes,mode,rule,read,write,unlocked,score:score_,grade,record,goods,begin,memory:null};
Saga.register({id:'legacy',tab:'周目',order:90,...api,
  brief:w=>rule(w).name+' · 眼下'+score(w).total+'分',
  panel(w,ui){
    const x=score(w),b=read(),now=mode(w);
    return '<h3>第'+(Saga.setup(w).life||b.runs+1)+'世 · '+x.mode+'</h3><table class="lg-score">'+x.rows.map(([k,n])=>'<tr><td>'+k+'</td><td>'+n+'</td></tr>').join('')+
      '<tr><td>难度</td><td>× '+x.rate+'</td></tr><tr class="lg-sum"><td>眼下</td><td>'+x.total+' 分</td></tr></table><p>主线到终局时结算。下一世用这些分数带走武功、境界和积蓄。'+(b.points?'已攒 '+b.points+' 分。':'')+'</p>'+
      '<h3>难度</h3><div class="rw-actions">'+Object.entries(modes).filter(([id])=>unlocked(id)).map(([id,m])=>ui.btn('mode:'+id,m.name,id===now?'rw-primary':'')).join('')+'</div><p>'+modes[now].text+'中途换过难度，按最低的一档计分。</p>'+
      (typeof Motion==='object'?'<h3>画面</h3><div class="rw-actions">'+ui.btn('calm',Motion.matches?'恢复晃动和特效':'减少晃动和特效')+'</div>':'');
  },
  act(w,cmd,args,ui){
    if(cmd==='calm')return Motion.set(!Motion.matches);
    if(cmd!=='mode'||!unlocked(args[0]))return;
    const c=Saga.setup(w),low=c.low||mode(w);
    c.mode=args[0];
    c.low=modes[args[0]].rate<modes[low].rate?args[0]:low;
    ui.say('难度改为'+modes[c.mode].name+'。');
  }});
const plain=score_;
api.score=w=>{const x=plain(w),low=Saga.setup(w).low;if(low&&modes[low].rate<x.rate){x.rate=modes[low].rate;x.total=Math.round(x.base*x.rate)}return x};
Saga.get('legacy').score=api.score;
if(node)module.exports=api;else root.Legacy=api;
})(globalThis);
