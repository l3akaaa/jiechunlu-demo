// 侠客行 · 公共地基。各系统在此登记，彼此只经由这里通气，状态随年表存在 w.saga 里。
(function(root){
'use strict';
const node=typeof module==='object';
const T=node?require('../world/time.js'):root.RiverTime;
// 远方的地名。三处沿用旧档，四处新开。
const far={canal:'临漕镇',gorge:'断雁峡',ruins:'寒眼旧墟',isle:'桃核洲'};
Object.assign(T.sites,far);Object.assign(T.bonds.far,far);
const mods=new Map(),scripts=new Map(),listeners=new Map();

function register(mod){
  if(!mod?.id)throw Error('系统须有 id');
  mods.set(mod.id,mod);
  return mod;
}
const get=id=>mods.get(id);
const list=()=>[...mods.values()].sort((a,b)=>(a.order??50)-(b.order??50));
// 每个系统只写自己的一格。旧档没有的格子在这里补上。
function setup(w){
  const all=w.saga??={};
  const c=all.core??={version:1,seed:(w.seed^0x5a17c3)>>>0,flags:{},queue:[],seen:{},scene:null};
  for(const m of mods.values())if(!all[m.id]){
    all[m.id]={};
    m.init?.(w,all[m.id]);
  }
  return c;
}
function of(w,id){setup(w);return w.saga[id]}
// 独立的随机数，不挪用年表的种子。同一存档推演结果不变。
function roll(w,n){
  const c=setup(w);
  c.seed=(Math.imul(1664525,c.seed)+1013904223)>>>0;
  return Math.floor(c.seed/4294967296*n);
}
function flag(w,key,value){
  const f=setup(w).flags;
  if(value!==undefined)f[key]=value;
  return f[key];
}
function on(type,fn){(listeners.get(type)||listeners.set(type,[]).get(type)).push(fn)}
function emit(w,type,data={}){for(const fn of listeners.get(type)||[])fn(w,data)}
const person=(w,who)=>typeof who==='number'?w.people[who]:T.lookup(w,who);
function log(w,kind,text,...who){T.log(w,kind,text,...who.map(p=>typeof p==='object'?p:person(w,p)))}

function script(id,data){scripts.set(id,data);return data}
// 剧情排队等玩家来看，同一幕只排一次。
function queue(w,id,title,text='',at='start'){
  const c=setup(w);
  if(c.seen[id+':'+at]||c.queue.some(q=>q.id===id&&q.at===at))return false;
  c.queue.push({id,at,title,text,t:w.time});
  return true;
}
// 剧情选项的后果写成数据，由此处统一结算。
function apply(w,fx){
  if(!fx)return;
  if(typeof fx==='function')return fx(w);
  if(Array.isArray(fx))return fx.forEach(x=>apply(w,x));
  setup(w);
  if(fx.flag)for(const [k,v] of Object.entries(typeof fx.flag==='string'?{[fx.flag]:true}:fx.flag))flag(w,k,v);
  for(const [name,n] of Object.entries(fx.favor||{})){
    const p=person(w,name);
    if(!T.alive(p))continue;
    if(get('heart')?.adjust)get('heart').adjust(w,p.id,n,fx.why||'');
    else p.favor=Math.max(0,Math.min(100,p.favor+n));
  }
  for(const [g,n] of Object.entries(fx.repute||{}))get('factions')?.repute(w,g,n,fx.why||'');
  for(const [a,b,n] of fx.stance||[])get('factions')?.shift(w,a,b,n,fx.why||'');
  if(fx.exp||fx.virtue)get('hero')?.gain(w,{exp:fx.exp||0,virtue:fx.virtue||0,why:fx.why||''});
  if(fx.fame)w.fame=Math.max(0,w.fame+fx.fame);
  if(fx.art&&!w.arts.includes(fx.art))w.arts.push(fx.art);
  if(fx.log)log(w,...fx.log);
  // {id,title,option,text,weight}　weight 三档：1 涟漪，2 转折，3 分岔
  if(fx.choice)emit(w,'choice',fx.choice);
  if(fx.emit)emit(w,...[].concat(fx.emit));
  if(fx.time)T.advance(w,fx.time);
}
function lines(w,id,at){
  const n=scripts.get(id)?.nodes?.[at];
  if(!n)return null;
  const val=x=>typeof x==='function'?x(w):x;
  return {...n,site:val(n.site),lines:(val(n.lines)||[]).filter(Boolean),
    choices:(val(n.choices)||[]).filter(Boolean).filter(c=>!c.show||c.show(w)).map(c=>{
      const r=c.need?c.need(w):true;
      return {...c,text:val(c.text),locked:r===true?'':(r||'时机未到')};
    })};
}
function dawn(w){
  setup(w);
  for(const m of list())m.dawn?.(w,w.saga[m.id]);
}
// 各系统给出的下一步：{title,text,act,urgent}
function cues(w){
  const c=setup(w);
  const rows=c.queue.map((q,i)=>({title:q.title,text:q.text,act:'saga:core:play:'+i,urgent:true}));
  for(const m of list())rows.push(...(m.cues?.(w,w.saga[m.id])||[]));
  return rows.sort((a,b)=>(b.urgent?1:0)-(a.urgent?1:0));
}
T.daily.push(dawn);
const api={T,far,register,get,list,setup,of,roll,flag,on,emit,person,log,script,scripts,queue,apply,lines,dawn,cues};
if(node)module.exports=api;else root.Saga=api;
})(globalThis);
